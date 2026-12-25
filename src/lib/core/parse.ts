/** Reads recipes by rules only: schema.org data in a page's HTML, or plain pasted text. */
import { parseAmount } from './amounts.ts';
import { cleanTools, findTools } from './tools.ts';
import type { Ingredient, RecipeInput, Step, Unit } from './types.ts';

const NUM = String.raw`\d+\s+\d+\/\d+|\d+\/\d+|\d*\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?`;
const UNIT_WORDS: [Unit, RegExp][] = [
	['tsp', /^(?:tsps?|teaspoons?)\b\.?\s*(?:of\s+)?/i],
	['tbsp', /^(?:tbsps?|tbs|tablespoons?)\b\.?\s*(?:of\s+)?/i],
	['cup', /^cups?\b\.?\s*(?:of\s+)?/i],
	['oz', /^(?:oz|ounces?)\b\.?\s*(?:of\s+)?/i],
	['lb', /^(?:lbs?|pounds?)\b\.?\s*(?:of\s+)?/i],
	['g', /^(?:g|grams?)\b\.?\s*(?:of\s+)?/i],
	['ml', /^(?:ml|millilit(?:er|re)s?)\b\.?\s*(?:of\s+)?/i]
];
const tidy = (t: string) => t.replace(/^[\s▢□☐•·*\-–—]+/, '').replace(/⁄/g, '/').replace(/\s+/g, ' ').trim();

/** "1 ½ cups flour" becomes 1.5 cup flour. A range ("1-2 tbsp") keeps the lower number. */
export function parseIngredient(raw: string): Ingredient {
	// "2 and 1/4 cups" is 2 1/4 cups.
	let t = tidy(raw).replace(/^(\d+)\s+and\s+(\d+\/\d+|[¼½¾⅓⅔⅛⅜⅝⅞])/i, '$1 $2').replace(/\b([a-z]+)\(s\)/gi, '$1s');
	const m = t.match(new RegExp(`^(${NUM})`));
	if (!m) return { qty: 0, unit: '', name: t };
	const qty = parseAmount(m[1].replace(/(\d)\s+([¼½¾⅓⅔⅛⅜⅝⅞])/, '$1$2'));
	t = t.slice(m[0].length).trim().replace(new RegExp(`^(?:-|–|to\\s)\\s*(?:${NUM})\\s*`, 'i'), '');
	let unit: Unit = '';
	for (const [u, re] of UNIT_WORDS) {
		const x = t.match(re);
		if (x) {
			unit = u;
			t = t.slice(x[0].length);
			break;
		}
	}
	return { qty: Math.round((qty || 0) * 1e4) / 1e4, unit, name: t.trim() };
}

/** Takes the first time mentioned (the lower end of a range, so you check early). 5 minutes if none. */
export function parseStep(raw: string): Step {
	const text = tidy(raw).replace(/^(?:step\s*)?\d+\s*[.):]\s*/i, '');
	const x = text.match(/(\d+)(?:\s*(?:-|–|to)\s*\d+)?\s*(minutes?|mins?|hours?|hrs?)\b/i);
	const minutes = x ? Math.max(1, Math.min(1440, Number(x[1]) * (/^h/i.test(x[2]) ? 60 : 1))) : 5;
	const handsOff = !!x && /\b(bake|roast|simmer|rest|chill|refrigerate|marinate|rise|steam|braise|let|sit|soak|proof)\b/i.test(text);
	return { text, minutes, handsOff };
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', deg: '°', frac12: '½', frac14: '¼', frac34: '¾', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', eacute: 'é', egrave: 'è', ntilde: 'ñ' };
const decode = (t: string) =>
	t.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z0-9]+));/gi, (all, hex, dec, name) => {
		if (name) return ENTITIES[name.toLowerCase()] ?? all;
		const code = hex ? parseInt(hex, 16) : Number(dec);
		return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
	});
/** Some sites encode their data twice, so decode twice, then drop tags. The result is plain text. */
const plain = (x: unknown) =>
	decode(decode(String(x ?? ''))).replace(/<br\s*\/?>|<\/(?:p|li)>/gi, '\n').replace(/<[^>]*>/g, '').replace(/[ \t\u00a0]+/g, ' ').trim();

