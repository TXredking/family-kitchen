<script lang="ts">
	import { enhance } from '$app/forms';
	let { data, form } = $props();
</script>

<form class="narrow wrap stack" method="POST" {@attach enhance(() => ({ update }) => update({ reset: false }))}>
	<h1>Set up your kitchen</h1>
	{#if data.needsCode}<label class="field">Setup code<input name="code" autocomplete="off" required /></label><p class="soft">It is printed in the server log.</p>{/if}
	<label class="field">Who is in the family?<textarea name="names" rows="4" placeholder="One name per line" required value={form?.names ?? ''}></textarea></label>
	<label class="field">Household password<input name="password" type="password" minlength="8" autocomplete="new-password" required /></label>
	<p class="soft">Everyone uses the same password, then picks their name.</p>
	<label class="check"><input type="checkbox" name="samples" checked /> Add six sample recipes</label>
	{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
	<button class="main">Start cooking</button>
</form>
