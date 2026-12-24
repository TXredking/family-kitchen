<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { keepAwake } from '#lib/client/device.ts';
	import { duration, today } from '#lib/client/format.ts';
	import { kitchen } from '#lib/client/kitchen.svelte.ts';
	import { lineText, stepNeeds, stepText } from '#lib/core/recipe.ts';
	import StepText from '#lib/components/StepText.svelte';
	let { data } = $props();
	const r = $derived(data.recipe);
	const ls = $derived(kitchen.lines(r));
	const i = $derived(Math.min(kitchen.s.step[r.id] ?? 0, r.steps.length - 1));
	const step = $derived(r.steps[i]);
	const next = $derived(r.steps[i + 1]);
	const needs = $derived(stepNeeds(step.text, ls, step.section));
	let awake = $state(false);
	onMount(() => keepAwake((on) => (awake = on)));
	function go(to: number) {
		kitchen.s.step[r.id] = to;
		scrollTo(0, 0);
	}
	function time() {
		kitchen.startTimer(r.name, stepText(step.text, ls), next ? stepText(next.text, ls) : '', step.minutes);
		if (next) go(i + 1);
	}
</script>

<svelte:head><title>Cooking {r.name}</title></svelte:head>
<div class="cook">
	<div class="row"><a class="btn" href="/recipes/{r.id}">Close</a><b>{r.name}, {kitchen.servings(r)} servings</b><span class="soft push">{awake ? 'Screen stays on' : 'Turn off auto-lock while cooking'}</span></div>
	<div class="bar"><i style:width="{((i + 1) / r.steps.length) * 100}%"></i></div>
	<p class="soft">Step {i + 1} of {r.steps.length}{#if step.section}&nbsp;· <b class="part">{step.section}</b>{/if}</p>
	<p class="big" aria-live="polite"><StepText text={step.text} lines={ls} /></p>
	{#if needs.length}<ul>{#each needs as l (l.ingredient)}<li>{lineText(l)}</li>{/each}</ul>{/if}
	{#each needs.filter((l) => l.swap?.note) as l (l.ingredient)}<p class="note">{l.swap?.note}</p>{/each}
	{#if step.handsOff}<div><button class="main timer" onclick={time}>Start {duration(step.minutes)} timer</button></div>{/if}
	<div class="foot">
		{#if next}<p class="soft">Next{#if next.section && next.section !== step.section}, {next.section}{/if}: <StepText text={next.text} lines={ls} /></p>{/if}
		<div class="row"><button disabled={!i} onclick={() => go(i - 1)}>Back</button>
			{#if next}<button class={['push next', { main: !step.handsOff }]} onclick={() => go(i + 1)}>Next step</button>
			{:else}<form class="push" method="POST" action="?/finish" {@attach enhance(({ formData }) => { formData.set('date', today()); return async ({ update }) => { delete kitchen.s.step[r.id]; await update(); }; })}>
				<input type="hidden" name="servings" value={kitchen.servings(r)} /><input type="hidden" name="swaps" value={kitchen.swapSummary(r)} /><button class="main">Finish and log it</button></form>{/if}</div>
	</div>
</div>

<style>
	.cook{min-height:68vh;display:flex;flex-direction:column;gap:14px}
	.bar{height:8px;background:var(--line);border-radius:9px;overflow:hidden}.bar i{display:block;height:100%;background:var(--red)}
	.big{margin:12px 0;max-width:24em}
	.part{color:var(--ink)}
	ul{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}li{background:var(--tint);border-radius:8px;padding:7px 12px;font-size:18px}
	.timer{font-size:20px;min-height:60px;padding-inline:26px}
	.foot{margin-top:auto;padding-top:20px}.foot .row{margin-top:12px}.foot button{min-height:60px}.next{min-width:150px}
</style>
