import type { Step } from './types.ts';

export interface PlanEvent {
	recipeId: number;
	step: number;
	/** Minutes from the start of the plan. */
	start: number;
	end: number;
	handsOff: boolean;
}
export interface Plan {
	events: PlanEvent[];
	length: number;
}
interface Dish {
	id: number;
	steps: Step[];
}

/**
 * Times several dishes so they finish together, for one cook.
 *
 * Works backwards from serving. Steps that cannot be separated form a block: a hands-off
 * step starts as soon as the one before it ends, and the step after it starts as soon as it
 * ends (food must come out of the oven on time) unless the wait is `loose`. A block moves
 * earlier, a minute at a time, until none of its hands-on steps overlaps another dish's.
 * The shortest dish is placed first, so it stays closest to serving.
 */
export function schedule(dishes: Dish[]): Plan {
	const busy: [number, number][] = [];
	const events: PlanEvent[] = [];
	const total = (d: Dish) => d.steps.reduce((a, s) => a + s.minutes, 0);

	for (const dish of [...dishes].sort((a, b) => total(a) - total(b))) {
		const blocks: number[][] = [];
		dish.steps.forEach((s, i) => {
			const prev = dish.steps[i - 1];
			const joined = prev && (s.tight || s.handsOff || (prev.handsOff && !prev.loose));
			if (joined) blocks[blocks.length - 1].push(i);
			else blocks.push([i]);
		});
		let limit = 0;
		for (const block of blocks.reverse()) {
			const length = block.reduce((a, i) => a + dish.steps[i].minutes, 0);
			let end = limit;
			while (clashes(block, end - length)) end--;
			let t = end - length;
			for (const i of block) {
				const s = dish.steps[i];
				events.push({ recipeId: dish.id, step: i, start: t, end: t + s.minutes, handsOff: s.handsOff });
				if (!s.handsOff) busy.push([t, t + s.minutes]);
				t += s.minutes;
			}
			limit = end - length;
		}
		function clashes(block: number[], start: number): boolean {
			let t = start;
			for (const i of block) {
				const s = dish.steps[i];
				if (!s.handsOff && busy.some(([a, b]) => t < b && t + s.minutes > a)) return true;
				t += s.minutes;
			}
			return false;
		}
	}
	const first = Math.min(0, ...events.map((e) => e.start));
	for (const e of events) {
		e.start -= first;
		e.end -= first;
	}
	events.sort((a, b) => a.start - b.start || Number(a.handsOff) - Number(b.handsOff));
	return { events, length: -first };
}
