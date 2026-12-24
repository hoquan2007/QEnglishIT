-- Short speech clips stored back to back in larger R2 objects ("packs"), so thousands
-- of them can be uploaded at once. /media/<path> falls back to this table.
CREATE TABLE media_clips (
  path TEXT PRIMARY KEY,
  pack TEXT NOT NULL,
  start INTEGER NOT NULL,
  bytes INTEGER NOT NULL
) WITHOUT ROWID;