type Json = Record<string, unknown>;
const arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : x === undefined || x === null ? [] : [x]);

function findRecipe(x: unknown, depth = 0): Json | null {
	if (!x || typeof x !== 'object' || depth > 12) return null;
	const o = x as Json;
	if (arr(o['@type']).some((t) => /(^|\/)Recipe$/.test(String(t)))) return o;
	for (const v of Object.values(o)) {
		const hit = findRecipe(v, depth + 1);
		if (hit) return hit;
	}
	return null;
}
/** Steps with the section they sit in. HowToSection names the part ("For the icing"). */
function instructionLines(x: unknown, section = ''): { text: string; section: string }[] {
	if (typeof x === 'string') return plain(x).split(/\n+/).map((text) => ({ text, section }));
	if (Array.isArray(x)) return x.flatMap((y) => instructionLines(y, section));
	const o = (x ?? {}) as Json;
	if (o.itemListElement) return instructionLines(o.itemListElement, arr(o['@type']).includes('HowToSection') ? sectionName(o.name) : section);
	return o.text || o.name ? [{ text: plain(o.text || o.name), section }] : [];
}
/** "CUSTARD:" becomes "Custard". */
const sectionName = (x: unknown) => {
	let t = plain(x).replace(/\s*:$/, '').trim().replace(/^for the\s+(?=\S)/i, '').slice(0, 80);
	if (t) t = t.charAt(0).toUpperCase() + t.slice(1);
	return /\p{Ll}/u.test(t) ? t : t.charAt(0) + t.slice(1).toLowerCase();
};
/** A heading inside an ingredient list ("CUSTARD:", "For the streusel:"), not an ingredient. */
const isHeading = (t: string) => /^[^\d¼½¾⅓⅔⅛⅜⅝⅞]{2,60}:$/.test(t.trim());

/**
 * schema.org has no ingredient groups, so read them from the recipe plugin's own markup
 * (WP Recipe Maker, Tasty Recipes): headings and list items in page order. Only used when the
 * count of items matches the data exactly, so a mismatch never puts a line in the wrong part.
 */
const GROUPED: [string, string][] = [['wprm-recipe-ingredients-container', 'wprm-recipe-instructions-container'], ['tasty-recipes-ingredients', 'tasty-recipes-instructions']];
export function ingredientSections(html: string, count: number): string[] | null {
	// Match the class in an element, not the same name in the page's CSS.
	const find = (name: string, from = 0) => html.slice(from).search(new RegExp(`class=["'][^"']*\\b${name}\\b`));
	for (const [from, to] of GROUPED) {
		const start = find(from);
		if (start < 0) continue;
		const end = find(to, start);
		const box = html.slice(start, end > 0 ? start + end : start + 200000);
		const out: string[] = [];
		let current = '';
		for (const m of box.matchAll(/<h[2-6]\b[^>]*>([\s\S]*?)<\/h[2-6]>|<li\b/gi)) {
			if (m[1] === undefined) out.push(current);
			else {
				const name = sectionName(m[1]);
				if (!/^ingredients\b/i.test(name)) current = name;
			}
		}
		if (out.length === count && out.some(Boolean)) return out;
	}
	return null;
}
const servings = (x: unknown) => Math.max(1, Math.min(40, Number(plain(arr(x)[0]).match(/\d+/)?.[0] ?? 4)));

const withSection = <T extends object>(x: T, section?: string): T => (section ? { ...x, section } : x);

/** Tools listed by the page, plus known tools the recipe's name, ingredients and steps mention. */
function withTools(r: RecipeInput, listed: string[] = []) {
	const tools = cleanTools([...listed, ...findTools([r.name, ...r.ingredients.map((i) => i.name), ...r.steps.map((s) => s.text)])]);
	if (tools.length) r.tools = tools;
	else delete r.tools;
}

