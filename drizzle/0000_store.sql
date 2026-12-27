CREATE TABLE members (uid TEXT PRIMARY KEY,profile TEXT NOT NULL DEFAULT '{}',likes TEXT NOT NULL DEFAULT '[]');
--> statement-breakpoint
CREATE TABLE stock (sku TEXT PRIMARY KEY,qty INTEGER NOT NULL CHECK(qty>=0));
--> statement-breakpoint
CREATE TABLE orders (id TEXT PRIMARY KEY,uid TEXT NOT NULL,created INTEGER NOT NULL,items TEXT NOT NULL,total INTEGER NOT NULL,address TEXT NOT NULL,stage INTEGER NOT NULL DEFAULT 0,history TEXT NOT NULL,tracking TEXT NOT NULL DEFAULT '');
--> statement-breakpoint
CREATE INDEX my_orders ON orders(uid,created);
