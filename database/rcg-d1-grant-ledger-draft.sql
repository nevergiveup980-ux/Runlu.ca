-- ISOLATED CANDIDATE ONLY. Never apply to a hosted database without separate owner approval.
-- Existing seven business tables remain unchanged. No grants are seeded by this schema.
CREATE TABLE IF NOT EXISTS rcg_write_grants (
 seq INTEGER PRIMARY KEY CHECK(seq>0),
 grant_id TEXT NOT NULL UNIQUE CHECK(length(grant_id)=32 AND grant_id NOT GLOB '*[^0-9a-f]*'),
 release_id TEXT NOT NULL CHECK(length(release_id)=64 AND release_id NOT GLOB '*[^0-9a-f]*'),
 from_ms INTEGER NOT NULL CHECK(from_ms>=0),
 until_ms INTEGER NOT NULL CHECK(until_ms-from_ms>60000 AND until_ms-from_ms<=1800000),
 closed_ms INTEGER CHECK(closed_ms IS NULL OR closed_ms>=0)
) STRICT;
-- rcg-ledger-statement
CREATE TRIGGER IF NOT EXISTS rcg_grant_append BEFORE INSERT ON rcg_write_grants
WHEN NEW.closed_ms IS NOT NULL
 OR NEW.seq<=COALESCE((SELECT MAX(seq) FROM rcg_write_grants),0)
 OR NEW.from_ms<COALESCE((SELECT MAX(until_ms) FROM rcg_write_grants),0)
 OR EXISTS(SELECT 1 FROM rcg_write_grants WHERE grant_id=NEW.grant_id)
BEGIN SELECT RAISE(ABORT,'grant history immutable or overlapping'); END;
-- rcg-ledger-statement
CREATE TRIGGER IF NOT EXISTS rcg_grant_close_only BEFORE UPDATE ON rcg_write_grants
WHEN OLD.closed_ms IS NOT NULL OR NEW.closed_ms IS NULL
 OR NEW.seq IS NOT OLD.seq OR NEW.grant_id IS NOT OLD.grant_id
 OR NEW.release_id IS NOT OLD.release_id
 OR NEW.from_ms IS NOT OLD.from_ms OR NEW.until_ms IS NOT OLD.until_ms
BEGIN SELECT RAISE(ABORT,'grant only closes once'); END;
-- rcg-ledger-statement
CREATE TRIGGER IF NOT EXISTS rcg_grant_no_delete BEFORE DELETE ON rcg_write_grants
BEGIN SELECT RAISE(ABORT,'grant history immutable'); END;
