import { formatAmount } from './amounts.ts';
import { cleanTools } from './tools.ts';
import { KINDS, UNITS, type Ingredient, type RecipeInput, type Step, type Swap, type SwapChoices } from './types.ts';

export interface Line {
	ingredient: Ingredient;
	swap?: Swap;
	parts: { amount: string; name: string }[];
}
type Scalable = Pick<RecipeInput, 'serves' | 'ingredients'>;

/** Ingredient lines for the chosen servings and swaps. */
export function lines(recipe: Scalable, servings = recipe.serves, swaps: SwapChoices = {}): Line[] {
	const factor = servings / recipe.serves;
	return recipe.ingredients.map((ingredient) => {
		const swap = swaps[ingredient.name];
		const parts = swap
			? swap.parts.map(([m, unit, name]) => ({ amount: formatAmount(ingredient.qty * factor * m, unit ?? ingredient.unit), name }))
			: [{ amount: formatAmount(ingredient.qty * factor, ingredient.unit), name: ingredient.name }];
		return { ingredient, swap, parts };
	});
}

export const lineText = (l: Line) => l.parts.map((p) => `${p.amount} ${p.name}`.trim()).join(' + ');
export const totalMinutes = (r: { steps: Step[] }) => r.steps.reduce((a, s) => a + s.minutes, 0);
export const stepWord = (i: Ingredient) => (i.word || i.name.split(',')[0]).trim();

const wholeWord = (word: string) =>
	new RegExp(`(?<!\\p{L})${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'giu');

export interface Segment {
	text: string;
	swapped: boolean;
}
/** A step's text, with swapped ingredients replaced and marked. */
export function stepSegments(text: string, ls: Line[]): Segment[] {
	let out: Segment[] = [{ text, swapped: false }];
	for (const l of ls) {
		if (!l.swap || !stepWord(l.ingredient)) continue;
		const to = l.parts.map((p) => p.name.split(',')[0]).join(' and ');
		out = out.flatMap((seg) => {
			if (seg.swapped) return [seg];
			const bits = seg.text.split(wholeWord(stepWord(l.ingredient)));
			return bits.flatMap((b, i) => [...(i ? [{ text: to, swapped: true }] : []), ...(b ? [{ text: b, swapped: false }] : [])]);
		});
	}
	return out;
}
export const stepText = (text: string, ls: Line[]) => stepSegments(text, ls).map((s) => s.text).join('');

/** The ingredient lines a step mentions. With a section, only that part's lines, if the part has any. */
export function stepNeeds(text: string, ls: Line[], section = ''): Line[] {
	const own = section ? ls.filter((l) => l.ingredient.section === section) : [];
	return (own.length ? own : ls).filter((l) => stepWord(l.ingredient) && wholeWord(stepWord(l.ingredient)).test(text));
}

/** Consecutive items grouped by section, in order. One group with an empty title when there are no sections. */
export function bySection<T>(items: T[], section: (x: T) => string | undefined): { title: string; items: { item: T; index: number }[] }[] {
	const out: { title: string; items: { item: T; index: number }[] }[] = [];
	items.forEach((item, index) => {
		const title = section(item) ?? '';
		if (!out.length || out[out.length - 1].title !== title) out.push({ title, items: [] });
		out[out.length - 1].items.push({ item, index });
	});
	return out;
}

/** Checks untrusted input. Returns a clean recipe or a message for the person. */
export function validateRecipe(raw: unknown): { recipe: RecipeInput } | { error: string } {
	const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
	const list = (x: unknown) => (Array.isArray(x) ? x : []).filter((v) => v && typeof v === 'object') as Record<string, unknown>[];
	const str = (x: unknown, max: number) => String(x ?? '').trim().slice(0, max);
	const name = str(r.name, 120);
	if (!name) return { error: 'Give the recipe a name.' };
	const serves = Math.round(Number(r.serves));
	if (!(serves >= 1 && serves <= 40)) return { error: 'Servings must be 1 to 40.' };
	const sourceUrl = str(r.sourceUrl, 2000);
	if (sourceUrl && !isWebUrl(sourceUrl)) return { error: 'The link should start with https://' };
	const ingredients: Ingredient[] = [];
	for (const g of list(r.ingredients).slice(0, 100)) {
		const n = str(g.name, 200);
		if (!n) continue;
		const qty = Number(g.qty);
		if (g.qty === null || !(qty >= 0 && qty <= 100000)) return { error: `Check the amount for ${n}. Use a number like 1.5 or 1 1/2.` };
		const unit = UNITS.find((u) => u === g.unit) ?? '';
		const word = str(g.word, 80);
		const section = str(g.section, 80);
		ingredients.push({ qty, unit, name: n, ...(word && { word }), ...(section && { section }) });
	}
	if (!ingredients.length) return { error: 'Add at least one ingredient.' };
	const steps: Step[] = [];
	for (const s of list(r.steps).slice(0, 100)) {
		const text = str(s.text, 2000);
		if (!text) continue;
		const minutes = Math.round(Number(s.minutes));
		if (!(minutes >= 1 && minutes <= 1440)) return { error: 'Each step needs minutes, from 1 to 1440.' };
		const section = str(s.section, 80);
		steps.push({ text, minutes, handsOff: !!s.handsOff, tight: !!s.tight, loose: !!s.loose, ...(section && { section }) });
	}
	if (!steps.length) return { error: 'Add at least one step.' };
	const tools = cleanTools((Array.isArray(r.tools) ? r.tools : []).filter((t) => typeof t === 'string'));
	const image = str(r.image, 2000);
	return { recipe: { name, kind: KINDS.find((k) => k === r.kind) ?? 'Main', serves, sourceUrl, ingredients, steps, ...(tools.length && { tools }), ...(image && isWebUrl(image) && { image }) } };
}

export function isWebUrl(text: string): boolean {
	try {
		return /^https?:$/.test(new URL(text).protocol);
	} catch {
		return false;
	}
}

/**
 * The web link in something a person pasted or shared ("Great chili! https://..."), or '' when
 * it is not a link but a recipe's text. Long text with a link in it is a recipe, not a link.
 */
export function pastedLink(text: string): string {
	const t = text.trim();
	if (t.length > 600 || t.split('\n').length > 4) return '';
	const m = t.match(/https?:\/\/[^\s<>"']+/i);
	return m && isWebUrl(m[0].replace(/[).,!?]+$/, '')) ? m[0].replace(/[).,!?]+$/, '') : '';
}

/** A link without tracking tags (utm_*, fbclid and the like), so the same page is recognised again. */
export function cleanUrl(link: string): string {
	try {
		const u = new URL(link);
		for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid$|gclid$|mc_[ce]id$|isFreemail$|publication_id$|post_id$|r$|triedRedirect$)/i.test(k)) u.searchParams.delete(k);
		if (u.hash.startsWith('#wprm') || u.hash.startsWith('#recipe')) u.hash = '';
		return u.href;
	} catch {
		return link;
	}
}
