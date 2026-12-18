-- Candidate only. Apply in disposable CI first.
begin;
create role rcg_runtime nologin nobypassrls;
create role rcg_moderator nologin nobypassrls;
grant usage on schema rcg_private to rcg_runtime,rcg_moderator;
grant select on rcg_private.rcg_rooms to rcg_runtime;
-- PostgreSQL row locks require UPDATE privilege on at least one column.
-- UPDATE policy below allows locking but rejects changed rows.
grant update (closed) on rcg_private.rcg_rooms to rcg_runtime;
-- FOR SHARE requires UPDATE privilege on at least one column. No UPDATE RLS policy is granted.
grant update (closed) on rcg_private.rcg_rooms to rcg_runtime;
grant select,insert,update on rcg_private.rcg_identities,rcg_private.rcg_messages,rcg_private.rcg_issuance_quota to rcg_runtime;
grant select,insert,delete on rcg_private.rcg_reactions to rcg_runtime;
grant select,insert on rcg_private.rcg_reports to rcg_runtime;
-- Trusted server roles only; never assign to browser roles.
create policy runtime_rooms on rcg_private.rcg_rooms for select to rcg_runtime using(true);
-- Permit row visibility for locking, but reject any actual updated row.
create policy runtime_room_lock on rcg_private.rcg_rooms for update to rcg_runtime using(true) with check(false);
create policy runtime_identities on rcg_private.rcg_identities to rcg_runtime using(true) with check(true);
create policy runtime_messages on rcg_private.rcg_messages to rcg_runtime using(true) with check(true);
create policy runtime_quota on rcg_private.rcg_issuance_quota to rcg_runtime using(true) with check(true);
create policy runtime_reactions on rcg_private.rcg_reactions to rcg_runtime using(true) with check(true);
create policy runtime_reports on rcg_private.rcg_reports to rcg_runtime using(true) with check(true);
grant execute on function rcg_private.issue_identity(bytea,text,text),rcg_private.publish_message(bytea,uuid,text,uuid),rcg_private.delete_message(bytea,uuid),rcg_private.read_history(uuid,timestamptz,uuid),rcg_private.set_reaction(bytea,uuid,boolean),rcg_private.report_message(bytea,uuid,text) to rcg_runtime;
grant select,update on rcg_private.rcg_reports,rcg_private.rcg_messages to rcg_moderator;
grant insert on rcg_private.rcg_moderation_audit to rcg_moderator;
create policy moderator_reports on rcg_private.rcg_reports to rcg_moderator using(true) with check(true);
create policy moderator_messages on rcg_private.rcg_messages to rcg_moderator using(true) with check(true);
create policy moderator_audit on rcg_private.rcg_moderation_audit for insert to rcg_moderator with check(true);
grant execute on function rcg_private.resolve_report(uuid,uuid,text,text) to rcg_moderator;
-- Review row locking privileges, narrow column grants and test SET ROLE before deployment.
-- No login credentials or role memberships provisioned.
commit;
