<script lang="ts">
	import RecipeForm from '#lib/components/RecipeForm.svelte';
	let { data, form } = $props();
</script>

<div class="narrow stack">
	<h1>Edit recipe</h1>
	<RecipeForm recipe={data.recipe} error={form?.error} cancel="/recipes/{data.recipe.id}" />
	<form method="POST" action="?/delete"><button class="link">Delete this recipe</button> <span class="soft">You can restore it from the family page.</span></form>
</div>
