-- Candidate for disposable PostgreSQL testing only.
begin;
insert into rcg_private.rcg_rooms(id,slug,title) values
 ('c1000000-0000-4000-8000-000000000005','general','General conversation'),
 ('c1000000-0000-4000-8000-000000000006','life','Life & reflection'),
 ('c1000000-0000-4000-8000-000000000007','creativity','Books & creativity'),
 ('c1000000-0000-4000-8000-000000000008','wellness','Wellness')
on conflict (id) do nothing;
do $$
begin
 if (select count(*) from rcg_private.rcg_rooms where (id,slug) in (
 ('c1000000-0000-4000-8000-000000000005'::uuid,'general'),
 ('c1000000-0000-4000-8000-000000000006'::uuid,'life'),
 ('c1000000-0000-4000-8000-000000000007'::uuid,'creativity'),
 ('c1000000-0000-4000-8000-000000000008'::uuid,'wellness'))) <> 4 then
 raise exception 'room_registry_mismatch';
 end if;
end $$;
commit;
