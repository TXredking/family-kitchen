<script lang="ts">
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { navigating } from '$app/state';
	import { parseText } from '#lib/core/parse.ts';
	import { pastedLink } from '#lib/core/recipe.ts';
	import type { RecipeInput } from '#lib/core/types.ts';
	import RecipeForm from '#lib/components/RecipeForm.svelte';
	let { data, form } = $props();
	const blank: RecipeInput = { name: '', kind: 'Main', serves: 4, sourceUrl: '', ingredients: [], steps: [] };
	let local = $state.raw<RecipeInput | null>(null);
	let text = $state(untrack(() => data.link));
	let nothing = $state(false);
	const draft = $derived(local ?? data.draft);
	const link = $derived(pastedLink(text));
	const reading = $derived(!!navigating.to);
	/** A link is read at once. Text waits for the button, since it may still be arriving. */
	function go() {
		nothing = false;
		if (link) return goto(`/recipes/new?url=${encodeURIComponent(link)}`);
		const r = parseText(text, data.link);
		nothing = !r.ingredients.length && !r.steps.length;
		if (!nothing) local = r;
	}
	function pasted(e: ClipboardEvent) {
		const t = e.clipboardData?.getData('text') ?? '';
		if (pastedLink(t) && !text.trim()) {
			e.preventDefault();
			text = t.trim();
			void go();
		}
	}
</script>

<div class="narrow stack">
	<h1>{data.into && data.draft ? `Re-import ${data.into.name}` : draft && draft !== blank ? 'Check and save' : 'Add recipe'}</h1>
	{#if draft}
		{#if data.into && !local}<p class="note">Saving replaces this recipe’s ingredients, steps and tools with what is below. Its name and type, reviews, cook log, favorites and your photo stay.</p>{/if}
		{#if data.existing}<p class="note">You already saved this one: <a href="/recipes/{data.existing.id}">{data.existing.name}</a>.</p>{/if}
		{#if draft !== blank}<p class="note">{#if data.guessed && !local}This page has no recipe data, so this was read from the page’s text. Check that nothing is missing or extra. {/if}Check the amounts, and the minutes most of all. Steps that gave no time are set to 5.</p>{/if}
		<RecipeForm recipe={draft} error={form?.error} cancel={data.into ? `/recipes/${data.into.id}` : '/'} into={local ? undefined : data.into?.id} />
	{:else}
		<label class="field">Paste a link, or the recipe’s text
			<!-- svelte-ignore a11y_autofocus -->
			<textarea rows={link || !text ? 3 : 10} bind:value={text} onpaste={pasted} autofocus placeholder="https://… or the recipe, from the title to the last step"></textarea></label>
		{#if data.problem && text.trim() === data.link}<p class="error" role="alert">{data.problem}</p>{/if}
		{#if nothing}<p class="error" role="alert">No ingredients or steps found in that text.</p>{/if}
		<div class="row"><button class="main" onclick={go} disabled={!text.trim() || reading}>{reading ? 'Reading…' : link ? 'Import from link' : 'Read this text'}</button><button class="push" onclick={() => (local = blank)}>Type it in myself</button></div>
		<p class="soft">Many links at once, or a bookmarks export? <a href="/recipes/import">Import many links</a>.</p>
		<p class="soft">On the iPad, the Add to Kitchen shortcut in the Share menu skips this page. See the README.</p>
	{/if}
</div>
