import { error, fail } from '@sveltejs/kit';
import { members } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';
import { setSitePhoto, sitePhotoFromPage } from '#lib/server/site-photo.ts';
import { addLog, markChecked, cookLog, getRecipe, isPastDate, removeLog, reviewsFor, saveReview, toggleFavorite, toggleShortlist } from '#lib/server/recipes.ts';

export const load = ({ params, locals }) => {
	const id = Number(params.id);
	const recipe = getRecipe(db(), id, locals.member!.id) ?? error(404);
	return { recipe, reviews: reviewsFor(db(), id), log: cookLog(db(), { recipeId: id }), members: members(db()) };
};
const known = (id: string) => getRecipe(db(), Number(id))?.id ?? error(404);
export const actions = {
	checked: ({ params }) => {
		markChecked(db(), known(params.id));
	},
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
		const problem = await sitePhotoFromPage(db(), getRecipe(db(), Number(params.id)) ?? error(404));
		if (problem) return fail(400, { photoError: problem });
	},
	removeSitePhoto: async ({ params }) => {
		await setSitePhoto(db(), known(params.id), '');
	},
	unlog: async ({ request }) => {
		removeLog(db(), Number((await request.formData()).get('id')));
	}
};
