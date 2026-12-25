import { describe, expect, it } from 'vitest';
import { amountText, formatAmount, parseAmount } from '#lib/core/amounts.ts';
import { parseHtml, parseIngredient, parseMealDb, parsePageText, parseStep, parseText } from '#lib/core/parse.ts';
import { bySection, cleanUrl, lines, lineText, pastedLink, stepNeeds, stepText, validateRecipe } from '#lib/core/recipe.ts';
import { schedule } from '#lib/core/schedule.ts';
import { swapsFor } from '#lib/core/swaps.ts';
import { cleanTools, findTools } from '#lib/core/tools.ts';
import { kindFromTags, parseCsv, readLinks, spreadBySite } from '#lib/core/links.ts';
import { SAMPLES } from '#lib/server/samples.ts';

const sample = (art: string) => SAMPLES.find((r) => r.art === art)!;

describe('amounts', () => {
	it.each([[0.125, 'cup', '2 tbsp'], [1.875, 'cup', '1⅞ cups'], [6, 'tsp', '2 tbsp'], [4.5, 'tbsp', '4½ tbsp'], [4, 'tbsp', '¼ cup'], [3, '', '3'], [0, 'tsp', ''], [0.01, 'tsp', '⅛ tsp'], [2.98, 'cup', '3 cups'], [250.4, 'g', '250 g']] as const)('%s %s reads as "%s"', (q, u, out) => expect(formatAmount(q, u)).toBe(out));
	it('reads the ways people write numbers', () => {
		expect(['1 1/2', '1½', '1.5', '1,5', '½', ''].map(parseAmount)).toEqual([1.5, 1.5, 1.5, 1.5, 0.5, 0]);
		expect(parseAmount('some')).toBeNaN();
		expect(parseAmount('1/0')).toBeNaN();
	});
	it('shows amounts for editing as fractions a person would type, and reads them back exactly', () => {
		const qs = [1 / 3, 1.5, 2 / 3, 0.25, 2.75, 0.375, 3, 0.2, 0];
		expect(qs.map(amountText)).toEqual(['1/3', '1 1/2', '2/3', '1/4', '2 3/4', '3/8', '3', '0.2', '']);
		qs.slice(0, 8).forEach((q) => expect(parseAmount(amountText(q))).toBeCloseTo(q, 3));
	});
});

describe('scaling and swaps', () => {
	const p = sample('pancakes');
	it('scales by servings', () => expect(lineText(lines(p, 8)[0])).toBe('4 cups all-purpose flour'));
	it('swaps an ingredient in the list and the method, and leaves butter alone', () => {
		const ls = lines(p, 4, { buttermilk: swapsFor('buttermilk')[0] });
		expect(lineText(ls[5])).toBe('1⅞ cups milk + 2 tbsp lemon juice');
		expect(stepText(p.steps[1].text, ls)).toBe('In another bowl, whisk the milk and lemon juice, eggs and butter.');
	});
	it('offers buttermilk swaps for buttermilk, not butter swaps', () => expect(swapsFor('Buttermilk')[0].label).toBe('Milk and lemon juice'));
	it('finds what a step needs', () => expect(stepNeeds(p.steps[0].text, lines(p)).map((l) => l.ingredient.name)).toEqual(['all-purpose flour', 'sugar', 'baking powder', 'baking soda', 'salt']));
});

describe('timing several dishes', () => {
	const dishes = SAMPLES.map((r, id) => ({ id, steps: r.steps }));
	const sets = [[0, 1], [0, 1, 4], [2, 3, 4, 5], [0, 1, 2, 3, 4, 5], [0], []];
	it.each(sets.map((s) => [s]))('dishes %j: one cook, right order, no food left waiting', (ids) => {
		const plan = schedule(ids.map((i) => dishes[i]));
		const active = plan.events.filter((e) => !e.handsOff);
		for (const a of active) for (const b of active) if (a !== b) expect(a.start < b.end && b.start < a.end).toBe(false);
		for (const id of ids) {
			const ev = plan.events.filter((e) => e.recipeId === id).sort((a, b) => a.step - b.step);
			expect(ev).toHaveLength(dishes[id].steps.length);
			ev.forEach((e, i) => {
				if (!i) return;
				expect(e.start).toBeGreaterThanOrEqual(ev[i - 1].end);
				const before = dishes[id].steps[i - 1];
				if (before.handsOff && !before.loose) expect(e.start).toBe(ev[i - 1].end);
			});
		}
		expect(plan.events.every((e) => e.start >= 0 && e.end <= plan.length)).toBe(true);
	});
	it('serves steak and potatoes within three minutes of each other', () => {
		const plan = schedule([dishes[0], dishes[1]]);
		const ends = [0, 1].map((id) => Math.max(...plan.events.filter((e) => e.recipeId === id).map((e) => e.end)));
		expect(Math.abs(ends[0] - ends[1])).toBeLessThanOrEqual(3);
	});
});

