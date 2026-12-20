-- Candidate only. Provision no login or role membership.
begin;
create role rcg_pulse_reader nologin nobypassrls;
grant usage on schema rcg_private to rcg_pulse_reader;
grant select on rcg_private.rcg_capacity_history to rcg_pulse_reader;
create policy pulse_history_read on rcg_private.rcg_capacity_history for select to rcg_pulse_reader using(day between (statement_timestamp() at time zone 'UTC')::date-89 and (statement_timestamp() at time zone 'UTC')::date);
create function rcg_private.read_capacity_history(p_days integer)
returns table(day date,measured_at timestamptz,database_bytes bigint,garden_bytes bigint,messages_total bigint,messages_24h bigint)
language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
begin
 if p_days is null or p_days not in (7,30,90) then raise exception 'invalid_period'; end if;
 return query select h.day,h.measured_at,h.database_bytes,h.garden_bytes,h.messages_total,h.messages_24h
 from rcg_private.rcg_capacity_history h
 where h.day between (statement_timestamp() at time zone 'UTC')::date-(p_days-1) and (statement_timestamp() at time zone 'UTC')::date
 order by h.day;
end;
$$;
revoke all on function rcg_private.read_capacity_history(integer) from public,anon,authenticated,rcg_runtime,rcg_moderator,rcg_monitor;
grant execute on function rcg_private.read_capacity_history(integer) to rcg_pulse_reader;
commit;
