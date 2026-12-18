-- Candidate only; do not apply to production.
-- abuse key must be a server-derived HMAC, never a raw IP or client-provided key.
begin;
create table rcg_private.rcg_issuance_quota (
 abuse_key text not null check(abuse_key ~ '^[0-9a-f]{64}$'),
 bucket timestamptz not null,
 issued integer not null check(issued between 1 and 3),
 primary key(abuse_key,bucket)
);
alter table rcg_private.rcg_issuance_quota enable row level security;
revoke all on rcg_private.rcg_issuance_quota from public,anon,authenticated;
create function rcg_private.issue_identity(p_hash bytea,p_name text,p_abuse_key text)
returns void language plpgsql security invoker set search_path=pg_catalog,rcg_private as $$
declare v_bucket timestamptz := date_trunc('hour',clock_timestamp()); v_count integer;
begin
 if p_hash is null or octet_length(p_hash)<>32 then raise exception 'invalid_credential'; end if;
 if p_name is null or char_length(btrim(p_name)) not between 1 and 40 then raise exception 'invalid_nickname'; end if;
 if p_abuse_key is null or p_abuse_key !~ '^[0-9a-f]{64}$' then raise exception 'invalid_abuse_key'; end if;
 insert into rcg_private.rcg_issuance_quota as q(abuse_key,bucket,issued)
 values(p_abuse_key,v_bucket,1)
 on conflict(abuse_key,bucket) do update set issued=q.issued+1 where q.issued<3
 returning issued into v_count;
 if not found then raise exception 'rate_limited'; end if;
 insert into rcg_private.rcg_identities(token_hash,nickname) values(p_hash,btrim(p_name));
end $$;
revoke all on function rcg_private.issue_identity(bytea,text,text) from public,anon,authenticated;
-- Runtime HMAC secret, trusted proxy source, global quota, dedicated role,
-- expiry cleanup (quota rows only), error mapping and concurrency tests pending.
commit;
