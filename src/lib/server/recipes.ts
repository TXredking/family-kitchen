import type { DatabaseSync } from 'node:sqlite';
import type { Ingredient, Kind, Recipe, RecipeInput, Step, Unit } from '#lib/core/types.ts';
import { transaction } from './db.ts';

export interface RecipeCard extends Recipe {
	favorite: boolean;
	shortlisted: boolean;
	stars: number;
	timesCooked: number;
	lastCooked: string | null;
}
export interface LogEntry {
	id: number;
	recipeId: number;
	recipe: string;
	member: string | null;
	cookedOn: string | null;
	servings: number;
	swaps: string;
}
export interface Review {
	memberId: number;
	member: string;
	stars: number;
	note: string;
}
type Row = Record<string, string | number | null>;

function hydrate(db: DatabaseSync, rows: Row[]): RecipeCard[] {
	const ing = db.prepare('SELECT qty, unit, name, word, section FROM recipe_ingredients WHERE recipe_id = ? ORDER BY position');
	const st = db.prepare('SELECT text, minutes, hands_off, tight, loose, section FROM recipe_steps WHERE recipe_id = ? ORDER BY position');
	const tl = db.prepare('SELECT name FROM recipe_tools WHERE recipe_id = ? ORDER BY position');
	const tools = (id: unknown) => {
		const names = tl.all(id as number).map((t) => t.name as string);
		return names.length ? { tools: names } : {};
	};
	return rows.map((r) => ({
		id: r.id as number,
		name: r.name as string,
		kind: r.kind as Kind,
		serves: r.serves as number,
		sourceUrl: r.source_url as string,
		photo: r.photo as string,
		sourcePhoto: r.source_photo as string,
		needsCheck: !!r.needs_check,
		art: r.art as string,
		favorite: !!r.favorite,
		shortlisted: !!r.shortlisted,
		stars: (r.stars as number) ?? 0,
		timesCooked: r.times as number,
		lastCooked: r.last as string | null,
		ingredients: ing.all(r.id).map((g): Ingredient => ({ qty: g.qty as number, unit: g.unit as Unit, name: g.name as string, ...(g.word ? { word: g.word as string } : {}), ...(g.section ? { section: g.section as string } : {}) })),
		steps: st.all(r.id).map((s): Step => ({ text: s.text as string, minutes: s.minutes as number, handsOff: !!s.hands_off, tight: !!s.tight, loose: !!s.loose, ...(s.section ? { section: s.section as string } : {}) })),
		...tools(r.id)
	}));
}
const CARD = `SELECT r.*,
  EXISTS (SELECT 1 FROM favorites f WHERE f.recipe_id = r.id AND f.member_id = ?) AS favorite,
  EXISTS (SELECT 1 FROM shortlist s WHERE s.recipe_id = r.id) AS shortlisted,
  (SELECT AVG(stars) FROM reviews v WHERE v.recipe_id = r.id AND v.stars > 0) AS stars,
  (SELECT COUNT(*) FROM cook_log c WHERE c.recipe_id = r.id) AS times,
  (SELECT MAX(cooked_on) FROM cook_log c WHERE c.recipe_id = r.id) AS last
  FROM recipes r WHERE r.deleted_at IS NULL`;

export const listRecipes = (db: DatabaseSync, memberId = 0) =>
	hydrate(db, db.prepare(`${CARD} ORDER BY r.name COLLATE NOCASE`).all(memberId) as Row[]);
export const getRecipe = (db: DatabaseSync, id: number, memberId = 0): RecipeCard | undefined =>
	hydrate(db, db.prepare(`${CARD} AND r.id = ?`).all(memberId, id) as Row[])[0];
export const findBySource = (db: DatabaseSync, url: string) =>
	(url && (db.prepare('SELECT id, name FROM recipes WHERE source_url = ? AND deleted_at IS NULL').get(url) as { id: number; name: string } | undefined)) || null;

