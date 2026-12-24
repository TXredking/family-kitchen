<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { amountText, parseAmount } from '#lib/core/amounts.ts';
	import { bySection } from '#lib/core/recipe.ts';
	import { KINDS, UNITS, type RecipeInput } from '#lib/core/types.ts';
	let { recipe, error = '', cancel, into }: { recipe: RecipeInput; error?: string; cancel: string; into?: number } = $props();
	function editable() {
		const c = $state.snapshot(recipe) as RecipeInput;
		return {
			...c,
			toolsText: (c.tools ?? []).join(', '),
			useImage: !!c.image,
			ingredients: (c.ingredients.length ? c.ingredients : [{ qty: 1, unit: '' as const, name: '' }]).map((g, key) => ({ ...g, section: g.section ?? '', was: g.name, amount: amountText(g.qty), key })),
			steps: (c.steps.length ? c.steps : [{ text: '', minutes: 5, handsOff: false }]).map((s, key) => ({ ...s, section: s.section ?? '', key }))
		};
	}
	// The form owns its copy. Pages remount it with {#key} when a different recipe arrives.
	const d = $state(untrack(editable));
	let key = 10000;
	const ingParts = $derived(bySection(d.ingredients, (g) => g.section));
	const stepParts = $derived(bySection(d.steps, (s) => s.section));
	const newIngredient = (section: string) => ({ qty: 0, unit: '' as const, name: '', was: '', amount: '1', section, key: key++ });
	const newStep = (section: string) => ({ text: '', minutes: 5, handsOff: false, section, key: key++ });
	/** A recipe in two parts, such as bread and its icing. The first part keeps what is there. */
	function addPart(list: { section: string }[], make: (section: string) => { section: string }) {
		const used = new Set(list.map((x) => x.section));
		let n = used.size + 1;
		while (used.has(`Part ${n}`)) n++;
		list.push(make(`Part ${n}`));
	}
	const payload = $derived(JSON.stringify({
		...d,
		tools: d.toolsText.split(',').map((t) => t.trim()).filter(Boolean),
		image: d.useImage ? d.image : undefined,
		// An untouched amount keeps its exact value. NaN turns into null, which the server reports.
		ingredients: d.ingredients.map(({ amount, unit, name, word, was, qty, section }) => ({ unit, name, section, word: name === was ? word : undefined, qty: amount === amountText(qty) ? qty : parseAmount(amount) }))
	}));
</script>

<form method="POST" action="?/save" {@attach enhance(() => ({ update }) => update({ reset: false }))}>
	{#if d.image}
		<div class="site">
			<img src={d.image} alt="" referrerpolicy="no-referrer" class={{ off: !d.useImage }} />
			<label class="check"><input type="checkbox" bind:checked={d.useImage} /> Save this photo from the site</label>
		</div>
	{/if}
	<label class="field">Name<input bind:value={d.name} maxlength="120" required /></label>
	<div class="row two">
		<label class="field">Type<select bind:value={d.kind}>{#each KINDS as k (k)}<option>{k}</option>{/each}</select></label>
		<label class="field">Servings<input type="number" min="1" max="40" bind:value={d.serves} required /></label>
	</div>
	<label class="field">Link to the original (optional)<input type="url" bind:value={d.sourceUrl} /></label>
	<label class="field">Tools it needs (optional, separated by commas)<input bind:value={d.toolsText} placeholder="pressure cooker, blender" autocomplete="off" /></label>

	<h2>Ingredients</h2>
	{#each ingParts as part, p (p)}
		{#if ingParts.length > 1 || part.title}
			<input class="part" aria-label="Name of this part" placeholder="Name this part, such as Icing" maxlength="80" value={part.title} oninput={(e) => part.items.forEach(({ item }) => (item.section = e.currentTarget.value))} />
		{/if}
		{#each part.items as { item: g, index } (g.key)}
			<div class="ing">
				<input aria-label="Amount" inputmode="text" autocomplete="off" placeholder="1 1/2" bind:value={g.amount} />
				<select aria-label="Unit" bind:value={g.unit}>{#each UNITS as u (u)}<option value={u}>{u || 'each'}</option>{/each}</select>
				<input aria-label="Ingredient" placeholder="Ingredient" bind:value={g.name} />
				<button type="button" aria-label="Remove {g.name || 'ingredient'}" onclick={() => d.ingredients.splice(index, 1)}>×</button>
			</div>
		{/each}
		<button type="button" onclick={() => d.ingredients.splice(part.items[part.items.length - 1].index + 1, 0, newIngredient(part.title))}>Add ingredient{ingParts.length > 1 && part.title ? ` to ${part.title}` : ''}</button>
	{/each}
	<button type="button" class="quiet" onclick={() => addPart(d.ingredients, newIngredient)}>Add a part, such as an icing</button>

	<h2>Steps</h2>
	<p class="soft">Hands-off steps get a timer. The dinner plan uses the minutes to time dishes together.</p>
	{#each stepParts as part, p (p)}
		{#if stepParts.length > 1 || part.title}
			<input class="part" aria-label="Name of this part" placeholder="Name this part, such as Icing" maxlength="80" value={part.title} oninput={(e) => part.items.forEach(({ item }) => (item.section = e.currentTarget.value))} />
		{/if}
		{#each part.items as { item: s, index: i } (s.key)}
			<div class="step">
				<textarea aria-label="Step {i + 1}" rows="2" placeholder="What to do" bind:value={s.text}></textarea>
				<div class="row">
					<label class="check"><input class="min" type="number" min="1" max="1440" bind:value={s.minutes} /> min</label>
					<label class="check"><input type="checkbox" bind:checked={s.handsOff} /> Hands-off</label>
					{#if s.handsOff}<label class="check"><input type="checkbox" bind:checked={s.loose} /> Can wait longer</label>
					{:else if i}<label class="check"><input type="checkbox" bind:checked={s.tight} /> Right after the last step</label>{/if}
					<button class="push" type="button" aria-label="Remove step {i + 1}" onclick={() => d.steps.splice(i, 1)}>×</button>
				</div>
			</div>
		{/each}
		<button type="button" onclick={() => d.steps.splice(part.items[part.items.length - 1].index + 1, 0, newStep(part.title))}>Add step{stepParts.length > 1 && part.title ? ` to ${part.title}` : ''}</button>
	{/each}
	<button type="button" class="quiet" onclick={() => addPart(d.steps, newStep)}>Add a part, such as an icing</button>

	<input type="hidden" name="recipe" value={payload} />
	{#if into}<input type="hidden" name="into" value={into} />{/if}
	{#if error}<p class="error" role="alert">{error}</p>{/if}
	<div class="row"><button class="main">Save recipe</button><a class="btn" href={cancel}>Cancel</a></div>
</form>

<style>
	form>:global(*+*){margin-top:14px}
	h2{padding-top:14px}
	.two .field{flex:1}
	.part{font:700 20px/1.2 var(--head);border-width:0 0 1.5px;border-radius:0;padding-inline:0;margin-top:22px}
	.quiet{border-style:dashed}
	.site{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.site img{width:160px;aspect-ratio:4/3;object-fit:cover;border-radius:10px}.site img.off{opacity:.35}
	.ing{display:grid;grid-template-columns:84px 96px minmax(0,1fr) 44px;gap:8px}
	.ing button,.step button{width:44px;padding:0}
	form>.ing+.ing{margin-top:8px}
	.step{border-top:1px solid var(--line);padding-top:12px}
	.min{width:84px}
	@media(max-width:560px){.ing{grid-template-columns:62px 82px minmax(0,1fr) 40px;gap:6px}}
</style>