describe('reading recipes', () => {
	it.each([['▢ 1 ½ cups yellow cornmeal', 1.5, 'cup', 'yellow cornmeal'], ['1-2 tablespoons sugar', 1, 'tbsp', 'sugar'], ['200g butter, melted', 200, 'g', 'butter, melted'], ['1 (15 oz) can corn', 1, '', '(15 oz) can corn'], ['Salt to taste', 0, '', 'Salt to taste'], ['2 garlic cloves', 2, '', 'garlic cloves'], ['1/2 lb. shrimp', 0.5, 'lb', 'shrimp'], ['2 and 1/4 cups flour', 2.25, 'cup', 'flour'], ['1 and ½ teaspoons cornstarch', 1.5, 'tsp', 'cornstarch']] as const)('%s', (raw, qty, unit, name) => expect(parseIngredient(raw)).toEqual({ qty, unit, name }));
	it('reads step times', () => {
		expect(parseStep('3. Bake for 20 to 25 minutes.')).toEqual({ text: 'Bake for 20 to 25 minutes.', minutes: 20, handsOff: true });
		expect(parseStep('Simmer 1 hour')).toMatchObject({ minutes: 60, handsOff: true });
		expect(parseStep('Chop the onion')).toMatchObject({ minutes: 5, handsOff: false });
	});
	it('reads schema.org data, nested and double-encoded', () => {
		const r = parseHtml(`<script type="application/ld+json">{bad</script><script type='application/ld+json'>{"@graph":[{"@type":"WebPage"},{"@type":["Recipe"],"name":"Soup &amp;amp; <i>rice</i>","recipeYield":["6 bowls"],"recipeCategory":"Side Dish","recipeIngredient":["2 cups rice"],"recipeInstructions":[{"@type":"HowToSection","name":"Cook","itemListElement":[{"@type":"HowToStep","text":"<p>Simmer 1 hour.</p>"}]}]}]}</script>`, 'https://example.com/a');
		expect(r).toMatchObject({ name: 'Soup & rice', serves: 6, kind: 'Side', sourceUrl: 'https://example.com/a', ingredients: [{ qty: 2, unit: 'cup', name: 'rice' }], steps: [{ text: 'Simmer 1 hour.', minutes: 60 }] });
		expect(parseHtml('<p>No recipe</p>')).toBeNull();
	});
	it('reads the parts of a recipe from a recipe plugin and from HowToSection', () => {
		const ld = JSON.stringify({ '@type': 'Recipe', name: 'Eibrot', recipeIngredient: ['1 cup cream', '1/3 cup mascarpone', '2 cups flour', '3 eggs'], recipeInstructions: [{ '@type': 'HowToSection', name: 'Whipped topping', itemListElement: [{ '@type': 'HowToStep', text: 'Whip the cream.' }] }, { '@type': 'HowToSection', name: 'Bread', itemListElement: [{ '@type': 'HowToStep', text: 'Bake 40 minutes.' }] }] });
		const wprm = `<style>.wprm-recipe-ingredients-container li{margin:0}</style><div class="wprm-recipe-ingredients-container"><h3 class="wprm-recipe-header">Ingredients</h3><div class="wprm-recipe-ingredient-group"><h4 class="wprm-recipe-group-name">Whipped topping</h4><ul><li class="wprm-recipe-ingredient">a</li><li class="wprm-recipe-ingredient">b</li></ul></div><div class="wprm-recipe-ingredient-group"><h4 class="wprm-recipe-group-name">Bread</h4><ul><li class="wprm-recipe-ingredient">c</li><li class="wprm-recipe-ingredient">d</li></ul></div></div><div class="wprm-recipe-instructions-container"><li>x</li></div>`;
		const r = parseHtml(`<script type="application/ld+json">${ld}</script>${wprm}`)!;
		expect(r.ingredients.map((i) => i.section)).toEqual(['Whipped topping', 'Whipped topping', 'Bread', 'Bread']);
		expect(r.steps.map((x) => x.section)).toEqual(['Whipped topping', 'Bread']);
		// A count that does not match the data is ignored rather than guessed at.
		const off = parseHtml(`<script type="application/ld+json">${ld}</script>${wprm.replace('<li class="wprm-recipe-ingredient">d</li>', '')}`)!;
		expect(off.ingredients.every((i) => !i.section)).toBe(true);
	});
	it('reads headings inside the ingredient list as parts', () => {
		const r = parseHtml(`<script type="application/ld+json">{"@type":"Recipe","name":"Croissant Bread Pudding","recipeIngredient":["1/2 cup raisins","4 croissants, split","CUSTARD:","3 large eggs","STREUSEL:","1/2 cup flour"],"recipeInstructions":"Bake 45 minutes."}</script>`)!;
		expect(r.ingredients.map((i) => [i.name, i.section ?? ''])).toEqual([['raisins', ''], ['croissants, split', ''], ['large eggs', 'Custard'], ['flour', 'Streusel']]);
	});
	it('reads parts from pasted text, and drops a part that is the whole recipe', () => {
		const r = parseText('Pumpkin bread\nIngredients\nFor the bread:\n2 cups flour\n3 eggs\nFor the icing:\n1 cup sugar\nInstructions\nFor the bread:\nBake 40 minutes.\nIcing:\nWhisk the sugar.');
		expect(r.ingredients.map((i) => [i.name, i.section])).toEqual([['flour', 'Bread'], ['eggs', 'Bread'], ['sugar', 'Icing']]);
		expect(r.steps.map((x) => x.section)).toEqual(['Bread', 'Icing']);
		expect(parseText('Soup\nIngredients\nSoup:\n1 onion\nSteps\nCook it.').ingredients[0].section).toBeUndefined();
	});
	it('groups parts in order and finds what a step needs within its own part', () => {
		expect(bySection([{ s: '' }, { s: 'A' }, { s: 'A' }], (x) => x.s).map((g) => [g.title, g.items.map((i) => i.index)])).toEqual([['', [0]], ['A', [1, 2]]]);
		const ls = lines({ serves: 2, ingredients: [{ qty: 1, unit: 'cup', name: 'sugar', section: 'Bread' }, { qty: 2, unit: 'cup', name: 'sugar', section: 'Icing' }] });
		expect(stepNeeds('Whisk the sugar.', ls, 'Icing').map(lineText)).toEqual(['2 cups sugar']);
		expect(stepNeeds('Whisk the sugar.', ls)).toHaveLength(2);
	});
	it('takes tracking tags off a link', () => {
		expect(cleanUrl('https://x.substack.com/p/meatballs?utm_source=post-email-title&publication_id=1&post_id=2&isFreemail=true&utm_medium=email')).toBe('https://x.substack.com/p/meatballs');
		expect(cleanUrl('https://example.com/r?id=5&utm_campaign=a#wprm-recipe-container-1')).toBe('https://example.com/r?id=5');
	});
	it('finds the link in whatever was pasted or shared', () => {
		expect(pastedLink('Great chili! https://example.com/chili?x=1.')).toBe('https://example.com/chili?x=1');
		expect(pastedLink('  https://example.com/a  ')).toBe('https://example.com/a');
		expect(pastedLink('Chili\nIngredients\n1 onion\n2 cans beans\nSteps\nCook. https://example.com')).toBe('');
		expect(pastedLink('2 cups flour')).toBe('');
	});
	it('reads a recipe written as a plain blog post, without the menu or footer', () => {
		const html = `<script type="application/ld+json">{"@type":"Article","headline":"Spoonbread"}</script><nav><ul><li>Shop</li><li>2 for 1 sale</li></ul></nav><style>.rte p{margin:0}</style>
			<div class="rte has-padding-top"><p>Recipe by a friend.</p><p>This creamy spoonbread is a great side.</p><p>2 1/2 cups milk<br> 1/4 cup <strong>butter</strong>, plus more<br>1 teaspoon(s) baking powder</p><p>Heat the oven to 350°.</p><p>Bake for 50 minutes, until set.</p></div>
			<footer><div class="rte"><p>16604 Main Rd<br>Springs, TX 78620</p></div></footer>`;
		const r = parsePageText(html, 'https://example.com/spoonbread')!;
		expect(r.name).toBe('Spoonbread');
		expect(r.ingredients).toEqual([{ qty: 2.5, unit: 'cup', name: 'milk' }, { qty: 0.25, unit: 'cup', name: 'butter, plus more' }, { qty: 1, unit: 'tsp', name: 'baking powder' }]);
		expect(r.steps.map((x) => [x.text, x.minutes])).toEqual([['Heat the oven to 350°.', 5], ['Bake for 50 minutes, until set.', 50]]);
		expect(parsePageText('<div class="rte"><p>Just a story about corn.</p></div>')).toBeNull();
		const sub = parsePageText(`<div class="available-content"><div class="body markup"><p>Intro.</p><h2>Ingredients</h2><p><strong>Meatballs </strong></p><ul><li><p>1lb ground chicken</p></li></ul><p><strong>Broth</strong></p><ul><li><p>1 cup broth</p></li></ul><h2>Process</h2><ol><li><p>Simmer 10 minutes.</p></li></ol><p>Enjoy!</p><p>This is a reader-supported publication.</p><p>Subscribe</p><p>Previous Next</p></div></div>`)!;
		expect(sub.ingredients.map((i) => [i.name, i.section])).toEqual([['ground chicken', 'Meatballs'], ['broth', 'Broth']]);
		expect(sub.steps.map((x) => x.text)).toEqual(['Simmer 10 minutes.']);
		// No method heading, a long first ingredient, and a review widget.
		const cake = parsePageText(`<div class="rte"><p>5 star rating</p><p>Ingredients:</p><p>3 cups whole wheat einkorn flour, plus more for rolling out the dough later</p><p>113g spelt flour</p><p>Streusel:</p><p>50g sugar</p><p>Preheat an oven to 350F.</p><p>For the batter:</p><p>Mix it all together well.</p></div>`)!;
		expect(cake.ingredients.map((i) => [i.qty, i.name.split(',')[0], i.section ?? ''])).toEqual([[3, 'whole wheat einkorn flour', ''], [113, 'spelt flour', ''], [50, 'sugar', 'Streusel']]);
		expect(cake.steps.map((x) => [x.text, x.section ?? ''])).toEqual([['Preheat an oven to 350F.', ''], ['Mix it all together well.', 'Batter']]);
	});
	it('finds the page picture: the sharing image, else schema.org image', () => {
		const ld = (image: string) => `<script type="application/ld+json">{"@type":"Recipe","name":"A","image":${image},"recipeIngredient":["1 egg"],"recipeInstructions":"Boil it."}</script>`;
		expect(parseHtml(ld('["/img/a.jpg","https://cdn.example.com/b.jpg"]'), 'https://example.com/r')!.image).toBe('https://example.com/img/a.jpg');
		expect(parseHtml(ld('{"@type":"ImageObject","url":"https://cdn.example.com/c.webp"}'))!.image).toBe('https://cdn.example.com/c.webp');
		expect(parseHtml(`<meta property="og:image" content="https://cdn.example.com/og.jpg">${ld('"javascript:alert(1)"')}`)!.image).toBe('https://cdn.example.com/og.jpg');
	});
	it('reads pasted text', () => {
		const r = parseText('Cornbread\nServings: 8\nIngredients\n1x 2x 3x\n2 large eggs\nInstructions\n1. Heat the oven.\nBake 20 minutes.\nNotes\nGood with chili.');
		expect([r.name, r.serves, r.ingredients.length, r.steps.length]).toEqual(['Cornbread', 8, 1, 2]);
	});
	it('reads TheMealDB', () => {
		const r = parseMealDb({ idMeal: '1', strMeal: 'Stew', strCategory: 'Beef', strInstructions: 'STEP 1\r\nSimmer for 40 minutes.', strIngredient1: 'Beef', strMeasure1: '1 lb', strIngredient2: '', strMeasure2: ' ', strSource: null });
		expect(r).toMatchObject({ name: 'Stew', kind: 'Main', sourceUrl: 'https://www.themealdb.com/meal/1', ingredients: [{ qty: 1, unit: 'lb', name: 'Beef' }], steps: [{ minutes: 40 }] });
		expect(r.steps).toHaveLength(1);
	});
});

