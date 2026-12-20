begin;
set local role rcg_runtime;
do $$
declare a bytea:=decode(repeat('ab',32),'hex'); b bytea:=decode(repeat('cd',32),'hex'); r uuid:='c1000000-0000-4000-8000-000000000005'; m uuid;
begin
 perform rcg_private.issue_identity(a,'Same name',repeat('a',64));
 perform rcg_private.issue_identity(b,'Same name',repeat('b',64));
 m:=rcg_private.publish_message(a,r,'Private state test',null);
 perform rcg_private.set_reaction(b,m,true);
 if not exists(select 1 from rcg_private.message_state(a,array[m]) where message_id=m and owned and not reacted) then raise exception 'owner state incorrect'; end if;
 if not exists(select 1 from rcg_private.message_state(b,array[m]) where message_id=m and not owned and reacted) then raise exception 'visitor state incorrect'; end if;
 begin
  perform rcg_private.message_state(a,array_fill(m,array[31]));
  raise exception 'oversize accepted';
 exception when raise_exception then if sqlerrm<>'invalid_request' then raise; end if; end;
 perform rcg_private.revoke_session(b);
 begin
  perform rcg_private.message_state(b,array[m]);
  raise exception 'revoked session accepted';
 exception when raise_exception then if sqlerrm<>'invalid_credential' then raise; end if; end;
 perform rcg_private.delete_message(a,m);
 if exists(select 1 from rcg_private.message_state(a,array[m])) then raise exception 'deleted state exposed'; end if;
end $$;
reset role;
do $$ begin
 if has_function_privilege('anon','rcg_private.message_state(bytea,uuid[])','EXECUTE') or has_function_privilege('authenticated','rcg_private.message_state(bytea,uuid[])','EXECUTE') then raise exception 'public access'; end if;
end $$;
rollback;
