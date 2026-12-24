import { error, fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { addLog, getRecipe, isPastDate } from '#lib/server/recipes.ts';

export const load = ({ params }) => ({ recipe: getRecipe(db(), Number(params.id)) ?? error(404) });
export const actions = {
	finish: async ({ params, request, locals }) => {
		const f = await request.formData();
		const r = getRecipe(db(), Number(params.id)) ?? error(404);
		const date = String(f.get('date'));
		const servings = Number(f.get('servings'));
		if (!isPastDate(date) || !Number.isInteger(servings) || servings < 1 || servings > 40) return fail(400);
		addLog(db(), { recipeId: r.id, memberId: locals.member!.id, cookedOn: date, servings, swaps: String(f.get('swaps') ?? '') });
		redirect(303, `/recipes/${r.id}`);
	}
};
