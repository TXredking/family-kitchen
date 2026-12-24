import { json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { getRecipe } from '#lib/server/recipes.ts';

export const GET = ({ params, locals }) => {
	const r = getRecipe(db(), Number(params.id), locals.member?.id);
	return r ? json(r) : json({ error: 'No such recipe.' }, { status: 404 });
};
