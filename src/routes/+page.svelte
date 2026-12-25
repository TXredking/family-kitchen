<script lang="ts">
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import { duration, picture } from '#lib/client/format.ts';
	import { totalMinutes } from '#lib/core/recipe.ts';
	let { data } = $props();
	let q = $state('');
	let list = $state(untrack(() => page.url.searchParams.get('list') ?? 'all'));
	let sort = $state('name');
	type R = (typeof data.recipes)[number];
	const lists: [string, string, (r: R) => boolean][] = [
		['all', 'All', () => true],
		['fav', 'My favorites', (r) => r.favorite],
		['short', 'Family shortlist', (r) => r.shortlisted],
		['new', 'Not tried yet', (r) => !r.timesCooked],
		['check', 'To check', (r) => r.needsCheck]
	];
	const sorts: Record<string, (a: R, b: R) => number> = {
		name: (a, b) => a.name.localeCompare(b.name),
		rated: (a, b) => b.stars - a.stars,
		quick: (a, b) => totalMinutes(a) - totalMinutes(b),
		recent: (a, b) => (b.lastCooked ?? '').localeCompare(a.lastCooked ?? '')
	};
	const shown = $derived(
		data.recipes
			.filter(lists.find((l) => l[0] === list)![2])
			.filter((r) => [r.name, r.kind, ...r.ingredients.map((i) => i.name)].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
			.sort(sorts[sort])
	);
</script>

<div class="row"><h1>Recipes</h1><a class="btn main push" href="/recipes/new">Add recipe</a></div>
<div class="row tools"><input class="q" type="search" placeholder="Search by dish or ingredient" aria-label="Search recipes" bind:value={q} />
	<select class="sort" aria-label="Sort recipes" bind:value={sort}><option value="name">A to Z</option><option value="rated">Top rated</option><option value="quick">Quickest</option><option value="recent">Cooked lately</option></select></div>
<div class="row lists">{#each lists.filter(([id]) => id !== 'check' || data.recipes.some((r) => r.needsCheck) || list === 'check') as [id, label] (id)}<button class={{ on: list === id }} aria-pressed={list === id} onclick={() => (list = id)}>{label}</button>{/each}</div>
<div class="grid">
	{#each shown as r (r.id)}
		<a class="card" href="/recipes/{r.id}"><img src={picture(r)} alt="" loading="lazy" /><h3>{r.name}</h3>
			<span class="soft">{duration(totalMinutes(r))} · {r.stars ? `★ ${r.stars.toFixed(1)}` : 'No ratings'} · {r.timesCooked ? `cooked ${r.timesCooked}×` : 'not tried yet'}{r.favorite ? ' · ♥' : ''}{r.needsCheck ? ' · to check' : ''}</span></a>
	{:else}
		<p>{data.recipes.length ? 'No recipes match. Clear the search or pick another list.' : 'No recipes yet. Add one, or paste a link from a cooking site.'}</p>
	{/each}
</div>

<style>
	.tools{margin-top:18px}.q{flex:1 1 230px;width:auto}.sort{width:auto}.lists{margin-top:12px}
	.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:26px 20px;margin-top:22px}
	.card{text-decoration:none;border-radius:14px}
	img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px}
	h3{margin:12px 0 3px}
</style>
