<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto, invalidateAll } from '$app/navigation';
	import { shrinkPhoto } from '#lib/client/device.ts';
	import { day, duration, picture, today } from '#lib/client/format.ts';
	import { kitchen } from '#lib/client/kitchen.svelte.ts';
	import { formatAmount } from '#lib/core/amounts.ts';
	import { bySection, lineText, totalMinutes, type Line } from '#lib/core/recipe.ts';
	import { swapsFor } from '#lib/core/swaps.ts';
	import type { Swap } from '#lib/core/types.ts';
	import StepText from '#lib/components/StepText.svelte';
	let { data, form } = $props();
	const r = $derived(data.recipe);
	const servings = $derived(kitchen.servings(r));
	const ls = $derived(kitchen.lines(r));
	const mine = $derived(data.reviews.find((v) => v.memberId === data.member!.id));
	let stars = $derived(mine?.stars ?? 0);
	let photoError = $state('');
	let picker: HTMLInputElement;
	let logDialog: HTMLDialogElement;
	let swapDialog: HTMLDialogElement;
	let swapping = $state<Line | null>(null);
	let own = $state({ name: '', times: 1 });
	let unknown = $state(false);

	const setServings = (n: number) => (kitchen.s.servings[r.id] = Math.max(1, Math.min(40, n)));
	function choose(swap: Swap | null) {
		const all = (kitchen.s.swaps[r.id] ??= {});
		if (swap) all[swapping!.ingredient.name] = swap;
		else delete all[swapping!.ingredient.name];
		swapDialog.close();
	}
	function openSwap(l: Line) {
		swapping = l;
		own = { name: '', times: 1 };
		swapDialog.showModal();
	}
	async function photo(file: File | null | undefined) {
		if (file === undefined) return;
		photoError = '';
		try {
			const res = await fetch(`/recipes/${r.id}/photo`, file ? { method: 'POST', body: await shrinkPhoto(file), headers: { 'content-type': 'image/jpeg' } } : { method: 'DELETE' });
			if (!res.ok) throw new Error();
			await invalidateAll();
		} catch {
			photoError = 'That photo could not be saved. Try another one.';
		}
	}
	function plan() {
		if (!kitchen.s.plan.includes(r.id)) kitchen.s.plan.push(r.id);
		void goto('/plan');
	}
</script>

