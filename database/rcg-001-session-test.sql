begin;
set local role rcg_runtime;
do $$
declare h bytea:=decode(repeat('ac',32),'hex'); r uuid:='c1000000-0000-4000-8000-000000000005'; m uuid; state text; op text;
begin
 perform rcg_private.issue_identity(h,'Session test',repeat('c',64));
 if rcg_private.session_status(h) is distinct from 'Session test' then raise exception 'valid session missing'; end if;
 m:=rcg_private.publish_message(h,r,'Persistent history',null);
 perform rcg_private.set_reaction(h,m,true);
 perform rcg_private.report_message(h,m,'spam');
 foreach state in array array['expired','revoked'] loop
  if state='expired' then
   update rcg_private.rcg_identities set expires_at=clock_timestamp()-interval '1 second' where token_hash=h;
  else
   update rcg_private.rcg_identities set expires_at=clock_timestamp()+interval '1 day' where token_hash=h;
   if not rcg_private.revoke_session(h) then raise exception 'revocation failed'; end if;
  end if;
  if rcg_private.session_status(h) is not null then raise exception 'invalid session accepted'; end if;
  foreach op in array array['publish','reply','react','report','delete'] loop
   begin
    case op
     when 'publish' then perform rcg_private.publish_message(h,r,'Denied',null);
     when 'reply' then perform rcg_private.publish_message(h,r,'Denied',m);
     when 'react' then perform rcg_private.set_reaction(h,m,false);
     when 'report' then perform rcg_private.report_message(h,m,'other');
     when 'delete' then perform rcg_private.delete_message(h,m);
    end case;
    raise exception 'unexpected mutation: % %',state,op;
   exception when raise_exception then
    if sqlerrm<>'invalid_credential' then raise; end if;
   end;
  end loop;
  if not exists(select 1 from rcg_private.read_history(r) where id=m and body='Persistent history' and not deleted) then raise exception 'history lost'; end if;
 end loop;
end $$;
reset role;
do $$ begin
 if has_function_privilege('anon','rcg_private.session_status(bytea)','EXECUTE') or has_function_privilege('authenticated','rcg_private.revoke_session(bytea)','EXECUTE') then raise exception 'public session access'; end if;
end $$;
rollback;
