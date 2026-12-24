/**
 * Tools and devices a recipe needs, by name, so recipes can later be matched against what the
 * kitchen owns. Only tools some kitchens lack are listed: no bowls, knives or saucepans.
 * Each entry is the name shown, then the words recipes use for it.
 */
const TOOLS: [string, RegExp][] = [
	['pressure cooker', /pressure[- ]cooker|instant ?pot|multi-?cooker/i],
	['slow cooker', /slow[- ]cooker|crock-?pot/i],
	['air fryer', /air[- ]fryer/i],
	['rice cooker', /rice cooker/i],
	['stand mixer', /stand mixer|kitchenaid/i],
	['hand mixer', /hand mixer|electric (?:hand )?mixer/i],
	['food processor', /food processor/i],
	['immersion blender', /immersion blender|stick blender|hand blender/i],
	['blender', /(?<!immersion |stick |hand )\bblender\b/i],
	['spice grinder', /spice grinder|coffee grinder/i],
	['mortar and pestle', /mortar and pestle/i],
	['dutch oven', /dutch oven/i],
	['cast-iron skillet', /cast[- ]iron (?:skillet|pan)/i],
	['wok', /\bwok\b/i],
	['grill', /\bgrill\b|grill pan/i],
	['smoker', /\bsmoker\b/i],
	['deep fryer', /deep fryer/i],
	['sous vide', /sous[- ]vide/i],
	['waffle iron', /waffle (?:iron|maker)/i],
	['bread machine', /bread machine/i],
	['ice cream maker', /ice cream (?:maker|machine)/i],
	['pasta machine', /pasta (?:machine|maker|roller)/i],
	['spiralizer', /spiralizer/i],
	['mandoline', /mandoline/i],
	['kitchen scale', /kitchen scale|digital scale/i],
	['thermometer', /thermometer/i],
	['silicone molds', /silicone (?:egg bite )?molds?|egg bite molds?/i],
	['muffin tin', /muffin (?:tin|pan)/i],
	['loaf pan', /loaf pan/i],
	['springform pan', /springform/i],
	['bundt pan', /bundt pan/i],
	['piping bag', /piping bag/i]
];

/** The known tools mentioned in these texts, in list order. */
export const findTools = (texts: string[]): string[] => {
	const all = texts.join('\n');
	return TOOLS.filter(([, re]) => re.test(all)).map(([name]) => name);
};

/** A tool's usual name ("Instant Pot" is a pressure cooker), or the name as given, tidied. */
export function toolName(raw: string): string {
	const t = raw.replace(/\s+/g, ' ').trim();
	return TOOLS.find(([, re]) => re.test(t))?.[0] ?? t.toLowerCase();
}

/** Tidied, without repeats or blanks, at most 20. */
export function cleanTools(list: string[]): string[] {
	const out: string[] = [];
	for (const raw of list) {
		const n = toolName(String(raw)).slice(0, 60);
		if (n && !out.includes(n)) out.push(n);
	}
	return out.slice(0, 20);
}
