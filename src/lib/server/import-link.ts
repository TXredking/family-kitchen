import type { DatabaseSync } from 'node:sqlite';
import { kindFromTags } from '#lib/core/links.ts';
import { parseHtml, parsePageText } from '#lib/core/parse.ts';
import { cleanUrl, isWebUrl, validateRecipe } from '#lib/core/recipe.ts';
import { FetchError, fetchPage } from './fetch-page.ts';
import { findBySource, saveRecipe } from './recipes.ts';
import { saveSitePhoto } from './site-photo.ts';

export type LinkResult =
	| { status: 'saved'; id: number; name: string; guessed: boolean }
	| { status: 'exists'; id: number; name: string }
	| { status: 'failed'; reason: string };

/** At least three ingredients, most with an amount, and a method. */
export function looksLikeRecipe(r: { ingredients: { qty: number }[]; steps: unknown[] }): boolean {
	const measured = r.ingredients.filter((i) => i.qty > 0).length;
	return r.ingredients.length >= 3 && measured * 2 >= r.ingredients.length && r.steps.length >= 1;
}

/**
 * One link of a bulk import. Saves the recipe marked "to check", since nobody saw it first.
 * `fetcher` exists for tests.
 */
export async function importLink(db: DatabaseSync, link: string, opts: { by: number; tags?: string[]; photo?: boolean; fetcher?: typeof fetchPage }): Promise<LinkResult> {
	const url = cleanUrl(link.trim());
	if (!isWebUrl(url)) return { status: 'failed', reason: 'Not a web link.' };
	const known = findBySource(db, url);
	if (known) return { status: 'exists', ...known };
	let page;
	try {
		page = await (opts.fetcher ?? fetchPage)(url);
	} catch (e) {
		return { status: 'failed', reason: e instanceof FetchError ? e.message : 'Could not read that page.' };
	}
	const exact = parseHtml(page.html, url);
	const draft = exact ?? parsePageText(page.html, url);
	if (!draft) return { status: 'failed', reason: 'No recipe found on that page.' };
	// Nobody checks a bulk import before it is saved, so a guess from page text has to look like a recipe.
	if (!exact && !looksLikeRecipe(draft)) return { status: 'failed', reason: 'This page does not look like a recipe. If it is one, open it and paste the recipe.' };
	const kind = draft.kind === 'Main' ? kindFromTags(opts.tags ?? []) : null;
	const v = validateRecipe({ ...draft, ...(kind && { kind }) });
	if ('error' in v) return { status: 'failed', reason: `Read, but incomplete: ${v.error}` };
	const id = saveRecipe(db, v.recipe, { by: opts.by, needsCheck: true });
	if (opts.photo !== false && v.recipe.image) await saveSitePhoto(db, id, v.recipe.image);
	return { status: 'saved', id, name: v.recipe.name, guessed: !exact };
}
