-- Candidate only; moderator ID must originate from verified server authentication.
begin;
create table rcg_private.rcg_block_audit (
 id uuid primary key default gen_random_uuid(),
 moderator_id uuid not null,
 identity_id uuid not null references rcg_private.rcg_identities(id),
 message_id uuid not null references rcg_private.rcg_messages(id),
 blocked boolean not null,
 reason text not null check(char_length(btrim(reason)) between 1 and 500),
 created_at timestamptz not null default clock_timestamp()
);
alter table rcg_private.rcg_block_audit enable row level security;
revoke all on rcg_private.rcg_block_audit from public,anon,authenticated,rcg_runtime,rcg_monitor,rcg_pulse_reader;
create role rcg_block_executor nologin nobypassrls;
grant usage,create on schema rcg_private to rcg_block_executor;
grant select(id,author_id) on rcg_private.rcg_messages to rcg_block_executor;
grant select(message_id) on rcg_private.rcg_reports to rcg_block_executor;
create policy block_executor_messages on rcg_private.rcg_messages for select to rcg_block_executor using(true);
create policy block_executor_reports on rcg_private.rcg_reports for select to rcg_block_executor using(true);
grant insert on rcg_private.rcg_block_audit to rcg_block_executor;
create policy moderator_block_audit_insert on rcg_private.rcg_block_audit for insert to rcg_block_executor with check(true);
grant select(id,blocked),update(blocked) on rcg_private.rcg_identities to rcg_block_executor;
create policy moderator_identity_read on rcg_private.rcg_identities for select to rcg_block_executor using(true);
create policy moderator_identity_block on rcg_private.rcg_identities for update to rcg_block_executor using(true) with check(true);
create function rcg_private.set_identity_block(p_moderator uuid,p_message uuid,p_blocked boolean,p_reason text)
returns boolean language plpgsql security definer set search_path=pg_catalog,rcg_private as $$
declare v_identity uuid;
begin
 if p_moderator is null or p_message is null or p_blocked is null or p_reason is null or char_length(btrim(p_reason)) not between 1 and 500 then raise exception 'invalid_block_request'; end if;
 select m.author_id into v_identity from rcg_private.rcg_messages m where m.id=p_message and exists(select 1 from rcg_private.rcg_reports r where r.message_id=m.id);
 if not found then return false; end if;
 update rcg_private.rcg_identities set blocked=p_blocked where id=v_identity and blocked is distinct from p_blocked;
 if not found then return false; end if;
 insert into rcg_private.rcg_block_audit(moderator_id,identity_id,message_id,blocked,reason) values(p_moderator,v_identity,p_message,p_blocked,btrim(p_reason));
 return true;
end $$;
revoke all on function rcg_private.set_identity_block(uuid,uuid,boolean,text) from public,anon,authenticated,rcg_runtime,rcg_monitor,rcg_pulse_reader;
alter function rcg_private.set_identity_block(uuid,uuid,boolean,text) owner to rcg_block_executor;
revoke create on schema rcg_private from rcg_block_executor;
grant execute on function rcg_private.set_identity_block(uuid,uuid,boolean,text) to rcg_moderator;
commit;
