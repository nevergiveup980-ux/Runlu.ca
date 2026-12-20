-- Candidate only. Moderator authentication must be enforced by the server.
begin;
create index rcg_reports_pending_queue on rcg_private.rcg_reports(created_at,id) where resolved_at is null;
create function rcg_private.read_report_queue(p_before_time timestamptz default null,p_before_id uuid default null)
returns table(report_id uuid,message_id uuid,reason text,reported_at timestamptz,body text,deleted boolean)
language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
begin
 if (p_before_time is null)<>(p_before_id is null) then raise exception 'invalid_cursor'; end if;
 return query select r.id,m.id,r.reason,r.created_at,case when m.deleted_at is null then m.body else null end,m.deleted_at is not null
 from rcg_private.rcg_reports r join rcg_private.rcg_messages m on m.id=r.message_id
 where r.resolved_at is null and (p_before_time is null or (r.created_at,r.id)<(p_before_time,p_before_id))
 order by r.created_at desc,r.id desc limit 30;
end;
$$;
revoke all on function rcg_private.read_report_queue(timestamptz,uuid) from public,anon,authenticated,rcg_runtime,rcg_monitor,rcg_pulse_reader;
grant execute on function rcg_private.read_report_queue(timestamptz,uuid) to rcg_moderator;
commit;
