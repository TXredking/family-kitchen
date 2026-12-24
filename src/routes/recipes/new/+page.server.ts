import { fail, redirect } from '@sveltejs/kit';
import { parseHtml, parseMealDb, parsePageText } from '#lib/core/parse.ts';
import { cleanUrl, isWebUrl, validateRecipe } from '#lib/core/recipe.ts';
import type { RecipeInput } from '#lib/core/types.ts';
import { db } from '#lib/server/db.ts';
import { FetchError, fetchPage } from '#lib/server/fetch-page.ts';
import { getMeal } from '#lib/server/mealdb.ts';
import { findBySource, getRecipe, saveRecipe } from '#lib/server/recipes.ts';
import { saveSitePhoto } from '#lib/server/site-photo.ts';

/**
 * ?url= reads a web page, ?mealdb= reads a search result. Nothing is stored until Save.
 * &into= re-imports over a saved recipe, which keeps its name, type, reviews, log and photos.
 */
export const load = async ({ url }) => {
	const link = cleanUrl(url.searchParams.get('url')?.trim() ?? '');
	const meal = url.searchParams.get('mealdb');
	const into = getRecipe(db(), Number(url.searchParams.get('into')) || 0);
	const out: { link: string; draft: RecipeInput | null; guessed: boolean; problem: string; existing: { id: number; name: string } | null; into: { id: number; name: string } | null } = { link, draft: null, guessed: false, problem: '', existing: null, into: into ? { id: into.id, name: into.name } : null };
	if (meal) {
		try {
			const m = await getMeal(meal);
			if (m) out.draft = parseMealDb(m);
			else out.problem = 'TheMealDB no longer has that recipe.';
		} catch {
			out.problem = 'TheMealDB is not answering. Try again in a minute.';
		}
	} else if (link) {
		if (!isWebUrl(link)) out.problem = 'The link should start with https://';
		else {
			try {
				const page = await fetchPage(link);
				out.draft = parseHtml(page.html, link);
				if (!out.draft) {
					// No recipe data: read the post's own text instead, and say it is a guess.
					out.draft = parsePageText(page.html, link);
					out.guessed = !!out.draft;
				}
				if (!out.draft) out.problem = 'That page has no recipe this app can find. Copy the recipe text and paste it below.';
			} catch (e) {
				out.problem = e instanceof FetchError ? e.message : 'Could not read that page.';
			}
		}
	}
	if (out.draft && into) Object.assign(out.draft, { name: into.name, kind: into.kind });
	else if (out.draft) out.existing = findBySource(db(), out.draft.sourceUrl);
	return out;
};
export const actions = {
	save: async ({ request, locals }) => {
		const f = await request.formData();
		let raw: unknown;
		try {
			raw = JSON.parse(String(f.get('recipe')));
		} catch {
			return fail(400, { error: 'The recipe did not arrive. Try again.' });
		}
		const v = validateRecipe(raw);
		if ('error' in v) return fail(400, { error: v.error });
		// A re-import replaces the content of the recipe it came from; everything tied to the recipe stays.
		const into = getRecipe(db(), Number(f.get('into')) || 0)?.id;
		const id = saveRecipe(db(), v.recipe, into ? { id: into } : { by: locals.member!.id });
		// The recipe is saved either way; a picture that will not download is skipped.
		if (v.recipe.image) await saveSitePhoto(db(), id, v.recipe.image);
		redirect(303, `/recipes/${id}`);
	}
};
