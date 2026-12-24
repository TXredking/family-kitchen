import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { transaction } from './db.ts';

export const SESSION_COOKIE = 'kitchen_session';
const DAYS = 90;
export const SESSION_SECONDS = DAYS * 86400;
export interface Member {
	id: number;
	name: string;
}
const sha = (t: string) => createHash('sha256').update(t).digest('hex');

export function hashPassword(password: string): string {
	const salt = randomBytes(16);
	return `${salt.toString('hex')}:${scryptSync(password, salt, 32).toString('hex')}`;
}
export function checkPassword(password: string, stored: string): boolean {
	const [salt, hash] = stored.split(':');
	return !!hash && timingSafeEqual(scryptSync(password, Buffer.from(salt, 'hex'), 32), Buffer.from(hash, 'hex'));
}
const setting = (db: DatabaseSync, key: string) => db.prepare('SELECT value FROM settings WHERE key = ?').get(key)?.value as string | undefined;
const setSetting = (db: DatabaseSync, key: string, value: string) => db.prepare('INSERT INTO settings VALUES (?, ?) ON CONFLICT DO UPDATE SET value = excluded.value').run(key, value);

export const isSetUp = (db: DatabaseSync) => !!setting(db, 'password');
export const passwordMatches = (db: DatabaseSync, password: string) => checkPassword(password, setting(db, 'password') ?? '');

/** First run only. The code is printed in the server log, so a stranger cannot claim a new server. */
let code: string | undefined;
export function setupCode(): string {
	if (!code) {
		code = process.env.SETUP_CODE || randomBytes(4).toString('hex');
		console.log(`\n  Family kitchen is not set up yet. Setup code: ${code}\n`);
	}
	return code;
}
export function setUp(db: DatabaseSync, password: string, names: string[]) {
	transaction(db, () => {
		if (isSetUp(db)) throw new Error('Already set up');
		setSetting(db, 'password', hashPassword(password));
		// Names may exist already when a forgotten password was cleared.
		names.forEach((n) => addMember(db, n));
	});
}
/** Signs every device out, since the old password may have been shared. */
export function changePassword(db: DatabaseSync, password: string) {
	transaction(db, () => {
		setSetting(db, 'password', hashPassword(password));
		db.exec('DELETE FROM sessions');
	});
}

export function createSession(db: DatabaseSync, memberId: number | null = null): string {
	const token = randomBytes(32).toString('base64url');
	db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
	db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(sha(token), memberId, Date.now() + SESSION_SECONDS * 1000);
	return token;
}
export function readSession(db: DatabaseSync, token: string | undefined): { member: Member | null } | null {
	if (!token) return null;
	const r = db.prepare('SELECT m.id, m.name FROM sessions s LEFT JOIN members m ON m.id = s.member_id AND m.active = 1 WHERE s.token_hash = ? AND s.expires_at > ?').get(sha(token), Date.now());
	return r ? { member: r.id ? { id: r.id as number, name: r.name as string } : null } : null;
}
export const setSessionMember = (db: DatabaseSync, token: string, memberId: number) => db.prepare('UPDATE sessions SET member_id = ? WHERE token_hash = ?').run(memberId, sha(token));
export const endSession = (db: DatabaseSync, token: string) => db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));

export const members = (db: DatabaseSync): Member[] => db.prepare('SELECT id, name FROM members WHERE active = 1 ORDER BY id').all().map((r) => ({ id: r.id as number, name: r.name as string }));
/** Adding a removed person's name brings back their reviews and favorites. */
export const addMember = (db: DatabaseSync, name: string) => db.prepare('INSERT INTO members (name) VALUES (?) ON CONFLICT (name) DO UPDATE SET active = 1').run(name);
export const removeMember = (db: DatabaseSync, id: number) => db.prepare('UPDATE members SET active = 0 WHERE id = ?').run(id);

export function createApiToken(db: DatabaseSync, name: string): string {
	const token = `fk_${randomBytes(24).toString('base64url')}`;
	db.prepare('INSERT INTO api_tokens (name, token_hash) VALUES (?, ?)').run(name, sha(token));
	return token;
}
export const apiTokens = (db: DatabaseSync) => db.prepare('SELECT id, name, created_at AS createdAt FROM api_tokens ORDER BY id').all().map((r) => ({ id: r.id as number, name: r.name as string, createdAt: r.createdAt as string }));
export const removeApiToken = (db: DatabaseSync, id: number) => db.prepare('DELETE FROM api_tokens WHERE id = ?').run(id);
export const apiTokenValid = (db: DatabaseSync, token: string) => !!db.prepare('SELECT 1 FROM api_tokens WHERE token_hash = ?').get(sha(token));

/** Slows password guessing: 8 tries per address each 10 minutes. Held in memory. */
const tries = new Map<string, number[]>();
export function tooManyTries(address: string, now = Date.now()): boolean {
	if (tries.size > 5000) tries.clear();
	const recent = (tries.get(address) ?? []).filter((t) => now - t < 6e5);
	if (recent.length >= 8) return true;
	tries.set(address, [...recent, now]);
	return false;
}
export const clearTries = (address: string) => tries.delete(address);
