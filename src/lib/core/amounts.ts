import type { Unit } from './types.ts';

const FRACTIONS: [number, string][] = [
	[0, ''], [1 / 8, '⅛'], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'],
	[2 / 3, '⅔'], [3 / 4, '¾'], [7 / 8, '⅞'], [1, '']
];

/** Nearest kitchen fraction. Never rounds a real amount down to nothing. */
export function toFraction(x: number): string {
	if (x <= 0) return '';
	let whole = Math.floor(x + 1e-9);
	const rest = x - whole;
	let best = FRACTIONS.reduce((a, f) => (Math.abs(f[0] - rest) < Math.abs(a[0] - rest) ? f : a));
	if (best[0] === 1) {
		whole++;
		best = FRACTIONS[0];
	}
	if (!whole && !best[1]) best = FRACTIONS[1];
	return (whole || '') + best[1];
}

/** An amount a cook can measure: moves between tsp, tbsp and cup when that stays accurate. */
export function formatAmount(qty: number, unit: Unit): string {
	if (!qty) return '';
	let x = qty;
	let u: Unit = unit;
	if (u === 'tsp' && x >= 3) [x, u] = [x / 3, 'tbsp'];
	// Only move up to cups when the result is a real cup measure (4½ tbsp is not ¼ cup).
	if (u === 'tbsp' && x >= 4 && (x > 12 || FRACTIONS.some(([f]) => f && Math.abs(f * 16 - x) < 0.15))) [x, u] = [x / 16, 'cup'];
	if (u === 'cup' && x < 0.24) [x, u] = [x * 16, 'tbsp'];
	if (u === 'tbsp' && x < 0.9) [x, u] = [x * 3, 'tsp'];
	if (u === 'g' || u === 'ml') return `${Math.max(1, Math.round(x))} ${u}`;
	if (u === 'oz') return `${Math.max(0.5, Math.round(x * 2) / 2)} oz`;
	return toFraction(x) + (u ? ` ${u}${u === 'cup' && x > 1.05 ? 's' : ''}` : '');
}

/** "1 1/2", "1½", "1.5" and "1,5" all become 1.5. NaN when it is not a number. */
export function parseAmount(text: string): number {
	const t = String(text).trim();
	if (!t) return 0;
	const vulgar: Record<string, number> = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 };
	const v = t.match(/^(\d+)?\s*([¼½¾⅓⅔⅛⅜⅝⅞])$/);
	if (v) return Number(v[1] ?? 0) + vulgar[v[2]];
	const f = t.match(/^(?:(\d+)\s+)?(\d+)\/([1-9]\d*)$/);
	if (f) return Number(f[1] ?? 0) + Number(f[2]) / Number(f[3]);
	return /^\d*[.,]?\d+$/.test(t) ? Number(t.replace(',', '.')) : NaN;
}

/**
 * An amount as a person would type it, for editing: 1/3, 1 1/2, 2. Kept to plain digits and a
 * slash so it is easy to change on a tablet keyboard, and parseAmount reads it back exactly.
 */
export function amountText(qty: number): string {
	if (!qty) return '';
	const whole = Math.floor(qty + 1e-9);
	const rest = qty - whole;
	if (rest < 1e-6) return String(whole);
	for (const d of [2, 3, 4, 8]) {
		const n = Math.round(rest * d);
		// Smaller denominators come first, so the fraction is already in lowest terms.
		if (n > 0 && n < d && Math.abs(rest - n / d) < 1e-3) return `${whole ? `${whole} ` : ''}${n}/${d}`;
	}
	return String(Math.round(qty * 1000) / 1000);
}
