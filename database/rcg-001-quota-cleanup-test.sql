begin;
truncate rcg_private.rcg_issuance_quota;
insert into rcg_private.rcg_issuance_quota(abuse_key,bucket,issued)
select lpad(to_hex(i),64,'0'),clock_timestamp()-interval '72 hours',1 from generate_series(1,1001) i;
insert into rcg_private.rcg_issuance_quota values(repeat('f',64),clock_timestamp()-interval '1 hour',3);
set local role rcg_quota_maintenance;
do $test$
begin
 if rcg_private.cleanup_issuance_quota()<>1000 then raise exception 'batch limit failed'; end if;
 if rcg_private.cleanup_issuance_quota()<>1 then raise exception 'remaining quota failed'; end if;
 if rcg_private.cleanup_issuance_quota()<>0 then raise exception 'idempotency failed'; end if;
 if has_table_privilege(current_user,'rcg_private.rcg_messages','DELETE') or has_table_privilege(current_user,'rcg_private.rcg_messages','SELECT') then raise exception 'message isolation failed'; end if;
 if has_column_privilege(current_user,'rcg_private.rcg_issuance_quota','abuse_key','SELECT') then raise exception 'key isolation failed'; end if;
 if has_table_privilege(current_user,'rcg_private.rcg_issuance_quota','DELETE') or has_column_privilege(current_user,'rcg_private.rcg_issuance_quota','bucket','SELECT') then raise exception 'maintenance direct access'; end if;
 if pg_has_role(current_user,'rcg_quota_executor','MEMBER') then raise exception 'executor membership'; end if;
end $test$;
reset role;
do $test$
begin
 if exists(select 1 from pg_roles where rolname='rcg_quota_executor' and (rolcanlogin or rolbypassrls or rolsuper)) then raise exception 'unsafe executor role'; end if;
 if has_table_privilege('rcg_quota_executor','rcg_private.rcg_messages','SELECT') or has_table_privilege('rcg_quota_executor','rcg_private.rcg_messages','DELETE') or has_schema_privilege('rcg_quota_executor','rcg_private','CREATE') then raise exception 'executor privilege escalation'; end if;
 if (select count(*) from rcg_private.rcg_issuance_quota)<>1 then raise exception 'active quota lost'; end if;
 if not exists(select 1 from rcg_private.rcg_issuance_quota where abuse_key=repeat('f',64) and issued=3) then raise exception 'active quota changed'; end if;
 if has_function_privilege('rcg_runtime','rcg_private.cleanup_issuance_quota()','EXECUTE') or has_function_privilege('anon','rcg_private.cleanup_issuance_quota()','EXECUTE') then raise exception 'unauthorized cleanup'; end if;
end $test$;
rollback;
