-- Candidate only; no scheduler or production changes.
begin;
create table rcg_private.rcg_capacity_history (
 day date primary key,
 measured_at timestamptz not null,
 database_bytes bigint not null check(database_bytes>0),
 garden_bytes bigint not null check(garden_bytes>=0 and garden_bytes<=database_bytes),
 messages_total bigint not null check(messages_total>=0),
 messages_24h bigint not null check(messages_24h>=0 and messages_24h<=messages_total)
);
alter table rcg_private.rcg_capacity_history enable row level security;
revoke all on rcg_private.rcg_capacity_history from public,anon,authenticated,rcg_runtime,rcg_moderator;
grant select,insert on rcg_private.rcg_capacity_history to rcg_monitor;
create policy monitor_history_read on rcg_private.rcg_capacity_history for select to rcg_monitor using(true);
create policy monitor_history_insert on rcg_private.rcg_capacity_history for insert to rcg_monitor with check(day=(measured_at at time zone 'UTC')::date);
create function rcg_private.capture_capacity_day() returns boolean
language sql security invoker set search_path=pg_catalog,rcg_private as $$
 with inserted as (
 insert into rcg_private.rcg_capacity_history(day,measured_at,database_bytes,garden_bytes,messages_total,messages_24h)
 select (measured_at at time zone 'UTC')::date,measured_at,database_bytes,garden_bytes,messages_total,messages_24h
 from rcg_private.capacity_snapshot()
 on conflict(day) do nothing returning day
 ) select exists(select 1 from inserted);
$$;
revoke all on function rcg_private.capture_capacity_day() from public,anon,authenticated,rcg_runtime,rcg_moderator;
grant execute on function rcg_private.capture_capacity_day() to rcg_monitor;
commit;