/** One named part is not a split ("Pumpkin bread" for the whole recipe), so it is dropped. */
function dropLoneSection(r: RecipeInput) {
	for (const list of [r.ingredients, r.steps] as { section?: string }[][]) if (new Set(list.map((x) => x.section ?? '')).size < 2) list.forEach((x) => delete x.section);
}
const empty = (sourceUrl = ''): RecipeInput => ({ name: '', kind: 'Main', serves: 4, sourceUrl, ingredients: [], steps: [] });

/** The schema.org Recipe that most cooking sites put in their pages. Null if there is none. */
export function parseHtml(html: string, sourceUrl = ''): RecipeInput | null {
	for (const m of html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
		let data: unknown;
		try {
			data = JSON.parse(m[1].trim().replace(/^<!--|-->$/g, '').replace(/[\u0000-\u001f]+/g, ' '));
		} catch {
			continue;
		}
		const o = findRecipe(data);
		if (!o) continue;
		const out = empty(sourceUrl);
		out.name = plain(o.name).slice(0, 120);
		out.serves = servings(o.recipeYield);
		const raw = arr(o.recipeIngredient ?? o.ingredients);
		const sections = ingredientSections(html, raw.length);
		// Without plugin groups, headings inside the list itself ("CUSTARD:") start parts.
		let heading = '';
		out.ingredients = raw.flatMap((x, i) => {
			const t = plain(x);
			if (!sections && isHeading(t)) {
				heading = sectionName(t);
				return [];
			}
			return [withSection(parseIngredient(t), sections?.[i] ?? heading)];
		}).filter((i) => i.name);
		out.steps = instructionLines(o.recipeInstructions).filter((x) => x.text.trim()).map((x) => withSection(parseStep(x.text), x.section));
		dropLoneSection(out);
		const listed = arr(o.tool).map((t) => plain(typeof t === 'object' && t ? (t as Json).name ?? (t as Json).text : t));
		const equipment = [...html.matchAll(/class=["'][^"']*\bwprm-recipe-equipment-name\b[^>]*>([\s\S]*?)<\/(?:div|span|a)>/gi)].map((m) => plain(m[1]));
		withTools(out, [...listed, ...equipment]);
		// The sharing image is usually the large hero photo; schema.org often lists a thumbnail first.
		const image = ogImage(html, sourceUrl) || imageUrl(o.image, sourceUrl);
		if (image) out.image = image;
		const kind = arr(o.recipeCategory).join(' ');
		if (/dessert/i.test(kind)) out.kind = 'Dessert';
		else if (/breakfast|brunch/i.test(kind)) out.kind = 'Breakfast';
		else if (/side/i.test(kind)) out.kind = 'Side';
		if (out.ingredients.length || out.steps.length) return out;
	}
	return null;
}

/** The opening words of a method step, used to spot where an unheaded method starts. */
const STEP_START = /^(preheat|heat|in a|in the|combine|mix|whisk|place|bring|add|stir|melt|line|grease|cook|bake|make|start|put|set|remove|pour|beat|cream|toss|sift|knead|roll|let|allow|cut|slice|chop|season|serve|transfer|spread|fill|fold|divide|blend|simmer|boil|warm|dissolve|soak|rinse|drain|prepare)\b/i;
/** An amount followed by a unit, such as "3 cups" or "113g". */
const AMOUNT_UNIT = /^[\d¼½¾⅓⅔⅛][\d\/\s.,¼½¾⅓⅔⅛-]*\s*(cups?|c\.|tbsps?|tablespoons?|tsps?|teaspoons?|g|grams?|kg|ml|l|oz|ounces?|lbs?|pounds?|pinch(es)?|cloves?|cans?|sticks?|large|medium|small)\b/i;

/** Text selected and copied from a recipe page. */
export function parseText(raw: string, sourceUrl = ''): RecipeInput {
	if (raw.includes('ld+json')) {
		const fromHtml = parseHtml(raw, sourceUrl);
		if (fromHtml) return fromHtml;
	}
	const out = empty(sourceUrl);
	const rows = raw.split(/\r?\n/).map(tidy).filter(Boolean);
	const hasHeads = rows.some((l) => /^ingredients\b/i.test(l) && l.length < 40);
	let part: '' | 'ingredients' | 'steps' | 'skip' = '';
	let section = '';
	for (const l of rows) {
		const short = l.length < 40;
		const sv = l.match(/\b(?:serves|servings|yields?|makes)\b\D{0,12}(\d+)/i) ?? l.match(/(\d+)\s*(?:servings|people)/i);
		if (sv && l.length < 60 && part !== 'steps') {
			out.serves = Math.max(1, Math.min(40, Number(sv[1])));
			continue;
		}
		if (short && /^ingredients\b/i.test(l)) { part = 'ingredients'; section = sectionName(l.replace(/^ingredients\b[\s:–-]*(?:for\b)?/i, '')); continue; }
		if (short && /^(instructions|directions|method|steps|preparation|process|procedure|how to make)\b/i.test(l)) { part = 'steps'; section = ''; continue; }
		if (short && /^(notes?|nutrition|equipment|video|comments|reviews)\b/i.test(l)) { part = 'skip'; continue; }
		if (/^(\d+x\s*)+$|^cook mode|^print\b|^(us customary|metric)|^step \d+$|^\d+$/i.test(l)) continue;
		// The end of a newsletter or blog post: subscribe boxes, share buttons, sign-offs.
		if (/\b(reader-supported|subscribe to|thanks for reading|leave a comment|sign up for)\b/i.test(l)) { part = 'skip'; continue; }
		if (/^(subscribe|share|previous|next|like|comment|restack|reply|enjoy|bon app[ée]tit|happy cooking)\b[\s\w!.]{0,14}$/i.test(l)) continue;
		// Review widgets: "5 star rating", "4.8 out of 5", "(23 reviews)".
		if (/\bstars?\b.{0,12}\brating\b|\bout of 5\b|^\(?\d+\s*(reviews?|ratings?|votes?)\)?$/i.test(l)) continue;
		if (!out.name && !part) { out.name = l.slice(0, 120); continue; }
		// "For the icing:" or "Icing:" starts a part of the recipe.
		if (/:$/.test(l) || ((part === 'ingredients' || part === 'steps') && short && /^for the\b/i.test(l))) {
			if (part === 'ingredients' || part === 'steps') section = sectionName(l);
			continue;
		}
		// Some posts go straight from the ingredient list into the method with no heading.
		if (part === 'ingredients' && out.ingredients.length >= 2 && STEP_START.test(l) && l.split(' ').length >= 4) { part = 'steps'; section = ''; }
		if (part === 'ingredients') out.ingredients.push(withSection(parseIngredient(l), section));
		else if (part === 'steps') out.steps.push(withSection(parseStep(l), section));
		else if (!hasHeads && part !== 'skip') {
			const looksLikeAmount = /^[\d¼½¾⅓⅔⅛]/.test(l) && !/^\d+\s*[.)]/.test(l) && l.split(' ').length < (AMOUNT_UNIT.test(l) ? 21 : 13);
			if (looksLikeAmount) out.ingredients.push(parseIngredient(l));
			else if (out.ingredients.length) out.steps.push(parseStep(l));
		}
	}
	dropLoneSection(out);
	withTools(out);
	return out;
}

/**
 * For pages with no recipe data, such as a recipe written as an ordinary blog post: find the
 * post's own text (not the menu or footer) and read it like pasted text. A best guess, so the
 * page says so. Each likely container is tried, and the one that reads as the most complete
 * recipe wins.
 */
const CONTAINERS = /<(article|main|div|section)\b[^>]*(?:itemprop=["']articleBody["']|class=["'][^"']*\b(?:entry-content|post-content|post-body|article-content|article__content|article-template__content|blog-post__content|recipe-content|available-content|body markup|rte)\b)[^>]*>|<(article)\b[^>]*>/gi;
export function parsePageText(html: string, sourceUrl = ''): RecipeInput | null {
	const page = html.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, '');
	const title = pageTitle(html);
	let best: RecipeInput | null = null;
	let score = 0;
	for (const m of [...page.matchAll(CONTAINERS)].slice(0, 40)) {
		const box = elementFrom(page, m.index!, (m[1] ?? m[2]).toLowerCase());
		const r = parseText(`${title}\n${htmlToLines(box)}`, sourceUrl);
		const n = Math.min(r.ingredients.length, 60) + Math.min(r.steps.length, 40);
		if (r.ingredients.length && r.steps.length && n > score) [best, score] = [r, n];
	}
	const image = ogImage(html, sourceUrl);
	if (best && image) best.image = image;
	return best;
}
/** The first picture in schema.org's image field: a link, a list, or an ImageObject. */
function imageUrl(x: unknown, base: string): string {
	for (const i of arr(x)) {
		const u = typeof i === 'string' ? i : typeof i === 'object' && i ? (i as Json).url ?? (i as Json).contentUrl : '';
		const abs = absoluteWebUrl(plain(u), base);
		if (abs) return abs;
	}
	return '';
}
/** The picture a page shows when it is shared. */
const ogImage = (html: string, base: string) =>
	absoluteWebUrl(decode(html.match(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)/i)?.[1] ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1] ?? ''), base);
function absoluteWebUrl(u: string, base: string): string {
	if (!u.trim()) return '';
	try {
		const url = new URL(u, base || undefined);
		return /^https?:$/.test(url.protocol) ? url.href.slice(0, 2000) : '';
	} catch {
		return '';
	}
}

/** The element that starts at `start`, through its matching closing tag. */
function elementFrom(html: string, start: number, tag: string): string {
	const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
	re.lastIndex = start;
	let depth = 0;
	for (let m = re.exec(html); m; m = re.exec(html)) {
		depth += m[1] ? -1 : 1;
		if (!depth) return html.slice(start, m.index + m[0].length);
	}
	return html.slice(start, start + 100000);
}
/** Headings, and lines that are bold all the way through ("Chicken Meatballs"), end in a colon so parseText reads them as parts. */
export const htmlToLines = (box: string) =>
	decode(box
		.replace(/<(h[2-6])\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, _t, inner) => `\n${inner.replace(/<[^>]*>/g, ' ').trim().replace(/:?$/, ':')}\n`)
		.replace(/<p\b[^>]*>\s*<(strong|b)\b[^>]*>([^<]{2,60})<\/\1>\s*<\/p>/gi, (_, _t, inner) => `\n${inner.trim().replace(/:?$/, ':')}\n`)
		.replace(/<br\s*\/?>|<\/(?:p|li|h[1-6]|div|tr)>/gi, '\n').replace(/<[^>]*>/g, ' '))
		.split('\n').map((l) => l.replace(/[ \t\u00a0]+/g, ' ').replace(/ ([,.;:!?)])/g, '$1').trim()).filter(Boolean).join('\n');
