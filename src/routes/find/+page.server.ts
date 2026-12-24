import { searchMeals, type MealHit } from '#lib/server/mealdb.ts';

export const load = async ({ url }) => {
	const q = url.searchParams.get('q')?.trim().slice(0, 80) ?? '';
	let hits: MealHit[] = [];
	let problem = '';
	if (q) {
		try {
			hits = await searchMeals(q);
		} catch {
			problem = 'TheMealDB is not answering. Try again in a minute.';
		}
	}
	return { q, hits, problem };
};
