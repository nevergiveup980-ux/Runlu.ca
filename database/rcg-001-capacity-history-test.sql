begin;
set local role rcg_monitor;
do $$
declare s record;
begin
 if not rcg_private.capture_capacity_day() then raise exception 'first capture failed'; end if;
 if rcg_private.capture_capacity_day() then raise exception 'duplicate capture'; end if;
 select * into strict s from rcg_private.rcg_capacity_history;
 if s.day<>(s.measured_at at time zone 'UTC')::date or s.database_bytes<=0 or s.garden_bytes<=0 or s.messages_total<>0 then raise exception 'invalid snapshot'; end if;
 if has_table_privilege(current_user,'rcg_private.rcg_capacity_history','UPDATE') or has_table_privilege(current_user,'rcg_private.rcg_capacity_history','DELETE') then raise exception 'history mutable'; end if;
 if has_function_privilege('anon','rcg_private.capture_capacity_day()','EXECUTE') or has_function_privilege('authenticated','rcg_private.capture_capacity_day()','EXECUTE') or has_table_privilege('rcg_runtime','rcg_private.rcg_capacity_history','SELECT') then raise exception 'history exposed'; end if;
end $$;
rollback;
