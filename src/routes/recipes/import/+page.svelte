<script lang="ts">
	import { readLinks, spreadBySite, type Link } from '#lib/core/links.ts';
	type Row = Link & { state: 'waiting' | 'reading' | 'saved' | 'exists' | 'failed'; id?: number; name?: string; note?: string };
	let text = $state('');
	let photos = $state(true);
	let rows = $state<Row[]>([]);
	let running = $state(false);
	let stop = false;
	const links = $derived(readLinks(text));
	const count = (s: Row['state']) => rows.filter((r) => r.state === s).length;
	const done = $derived(rows.length > 0 && !running && rows.every((r) => r.state !== 'waiting' && r.state !== 'reading'));
	const failedText = $derived(rows.filter((r) => r.state === 'failed').map((r) => `${r.url}\t${r.note}`).join('\n'));

	async function file(f: File | undefined) {
		if (f) text = await f.text();
	}
	/** One link at a time with a pause, so sites do not take it for a bot. Stop takes effect between links. */
	async function start() {
		rows = spreadBySite(links).map((l) => ({ ...l, state: 'waiting' }));
		running = true;
		stop = false;
		for (const [i, r] of rows.entries()) {
			if (stop) break;
			if (i) await new Promise((ok) => setTimeout(ok, 1500));
			r.state = 'reading';
			try {
				const res = await fetch('/recipes/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: r.url, tags: r.tags, photo: photos }) });
				if (!res.ok) throw new Error(res.status === 401 ? 'Signed out. Sign in and start again.' : `The app answered ${res.status}.`);
				const out = await res.json();
				r.state = out.status;
				r.id = out.id;
				r.name = out.name;
				r.note = out.status === 'failed' ? out.reason : out.status === 'exists' ? 'Already saved' : out.guessed ? 'Read from the page text' : '';
			} catch (e) {
				r.state = 'failed';
				r.note = e instanceof Error ? e.message : 'Something went wrong.';
			}
		}
		rows.filter((r) => r.state === 'waiting').forEach((r) => (r.note = 'Not started'));
		running = false;
	}
	const host = (u: string) => new URL(u).hostname.replace(/^www\./, '');
</script>

<svelte:head><title>Import many links</title></svelte:head>
<div class="narrow stack">
	<h1>Import many links</h1>
	{#if !rows.length}
		<p class="soft">Paste links, one per line, or choose a file: a list of links, or a bookmarks export (CSV) from Raindrop, Pocket or a browser. Links you already saved are skipped.</p>
		<label class="field">Links<textarea rows="8" bind:value={text} placeholder="https://…"></textarea></label>
		<label class="field">Or a file<input type="file" accept=".csv,.txt,.html,text/csv,text/plain,text/html" onchange={(e) => file(e.currentTarget.files?.[0])} /></label>
		<label class="check"><input type="checkbox" bind:checked={photos} /> Save each site’s photo too</label>
		<p class="note">Recipes are saved straight away and marked <b>To check</b>, since nobody looks at them first. Find them under To check on the recipe list. About {Math.max(1, Math.round((links.length * 4) / 60))} minute{links.length * 4 > 90 ? 's' : ''} for {links.length} link{links.length === 1 ? '' : 's'}; keep this page open.</p>
		<div class="row"><button class="main" onclick={start} disabled={!links.length}>Import {links.length || ''} link{links.length === 1 ? '' : 's'}</button><a class="btn push" href="/recipes/new">Back</a></div>
	{:else}
		<p aria-live="polite"><b>{count('saved')}</b> saved · {count('exists')} already saved · {count('failed')} not imported{running ? ` · ${count('waiting') + count('reading')} to go` : ''}</p>
		{#if running}<div><button onclick={() => (stop = true)}>Stop after this one</button></div>{/if}
		{#if done}<div class="row"><a class="btn main" href="/?list=check">See the recipes to check</a><button onclick={() => { rows = []; text = ''; }}>Import more</button></div>{/if}
		<ul class="list">
			{#each rows as r (r.url)}
				<li class={r.state}><span class="mark" aria-hidden="true">{r.state === 'saved' ? '✓' : r.state === 'exists' ? '=' : r.state === 'failed' ? '✕' : r.state === 'reading' ? '…' : '·'}</span>
					<span class="grow">{#if r.id}<a href="/recipes/{r.id}">{r.name}</a>{:else}<a href={r.url} target="_blank" rel="noopener noreferrer">{host(r.url)}</a>{/if}{#if r.note}<br /><span class="soft">{r.note}</span>{/if}</span></li>
			{/each}
		</ul>
		{#if done && failedText}<label class="field">Not imported, to copy (paste one link at a time into Add recipe to try the text instead)<textarea rows="5" readonly value={failedText}></textarea></label>{/if}
	{/if}
</div>

<style>
	.mark{flex:0 0 28px;text-align:center;font-weight:700}.saved .mark{color:var(--ink)}.failed .mark{color:var(--red)}.waiting{opacity:.55}
	.list a{overflow-wrap:anywhere}
</style>