<svelte:head><title>{r.name}</title></svelte:head>
{#if r.needsCheck}<form class="note row check-me" method="POST" action="?/checked" {@attach enhance()}><span class="grow"><b>To check.</b> This came in with a bulk import, so nobody has looked it over yet. Check the amounts, steps and minutes against the original.</span><a class="btn" href="/recipes/{r.id}/edit">Edit</a><button class="main">Looks right</button></form>{/if}
<section class="hero">
	<figure><img src={picture(r)} alt={r.photo || r.sourcePhoto ? `Photo of ${r.name}` : ''} />{#if !r.photo && r.sourcePhoto && r.sourceUrl}<figcaption class="soft">Photo from {new URL(r.sourceUrl).hostname.replace(/^www\./, '')}</figcaption>{/if}</figure>
	<div class="stack">
		<h1>{r.name}</h1>
		<p class="soft">{r.kind} · {duration(totalMinutes(r))}{#if r.sourceUrl}&nbsp;· <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer">Original recipe</a>{/if} · {r.timesCooked ? `Cooked ${r.timesCooked}×${r.lastCooked ? `, last on ${day(r.lastCooked)}` : ''}` : 'Not tried yet'}</p>
		<div class="row"><a class="btn main" href="/recipes/{r.id}/cook">Start cooking</a><button onclick={plan}>Add to dinner plan</button></div>
		<div class="row">
			<form method="POST" action="?/favorite" {@attach enhance()}><button class={{ on: r.favorite }} aria-pressed={r.favorite}>{r.favorite ? '♥' : '♡'} Favorite</button></form>
			<form method="POST" action="?/shortlist" {@attach enhance()}><button class={{ on: r.shortlisted }} aria-pressed={r.shortlisted}>{r.shortlisted ? 'On the shortlist' : 'Add to shortlist'}</button></form>
		</div>
		<div class="row">
			<input bind:this={picker} type="file" accept="image/*" hidden onchange={(e) => { void photo(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} />
			<button onclick={() => picker.click()}>{r.photo ? 'Change your photo' : 'Add your photo'}</button>
			{#if r.photo}<button onclick={() => photo(null)}>Remove your photo</button>{/if}
			{#if r.sourcePhoto}<form method="POST" action="?/removeSitePhoto" {@attach enhance()}><button>Remove site photo</button></form>
			{:else if r.sourceUrl}<form method="POST" action="?/sitePhoto" {@attach enhance()}><button>Get the site’s photo</button></form>{/if}
			<a class="btn" href="/recipes/{r.id}/edit">Edit recipe</a>
			{#if r.sourceUrl}<a class="btn" href="/recipes/new?url={encodeURIComponent(r.sourceUrl)}&into={r.id}">Re-import</a>{/if}
		</div>
		{#if photoError || (form && 'photoError' in form)}<p class="error" role="alert">{photoError || form?.photoError}</p>{/if}
	</div>
</section>

<div class="cols">
	<section>
		<div class="row"><h2>Ingredients</h2><span class="row push servings"><button aria-label="Fewer servings" disabled={servings <= 1} onclick={() => setServings(servings - 1)}>−</button><b>{servings} serving{servings > 1 ? 's' : ''}</b><button aria-label="More servings" disabled={servings >= 40} onclick={() => setServings(servings + 1)}>+</button></span></div>
		{#if servings !== r.serves}<p class="note scaled">Written for {r.serves}. Amounts are scaled, but times are not: {servings > r.serves ? 'a bigger batch may need a second pan and longer cooking' : 'a smaller batch may cook faster'}, so check early. <button class="link" onclick={() => delete kitchen.s.servings[r.id]}>Back to {r.serves}</button></p>{/if}
		{#if r.tools?.length}<p class="tools"><b>You’ll need:</b> {r.tools.join(', ')}</p>{/if}
		{#each bySection(ls, (l) => l.ingredient.section) as part, p (p)}
			{#if part.title}<h3 class="part">{part.title}</h3>{/if}
			<ul class="list ings">
				{#each part.items as { item: l, index } (index)}
					<li><b class="amt">{l.parts.length > 1 ? 'Mix' : l.parts[0].amount}</b>
						<span class="grow">{#if l.swap}<mark>{l.parts.length > 1 ? lineText(l) : l.parts[0].name}</mark><br /><span class="soft">instead of {l.ingredient.name}. {l.swap.note}</span>{:else}{l.ingredient.name}{/if}</span>
						<button aria-label="Swap {l.ingredient.name}" onclick={() => openSwap(l)}>{l.swap ? 'Change' : 'Swap'}</button></li>
				{/each}
			</ul>
		{/each}
	</section>
	<section>
		<h2>Method</h2>
		{#each bySection(r.steps, (s) => s.section) as part, p (p)}
			{#if part.title}<h3 class="part">{part.title}</h3>{/if}
			<ol start={part.items[0].index + 1}>{#each part.items as { item: s, index } (index)}<li><StepText text={s.text} lines={ls} /> <span class="soft">{duration(s.minutes)}{s.handsOff ? ', hands-off' : ''}</span></li>{/each}</ol>
		{/each}
	</section>
</div>

<div class="cols">
	<section>
		<h2>Family reviews</h2>
		<form class="review" method="POST" action="?/review" {@attach enhance(() => ({ update }) => update({ reset: false }))}>
			<b>{data.member!.name}</b>
			<div class="stars" role="group" aria-label="Your rating">{#each [1, 2, 3, 4, 5] as n (n)}<button type="button" class={{ lit: n <= stars }} aria-label="{n} star{n > 1 ? 's' : ''}" aria-pressed={n === stars} onclick={() => (stars = stars === n ? 0 : n)}>★</button>{/each}</div>
			<input type="hidden" name="stars" value={stars} />
			<textarea name="note" rows="2" aria-label="Your notes" placeholder="What would you change next time?" value={mine?.note ?? ''}></textarea>
			<button>Save review</button>
		</form>
		{#each data.reviews.filter((v) => v !== mine) as v (v.memberId)}<div class="review"><b>{v.member}</b> <span class="lit" role="img" aria-label="{v.stars} of 5">{'★'.repeat(v.stars)}</span><p>{v.note}</p></div>{/each}
	</section>
	<section>
		<div class="row"><h2>Times we made it</h2><button class="push" onclick={() => { unknown = false; logDialog.showModal(); }}>Log a time</button></div>
		<ul class="list log">
			{#each data.log as l (l.id)}
				<li><span class="grow">{l.cookedOn ? day(l.cookedOn) : 'Date not known'} · {l.member ?? 'Someone'} · {l.servings} serving{l.servings > 1 ? 's' : ''}{#if l.swaps}<br /><span class="soft">Swapped: {l.swaps}</span>{/if}</span>
					<form method="POST" action="?/unlog" {@attach enhance()}><button name="id" value={l.id} aria-label="Remove this entry">Remove</button></form></li>
			{:else}<li class="soft">Nothing yet. Log a past meal, or finish cook mode to add one.</li>{/each}
		</ul>
	</section>
</div>

<dialog bind:this={logDialog}>
	<form class="stack" method="POST" action="?/log" {@attach enhance(() => async ({ result, update }) => { await update({ reset: false }); if (result.type === 'success') logDialog.close(); })}>
		<h2>When did you make it?</h2>
		<label class="field">Date<input type="date" name="date" max={today()} value={today()} disabled={unknown} /></label>
		<label class="check"><input type="checkbox" name="unknown" bind:checked={unknown} /> I don’t remember the date</label>
		<label class="field">Who cooked<select name="member">{#each data.members as m (m.id)}<option value={m.id} selected={m.id === data.member!.id}>{m.name}</option>{/each}</select></label>
		<label class="field">Servings<input type="number" name="servings" min="1" max="40" value={servings} required /></label>
		{#if form && 'error' in form}<p class="error" role="alert">{form.error}</p>{/if}
		<div class="row"><button class="main">Save</button><button type="button" onclick={() => logDialog.close()}>Cancel</button></div>
	</form>
</dialog>

<dialog bind:this={swapDialog}>
	{#if swapping}
		{const g = $derived(swapping.ingredient)}
		{const k = $derived(servings / r.serves)}
		<div class="stack">
			<h2>Swap {g.name}</h2>
			{#if g.qty}<p class="soft">For {servings}, the recipe uses {formatAmount(g.qty * k, g.unit)}.</p>{/if}
			{#each swapsFor(g.name) as o (o.label)}
				<button class="opt" onclick={() => choose(o)}><b>{o.label}</b><span>{o.parts.map(([m, u, n]) => `${formatAmount(g.qty * k * m, u ?? g.unit)} ${n}`.trim()).join(' + ')}</span><span class="soft">{o.note}</span></button>
			{:else}<p class="note">No built-in swap for this one. Add your own below.</p>{/each}
			<h3>Use something else</h3>
			<form class="row own" onsubmit={(e) => { e.preventDefault(); choose({ label: own.name.trim(), parts: [[own.times, null, own.name.trim()]], note: '' }); }}>
				<label class="field">Ingredient<input bind:value={own.name} maxlength="80" pattern=".*\S.*" required /></label>
				<label class="field">Amount<select bind:value={own.times}><option value={0.5}>Half as much</option><option value={0.75}>Three quarters</option><option value={1}>Same amount</option><option value={1.5}>1½ times</option><option value={2}>Twice as much</option></select></label>
				<button>Use it</button>
			</form>
			<div class="row">{#if swapping.swap}<button onclick={() => choose(null)}>Go back to the original</button>{/if}<button onclick={() => swapDialog.close()}>Close</button></div>
		</div>
	{/if}
</dialog>

<style>
	.hero{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:30px;align-items:center}
	.hero figure{margin:0}.hero img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px}.hero figcaption{margin-top:6px}
	.servings{gap:4px}.servings button{width:44px;padding:0;font-size:22px}.servings b{min-width:96px;text-align:center}
	.scaled{margin-top:12px}.amt{flex:0 0 88px}.part{margin-top:22px}.check-me{margin-bottom:22px}.tools{margin-top:12px}
	ol{padding-left:26px;margin:12px 0 0}ol li{padding:9px 0 9px 6px}ol li::marker{font-weight:600;color:var(--accent)}
	.review{border-top:1px solid var(--line);padding:12px 0;margin-top:12px}.review textarea{margin-block:4px 10px}
	.stars{display:flex}.stars button{border:0;background:none;padding:0;width:42px;font-size:30px;color:var(--line)}
	.lit,.stars .lit{color:var(--accent)}
	.opt{display:grid;justify-content:stretch;text-align:left;width:100%;padding:12px 14px;gap:2px;font-weight:400}
	.own{align-items:end}.own .field{flex:1 1 150px}
	@media(max-width:700px){.hero{grid-template-columns:minmax(0,1fr)}}
</style>
