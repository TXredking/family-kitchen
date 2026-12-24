import type { Swap, SwapPart } from './types.ts';

const s = (label: string, parts: SwapPart[], note: string): Swap => ({ label, parts, note });

/** First entry whose key appears in the ingredient's name wins, so longer keys go first. */
export const SWAPS: [string, Swap[]][] = [
	['buttermilk', [s('Milk and lemon juice', [[0.9375, null, 'milk'], [0.0625, null, 'lemon juice']], 'Stir together and wait 5 minutes before using.'), s('Plain yogurt and milk', [[0.75, null, 'plain yogurt'], [0.25, null, 'milk']], 'Whisk until smooth.')]],
	['egg', [s('Applesauce', [[0.25, 'cup', 'unsweetened applesauce']], 'For baking only. Softer and a little less fluffy.'), s('Flax and water', [[1, 'tbsp', 'ground flaxseed'], [3, 'tbsp', 'water']], 'For baking only. Mix and wait 5 minutes. Denser result.')]],
	['butter', [s('Olive oil', [[0.75, null, 'olive oil']], 'Use a gentler heat for flavor. Dairy-free.'), s('Plant-based butter', [[1, null, 'plant-based butter']], 'Same amount.')]],
	['flour', [s('Gluten-free 1-to-1 blend', [[1, null, 'gluten-free 1-to-1 flour blend']], 'Rest the batter 10 minutes so it thickens.'), s('Half whole wheat', [[0.5, null, 'all-purpose flour'], [0.5, null, 'whole wheat flour']], 'Add a splash more liquid if thick.')]],
	['garlic clove', [s('Garlic powder', [[0.125, 'tsp', 'garlic powder']], 'Add with the other dry seasonings so it does not burn.'), s('Jarred minced garlic', [[0.5, 'tsp', 'jarred minced garlic']], 'Milder than fresh.')]],
	['thyme sprig', [s('Dried thyme', [[0.25, 'tsp', 'dried thyme']], 'Stir it into the fat.'), s('Rosemary', [[0.5, null, 'fresh rosemary sprigs']], 'Stronger, so use less.')]],
	['ground beef', [s('Ground turkey', [[1, null, 'ground turkey']], 'Cook to 165°F, not 160°F. Add a little oil to the pot.')]],
	['kidney beans', [s('Pinto beans', [[1, null, 'canned pinto beans, drained']], 'Creamier texture.'), s('Black beans', [[1, null, 'canned black beans, drained']], 'Same amount.')]],
	['beef broth', [s('Vegetable broth', [[1, null, 'vegetable broth']], 'Check the salt at the end.'), s('Water', [[1, null, 'water']], 'Add a pinch more salt and seasoning.')]],
	['lemon juice', [s('Lime juice', [[1, null, 'lime juice']], 'Same amount.'), s('White wine vinegar', [[0.5, null, 'white wine vinegar']], 'Sharper, so use half.')]],
	['sugar', [s('Honey', [[0.75, null, 'honey']], 'Add it to the wet ingredients. Browns faster.'), s('Maple syrup', [[0.75, null, 'maple syrup']], 'Add it to the wet ingredients.')]],
	['olive oil', [s('Avocado oil', [[1, null, 'avocado oil']], 'Handles high heat well.'), s('Canola oil', [[1, null, 'canola oil']], 'Neutral flavor.')]],
	['canola oil', [s('Avocado oil', [[1, null, 'avocado oil']], 'Handles high heat well.')]],
	['parsley', [s('Chives', [[1, null, 'chopped chives']], 'Light onion flavor.'), s('Dried parsley', [[1 / 3, null, 'dried parsley']], 'Use a third as much.')]],
	['kosher salt', [s('Table salt', [[0.5, null, 'table salt']], 'Finer and saltier by volume. Start with half and taste.')]]
];

export function swapsFor(name: string): Swap[] {
	const n = name.toLowerCase();
	return SWAPS.find(([key]) => n.includes(key))?.[1] ?? [];
}
