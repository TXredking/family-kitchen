<script lang="ts">
	import { stepSegments, type Line } from '#lib/core/recipe.ts';
	let { text, lines }: { text: string; lines: Line[] } = $props();
</script>

{#each stepSegments(text, lines) as s, i (i)}{#if s.swapped}<mark>{s.text}</mark>{:else}{s.text}{/if}{/each}
