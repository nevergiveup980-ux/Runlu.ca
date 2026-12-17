-- RCG-001B candidate only. Do not apply to production.
-- Dedicated backend role and grants must be reviewed separately.
begin;
create schema rcg_private;
revoke all on schema rcg_private from public, anon, authenticated;
create table rcg_private.rcg_rooms (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check (char_length(slug) between 1 and 80),
 title text not null check (char_length(title) between 1 and 200),
 created_at timestamptz not null default now(),
 closed boolean not null default false
);
create table rcg_private.rcg_identities (
 id uuid primary key default gen_random_uuid(),
 token_hash bytea not null unique check (octet_length(token_hash)=32),
 nickname text not null check (char_length(nickname) between 1 and 40),
 created_at timestamptz not null default now(),
 blocked boolean not null default false
);
create table rcg_private.rcg_messages (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references rcg_private.rcg_rooms(id),
 author_id uuid not null references rcg_private.rcg_identities(id),
 reply_to uuid,
 body text,
 created_at timestamptz not null default now(),
 deleted_at timestamptz,
 unique(room_id,id),
 foreign key(room_id,reply_to) references rcg_private.rcg_messages(room_id,id),
 check ((deleted_at is null and body is not null and char_length(btrim(body)) between 1 and 1000) or (deleted_at is not null and body is null))
);
create index rcg_messages_history on rcg_private.rcg_messages(room_id,created_at desc,id desc);
create table rcg_private.rcg_reactions (
 message_id uuid references rcg_private.rcg_messages(id) on delete cascade,
 identity_id uuid references rcg_private.rcg_identities(id),
 created_at timestamptz not null default now(),
 primary key(message_id,identity_id)
);
create table rcg_private.rcg_reports (
 id uuid primary key default gen_random_uuid(),
 message_id uuid not null references rcg_private.rcg_messages(id),
 reporter_id uuid not null references rcg_private.rcg_identities(id),
 reason text not null check(char_length(btrim(reason)) between 1 and 500),
 created_at timestamptz not null default now(),
 resolved_at timestamptz,
 unique(message_id,reporter_id)
);
alter table rcg_private.rcg_rooms enable row level security;
alter table rcg_private.rcg_identities enable row level security;
alter table rcg_private.rcg_messages enable row level security;
alter table rcg_private.rcg_reactions enable row level security;
alter table rcg_private.rcg_reports enable row level security;
revoke all on all tables in schema rcg_private from public, anon, authenticated;
-- Deny by default. No browser-facing grants or policies in this draft.
commit;