describe('tools', () => {
	it('finds tools the recipe mentions, under one name each', () => {
		expect(findTools(['Pressure Cooker Egg Bites', 'Blend in a blender, pour into silicone molds and cook in the Instant Pot.'])).toEqual(['pressure cooker', 'blender', 'silicone molds']);
		expect(findTools(['Blitz with an immersion blender.'])).toEqual(['immersion blender']);
		expect(findTools(['Grilled cheese in a skillet'])).toEqual([]);
	});
	it('tidies a list: usual names, no repeats', () => expect(cleanTools(['Instant Pot', 'pressure cooker', ' Cake Tester ', ''])).toEqual(['pressure cooker', 'cake tester']));
	it('reads tools from schema.org and the steps', () => {
		const r = parseHtml(`<script type="application/ld+json">{"@type":"Recipe","name":"Soup","tool":[{"@type":"HowToTool","name":"Ladle"}],"recipeIngredient":["1 onion"],"recipeInstructions":"Blend with a stick blender."}</script>`)!;
		expect(r.tools).toEqual(['ladle', 'immersion blender']);
		expect(parseText('Toast\nIngredients\n1 slice bread\nSteps\nToast it.').tools).toBeUndefined();
	});
});

describe('lists of links', () => {
	it('reads CSV, quotes and all', () => expect(parseCsv('a,"b, c","say ""hi"""\r\n1,2,3\n\n')).toEqual([['a', 'b, c', 'say "hi"'], ['1', '2', '3']]));
	it('reads a bookmarks export by its url and tags columns', () => {
		const csv = 'id,title,excerpt,url,tags\n1,"Eibrot, sweet","See https://other.example/x",https://a.example/eibrot?utm_source=x,"breakfast, sweet"\n2,Dup,,https://a.example/eibrot,\n3,Bad,,notalink,';
		expect(readLinks(csv)).toEqual([{ url: 'https://a.example/eibrot', tags: ['breakfast', 'sweet'] }]);
	});
	it('reads pasted lines or any text with links in it', () => expect(readLinks('https://a.example/1\nsee https://b.example/2.\nhttps://a.example/1').map((l) => l.url)).toEqual(['https://a.example/1', 'https://b.example/2']));
	it('guesses a type from tags', () => expect([['breakfast', 'sweet'], ['drinks'], ['ancient_grains'], []].map(kindFromTags)).toEqual(['Dessert', 'Drink', null, null]));
	it("spreads one site's links out", () => expect(spreadBySite(['https://a.x/1', 'https://a.x/2', 'https://a.x/3', 'https://b.x/1'].map((url) => ({ url }))).map((l) => l.url)).toEqual(['https://a.x/1', 'https://b.x/1', 'https://a.x/2', 'https://a.x/3']));
});

