-- Candidate only. No public endpoint, scheduler or production deployment.
begin;
create function rcg_private.capacity_snapshot()
returns table(measured_at timestamptz,database_bytes bigint,garden_bytes bigint,messages_total bigint,messages_24h bigint)
language sql security invoker set search_path=pg_catalog,rcg_private as $$
 select statement_timestamp(),pg_database_size(current_database()),
 coalesce((select sum(pg_total_relation_size(c.oid))::bigint from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='rcg_private' and c.relkind='r'),0),
 count(*),count(*) filter(where m.created_at>=statement_timestamp()-interval '24 hours')
 from rcg_private.rcg_messages m;
$$;
revoke all on function rcg_private.capacity_snapshot() from public,anon,authenticated,rcg_runtime,rcg_moderator;
create role rcg_monitor nologin nobypassrls;
grant usage on schema rcg_private to rcg_monitor;
grant select (created_at) on rcg_private.rcg_messages to rcg_monitor;
create policy monitor_message_count on rcg_private.rcg_messages for select to rcg_monitor using(true);
grant execute on function rcg_private.capacity_snapshot() to rcg_monitor;
-- No role membership or login provisioned; no access to message body or identity tables.
commit;
