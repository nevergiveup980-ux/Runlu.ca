begin;
set local role rcg_runtime;
do $$
declare a bytea:=decode(repeat('da',32),'hex'); b bytea:=decode(repeat('db',32),'hex'); room uuid:='c1000000-0000-4000-8000-000000000005'; m uuid; n uuid;
begin
 perform rcg_private.issue_identity(a,'Owner',repeat('d',64));
 perform rcg_private.issue_identity(b,'Other',repeat('f',64));
 m:=rcg_private.publish_message(a,room,'Owner fixture',null);
 n:=rcg_private.publish_message(b,room,'Other fixture',m);
 update rcg_private.rcg_identities set blocked=true where token_hash=a;
 if not exists(select 1 from rcg_private.owner_session_status(a) where blocked) then raise exception 'restricted session lost'; end if;
 if not exists(select 1 from rcg_private.message_state(a,array[m,n]) where message_id=m and owned) then raise exception 'ownership lost'; end if;
 if rcg_private.delete_message(a,n) then raise exception 'cross owner deletion'; end if;
 begin perform rcg_private.publish_message(a,room,'Forbidden',null); raise exception 'unexpected publish'; exception when others then if sqlerrm<>'invalid_credential' then raise; end if; end;
 begin perform rcg_private.set_reaction(a,n,true); raise exception 'unexpected reaction'; exception when others then if sqlerrm<>'invalid_credential' then raise; end if; end;
 begin perform rcg_private.report_message(a,n,'spam'); raise exception 'unexpected report'; exception when others then if sqlerrm<>'invalid_credential' then raise; end if; end;
 if not rcg_private.delete_message(a,m) then raise exception 'owner deletion failed'; end if;
 if not exists(select 1 from rcg_private.read_history(room,null,null) where id=m and deleted and body is null and nickname is null) then raise exception 'redaction failed'; end if;
 if not exists(select 1 from rcg_private.read_history(room,null,null) where id=n and reply_to=m) then raise exception 'reply lost'; end if;
 perform rcg_private.revoke_session(a);
 if exists(select 1 from rcg_private.owner_session_status(a)) then raise exception 'revoked session accepted'; end if;
 begin perform rcg_private.delete_message(a,n); raise exception 'unexpected revoked deletion'; exception when others then if sqlerrm<>'invalid_credential' then raise; end if; end;
end $$;
rollback;
