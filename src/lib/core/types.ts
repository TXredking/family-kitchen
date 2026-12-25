export const UNITS = ['', 'tsp', 'tbsp', 'cup', 'oz', 'lb', 'g', 'ml'] as const;
export type Unit = (typeof UNITS)[number];
export const KINDS = ['Main', 'Side', 'Breakfast', 'Dessert', 'Snack', 'Drink'] as const;
export type Kind = (typeof KINDS)[number];

export interface Ingredient {
	/** 0 means "no amount given", such as "salt to taste". */
	qty: number;
	unit: Unit;
	name: string;
	/** The word the steps use for it ("steaks"). Falls back to the name. */
	word?: string;
	/** The part of the recipe it belongs to ("For the icing"). Missing when the recipe has one part. */
	section?: string;
}
export interface Step {
	text: string;
	minutes: number;
	/** The food cooks or rests on its own, so the cook is free. */
	handsOff: boolean;
	/** Must start the moment the previous step ends, even though both are hands-on. */
	tight?: boolean;
	/** A hands-off wait that may safely run longer than its minutes. */
	loose?: boolean;
	/** The part of the recipe it belongs to. Missing when the recipe has one part. */
	section?: string;
}
export interface RecipeInput {
	name: string;
	kind: Kind;
	serves: number;
	sourceUrl: string;
	ingredients: Ingredient[];
	steps: Step[];
	/** Tools and devices it needs ("pressure cooker"). Missing or empty when none are known. */
	tools?: string[];
	/** On import only: the page's picture, to download on save. Never stored as a link. */
	image?: string;
}
export interface Recipe extends RecipeInput {
	id: number;
	photo: string;
	/** Saved from the page it was imported from. The family's own photo comes first. */
	sourcePhoto: string;
	/** Saved by a bulk import and not yet checked by a person. */
	needsCheck: boolean;
	art: string;
}
/** [multiplier of the original amount, unit or null to keep the original's, name] */
export type SwapPart = [number, Unit | null, string];
export interface Swap {
	label: string;
	parts: SwapPart[];
	note: string;
}
/** Chosen swaps, keyed by the original ingredient's name. */
export type SwapChoices = Record<string, Swap>;