/** Creates a recipe, or replaces the content of one that exists. Returns its id. */
/** Saving over a recipe counts as checking it. `needsCheck` marks a new one from a bulk import. */
export function saveRecipe(db: DatabaseSync, input: RecipeInput, opts: { id?: number; by?: number; art?: string; needsCheck?: boolean } = {}): number {
	return transaction(db, () => {
		let id = opts.id;
		if (id) {
			db.prepare("UPDATE recipes SET name = ?, kind = ?, serves = ?, source_url = ?, needs_check = 0, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(input.name, input.kind, input.serves, input.sourceUrl, id);
			db.prepare('DELETE FROM recipe_ingredients WHERE recipe_id = ?').run(id);
			db.prepare('DELETE FROM recipe_steps WHERE recipe_id = ?').run(id);
			db.prepare('DELETE FROM recipe_tools WHERE recipe_id = ?').run(id);
		} else {
			id = Number(db.prepare('INSERT INTO recipes (name, kind, serves, source_url, created_by, art, needs_check) VALUES (?, ?, ?, ?, ?, ?, ?)').run(input.name, input.kind, input.serves, input.sourceUrl, opts.by ?? null, opts.art ?? '', Number(!!opts.needsCheck)).lastInsertRowid);
		}
		const ing = db.prepare('INSERT INTO recipe_ingredients (recipe_id, position, qty, unit, name, word, section) VALUES (?, ?, ?, ?, ?, ?, ?)');
		input.ingredients.forEach((g, i) => ing.run(id, i, g.qty, g.unit, g.name, g.word ?? '', g.section ?? ''));
		const st = db.prepare('INSERT INTO recipe_steps (recipe_id, position, text, minutes, hands_off, tight, loose, section) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
		input.steps.forEach((s, i) => st.run(id, i, s.text, s.minutes, Number(s.handsOff), Number(!!s.tight), Number(!!s.loose), s.section ?? ''));
		const tl = db.prepare('INSERT INTO recipe_tools (recipe_id, position, name) VALUES (?, ?, ?)');
		(input.tools ?? []).forEach((t, i) => tl.run(id, i, t));
		return id;
	});
}
/** Hidden, not erased, so the cooking history survives and it can be brought back. */
export const setDeleted = (db: DatabaseSync, id: number, deleted: boolean) =>
	db.prepare("UPDATE recipes SET deleted_at = CASE WHEN ? THEN strftime('%Y-%m-%dT%H:%M:%fZ', 'now') END WHERE id = ?").run(Number(deleted), id);
export const deletedRecipes = (db: DatabaseSync) =>
	db.prepare('SELECT id, name FROM recipes WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC').all().map((r) => ({ id: r.id as number, name: r.name as string }));
export const markChecked = (db: DatabaseSync, id: number) => db.prepare('UPDATE recipes SET needs_check = 0 WHERE id = ?').run(id);
export const setPhoto = (db: DatabaseSync, id: number, file: string) => db.prepare('UPDATE recipes SET photo = ? WHERE id = ?').run(file, id);

export function toggleFavorite(db: DatabaseSync, memberId: number, recipeId: number) {
	if (!db.prepare('DELETE FROM favorites WHERE member_id = ? AND recipe_id = ?').run(memberId, recipeId).changes)
		db.prepare('INSERT INTO favorites VALUES (?, ?)').run(memberId, recipeId);
}
export function toggleShortlist(db: DatabaseSync, recipeId: number) {
	if (!db.prepare('DELETE FROM shortlist WHERE recipe_id = ?').run(recipeId).changes) db.prepare('INSERT INTO shortlist VALUES (?)').run(recipeId);
}
export const reviewsFor = (db: DatabaseSync, recipeId: number) =>
	db.prepare('SELECT v.member_id AS memberId, m.name AS member, v.stars, v.note FROM reviews v JOIN members m ON m.id = v.member_id WHERE v.recipe_id = ? ORDER BY v.updated_at DESC').all(recipeId).map((r) => ({ ...r })) as unknown as Review[];
export function saveReview(db: DatabaseSync, recipeId: number, memberId: number, stars: number, note: string) {
	if (!stars && !note) db.prepare('DELETE FROM reviews WHERE recipe_id = ? AND member_id = ?').run(recipeId, memberId);
	else
		db.prepare("INSERT INTO reviews (recipe_id, member_id, stars, note) VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET stars = excluded.stars, note = excluded.note, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')").run(recipeId, memberId, stars, note);
}

export function cookLog(db: DatabaseSync, filter: { recipeId?: number; since?: string } = {}): LogEntry[] {
	return db
		.prepare(`SELECT c.id, c.recipe_id AS recipeId, r.name AS recipe, m.name AS member, c.cooked_on AS cookedOn, c.servings, c.swaps
      FROM cook_log c JOIN recipes r ON r.id = c.recipe_id LEFT JOIN members m ON m.id = c.member_id
      WHERE (? IS NULL OR c.recipe_id = ?) AND (? IS NULL OR c.cooked_on >= ?)
      ORDER BY c.cooked_on IS NULL, c.cooked_on DESC, c.id DESC`)
		.all(filter.recipeId ?? null, filter.recipeId ?? null, filter.since ?? null, filter.since ?? null)
		.map((r) => ({ ...r })) as unknown as LogEntry[];
}
/** True for a real calendar date. A day of slack covers time zones ahead of the server's. */
export function isPastDate(d: string, now = Date.now()): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
	const t = Date.parse(`${d}T00:00:00Z`);
	return !isNaN(t) && new Date(t).toISOString().startsWith(d) && t <= now + 14 * 36e5;
}
export function addLog(db: DatabaseSync, e: { recipeId: number; memberId: number | null; cookedOn: string | null; servings: number; swaps?: string }): number {
	return transaction(db, () => {
		const id = Number(db.prepare('INSERT INTO cook_log (recipe_id, member_id, cooked_on, servings, swaps) VALUES (?, ?, ?, ?, ?)').run(e.recipeId, e.memberId, e.cookedOn, e.servings, (e.swaps ?? '').slice(0, 500)).lastInsertRowid);
		// Cooked, so it is no longer waiting to be cooked.
		db.prepare('DELETE FROM shortlist WHERE recipe_id = ?').run(e.recipeId);
		return id;
	});
}
export const removeLog = (db: DatabaseSync, id: number) => db.prepare('DELETE FROM cook_log WHERE id = ?').run(id);
