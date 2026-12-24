import { randomBytes } from 'node:crypto';
import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { dataDir } from './db.ts';
import { fetchImage } from './fetch-page.ts';

const file = (name: string) => join(dataDir(), 'photos', name);

/** Downloads a recipe page's picture and keeps it as the recipe's site photo. False if it could not. */
export async function saveSitePhoto(db: DatabaseSync, recipeId: number, imageUrl: string): Promise<boolean> {
	try {
		const { bytes, ext } = await fetchImage(imageUrl);
		const name = `${randomBytes(12).toString('hex')}.${ext}`;
		await writeFile(file(name), bytes);
		await setSitePhoto(db, recipeId, name);
		return true;
	} catch {
		return false;
	}
}
/** Replaces (or with '' removes) the site photo, and deletes the old file. */
export async function setSitePhoto(db: DatabaseSync, recipeId: number, name: string) {
	const old = db.prepare('SELECT source_photo FROM recipes WHERE id = ?').get(recipeId)?.source_photo as string | undefined;
	db.prepare('UPDATE recipes SET source_photo = ? WHERE id = ?').run(name, recipeId);
	if (old) await rm(file(old), { force: true });
}
