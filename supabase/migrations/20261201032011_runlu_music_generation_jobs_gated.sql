-- Approved generation infrastructure. No generation or billing enabled by this DDL.
create table public.runlu_music_generation_policy (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false,
 daily_limit integer not null default 1 check(daily_limit=1)
);
insert into public.runlu_music_generation_policy(singleton) values(true);
create table public.runlu_music_generation_allowlist (
 owner_id uuid primary key references auth.users(id) on delete cascade
);
create table public.runlu_music_generation_jobs (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 idempotency_key text not null check(idempotency_key ~ '^[A-Za-z0-9_-]{16,128}$'),
 request_snapshot jsonb not null check(jsonb_typeof(request_snapshot)='object' and octet_length(request_snapshot::text)<=65536),
 request_hash text not null check(request_hash ~ '^[0-9a-f]{64}$'),
 model text not null default 'lyria-3.5' check(model='lyria-3.5'),
 quote_revision text not null check(quote_revision='lyria-3.5-usd-0.08-2026-11-30'),
 quote_usd numeric(8,4) not null default 0.08 check(quote_usd=0.08),
 approved_at timestamptz not null default now(),
 status text not null default 'queued' check(status in ('queued','running','completed','needs_review')),
 attempt_count integer not null default 0 check(attempt_count in (0,1)),
 authorization_consumed boolean not null default false,
 created_at timestamptz not null default now(),started_at timestamptz,finished_at timestamptz,
 version_id uuid references public.runlu_music_versions(version_id),
 error_code text check(error_code in ('GENERATION_OR_PUBLISH_UNCERTAIN','WORKER_INTERRUPTED')),
 unique(owner_id,idempotency_key),
 check((status='queued' and attempt_count=0 and not authorization_consumed and started_at is null and finished_at is null and version_id is null and error_code is null)
 or (status='running' and attempt_count=1 and authorization_consumed and started_at is not null and finished_at is null and version_id is null and error_code is null)
 or (status='completed' and attempt_count=1 and authorization_consumed and started_at is not null and finished_at is not null and version_id is not null and error_code is null)
 or (status='needs_review' and attempt_count=1 and authorization_consumed and started_at is not null and finished_at is not null and version_id is null and error_code is not null))
);
create index music_generation_owner_created on public.runlu_music_generation_jobs(owner_id,created_at desc);
alter table public.runlu_music_generation_policy enable row level security;
alter table public.runlu_music_generation_allowlist enable row level security;
alter table public.runlu_music_generation_jobs enable row level security;
revoke all on public.runlu_music_generation_policy,public.runlu_music_generation_allowlist,public.runlu_music_generation_jobs from public,anon,authenticated,service_role;
grant select on public.runlu_music_generation_jobs to authenticated;
grant select,update on public.runlu_music_generation_policy to service_role;
grant select,insert,delete on public.runlu_music_generation_allowlist to service_role;
grant select,insert,update on public.runlu_music_generation_jobs to service_role;
create policy music_generation_owner_read on public.runlu_music_generation_jobs for select to authenticated
 using(owner_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','false')='false');
create function runlu_music_internal.preserve_generation_job() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if (new.id,new.owner_id,new.idempotency_key,new.request_snapshot,new.request_hash,new.model,new.quote_revision,new.quote_usd,new.approved_at,new.created_at)
 is distinct from (old.id,old.owner_id,old.idempotency_key,old.request_snapshot,old.request_hash,old.model,old.quote_revision,old.quote_usd,old.approved_at,old.created_at) then raise exception 'JOB_IMMUTABLE';end if;
 if not ((old.status='queued' and new.status='running') or (old.status='running' and new.status in ('completed','needs_review'))) then raise exception 'INVALID_JOB_TRANSITION';end if;
 if new.status='completed' and not exists(select 1 from public.runlu_music_versions v where v.version_id=new.version_id and v.owner_id=new.owner_id and v.generation_status='completed' and v.object_key=new.owner_id::text||'/'||v.version_id::text||'.mp3' and v.duration>0 and v.audio_bytes>0 and v.sha256 is not null) then raise exception 'VERSION_NOT_READY';end if;
 return new;
end $$;
revoke all on function runlu_music_internal.preserve_generation_job() from public,anon,authenticated;
create trigger preserve_music_generation_job before update on public.runlu_music_generation_jobs for each row execute function runlu_music_internal.preserve_generation_job();
create function public.runlu_music_generation_submit(p_owner uuid,p_key text,p_snapshot jsonb,p_quote text,p_confirm boolean,p_new_composition boolean)
returns public.runlu_music_generation_jobs language plpgsql security invoker set search_path='' as $$
declare r public.runlu_music_generation_jobs;h text;
begin
 if p_confirm is distinct from true or p_new_composition is distinct from true or p_quote is distinct from 'lyria-3.5-usd-0.08-2026-11-30' then raise exception 'CONFIRMATION_REQUIRED';end if;
 if p_snapshot is null or jsonb_typeof(p_snapshot)<>'object' or octet_length(p_snapshot::text)>65536
 or coalesce(p_snapshot->>'kind','')<>'runlu-music-creation-draft'
 or jsonb_typeof(p_snapshot->'prompt') is distinct from 'string' or length(btrim(p_snapshot->>'prompt'))=0 or length(p_snapshot->>'prompt')>2000
 or jsonb_typeof(p_snapshot->'title') is distinct from 'string' or length(p_snapshot->>'title')>120
 or jsonb_typeof(p_snapshot->'lyrics') is distinct from 'string' or length(p_snapshot->>'lyrics')>10000
 or coalesce(p_snapshot->>'voice','') not in ('female','male','duet','instrumental')
 or coalesce(p_snapshot->>'style','') not in ('nostalgic','folk','piano','cinematic','blues_pop')
 or coalesce(p_snapshot->>'language','') not in ('zh','en','fr','es') then raise exception 'INVALID_JOB_REQUEST';end if;
 h:=encode(sha256(convert_to(p_snapshot::text,'UTF8')),'hex');
 perform pg_advisory_xact_lock(hashtextextended(p_owner::text,1));
 select * into r from public.runlu_music_generation_jobs where owner_id=p_owner and idempotency_key=p_key;
 if found then if r.request_hash<>h or r.quote_revision<>p_quote then raise exception 'IDEMPOTENCY_CONFLICT';end if;return r;end if;
 -- Lock policy through commit: disabling waits for in-flight admission/claim.
 perform 1 from public.runlu_music_generation_policy where singleton and enabled for share;
 if not found or not exists(select 1 from public.runlu_music_generation_allowlist where owner_id=p_owner) then raise exception 'PAID_GENERATION_DISABLED';end if;
 if (select count(*) from public.runlu_music_generation_jobs where owner_id=p_owner and created_at>now()-interval '24 hours')>=1 then raise exception 'GENERATION_DAILY_LIMIT';end if;
 insert into public.runlu_music_generation_jobs(owner_id,idempotency_key,request_snapshot,request_hash,quote_revision) values(p_owner,p_key,p_snapshot,h,p_quote) returning * into r;
 return r;
end $$;
create function public.runlu_music_generation_claim(p_owner uuid,p_id uuid)
returns setof public.runlu_music_generation_jobs language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.runlu_music_generation_policy where singleton and enabled for share;
 if not found or not exists(select 1 from public.runlu_music_generation_allowlist where owner_id=p_owner) then return;end if;
 return query update public.runlu_music_generation_jobs set status='running',started_at=now(),attempt_count=1,authorization_consumed=true
 where id=p_id and owner_id=p_owner and status='queued' and attempt_count=0 returning *;
end $$;
create function public.runlu_music_generation_finish(p_owner uuid,p_id uuid,p_version uuid,p_error text)
returns setof public.runlu_music_generation_jobs language plpgsql security invoker set search_path='' as $$
begin
 if (p_version is null)=(p_error is null) then raise exception 'INVALID_JOB_TRANSITION';end if;
 return query update public.runlu_music_generation_jobs set status=case when p_version is null then 'needs_review' else 'completed' end,version_id=p_version,error_code=p_error,finished_at=now()
 where id=p_id and owner_id=p_owner and status='running' returning *;
end $$;
revoke all on function public.runlu_music_generation_submit(uuid,text,jsonb,text,boolean,boolean),public.runlu_music_generation_claim(uuid,uuid),public.runlu_music_generation_finish(uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.runlu_music_generation_submit(uuid,text,jsonb,text,boolean,boolean),public.runlu_music_generation_claim(uuid,uuid),public.runlu_music_generation_finish(uuid,uuid,uuid,text) to service_role;
