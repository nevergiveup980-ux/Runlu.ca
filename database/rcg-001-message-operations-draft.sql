-- Candidate only. Requires rcg-001-schema-draft.sql.
-- Execute only in isolated test database after review.
begin;
create index rcg_messages_author_recent on rcg_private.rcg_messages(author_id,created_at desc);
create function rcg_private.publish_message(p_hash bytea,p_room uuid,p_body text,p_reply uuid default null)
returns uuid language plpgsql security invoker set search_path = pg_catalog,rcg_private as $$
declare v_author uuid; v_id uuid; v_closed boolean;
begin
 if p_hash is null or octet_length(p_hash) <> 32 then raise exception 'invalid_credential'; end if;
 if p_body is null or char_length(btrim(p_body)) not between 1 and 1000 then raise exception 'invalid_message'; end if;
 select id into v_author from rcg_private.rcg_identities where token_hash=p_hash and not blocked for update;
 if not found then raise exception 'invalid_credential'; end if;
 select closed into v_closed from rcg_private.rcg_rooms where id=p_room for share;
 if not found or v_closed then raise exception 'room_unavailable'; end if;
 if (select count(*) from rcg_private.rcg_messages where author_id=v_author and created_at > clock_timestamp()-interval '1 minute') >= 5 then raise exception 'rate_limited'; end if;
 if p_reply is not null and not exists(select 1 from rcg_private.rcg_messages where room_id=p_room and id=p_reply and deleted_at is null) then raise exception 'invalid_reply'; end if;
 insert into rcg_private.rcg_messages(room_id,author_id,body,reply_to) values(p_room,v_author,btrim(p_body),p_reply) returning id into v_id;
 return v_id;
end $$;
create function rcg_private.delete_message(p_hash bytea,p_message uuid)
returns boolean language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
begin
 update rcg_private.rcg_messages m set body=null,deleted_at=clock_timestamp()
 where m.id=p_message and m.deleted_at is null and exists(select 1 from rcg_private.rcg_identities i where i.id=m.author_id and i.token_hash=p_hash);
 return found;
end $$;
create function rcg_private.read_history(p_room uuid,p_before_time timestamptz default null,p_before_id uuid default null)
returns table(id uuid,nickname text,body text,reply_to uuid,created_at timestamptz,deleted boolean)
language sql stable security invoker set search_path=pg_catalog,rcg_private as $$
 select m.id,case when m.deleted_at is null then i.nickname else null end,m.body,m.reply_to,m.created_at,m.deleted_at is not null
 from rcg_private.rcg_messages m join rcg_private.rcg_identities i on i.id=m.author_id
 where m.room_id=p_room and ((p_before_time is null and p_before_id is null) or (m.created_at,m.id)<(p_before_time,p_before_id))
 order by m.created_at desc,m.id desc limit 30
$$;
revoke all on function rcg_private.publish_message(bytea,uuid,text,uuid) from public,anon,authenticated;
revoke all on function rcg_private.delete_message(bytea,uuid) from public,anon,authenticated;
revoke all on function rcg_private.read_history(uuid,timestamptz,uuid) from public,anon,authenticated;
-- Dedicated backend role grants, identity issuance abuse controls, moderation and tests pending.
commit;
