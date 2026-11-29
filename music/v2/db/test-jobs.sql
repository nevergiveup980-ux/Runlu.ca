-- Run with migration inside BEGIN/ROLLBACK. Synthetic accounts/jobs never persist.
create temporary table job_test_ids(owner uuid,other uuid,job uuid);
insert into job_test_ids values(gen_random_uuid(),gen_random_uuid(),null);
grant select,update on job_test_ids to service_role,authenticated,anon;
insert into auth.users(id,email,is_anonymous) select owner,'music-job-test-owner@example.invalid',false from job_test_ids;
insert into auth.users(id,email,is_anonymous) select other,'music-job-test-other@example.invalid',false from job_test_ids;
set local role service_role;
update job_test_ids set job=(public.runlu_music_job_submit(owner,'free_test_key_0001','{"kind":"runlu-music-creation-draft","schema_version":1,"title":"Test","prompt":"Original duet","lyrics":"","voice":"duet","style":"blues_pop","language":"en"}'::jsonb)).id;
do $$ declare r record;j uuid;begin
 select * into r from job_test_ids;
 j:=(public.runlu_music_job_submit(r.owner,'free_test_key_0001','{"kind":"runlu-music-creation-draft","schema_version":1,"title":"Test","prompt":"Original duet","lyrics":"","voice":"duet","style":"blues_pop","language":"en"}'::jsonb)).id;
 if j<>r.job then raise exception 'IDEMPOTENCY_FAILED';end if;
 begin
 perform public.runlu_music_job_submit(r.owner,'free_test_key_0001','{"kind":"runlu-music-creation-draft","prompt":"Changed","voice":"duet","style":"blues_pop","language":"en"}'::jsonb);
 raise exception 'CONFLICT_NOT_REJECTED';
 exception when others then if sqlerrm<>'IDEMPOTENCY_CONFLICT' then raise;end if;end;
 if (select count(*) from public.runlu_music_job_claim(r.other,r.job))<>0 then raise exception 'OTHER_CLAIM';end if;
 if (select count(*) from public.runlu_music_job_claim(r.owner,r.job))<>1 then raise exception 'FIRST_CLAIM';end if;
 if (select count(*) from public.runlu_music_job_claim(r.owner,r.job))<>0 then raise exception 'DOUBLE_CLAIM';end if;
 begin perform public.runlu_music_job_finish(r.owner,r.job,'completed',null);raise exception 'FAKE_AUDIO_ALLOWED';exception when others then if sqlerrm<>'INVALID_JOB_TRANSITION' then raise;end if;end;
 perform public.runlu_music_job_finish(r.owner,r.job,'validated',null);
 if (select status from public.runlu_music_jobs where id=r.job)<>'validated' then raise exception 'FINALIZE_FAILED';end if;
 begin update public.runlu_music_jobs set request_snapshot='{}' where id=r.job;raise exception 'MUTATION_ALLOWED';exception when others then if sqlerrm<>'JOB_IMMUTABLE' then raise;end if;end;
 if (select count(*) from public.runlu_music_job_claim(r.owner,r.job))<>0 then raise exception 'TERMINAL_RETRY';end if;
end $$;
reset role;
select set_config('request.jwt.claims',jsonb_build_object('sub',owner,'role','authenticated','is_anonymous',false)::text,true) from job_test_ids;
set local role authenticated;
do $$begin
 if (select count(*) from public.runlu_music_jobs)<>1 then raise exception 'OWNER_READ_FAILED';end if;
 begin update public.runlu_music_jobs set status='failed';raise exception 'BROWSER_WRITE_ALLOWED';exception when insufficient_privilege then null;end;
 if has_function_privilege('authenticated','public.runlu_music_job_submit(uuid,text,jsonb)','execute') then raise exception 'BROWSER_RPC_ALLOWED';end if;
end $$;
reset role;
select set_config('request.jwt.claims',jsonb_build_object('sub',other,'role','authenticated','is_anonymous',false)::text,true) from job_test_ids;
set local role authenticated;
do $$begin if (select count(*) from public.runlu_music_jobs)<>0 then raise exception 'OTHER_USER_LEAK';end if;end $$;
reset role;
select set_config('request.jwt.claims',jsonb_build_object('sub',owner,'role','authenticated','is_anonymous',true)::text,true) from job_test_ids;
set local role authenticated;
do $$begin if (select count(*) from public.runlu_music_jobs)<>0 then raise exception 'ANONYMOUS_AUTH_LEAK';end if;end $$;
reset role;
set local role anon;
do $$begin begin perform 1 from public.runlu_music_jobs;raise exception 'ANON_READ_ALLOWED';exception when insufficient_privilege then null;end;end $$;
reset role;
select 'PASS: RPC ACL, owner RLS, other/anonymous denied, browser writes denied, idempotency/conflict, claim-once, terminal/no-fake-audio, immutable snapshot' as result;

set local role service_role;
do $$declare r record;i integer;p jsonb;begin
 select * into r from job_test_ids;
 select request_snapshot into p from public.runlu_music_jobs where id=r.job;
 for i in 1..19 loop perform public.runlu_music_job_submit(r.owner,'free_quota_key_'||lpad(i::text,2,'0'),p);end loop;
 begin perform public.runlu_music_job_submit(r.owner,'free_quota_key_20',p);raise exception 'QUOTA_NOT_ENFORCED';exception when others then if sqlerrm<>'FREE_JOB_LIMIT' then raise;end if;end;
 if (public.runlu_music_job_submit(r.owner,'free_test_key_0001',p)).id<>r.job then raise exception 'DUPLICATE_CONSUMED_QUOTA';end if;
end $$;
reset role;
delete from auth.users where id=(select owner from job_test_ids);
do $$begin if exists(select 1 from public.runlu_music_jobs where owner_id=(select owner from job_test_ids)) then raise exception 'ACCOUNT_CLEANUP_FAILED';end if;end $$;
select 'PASS: RPC/RLS/idempotency/claim/immutability plus 20-per-24h quota, duplicate exemption, account cleanup; all synthetic data rolled back' as result;
