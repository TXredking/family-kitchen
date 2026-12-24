import { json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { listRecipes } from '#lib/server/recipes.ts';

export const GET = ({ url, locals }) => {
	const q = url.searchParams.get('q')?.toLowerCase() ?? '';
	return json(listRecipes(db(), locals.member?.id).filter((r) => r.name.toLowerCase().includes(q)));
};
