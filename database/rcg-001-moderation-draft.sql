-- Candidate only. Do not apply to production.
-- Moderator authentication and dedicated database role must be configured separately.
begin;
create table rcg_private.rcg_moderation_audit (
 id uuid primary key default gen_random_uuid(),
 moderator_id uuid not null,
 report_id uuid not null references rcg_private.rcg_reports(id),
 action text not null check(action in ('dismiss','remove')),
 reason text not null check(char_length(btrim(reason)) between 1 and 500),
 created_at timestamptz not null default now()
);
alter table rcg_private.rcg_moderation_audit enable row level security;
revoke all on rcg_private.rcg_moderation_audit from public,anon,authenticated;
create function rcg_private.resolve_report(p_moderator uuid,p_report uuid,p_action text,p_reason text)
returns boolean language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
declare v_message uuid;
begin
 if p_moderator is null or p_action is null or p_action not in ('dismiss','remove') or p_reason is null or char_length(btrim(p_reason)) not between 1 and 500 then raise exception 'invalid_resolution'; end if;
 select message_id into v_message from rcg_private.rcg_reports where id=p_report and resolved_at is null for update;
 if not found then return false; end if;
 if p_action='remove' then
 update rcg_private.rcg_messages set body=null,deleted_at=clock_timestamp() where id=v_message and deleted_at is null;
 end if;
 update rcg_private.rcg_reports set resolved_at=clock_timestamp() where id=p_report;
 insert into rcg_private.rcg_moderation_audit(moderator_id,report_id,action,reason) values(p_moderator,p_report,p_action,btrim(p_reason));
 return true;
end $$;
revoke all on function rcg_private.resolve_report(uuid,uuid,text,text) from public,anon,authenticated;
-- Never grant this function to the visitor-facing runtime role.
-- Moderator ID must come from verified server identity, not request input.
-- Dedicated moderator grants, queue API, retention, archive deletion and tests pending.
commit;
