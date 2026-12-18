begin;
insert into rcg_private.rcg_rooms(id,slug,title) values('11111111-1111-4111-8111-111111111111','role-test','Role test');
set local role rcg_runtime;
do $$
declare h bytea:=decode(repeat('ab',32),'hex'); m uuid; r uuid:='11111111-1111-4111-8111-111111111111';
begin
 if has_function_privilege(current_user,'rcg_private.resolve_report(uuid,uuid,text,text)','EXECUTE') then raise exception 'runtime can moderate'; end if;
 if has_table_privilege(current_user,'rcg_private.rcg_moderation_audit','SELECT') then raise exception 'audit exposed'; end if;
 begin
  update rcg_private.rcg_rooms set closed=true where id=r;
  if found then raise exception 'runtime changed room'; end if;
 exception when insufficient_privilege then null;
 end;
 if exists(select 1 from rcg_private.rcg_rooms where id=r and closed) then raise exception 'room unexpectedly closed'; end if;
 perform rcg_private.issue_identity(h,'Role test',repeat('b',64));
 m:=rcg_private.publish_message(h,r,'Role test',null);
 if not exists(select 1 from rcg_private.read_history(r) where id=m) then raise exception 'runtime history failed'; end if;
 perform rcg_private.report_message(h,m,'spam');
end $$;
reset role;
set local role rcg_moderator;
do $$
declare rep uuid;
begin
 if has_function_privilege(current_user,'rcg_private.issue_identity(bytea,text,text)','EXECUTE') then raise exception 'moderator can issue visitor identity'; end if;
 select id into rep from rcg_private.rcg_reports limit 1;
 if not rcg_private.resolve_report('22222222-2222-4222-8222-222222222222',rep,'remove','Integration test') then raise exception 'moderation failed'; end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from rcg_private.rcg_moderation_audit)<>1 then raise exception 'audit missing'; end if;
 if exists(select 1 from rcg_private.rcg_messages where body is not null) then raise exception 'moderation redaction failed'; end if;
end $$;
rollback;
