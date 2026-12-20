-- Disposable PostgreSQL candidate only; apply after role permissions.
begin;
alter table rcg_private.rcg_identities add column expires_at timestamptz not null default (clock_timestamp()+interval '90 days'), add column revoked_at timestamptz;
create or replace function rcg_private.publish_message(p_hash bytea,p_room uuid,p_body text,p_reply uuid default null)
returns uuid language plpgsql security invoker set search_path = pg_catalog,rcg_private as $$
declare v_author uuid; v_id uuid; v_closed boolean;
begin
 if p_hash is null or octet_length(p_hash) <> 32 then raise exception 'invalid_credential'; end if;
 if p_body is null or char_length(btrim(p_body)) not between 1 and 1000 then raise exception 'invalid_message'; end if;
 select id into v_author from rcg_private.rcg_identities where token_hash=p_hash and not blocked and revoked_at is null and expires_at>clock_timestamp() for update;
 if not found then raise exception 'invalid_credential'; end if;
 select closed into v_closed from rcg_private.rcg_rooms where id=p_room for share;
 if not found or v_closed then raise exception 'room_unavailable'; end if;
 if (select count(*) from rcg_private.rcg_messages where author_id=v_author and created_at > clock_timestamp()-interval '1 minute') >= 5 then raise exception 'rate_limited'; end if;
 if p_reply is not null and not exists(select 1 from rcg_private.rcg_messages where room_id=p_room and id=p_reply and deleted_at is null) then raise exception 'invalid_reply'; end if;
 insert into rcg_private.rcg_messages(room_id,author_id,body,reply_to) values(p_room,v_author,btrim(p_body),p_reply) returning id into v_id;
 return v_id;
end $$;
create or replace function rcg_private.delete_message(p_hash bytea,p_message uuid)
returns boolean language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
declare v_author uuid;
begin
 select id into v_author from rcg_private.rcg_identities where token_hash=p_hash and not blocked and revoked_at is null and expires_at>clock_timestamp() for update;
 if not found then raise exception 'invalid_credential'; end if;
 update rcg_private.rcg_messages m set body=null,deleted_at=clock_timestamp()
 where m.id=p_message and m.deleted_at is null and m.author_id=v_author;
 return found;
end $$;
create or replace function rcg_private.set_reaction(p_hash bytea,p_message uuid,p_active boolean)
returns boolean language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
declare v_identity uuid;
begin
 if p_active is null then raise exception 'invalid_reaction'; end if;
 select id into v_identity from rcg_private.rcg_identities where token_hash=p_hash and not blocked and revoked_at is null and expires_at>clock_timestamp() for update;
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
create or replace function rcg_private.report_message(p_hash bytea,p_message uuid,p_reason text)
returns boolean language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
declare v_identity uuid;
begin
 if p_reason is null or p_reason not in ('spam','harassment','privacy','unsafe','other') then raise exception 'invalid_reason'; end if;
 select id into v_identity from rcg_private.rcg_identities where token_hash=p_hash and not blocked and revoked_at is null and expires_at>clock_timestamp() for update;
 if not found then raise exception 'invalid_credential'; end if;
 perform 1 from rcg_private.rcg_messages where id=p_message and deleted_at is null for share;
 if not found then raise exception 'not_found'; end if;
 if exists(select 1 from rcg_private.rcg_reports where message_id=p_message and reporter_id=v_identity) then return true; end if;
 if (select count(*) from rcg_private.rcg_reports where reporter_id=v_identity and created_at>clock_timestamp()-interval '1 hour')>=10 then raise exception 'rate_limited'; end if;
 insert into rcg_private.rcg_reports(message_id,reporter_id,reason) values(p_message,v_identity,p_reason) on conflict do nothing;
 return true;
end $$;
create function rcg_private.session_status(p_hash bytea) returns text language sql security invoker set search_path=pg_catalog,rcg_private as $$
 select nickname from rcg_private.rcg_identities where token_hash=p_hash and not blocked and revoked_at is null and expires_at>clock_timestamp()
$$;
create function rcg_private.revoke_session(p_hash bytea) returns boolean language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
begin
 update rcg_private.rcg_identities set revoked_at=clock_timestamp() where token_hash=p_hash and revoked_at is null;
 return found;
end $$;
revoke all on function rcg_private.session_status(bytea),rcg_private.revoke_session(bytea) from public,anon,authenticated;
grant execute on function rcg_private.session_status(bytea),rcg_private.revoke_session(bytea) to rcg_runtime;
commit;
