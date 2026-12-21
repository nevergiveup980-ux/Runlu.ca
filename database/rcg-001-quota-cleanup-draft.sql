-- Candidate only. No scheduler or production activation.
begin;
create role rcg_quota_maintenance nologin nobypassrls;
grant usage on schema rcg_private to rcg_quota_maintenance;
create role rcg_quota_executor nologin nobypassrls;
grant usage,create on schema rcg_private to rcg_quota_executor;
grant select,delete on rcg_private.rcg_issuance_quota to rcg_quota_executor;
create index rcg_issuance_quota_bucket_idx on rcg_private.rcg_issuance_quota(bucket);
create policy quota_maintenance_select on rcg_private.rcg_issuance_quota for select to rcg_quota_executor
 using(bucket < clock_timestamp()-interval '48 hours');
create policy quota_maintenance_delete on rcg_private.rcg_issuance_quota for delete to rcg_quota_executor
 using(bucket < clock_timestamp()-interval '48 hours');
create function rcg_private.cleanup_issuance_quota()
returns integer language plpgsql security definer set search_path=pg_catalog,rcg_private as $cleanup$
declare n integer;
begin
 -- Reserved Garden maintenance advisory lock; released at transaction end.
 if not pg_try_advisory_xact_lock(724001,12) then return -1; end if;
 delete from rcg_private.rcg_issuance_quota
 where ctid in (
  select ctid from rcg_private.rcg_issuance_quota
  where bucket < clock_timestamp()-interval '48 hours'
  order by bucket limit 1000
 );
 get diagnostics n = row_count;
 return n;
end $cleanup$;
revoke all on function rcg_private.cleanup_issuance_quota() from public,anon,authenticated,rcg_runtime,rcg_moderator;
alter function rcg_private.cleanup_issuance_quota() owner to rcg_quota_executor;
revoke create on schema rcg_private from rcg_quota_executor;
grant execute on function rcg_private.cleanup_issuance_quota() to rcg_quota_maintenance;
commit;
