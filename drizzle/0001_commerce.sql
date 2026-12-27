ALTER TABLE members ADD COLUMN cart TEXT DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE members ADD COLUMN book TEXT DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN extra TEXT NOT NULL DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE settings (k TEXT PRIMARY KEY, value TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE events (id TEXT PRIMARY KEY, uid TEXT NOT NULL, at INTEGER NOT NULL, kind TEXT NOT NULL, info TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX events_kind ON events(kind,at);
--> statement-breakpoint
CREATE TABLE feedback (uid TEXT, j INTEGER, stars INTEGER, fit TEXT, body TEXT, photo TEXT, approved INTEGER DEFAULT 0, PRIMARY KEY(uid,j));
--> statement-breakpoint
CREATE TABLE watches (uid TEXT, j INTEGER, kind TEXT, size INTEGER, price INTEGER, PRIMARY KEY(uid,j,kind,size));
--> statement-breakpoint
CREATE TABLE deliveries (id TEXT PRIMARY KEY, status TEXT NOT NULL);
