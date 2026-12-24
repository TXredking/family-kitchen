import { error, fail } from '@sveltejs/kit';
import { members } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';
import { parseHtml, parsePageText } from '#lib/core/parse.ts';
import { FetchError, fetchPage } from '#lib/server/fetch-page.ts';
import { saveSitePhoto, setSitePhoto } from '#lib/server/site-photo.ts';
import { addLog, cookLog, getRecipe, isPastDate, removeLog, reviewsFor, saveReview, toggleFavorite, toggleShortlist } from '#lib/server/recipes.ts';

export const load = ({ params, locals }) => {
	const id = Number(params.id);
	const recipe = getRecipe(db(), id, locals.member!.id) ?? error(404);
	return { recipe, reviews: reviewsFor(db(), id), log: cookLog(db(), { recipeId: id }), members: members(db()) };
};
const known = (id: string) => getRecipe(db(), Number(id))?.id ?? error(404);
export const actions = {
	favorite: ({ params, locals }) => toggleFavorite(db(), locals.member!.id, known(params.id)),
	shortlist: ({ params }) => toggleShortlist(db(), known(params.id)),
	review: async ({ params, request, locals }) => {
		const f = await request.formData();
		const stars = Number(f.get('stars') ?? 0);
		if (!Number.isInteger(stars) || stars < 0 || stars > 5) return fail(400, { error: 'Pick 1 to 5 stars.' });
		saveReview(db(), known(params.id), locals.member!.id, stars, String(f.get('note') ?? '').trim().slice(0, 2000));
	},
	log: async ({ params, request }) => {
		const f = await request.formData();
		const cookedOn = f.get('unknown') ? null : String(f.get('date') ?? '');
		const servings = Number(f.get('servings'));
		const memberId = Number(f.get('member'));
		if (cookedOn !== null && !isPastDate(cookedOn)) return fail(400, { error: 'Pick today or an earlier date.' });
		if (!Number.isInteger(servings) || servings < 1 || servings > 40) return fail(400, { error: 'Servings must be 1 to 40.' });
		if (!members(db()).some((m) => m.id === memberId)) return fail(400, { error: 'Pick who cooked.' });
		addLog(db(), { recipeId: known(params.id), memberId, cookedOn, servings });
	},
	/** For recipes saved before site photos, or to try again: reads the original page's picture. */
	sitePhoto: async ({ params }) => {
		const r = getRecipe(db(), Number(params.id)) ?? error(404);
		if (!r.sourceUrl) return fail(400, { photoError: 'This recipe has no link to its original page.' });
		try {
			const page = await fetchPage(r.sourceUrl);
			const image = (parseHtml(page.html, page.url) ?? parsePageText(page.html, page.url))?.image;
			if (!image || !(await saveSitePhoto(db(), r.id, image))) return fail(400, { photoError: 'The original page has no photo this app could save.' });
		} catch (e) {
			// Some sites block now and then; the page-import advice (paste the text) does not apply here.
			return fail(400, { photoError: e instanceof FetchError && /public web|Only web/.test(e.message) ? e.message : 'The original site would not send its page just now. Try again in a while.' });
		}
	},
	removeSitePhoto: async ({ params }) => {
		await setSitePhoto(db(), known(params.id), '');
	},
	unlog: async ({ request }) => {
		removeLog(db(), Number((await request.formData()).get('id')));
	}
};
