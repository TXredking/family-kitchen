import { fail } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { addLog, getRecipe, isPastDate, listRecipes } from '#lib/server/recipes.ts';

export const load = ({ locals }) => ({ recipes: listRecipes(db(), locals.member!.id) });
export const actions = {
	log: async ({ request, locals }) => {
		const f = await request.formData();
		const date = String(f.get('date'));
		if (!isPastDate(date)) return fail(400);
		for (const d of f.getAll('dish')) {
			const [id, servings] = String(d).split(':').map(Number);
			if (getRecipe(db(), id) && Number.isInteger(servings) && servings >= 1 && servings <= 40) addLog(db(), { recipeId: id, memberId: locals.member!.id, cookedOn: date, servings });
		}
	}
};
