/** Reading a list of recipe links: pasted lines, a plain text file, or a bookmarks export (CSV). */
import { cleanUrl, isWebUrl } from './recipe.ts';
import type { Kind } from './types.ts';

/** Rows of a CSV file, with quoted fields ("a, b" and "say ""hi""") read correctly. */
export function parseCsv(text: string): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let field = '';
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (quoted) {
			if (c === '"' && text[i + 1] === '"') (field += '"'), i++;
			else if (c === '"') quoted = false;
			else field += c;
		} else if (c === '"' && !field) quoted = true;
		else if (c === ',') row.push(field), (field = '');
		else if (c === '\n' || c === '\r') {
			if (c === '\r' && text[i + 1] === '\n') i++;
			row.push(field);
			if (row.some((f) => f.trim())) rows.push(row);
			(row = []), (field = '');
		} else field += c;
	}
	row.push(field);
	if (row.some((f) => f.trim())) rows.push(row);
	return rows;
}

export interface Link {
	url: string;
	/** Tags from a bookmarks export, used to guess the type when the page does not say. */
	tags: string[];
}
/**
 * The links in a file or pasted text, without repeats or tracking tags. A CSV with a "url" column
 * (a Raindrop, Pocket or browser bookmarks export) uses that column, and "tags" if there is one.
 * Anything else: every web link in it.
 */
export function readLinks(text: string): Link[] {
	const rows = parseCsv(text);
	const head = rows[0]?.map((h) => h.trim().toLowerCase()) ?? [];
	const at = head.indexOf('url');
	const found: Link[] =
		at >= 0
			? rows.slice(1).map((r) => ({ url: (r[at] ?? '').trim(), tags: (r[head.indexOf('tags')] ?? '').split(/[,;|]/).map((t) => t.trim().toLowerCase()).filter(Boolean) }))
			: [...text.matchAll(/https?:\/\/[^\s<>"',]+/gi)].map((m) => ({ url: m[0].replace(/[).!?]+$/, ''), tags: [] }));
	const seen = new Set<string>();
	return found.filter((l) => isWebUrl(l.url)).map((l) => ({ ...l, url: cleanUrl(l.url) })).filter((l) => !seen.has(l.url) && !!seen.add(l.url));
}

/** A type from bookmark tags, or null when they say nothing about it. */
export function kindFromTags(tags: string[]): Kind | null {
	const t = new Set(tags);
	if (['drinks', 'drink', 'cocktails', 'cocktail', 'beverage'].some((x) => t.has(x))) return 'Drink';
	if (['dessert', 'desserts', 'sweet', 'baking-sweet', 'cake', 'cookies'].some((x) => t.has(x))) return 'Dessert';
	if (['breakfast', 'brunch'].some((x) => t.has(x))) return 'Breakfast';
	if (['snack', 'snacks', 'appetizer'].some((x) => t.has(x))) return 'Snack';
	if (['side', 'sides', 'side dish'].some((x) => t.has(x))) return 'Side';
	return null;
}

/** Links reordered so one site's links are spread out, which is gentler on each site. */
export function spreadBySite<T extends { url: string }>(links: T[]): T[] {
	const by = new Map<string, T[]>();
	for (const l of links) {
		const host = new URL(l.url).hostname;
		by.set(host, [...(by.get(host) ?? []), l]);
	}
	const out: T[] = [];
	for (let round = 0; out.length < links.length; round++) for (const list of by.values()) if (list[round]) out.push(list[round]);
	return out;
}
