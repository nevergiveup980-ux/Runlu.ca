begin;
insert into rcg_private.rcg_capacity_history(day,measured_at,database_bytes,garden_bytes,messages_total,messages_24h)
select (statement_timestamp() at time zone 'UTC')::date-n,statement_timestamp()-n*interval '1 day',1000000,1000,0,0 from generate_series(0,100) n;
set local role rcg_pulse_reader;
do $$
begin
 if (select count(*) from rcg_private.read_capacity_history(7))<>7 or (select count(*) from rcg_private.read_capacity_history(30))<>30 or (select count(*) from rcg_private.read_capacity_history(90))<>90 then raise exception 'incorrect window'; end if;
 if (select count(*) from rcg_private.rcg_capacity_history)<>90 then raise exception 'row policy bypass'; end if;
 begin perform rcg_private.read_capacity_history(91); raise exception 'invalid period accepted'; exception when raise_exception then if sqlerrm<>'invalid_period' then raise; end if; end;
 if has_table_privilege(current_user,'rcg_private.rcg_capacity_history','INSERT,UPDATE,DELETE') or has_function_privilege(current_user,'rcg_private.capture_capacity_day()','EXECUTE') or has_column_privilege(current_user,'rcg_private.rcg_messages','body','SELECT') or has_function_privilege('anon','rcg_private.read_capacity_history(integer)','EXECUTE') or has_function_privilege('authenticated','rcg_private.read_capacity_history(integer)','EXECUTE') then raise exception 'privilege leak'; end if;
end $$;
rollback;
