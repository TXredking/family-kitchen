<script lang="ts">
	import { page } from '$app/state';
</script>

<div class="stack"><h1>{page.status === 404 ? 'That page is not here' : 'Something went wrong'}</h1><p>{page.status === 404 ? 'If it was a recipe, it may have been deleted. You can restore it from the family page.' : 'Try again. If it keeps happening, check the server log.'}</p><a class="btn" href="/">Back to recipes</a></div>
