begin;
insert into rcg_private.rcg_rooms(id,slug,title) values('11111111-1111-4111-8111-111111111111','block-test','Block test');
set local role rcg_runtime;
do $$
declare a bytea:=decode(repeat('ab',32),'hex'); b bytea:=decode(repeat('ac',32),'hex'); m uuid;
begin
 perform rcg_private.issue_identity(a,'Same name',repeat('b',64));
 perform rcg_private.issue_identity(b,'Same name',repeat('c',64));
 m:=rcg_private.publish_message(a,'11111111-1111-4111-8111-111111111111','Reported text',null);
 perform rcg_private.report_message(b,m,'spam');
 if has_function_privilege(current_user,'rcg_private.set_identity_block(uuid,uuid,boolean,text)','EXECUTE') then raise exception 'visitor can block'; end if;
end $$;
reset role;
set local role rcg_moderator;
do $$
declare m uuid; actor uuid:='22222222-2222-4222-8222-222222222222';
begin
 select message_id into strict m from rcg_private.read_report_queue();
 if has_column_privilege(current_user,'rcg_private.rcg_identities','blocked','UPDATE') or has_column_privilege(current_user,'rcg_private.rcg_identities','token_hash','SELECT') then raise exception 'moderator privilege leak'; end if;
 if not rcg_private.set_identity_block(actor,m,true,'Test block') then raise exception 'block failed'; end if;
 if rcg_private.set_identity_block(actor,m,true,'Duplicate') then raise exception 'duplicate block'; end if;
end $$;
reset role;
set local role rcg_runtime;
do $$
declare a bytea:=decode(repeat('ab',32),'hex'); b bytea:=decode(repeat('ac',32),'hex');
begin
 if rcg_private.session_status(a) is not null or rcg_private.session_status(b) is null then raise exception 'same-name isolation failed'; end if;
end $$;
reset role;
set local role rcg_moderator;
do $$
declare m uuid;
begin
 select message_id into strict m from rcg_private.read_report_queue();
 if not rcg_private.set_identity_block('22222222-2222-4222-8222-222222222222',m,false,'Test unblock') then raise exception 'unblock failed'; end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from rcg_private.rcg_block_audit)<>2 or exists(select 1 from rcg_private.rcg_identities where blocked) then raise exception 'audit or unblock failed'; end if;
end $$;
rollback;