function pageTitle(html: string): string {
	for (const m of html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
		const h = m[1].match(/"headline"\s*:\s*"((?:[^"\\]|\\.)*)"/);
		if (h) return plain(JSON.parse(`"${h[1]}"`)).slice(0, 120);
	}
	const og = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i) ?? html.match(/<title>([^<]+)/i);
	return og ? plain(og[1]).replace(/\s+[|–-]\s+[^|–-]+$/, '').slice(0, 120) : '';
}

/** One meal from TheMealDB: ingredients sit in numbered fields, steps in one block of text. */
export function parseMealDb(m: Record<string, string | null>): RecipeInput {
	const source = m.strSource && /^https?:\/\//.test(m.strSource) ? m.strSource : `https://www.themealdb.com/meal/${m.idMeal}`;
	const out = empty(source);
	out.name = String(m.strMeal ?? '').slice(0, 120);
	const c = m.strCategory ?? '';
	out.kind = c === 'Dessert' || c === 'Breakfast' || c === 'Side' ? c : 'Main';
	for (let i = 1; i <= 20; i++) {
		const name = m[`strIngredient${i}`]?.trim();
		if (name) out.ingredients.push(parseIngredient(`${m[`strMeasure${i}`] ?? ''} ${name}`));
	}
	if (m.strMealThumb && /^https:\/\//.test(m.strMealThumb)) out.image = m.strMealThumb;
	out.steps = String(m.strInstructions ?? '').split(/\r?\n+/).map((x) => x.trim()).filter((x) => x && !/^(step\s*)?\d+[.):]?$/i.test(x)).map(parseStep);
	return out;
}
