CREATE TABLE tickets (id TEXT PRIMARY KEY,uid TEXT NOT NULL,created INTEGER NOT NULL,topic TEXT NOT NULL,body TEXT NOT NULL,reply TEXT DEFAULT '',answered INTEGER);
--> statement-breakpoint
CREATE INDEX tickets_owner ON tickets(uid,created);
--> statement-breakpoint
CREATE TABLE devices (endpoint TEXT PRIMARY KEY,uid TEXT NOT NULL,created INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX devices_owner ON devices(uid);
--> statement-breakpoint
CREATE TABLE jobs (id TEXT PRIMARY KEY,state TEXT NOT NULL,updated INTEGER NOT NULL,result TEXT);
--> statement-breakpoint
ALTER TABLE watches ADD COLUMN sent INTEGER DEFAULT 0;
