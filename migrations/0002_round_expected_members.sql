-- A round's expected contributor count is snapshotted when it is created,
-- so adding a member later cannot reopen settled rounds.
ALTER TABLE rounds ADD COLUMN expected_members INTEGER NOT NULL DEFAULT 0;
UPDATE rounds SET expected_members = (SELECT COUNT(*) FROM members WHERE members.circle_id = rounds.circle_id);
