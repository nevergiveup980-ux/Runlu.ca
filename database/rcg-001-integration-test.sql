-- Run only in disposable PostgreSQL after all five schema drafts.
begin;
do $$
declare r uuid; r2 uuid; m uuid; h bytea:=decode(repeat('ab',32),'hex'); h2 bytea:=decode(repeat('cd',32),'hex'); k text:=repeat('a',64); rejected boolean;
begin
 insert into rcg_private.rcg_rooms(slug,title) values('integration-test','Test') returning id into r;
 insert into rcg_private.rcg_rooms(slug,title) values('integration-test-2','Test 2') returning id into r2;
 perform rcg_private.issue_identity(h,'Guest',k);
 perform rcg_private.issue_identity(h2,'Other',k);
 perform rcg_private.issue_identity(decode(repeat('ef',32),'hex'),'Third',k);
 rejected:=false;
 begin perform rcg_private.issue_identity(decode(repeat('12',32),'hex'),'Fourth',k);
 exception when raise_exception then if sqlerrm<>'rate_limited' then raise; end if; rejected:=true; end;
 if not rejected then raise exception 'issuance quota failed'; end if;
 m:=rcg_private.publish_message(h,r,'Hello',null);
 if not exists(select 1 from rcg_private.read_history(r) where id=m and body='Hello') then raise exception 'history failed'; end if;
 rejected:=false;
 begin perform rcg_private.publish_message(h2,r2,'Wrong room',m);
 exception when raise_exception then if sqlerrm<>'invalid_reply' then raise; end if; rejected:=true; end;
 if not rejected then raise exception 'cross-room reply accepted'; end if;
 perform rcg_private.publish_message(h2,r,'Reply',m);
 perform rcg_private.set_reaction(h2,m,true);
 perform rcg_private.set_reaction(h2,m,true);
 if (select count(*) from rcg_private.rcg_reactions where message_id=m)<>1 then raise exception 'duplicate reaction'; end if;
 perform rcg_private.report_message(h2,m,'spam');
 perform rcg_private.report_message(h2,m,'spam');
 if (select count(*) from rcg_private.rcg_reports where message_id=m)<>1 then raise exception 'duplicate report'; end if;
 if rcg_private.delete_message(h2,m) then raise exception 'unauthorized deletion'; end if;
 if not rcg_private.delete_message(h,m) then raise exception 'owner deletion failed'; end if;
 if not exists(select 1 from rcg_private.read_history(r) where id=m and deleted and body is null and nickname is null) then raise exception 'deletion redaction failed'; end if;
 if has_schema_privilege('anon','rcg_private','USAGE') or has_schema_privilege('authenticated','rcg_private','USAGE') then raise exception 'private schema exposed'; end if;
end $$;
rollback;
