-- Candidate only; apply after session lifecycle in disposable tests.
begin;
create function rcg_private.message_state(p_hash bytea,p_ids uuid[])
returns table(message_id uuid,owned boolean,reacted boolean)
language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
declare v_identity uuid;
begin
 if p_ids is null or cardinality(p_ids)>30 then raise exception 'invalid_request'; end if;
 select i.id into v_identity from rcg_private.rcg_identities i
 where i.token_hash=p_hash and not i.blocked and i.revoked_at is null and i.expires_at>clock_timestamp();
 if v_identity is null then raise exception 'invalid_credential'; end if;
 return query select m.id,m.author_id=v_identity,
 exists(select 1 from rcg_private.rcg_reactions r where r.message_id=m.id and r.identity_id=v_identity)
 from rcg_private.rcg_messages m where m.id=any(p_ids) and m.deleted_at is null;
end;
$$;
revoke all on function rcg_private.message_state(bytea,uuid[]) from public,anon,authenticated;
grant execute on function rcg_private.message_state(bytea,uuid[]) to rcg_runtime;
commit;