describe('validation', () => {
	it('accepts every sample', () => SAMPLES.forEach((r) => expect(validateRecipe(r)).toHaveProperty('recipe')));
	it('keeps a web picture link and drops anything else', () => {
		const base = { name: 'x', serves: 2, ingredients: [{ name: 'egg', qty: 1 }], steps: [{ text: 'a', minutes: 1 }] };
		expect((validateRecipe({ ...base, image: 'https://cdn.example.com/a.jpg' }) as { recipe: { image?: string } }).recipe.image).toBe('https://cdn.example.com/a.jpg');
		expect((validateRecipe({ ...base, image: 'file:///etc/passwd' }) as { recipe: object }).recipe).not.toHaveProperty('image');
	});
	it('keeps parts, and leaves them out when empty', () => {
		const v = validateRecipe({ name: 'x', serves: 2, ingredients: [{ name: 'egg', qty: 1, section: ' Icing ' }, { name: 'milk', qty: 1, section: '' }], steps: [{ text: 'a', minutes: 1, section: 'Icing' }] }) as { recipe: { ingredients: object[]; steps: object[] } };
		expect(v.recipe.ingredients).toEqual([{ qty: 1, unit: '', name: 'egg', section: 'Icing' }, { qty: 1, unit: '', name: 'milk' }]);
		expect(v.recipe.steps[0]).toMatchObject({ section: 'Icing' });
	});
	it.each([[null, 'name'], [{ name: 'x', serves: 0 }, 'Servings'], [{ name: 'x', serves: 2, sourceUrl: 'javascript:alert(1)' }, 'link'], [{ name: 'x', serves: 2, ingredients: [{ name: 'egg', qty: null }] }, 'amount'], [{ name: 'x', serves: 2, ingredients: [{ name: 'egg', qty: 1 }], steps: [{ text: 'a', minutes: 0 }] }, 'minutes']])('refuses %j', (raw, word) => expect((validateRecipe(raw) as { error: string }).error).toContain(word));
});
