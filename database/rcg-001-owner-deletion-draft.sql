-- Candidate only; apply after session lifecycle. Gateway and UI must be updated before deployment.
begin;
create or replace function rcg_private.delete_message(p_hash bytea,p_message uuid)
returns boolean language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
declare v_author uuid;
begin
 select id into v_author from rcg_private.rcg_identities where token_hash=p_hash and revoked_at is null and expires_at>clock_timestamp() for update;
 if not found then raise exception 'invalid_credential'; end if;
 update rcg_private.rcg_messages m set body=null,deleted_at=clock_timestamp()
 where m.id=p_message and m.deleted_at is null and m.author_id=v_author;
 return found;
end $$;
create function rcg_private.owner_session_status(p_hash bytea)
returns table(nickname text, blocked boolean) language sql security invoker set search_path=pg_catalog,rcg_private as $$
 select i.nickname,i.blocked from rcg_private.rcg_identities i where i.token_hash=p_hash and i.revoked_at is null and i.expires_at>clock_timestamp()
$$;
revoke all on function rcg_private.owner_session_status(bytea) from public,anon,authenticated;
grant execute on function rcg_private.owner_session_status(bytea) to rcg_runtime;
commit;
