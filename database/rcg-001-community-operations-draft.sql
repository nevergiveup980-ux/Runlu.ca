-- Candidate only; requires prior RCG schema drafts. Do not apply to production.
begin;
create function rcg_private.set_reaction(p_hash bytea,p_message uuid,p_active boolean)
returns boolean language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
declare v_identity uuid;
begin
 if p_active is null then raise exception 'invalid_reaction'; end if;
 select id into v_identity from rcg_private.rcg_identities where token_hash=p_hash and not blocked for update;
 if not found then raise exception 'invalid_credential'; end if;
 perform 1 from rcg_private.rcg_messages where id=p_message and deleted_at is null for share;
 if not found then raise exception 'not_found'; end if;
 if p_active then
 insert into rcg_private.rcg_reactions(message_id,identity_id) values(p_message,v_identity) on conflict do nothing;
 else
 delete from rcg_private.rcg_reactions where message_id=p_message and identity_id=v_identity;
 end if;
 return p_active;
end $$;
create function rcg_private.report_message(p_hash bytea,p_message uuid,p_reason text)
returns boolean language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
declare v_identity uuid;
begin
 if p_reason is null or p_reason not in ('spam','harassment','privacy','unsafe','other') then raise exception 'invalid_reason'; end if;
 select id into v_identity from rcg_private.rcg_identities where token_hash=p_hash and not blocked for update;
 if not found then raise exception 'invalid_credential'; end if;
 perform 1 from rcg_private.rcg_messages where id=p_message and deleted_at is null for share;
 if not found then raise exception 'not_found'; end if;
 if exists(select 1 from rcg_private.rcg_reports where message_id=p_message and reporter_id=v_identity) then return true; end if;
 if (select count(*) from rcg_private.rcg_reports where reporter_id=v_identity and created_at>clock_timestamp()-interval '1 hour')>=10 then raise exception 'rate_limited'; end if;
 insert into rcg_private.rcg_reports(message_id,reporter_id,reason) values(p_message,v_identity,p_reason) on conflict do nothing;
 return true;
end $$;
create index rcg_reports_reporter_recent on rcg_private.rcg_reports(reporter_id,created_at desc);
revoke all on function rcg_private.set_reaction(bytea,uuid,boolean) from public,anon,authenticated;
revoke all on function rcg_private.report_message(bytea,uuid,text) from public,anon,authenticated;
-- Reports do not automatically remove messages. Moderator authorization,
-- audit trail, reaction throttling, API wiring and tests remain pending.
commit;
