<script lang="ts">
	let { data } = $props();
</script>

<h1>Find recipes</h1>
<form class="row"><input type="search" name="q" value={data.q} placeholder="Curry, lasagna, salmon" aria-label="Search TheMealDB" required /><button class="main">Search</button><a class="btn" href="/recipes/new">Import from a link</a></form>
{#if data.problem}<p class="error" role="alert">{data.problem}</p>
{:else if data.q && !data.hits.length}<p>Nothing for “{data.q}”. This is a small collection, so try a simpler word, or import from a link.</p>{/if}
<div class="grid">{#each data.hits as m (m.id)}<a href="/recipes/new?mealdb={m.id}">{#if m.thumb}<img src={m.thumb} alt="" loading="lazy" />{/if}<h3>{m.name}</h3><span class="soft">{m.area}</span></a>{/each}</div>
<p class="soft foot">Recipes from <a href="https://www.themealdb.com" target="_blank" rel="noopener noreferrer">TheMealDB</a>. You check each one before it is saved.</p>

<style>
	form{margin:18px 0}input{flex:1 1 220px;width:auto}
	.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:22px 18px}.grid a{text-decoration:none}
	img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px}h3{margin:10px 0 2px}.foot{margin-top:28px}
</style>
