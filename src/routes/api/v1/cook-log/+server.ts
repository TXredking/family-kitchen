import { json } from '@sveltejs/kit';
import { members } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';
import { addLog, cookLog, getRecipe, isPastDate } from '#lib/server/recipes.ts';

const bad = (error: string) => json({ error }, { status: 400 });
export const GET = ({ url }) => {
	const since = url.searchParams.get('since') ?? undefined;
	if (since && !/^\d{4}-\d{2}-\d{2}$/.test(since)) return bad('since must be YYYY-MM-DD.');
	return json(cookLog(db(), { since }));
};
export const POST = async ({ request, locals }) => {
	const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
	if (!b || typeof b !== 'object') return bad('Send a JSON object.');
	const recipe = getRecipe(db(), Number(b.recipeId));
	if (!recipe) return bad('recipeId does not match a recipe.');
	const cookedOn = b.cookedOn == null ? null : String(b.cookedOn);
	if (cookedOn !== null && !isPastDate(cookedOn)) return bad('cookedOn must be a past date, YYYY-MM-DD, or null.');
	const servings = Number(b.servings ?? recipe.serves);
	if (!Number.isInteger(servings) || servings < 1 || servings > 40) return bad('servings must be 1 to 40.');
	const memberId = b.memberId == null ? (locals.member?.id ?? null) : Number(b.memberId);
	if (memberId !== null && !members(db()).some((m) => m.id === memberId)) return bad('memberId does not match a person.');
	return json({ id: addLog(db(), { recipeId: recipe.id, memberId, cookedOn, servings }) }, { status: 201 });
};
