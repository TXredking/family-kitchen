<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { keepAwake } from '#lib/client/device.ts';
	import { clock, countdown, duration, today } from '#lib/client/format.ts';
	import { kitchen } from '#lib/client/kitchen.svelte.ts';
	import { schedule } from '#lib/core/schedule.ts';
	import StepText from '#lib/components/StepText.svelte';
	let { data } = $props();
	const run = $derived(kitchen.s.run);
	const picked = $derived(kitchen.s.plan.map((id) => data.recipes.find((r) => r.id === id)).filter((r) => !!r));
	const plan = $derived(schedule(picked));
	const dinner = $derived.by(() => {
		const [h, m] = kitchen.s.dinnerAt.split(':').map(Number);
		return new Date(kitchen.now).setHours(h || 0, m || 0, 0, 0);
	});
	const late = $derived(dinner - plan.length * 6e4 < kitchen.now);
	const zero = $derived(late ? kitchen.now : dinner - plan.length * 6e4);

	const minute = $derived(kitchen.minute);
	const active = $derived(run?.events.filter((e) => !e.handsOff) ?? []);
	const current = $derived(active.findLast((e) => e.start <= minute));
	const next = $derived(active.find((e) => e.start > minute));
	const waiting = $derived(run?.events.filter((e) => e.handsOff && e.start <= minute && e.end > minute) ?? []);
	const left = (minutes: number) => countdown(minutes * 60);

	const toggle = (id: number) => (kitchen.s.plan = kitchen.s.plan.includes(id) ? kitchen.s.plan.filter((x) => x !== id) : [...kitchen.s.plan, id]);
	const lanes = $derived(run ? run.dishes.map((d) => ({ id: d.id, name: d.name, events: run.events.filter((e) => e.recipeId === d.id) })) : picked.map((r) => ({ id: r.id, name: r.name, events: plan.events.filter((e) => e.recipeId === r.id) })));
	const length = $derived(run?.length ?? plan.length);
	const running = $derived(!!run);
	$effect(() => (running ? keepAwake(() => {}) : undefined));
</script>

<svelte:head><title>Dinner plan</title></svelte:head>
{#snippet chart()}
	<div class="chart"><p><span class="key"></span> Hands-on &nbsp; <span class="key w"></span> Cooking or resting</p>
		{#each lanes as d (d.id)}<b>{d.name}</b><div class="lane">{#each d.events as e (e.start)}<i class={{ act: !e.handsOff }} style:left="{(e.start / length) * 100}%" style:width="{((e.end - e.start) / length) * 100}%"></i>{/each}{#if run}<u style:left="{Math.min(100, Math.max(0, (minute / length) * 100))}%"></u>{/if}</div>{/each}
	</div>
{/snippet}

{#if run}
	<div class="row"><h1>Dinner plan</h1><button class="push" onclick={() => (kitchen.s.run = null)}>End plan</button></div>
	<p class="sr" aria-live="assertive">{current?.text ?? ''}</p>
	<div class="live">
		{#if minute >= run.length}
			<p>All dishes are done</p><h2>Dinner is ready</h2>
			<form method="POST" action="?/log" {@attach enhance(({ formData }) => { formData.set('date', today()); return async ({ result }) => { if (result.type === 'success') { kitchen.s.run = null; kitchen.s.plan = []; await goto('/', { invalidateAll: true }); } }; })}>
				{#each run.dishes as d (d.id)}<input type="hidden" name="dish" value="{d.id}:{d.servings}" />{/each}<button class="dark">Log these as cooked</button></form>
		{:else}
			{#if current && current.end > minute}<p>Now, {current.recipe}</p><h2>{current.text}</h2>{#if current.needs}<p>{current.needs}</p>{/if}
			{:else}<p>Hands free</p><h2>{next ? `Nothing to do for ${left(next.start - minute)}` : 'Almost there'}</h2>{/if}
			{#each waiting as e (e.recipeId)}<p><b>{e.recipe}:</b> {e.text} <b>{left(e.end - minute)}</b> left</p>{/each}
			{#if next}<p><b>Next in {left(next.start - minute)}:</b> {next.text} ({next.recipe})</p>{/if}
		{/if}
	</div>
	<div class="row controls"><button onclick={() => kitchen.pauseRun()}>{run.pausedAt ? 'Resume' : 'Pause'}</button><button onclick={() => kitchen.delayRun(2)}>Running 2 min late</button><span class="soft">Running late moves every later prompt, including food already in the oven, so check it.</span></div>
	{@render chart()}
{:else}
	<h1>Dinner plan</h1>
	<p class="soft intro">Pick the dishes and when you want to eat. The steps are worked back so everything finishes together, for one cook.</p>
	<div class="row">{#each data.recipes as r (r.id)}<button class={{ on: kitchen.s.plan.includes(r.id) }} aria-pressed={kitchen.s.plan.includes(r.id)} onclick={() => toggle(r.id)}>{r.name}</button>{/each}</div>
	{#if picked.length}
		<div class="row controls"><label class="row"><b>Dinner at</b><input class="at" type="time" bind:value={kitchen.s.dinnerAt} required /></label>
			<button class="main" onclick={() => kitchen.startRun(picked, zero, 1)}>{late ? 'Start now' : 'Follow this plan'}</button><button onclick={() => kitchen.startRun(picked, Date.now(), 60)}>Quick preview</button></div>
		<p class="when">{#if late}{clock(dinner)} is too soon today. Start now and dinner is at <b>{clock(zero + plan.length * 6e4)}</b>.{:else}Start at <b>{clock(zero)}</b>. It takes {duration(plan.length)}.{/if} <span class="soft">Quick preview runs one minute per second.</span></p>
		{@render chart()}
		<h2 class="all">Every step in order</h2>
		<ul class="list">{#each plan.events as e (`${e.recipeId}-${e.step}`)}{const r = $derived(picked.find((x) => x.id === e.recipeId))}{#if r}<li><b class="t">{clock(zero + e.start * 6e4)}</b><span><StepText text={r.steps[e.step].text} lines={kitchen.lines(r)} /> <span class="soft">{r.name}, {duration(e.end - e.start)}</span></span></li>{/if}{/each}</ul>
	{:else}<p class="note controls">Pick at least one dish above.</p>{/if}
{/if}

<style>
	.sr{position:absolute;left:-9999px}
	.intro{margin:8px 0 18px}.controls{margin-top:18px}.at{width:150px}.when{margin-top:12px}.all{margin-top:30px}.t{flex:0 0 84px}
	.chart{margin-top:24px;background:var(--panel);border-radius:14px;padding:18px}.chart>b{display:block;margin-top:12px}
	.lane{position:relative;height:46px;margin-top:4px;background:var(--bg);border-radius:8px;overflow:hidden}
	.lane i{position:absolute;inset-block:0;background:var(--sel);opacity:.28}.lane i.act{background:var(--act);opacity:1;min-width:3px}.lane u{position:absolute;inset-block:0;width:3px;margin-left:-2px;background:var(--ink)}
	.key{display:inline-block;width:14px;height:14px;border-radius:3px;background:var(--act);vertical-align:-2px}.key.w{background:var(--sel);opacity:.28}
	.live{background:var(--sel);color:var(--onsel);border-radius:10px;padding:clamp(18px,4vw,34px);margin-top:20px}.live h2{font-size:clamp(28px,5vw,44px);margin:6px 0 14px}.live p+p{margin-top:6px}
	.dark{background:var(--onsel);border-color:var(--onsel);color:var(--sel)}
</style>
