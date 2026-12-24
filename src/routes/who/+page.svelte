<script lang="ts">
	import { enhance } from '$app/forms';
	let { data } = $props();
</script>

<h1>Who’s cooking?</h1>
<form method="POST" {@attach enhance()}>{#each data.members as m (m.id)}<button name="member" value={m.id}>{m.name}</button>{/each}</form>

<style>
	form{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px;margin-top:24px}
	button{min-height:110px;font:700 24px var(--head);background:var(--butter);color:var(--onb);border-color:var(--butter)}
</style>
