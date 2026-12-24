import { randomBytes } from 'node:crypto';
import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { parseHtml, parsePageText } from '#lib/core/parse.ts';
import { dataDir } from './db.ts';
import { FetchError, fetchImage, fetchPage } from './fetch-page.ts';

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
/**
 * Reads a recipe's original page again for its photo. Returns '' when saved, or what went wrong,
 * in words for the person.
 */
export async function sitePhotoFromPage(db: DatabaseSync, recipe: { id: number; sourceUrl: string }): Promise<string> {
	if (!recipe.sourceUrl) return 'This recipe has no link to its original page.';
	try {
		const page = await fetchPage(recipe.sourceUrl);
		const image = (parseHtml(page.html, page.url) ?? parsePageText(page.html, page.url))?.image;
		if (!image) return 'The original page has no photo.';
		return (await saveSitePhoto(db, recipe.id, image)) ? '' : 'The photo on the original page would not download.';
	} catch (e) {
		// Some sites block now and then; the page-import advice (paste the text) does not apply here.
		return e instanceof FetchError && /public web|Only web/.test(e.message) ? e.message : 'The original site would not send its page just now. Try again in a while.';
	}
}
/** Recipes with a link to their page but no site photo yet. */
export const missingSitePhotos = (db: DatabaseSync) =>
	db.prepare("SELECT id, name, source_url AS sourceUrl FROM recipes WHERE deleted_at IS NULL AND source_url != '' AND source_photo = '' ORDER BY id").all() as { id: number; name: string; sourceUrl: string }[];

/** Replaces (or with '' removes) the site photo, and deletes the old file. */
export async function setSitePhoto(db: DatabaseSync, recipeId: number, name: string) {
	const old = db.prepare('SELECT source_photo FROM recipes WHERE id = ?').get(recipeId)?.source_photo as string | undefined;
	db.prepare('UPDATE recipes SET source_photo = ? WHERE id = ?').run(name, recipeId);
	if (old) await rm(file(old), { force: true });
}
