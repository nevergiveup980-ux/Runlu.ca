-- Approved 2026-11-29: durable music jobs and free validation only. No provider/billing.
create table public.runlu_music_jobs (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id),
 idempotency_key text not null check(idempotency_key ~ '^[A-Za-z0-9_-]{16,128}$'),
 request_snapshot jsonb not null check(jsonb_typeof(request_snapshot)='object' and octet_length(request_snapshot::text)<=65536),
 request_hash text not null check(request_hash ~ '^[0-9a-f]{64}$'),
 mode text not null default 'validation_only' check(mode='validation_only'),
 status text not null default 'queued' check(status in ('queued','running','validated','completed','failed','needs_review')),
 song_id uuid not null default gen_random_uuid(),
 version_id uuid not null unique default gen_random_uuid(),
 created_at timestamptz not null default now(),started_at timestamptz,finished_at timestamptz,
 provider_request_reference text check(provider_request_reference is null),
 error_code text check(error_code in ('VALIDATION_FAILED','WORKER_INTERRUPTED','PUBLISH_UNCERTAIN')),
 unique(owner_id,idempotency_key),
 check(status<>'completed'), -- Free validation must never impersonate generated audio.
 check((status in ('queued','running') and finished_at is null) or (status in ('validated','failed','needs_review') and finished_at is not null))
);
create index runlu_music_jobs_owner_created on public.runlu_music_jobs(owner_id,created_at desc);
alter table public.runlu_music_jobs enable row level security;
revoke all on public.runlu_music_jobs from public,anon,authenticated;
grant select on public.runlu_music_jobs to authenticated;
revoke all on public.runlu_music_jobs from service_role;
grant select,insert,update on public.runlu_music_jobs to service_role;
create policy music_jobs_read_owner on public.runlu_music_jobs for select to authenticated
 using(owner_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','false')='false');

create function runlu_music_internal.preserve_job() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if (new.id,new.owner_id,new.idempotency_key,new.request_snapshot,new.request_hash,new.mode,new.song_id,new.version_id,new.created_at)
 is distinct from (old.id,old.owner_id,old.idempotency_key,old.request_snapshot,old.request_hash,old.mode,old.song_id,old.version_id,old.created_at) then raise exception 'JOB_IMMUTABLE'; end if;
 if not ((old.status='queued' and new.status in ('running','failed')) or (old.status='running' and new.status in ('validated','failed','needs_review'))) then raise exception 'INVALID_JOB_TRANSITION'; end if;
 return new;
end $$;
revoke all on function runlu_music_internal.preserve_job() from public,anon,authenticated;
create trigger preserve_music_job before update on public.runlu_music_jobs for each row execute function runlu_music_internal.preserve_job();

create function public.runlu_music_job_submit(p_owner uuid,p_key text,p_snapshot jsonb)
returns public.runlu_music_jobs language plpgsql security invoker set search_path='' as $$
declare r public.runlu_music_jobs; h text;
begin
 -- Owner is verified through Auth by the server. FK checks existence; this
 -- service-only invoker RPC intentionally has no access to auth.users rows.
 if p_snapshot is null or jsonb_typeof(p_snapshot)<>'object' or octet_length(p_snapshot::text)>65536
 or coalesce(p_snapshot->>'kind','')<>'runlu-music-creation-draft'
 or length(btrim(coalesce(p_snapshot->>'prompt','')))=0 or length(p_snapshot->>'prompt')>2000
 or coalesce(p_snapshot->>'voice','') not in ('female','male','duet','instrumental')
 or coalesce(p_snapshot->>'style','') not in ('nostalgic','folk','piano','cinematic','blues_pop')
 or coalesce(p_snapshot->>'language','') not in ('zh','en','fr','es') then raise exception 'INVALID_JOB_REQUEST'; end if;
 h:=encode(sha256(convert_to(p_snapshot::text,'UTF8')),'hex');
 insert into public.runlu_music_jobs(owner_id,idempotency_key,request_snapshot,request_hash)
 values(p_owner,p_key,p_snapshot,h) on conflict(owner_id,idempotency_key) do nothing;
 select * into strict r from public.runlu_music_jobs where owner_id=p_owner and idempotency_key=p_key;
 if r.request_hash<>h then raise exception 'IDEMPOTENCY_CONFLICT'; end if;
 return r;
end $$;
create function public.runlu_music_job_claim(p_owner uuid,p_id uuid)
returns setof public.runlu_music_jobs language sql security invoker set search_path='' as $$
 update public.runlu_music_jobs set status='running',started_at=now()
 where id=p_id and owner_id=p_owner and status='queued' returning *;
$$;
create function public.runlu_music_job_finish(p_owner uuid,p_id uuid,p_status text,p_error text default null)
returns setof public.runlu_music_jobs language plpgsql security invoker set search_path='' as $$
begin
 if p_status not in ('validated','failed','needs_review') then raise exception 'INVALID_JOB_TRANSITION'; end if;
 return query update public.runlu_music_jobs set status=p_status,error_code=p_error,finished_at=now()
 where id=p_id and owner_id=p_owner and status='running' returning *;
end $$;
revoke all on function public.runlu_music_job_submit(uuid,text,jsonb) from public,anon,authenticated;
revoke all on function public.runlu_music_job_claim(uuid,uuid) from public,anon,authenticated;
revoke all on function public.runlu_music_job_finish(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.runlu_music_job_submit(uuid,text,jsonb) to service_role;
grant execute on function public.runlu_music_job_claim(uuid,uuid) to service_role;
grant execute on function public.runlu_music_job_finish(uuid,uuid,text,text) to service_role;
comment on table public.runlu_music_jobs is 'Private durable free validation jobs. Server-only writes. No music provider or billing; validated is not generated audio.';
