import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const dataDir = () => resolve(process.env.DATA_DIR || 'data');

/** Runs new files from migrations/ in name order. Never edit one that has shipped: add another. */
export function migrate(db: DatabaseSync, dir = resolve('migrations')) {
	db.exec('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY, ran_at TEXT NOT NULL) STRICT');
	const done = new Set(db.prepare('SELECT name FROM migrations').all().map((r) => r.name));
	for (const name of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
		if (done.has(name)) continue;
		transaction(db, () => {
			db.exec(readFileSync(join(dir, name), 'utf8'));
			db.prepare('INSERT INTO migrations VALUES (?, ?)').run(name, new Date().toISOString());
		});
	}
}
export function transaction<T>(db: DatabaseSync, work: () => T): T {
	db.exec('BEGIN IMMEDIATE');
	try {
		const out = work();
		db.exec('COMMIT');
		return out;
	} catch (e) {
		db.exec('ROLLBACK');
		throw e;
	}
}
export function open(path: string): DatabaseSync {
	const db = new DatabaseSync(path);
	db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
	migrate(db);
	return db;
}
let shared: DatabaseSync | undefined;
export function db(): DatabaseSync {
	if (!shared) {
		mkdirSync(join(dataDir(), 'photos'), { recursive: true });
		shared = open(join(dataDir(), 'kitchen.db'));
	}
	return shared;
}
