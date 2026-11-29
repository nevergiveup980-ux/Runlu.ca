-- Only new music jobs: remove private tasks when an account is deleted.
alter table public.runlu_music_jobs drop constraint runlu_music_jobs_owner_id_fkey;
alter table public.runlu_music_jobs add constraint runlu_music_jobs_owner_id_fkey foreign key(owner_id) references auth.users(id) on delete cascade;
create or replace function public.runlu_music_job_submit(p_owner uuid,p_key text,p_snapshot jsonb)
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
 -- Serialize only submissions for this owner; duplicate keys do not use quota.
 perform pg_advisory_xact_lock(hashtextextended(p_owner::text,0));
 select * into r from public.runlu_music_jobs where owner_id=p_owner and idempotency_key=p_key;
 if found then
  if r.request_hash<>h then raise exception 'IDEMPOTENCY_CONFLICT';end if;
  return r;
 end if;
 if (select count(*) from public.runlu_music_jobs where owner_id=p_owner and created_at>now()-interval '24 hours')>=20 then raise exception 'FREE_JOB_LIMIT';end if;

 insert into public.runlu_music_jobs(owner_id,idempotency_key,request_snapshot,request_hash)
 values(p_owner,p_key,p_snapshot,h) on conflict(owner_id,idempotency_key) do nothing;
 select * into strict r from public.runlu_music_jobs where owner_id=p_owner and idempotency_key=p_key;
 if r.request_hash<>h then raise exception 'IDEMPOTENCY_CONFLICT'; end if;
 return r;
end $$;
