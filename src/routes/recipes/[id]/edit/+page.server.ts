import { error, fail, redirect } from '@sveltejs/kit';
import { validateRecipe } from '#lib/core/recipe.ts';
import { db } from '#lib/server/db.ts';
import { getRecipe, saveRecipe, setDeleted } from '#lib/server/recipes.ts';

export const load = ({ params }) => ({ recipe: getRecipe(db(), Number(params.id)) ?? error(404) });
export const actions = {
	save: async ({ request, params }) => {
		const id = Number(params.id);
		if (!getRecipe(db(), id)) error(404);
		let raw: unknown;
		try {
			raw = JSON.parse(String((await request.formData()).get('recipe')));
		} catch {
			return fail(400, { error: 'The recipe did not arrive. Try again.' });
		}
		const v = validateRecipe(raw);
		if ('error' in v) return fail(400, { error: v.error });
		saveRecipe(db(), v.recipe, { id });
		redirect(303, `/recipes/${id}`);
	},
	delete: ({ params }) => {
		setDeleted(db(), Number(params.id), true);
		redirect(303, '/');
	}
};
