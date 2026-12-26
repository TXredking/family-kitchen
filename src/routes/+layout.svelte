<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { unlockSound } from '#lib/client/device.ts';
	import { kitchen } from '#lib/client/kitchen.svelte.ts';
	import Timers from '#lib/components/Timers.svelte';
	let { data, children } = $props();
	const nav = [['/', 'Recipes'], ['/plan', 'Dinner plan'], ['/find', 'Find recipes']];
	const here = (href: string) => (href === '/' ? page.url.pathname === '/' || page.url.pathname.startsWith('/recipes') : page.url.pathname.startsWith(href));
	onMount(() => {
		kitchen.load();
		const t = setInterval(() => kitchen.tick(), 250);
		return () => clearInterval(t);
	});
	// save() reads all of kitchen.s, so any change to it runs this again.
	$effect(() => kitchen.save());
</script>

<svelte:head><title>Family kitchen</title></svelte:head>
<svelte:window onclick={unlockSound} />
{#if data.member}
	<header><div class="wrap row">
		<nav class="row" aria-label="Main">{#each nav as [href, label] (href)}<a class="btn" {href} aria-current={here(href) ? 'page' : undefined}>{label}</a>{/each}</nav>
		<a class="btn push" href="/family">{data.member.name}</a>
	</div></header>
{/if}
<main class="wrap">{@render children()}</main>
<Timers />

<style>
	header{background-color:var(--bar);background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);background-size:24px 24px;color:var(--onbar);padding:max(12px,env(safe-area-inset-top)) 0 12px}
	header .btn{background:transparent;border-color:transparent;color:var(--onbar);font-weight:500}
	header .btn[aria-current=page]{background:var(--onbar);color:var(--bar);font-weight:600}
	header .push{border-color:color-mix(in srgb,var(--onbar) 35%,transparent)}
	main{padding-block:28px 48px}
	@media(max-width:560px){header .btn{padding-inline:11px}header nav{gap:2px}}
</style>
