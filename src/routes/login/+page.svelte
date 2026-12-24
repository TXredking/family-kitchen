<script lang="ts">
	import { enhance } from '$app/forms';
	let { form } = $props();
</script>

<form class="narrow wrap stack" method="POST" {@attach enhance()}>
	<h1>Family kitchen</h1>
	<label class="field">Household password<input name="password" type="password" autocomplete="current-password" required /></label>
	{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
	<button class="main">Sign in</button>
</form>
