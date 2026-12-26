<script lang="ts">
	import { page } from '$app/state';
	import { countdown } from '#lib/client/format.ts';
	import { kitchen } from '#lib/client/kitchen.svelte.ts';
	const run = $derived(kitchen.s.run);
	const next = $derived(run?.events.find((e) => !e.handsOff && e.start > kitchen.minute));
	const showRun = $derived(!!run && page.url.pathname !== '/plan');
	const ringing = $derived(kitchen.s.timers.filter((t) => kitchen.secondsLeft(t) <= 0));
</script>

<p class="sr" aria-live="assertive">{ringing.map((t) => `${t.name} timer done. ${t.next}`).join(' ')}</p>
{#if kitchen.s.timers.length || showRun}
	<div class="space"></div>
	<section class="dock" aria-label="Running timers">
		<div class="wrap">
			{#if showRun}
				<div class="t"><b class="c">{next ? countdown((next.start - kitchen.minute) * 60) : 'Done'}</b><span><b>Dinner plan</b><br />{next ? `Next: ${next.text}` : 'Dinner is ready'}</span><a class="btn" href="/plan">Open</a></div>
			{/if}
			{#each kitchen.s.timers as t (t.id)}
				{const left = $derived(kitchen.secondsLeft(t))}
				<div class={['t', { ring: left <= 0 }]}>
					<b class="c">{left <= 0 ? 'Done' : countdown(left)}</b>
					<span><b>{t.name}</b><br />{left <= 0 ? (t.next ? `Now: ${t.next}` : 'Timer done') : t.what}</span>
					{#if left <= 0}
						<button onclick={() => kitchen.removeTimer(t.id)}>Stop alarm</button>
					{:else}
						<button onclick={() => kitchen.addMinute(t)}>+1 min</button>
						<button onclick={() => kitchen.pauseTimer(t)}>{t.left !== undefined ? 'Resume' : 'Pause'}</button>
						<button onclick={() => kitchen.removeTimer(t.id)}>Cancel</button>
					{/if}
				</div>
			{/each}
		</div>
	</section>
{/if}

<style>
	.sr{position:absolute;left:-9999px}
	.space{height:110px}
	.dock{position:fixed;inset:auto 0 0;background:var(--bar);color:var(--onbar);z-index:5;max-height:45vh;overflow:auto;padding-bottom:env(safe-area-inset-bottom)}
	.t{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:9px 0;border-top:1px solid color-mix(in srgb,var(--onbar) 18%,transparent)}
	.t>span{flex:1 1 180px}
	.c{font:600 27px var(--body);font-variant-numeric:tabular-nums;min-width:80px}
	.dock button,.dock .btn{background:color-mix(in srgb,var(--onbar) 12%,transparent);border-color:transparent;color:var(--onbar)}
	.ring{background:var(--act);color:var(--onact);margin-inline:-16px;padding-inline:16px}
</style>
