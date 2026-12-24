import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { findTools } from '#lib/core/tools.ts';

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
	fillTools(db);
	return db;
}

/**
 * Once: recipes saved before tools were recorded get them from their own text. Runs a single
 * time, so a list someone later empties stays empty.
 */
export function fillTools(db: DatabaseSync) {
	if (db.prepare("SELECT 1 FROM settings WHERE key = 'tools_filled'").get()) return;
	transaction(db, () => {
		const add = db.prepare('INSERT INTO recipe_tools (recipe_id, position, name) VALUES (?, ?, ?)');
		for (const r of db.prepare('SELECT id, name FROM recipes WHERE id NOT IN (SELECT recipe_id FROM recipe_tools)').all()) {
			const text = [r.name as string, ...db.prepare('SELECT name FROM recipe_ingredients WHERE recipe_id = ?').all(r.id).map((g) => g.name as string), ...db.prepare('SELECT text FROM recipe_steps WHERE recipe_id = ?').all(r.id).map((s) => s.text as string)];
			findTools(text).forEach((t, i) => add.run(r.id, i, t));
		}
		db.prepare("INSERT INTO settings VALUES ('tools_filled', '1')").run();
	});
}
let shared: DatabaseSync | undefined;
export function db(): DatabaseSync {
	if (!shared) {
		mkdirSync(join(dataDir(), 'photos'), { recursive: true });
		shared = open(join(dataDir(), 'kitchen.db'));
	}
	return shared;
}
