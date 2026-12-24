/**
 * What belongs to this device rather than the family: servings and swaps in use, the current
 * cooking step, running timers and the dinner plan. Kept in localStorage.
 */
import { lines, lineText, stepNeeds, stepText } from '#lib/core/recipe.ts';
import { schedule } from '#lib/core/schedule.ts';
import type { Recipe, SwapChoices } from '#lib/core/types.ts';
import { chime } from './device.ts';

export interface Timer {
	id: number;
	name: string;
	what: string;
	next: string;
	end: number;
	/** Seconds left, while paused. */
	left?: number;
}
export interface RunEvent {
	recipeId: number;
	recipe: string;
	text: string;
	needs: string;
	start: number;
	end: number;
	handsOff: boolean;
}
export interface Run {
	events: RunEvent[];
	length: number;
	dishes: { id: number; name: string; servings: number }[];
	/** Clock time of minute zero. */
	zero: number;
	/** 1 is real time. 60 plays a minute each second, for a preview. */
	speed: number;
	pausedAt?: number;
	prompted: number;
}
interface Saved {
	servings: Record<number, number>;
	swaps: Record<number, SwapChoices>;
	step: Record<number, number>;
	timers: Timer[];
	plan: number[];
	dinnerAt: string;
	run: Run | null;
}
const KEY = 'family-kitchen';
const fresh = (): Saved => ({ servings: {}, swaps: {}, step: {}, timers: [], plan: [], dinnerAt: '18:30', run: null });

class Kitchen {
	s = $state<Saved>(fresh());
	now = $state(Date.now());
	/** Set after the saved state loads, so an empty state is never written over it. */
	ready = $state(false);
	private rang = 0;

	load() {
		try {
			Object.assign(this.s, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
		} catch {
			/* start fresh */
		}
		this.ready = true;
	}
	save() {
		if (!this.ready) return;
		try {
			localStorage.setItem(KEY, JSON.stringify(this.s));
		} catch {
			/* private browsing: works until the tab closes */
		}
	}
	servings = (r: Recipe) => this.s.servings[r.id] ?? r.serves;
	lines = (r: Recipe) => lines(r, this.servings(r), this.s.swaps[r.id]);
	swapSummary = (r: Recipe) =>
		this.lines(r).filter((l) => l.swap).map((l) => `${l.parts.map((p) => p.name).join(' + ')} for ${l.ingredient.name}`).join('; ');

	startTimer(name: string, what: string, next: string, minutes: number) {
		this.s.timers.push({ id: Date.now(), name, what, next, end: Date.now() + minutes * 6e4 });
	}
	removeTimer(id: number) {
		this.s.timers = this.s.timers.filter((t) => t.id !== id);
	}
	addMinute(t: Timer) {
		if (t.left !== undefined) t.left += 60;
		else t.end += 6e4;
	}
	pauseTimer(t: Timer) {
		if (t.left !== undefined) {
			t.end = Date.now() + t.left * 1000;
			t.left = undefined;
		} else t.left = (t.end - Date.now()) / 1000;
	}
	secondsLeft = (t: Timer) => t.left ?? (t.end - this.now) / 1000;

	startRun(recipes: Recipe[], zero: number, speed: number) {
		const plan = schedule(recipes);
		const by = new Map(recipes.map((r) => [r.id, r]));
		const events = plan.events.map((e): RunEvent => {
			const r = by.get(e.recipeId)!;
			const ls = this.lines(r);
			const text = r.steps[e.step].text;
			return { recipeId: r.id, recipe: r.name, text: stepText(text, ls), needs: stepNeeds(text, ls, r.steps[e.step].section).map(lineText).join(', '), start: e.start, end: e.end, handsOff: e.handsOff };
		});
		this.s.run = { events, length: plan.length, dishes: recipes.map((r) => ({ id: r.id, name: r.name, servings: this.servings(r) })), zero, speed, prompted: 0 };
	}
	/** Minutes since the plan began. Negative before it starts. */
	get minute(): number {
		const r = this.s.run;
		return r ? (((r.pausedAt ?? this.now) - r.zero) / 6e4) * r.speed : 0;
	}
	pauseRun() {
		const r = this.s.run;
		if (!r) return;
		if (r.pausedAt) {
			r.zero += Date.now() - r.pausedAt;
			r.pausedAt = undefined;
		} else r.pausedAt = Date.now();
	}
	delayRun(minutes: number) {
		if (this.s.run) this.s.run.zero += (minutes * 6e4) / this.s.run.speed;
	}
	tick() {
		this.now = Date.now();
		if (this.now - this.rang > 2500 && this.s.timers.some((t) => this.secondsLeft(t) <= 0)) {
			this.rang = this.now;
			chime(3);
		}
		const r = this.s.run;
		if (!r) return;
		const due = r.events.filter((e) => !e.handsOff && e.start <= this.minute).length;
		if (due > r.prompted) {
			r.prompted = due;
			if (this.minute < r.length + 1) chime(2);
		}
	}
}
export const kitchen = new Kitchen();
