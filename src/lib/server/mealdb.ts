/** TheMealDB: https://www.themealdb.com/api.php. Key 1 is their public test key. */
export interface MealHit {
	id: string;
	name: string;
	area: string;
	thumb: string;
}
type Meal = Record<string, string | null>;
async function call(path: string): Promise<Meal[]> {
	const base = process.env.MEALDB_URL || 'https://www.themealdb.com/api/json/v1';
	const res = await fetch(`${base}/${encodeURIComponent(process.env.MEALDB_KEY || '1')}/${path}`, { signal: AbortSignal.timeout(8000) });
	if (!res.ok) throw new Error(`TheMealDB answered ${res.status}`);
	const { meals } = (await res.json()) as { meals: unknown };
	return Array.isArray(meals) ? (meals as Meal[]) : [];
}
export const searchMeals = async (q: string): Promise<MealHit[]> =>
	(await call(`search.php?s=${encodeURIComponent(q)}`)).map((m) => ({ id: m.idMeal ?? '', name: m.strMeal ?? '', area: m.strArea ?? '', thumb: m.strMealThumb?.startsWith('https://www.themealdb.com/') ? `${m.strMealThumb}/small` : '' }));
export const getMeal = async (id: string): Promise<Meal | undefined> => (await call(`lookup.php?i=${encodeURIComponent(id)}`))[0];
