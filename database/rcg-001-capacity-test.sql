begin;
set local role rcg_monitor;
do $$
declare s record;
begin
 select * into s from rcg_private.capacity_snapshot();
 if s.database_bytes <= 0 or s.garden_bytes <= 0 or s.garden_bytes > s.database_bytes or s.messages_total <> 0 or s.messages_24h <> 0 then raise exception 'invalid empty snapshot'; end if;
 if has_column_privilege(current_user,'rcg_private.rcg_messages','body','SELECT') or has_table_privilege(current_user,'rcg_private.rcg_identities','SELECT') then raise exception 'private data exposed'; end if;
 if has_function_privilege('anon','rcg_private.capacity_snapshot()','EXECUTE') or has_function_privilege('authenticated','rcg_private.capacity_snapshot()','EXECUTE') or has_function_privilege('rcg_runtime','rcg_private.capacity_snapshot()','EXECUTE') then raise exception 'monitor exposed'; end if;
end $$;
rollback;
