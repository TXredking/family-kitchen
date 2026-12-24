import { db } from '#lib/server/db.ts';
import { listRecipes } from '#lib/server/recipes.ts';
export const load = ({ locals }) => ({ recipes: listRecipes(db(), locals.member!.id) });
