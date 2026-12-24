<script lang="ts">
	import { enhance } from '$app/forms';
	let { data, form } = $props();
	let fetching = $state(false);
</script>

<svelte:head><title>Family</title></svelte:head>
<div class="row"><h1>Family</h1><a class="btn main push" href="/who">Switch person</a><form method="POST" action="?/signout"><button>Sign out</button></form></div>
{#if form && 'error' in form}<p class="error" role="alert">{form.error}</p>{/if}
<div class="cols">
	<section><h2>People</h2>
		<ul class="list">{#each data.members as m (m.id)}<li><span class="grow">{m.name}{m.id === data.member!.id ? ' (you)' : ''}</span>{#if m.id !== data.member!.id}<form method="POST" action="?/remove" {@attach enhance()}><button name="id" value={m.id} aria-label="Remove {m.name}">Remove</button></form>{/if}</li>{/each}</ul>
		<form class="row" method="POST" action="?/add" {@attach enhance()}><input name="name" aria-label="New person’s name" placeholder="Name" maxlength="40" required /><button>Add</button></form>
		<p class="soft">Adding a removed person’s name again brings back their reviews and favorites.</p>
	</section>
	<section><h2>Change the password</h2>
		<form class="stack pw" method="POST" action="?/password" {@attach enhance()}><label class="field">Current password<input type="password" name="current" autocomplete="current-password" required /></label><label class="field">New password<input type="password" name="next" minlength="8" autocomplete="new-password" required /></label><button>Change and sign everyone out</button></form>
	</section>
	<section><h2>Connected apps</h2><p class="soft">Each token lets another app read recipes and log meals. See docs/API.md.</p>
		{#if form && 'token' in form}<p class="note">Copy this now. It is not shown again.<br /><code>{form.token}</code></p>{/if}
		<ul class="list">{#each data.tokens as t (t.id)}<li><span class="grow">{t.name}</span><form method="POST" action="?/revoke" {@attach enhance()}><button name="id" value={t.id} aria-label="Revoke {t.name}">Revoke</button></form></li>{/each}</ul>
		<form class="row" method="POST" action="?/token" {@attach enhance()}><input name="name" aria-label="App name" placeholder="App name" maxlength="40" required /><button>Create token</button></form>
	</section>
	<section><h2>Photos from recipe sites</h2>
		<p class="soft">{data.missingPhotos ? `${data.missingPhotos} recipe${data.missingPhotos > 1 ? 's have' : ' has'} a link to the original page but no photo from it yet.` : 'Every recipe with a link has its site photo.'}</p>
		{#if form && 'photos' in form && form.photos}
			<p class="note">{form.photos.saved.length ? `Saved ${form.photos.saved.length}: ${form.photos.saved.join(', ')}.` : 'No new photos saved.'}{#each form.photos.failed as f (f.name)}<br />{f.name}: {f.why}{/each}</p>
		{/if}
		{#if data.missingPhotos}<form method="POST" action="?/sitePhotos" {@attach enhance(() => { fetching = true; return async ({ update }) => { await update(); fetching = false; }; })}><button disabled={fetching}>{fetching ? 'Getting photos…' : 'Get the missing photos'}</button></form>{/if}
	</section>
	{#if data.deleted.length}<section><h2>Deleted recipes</h2><ul class="list">{#each data.deleted as r (r.id)}<li><span class="grow">{r.name}</span><form method="POST" action="?/restore" {@attach enhance()}><button name="id" value={r.id} aria-label="Restore {r.name}">Restore</button></form></li>{/each}</ul></section>{/if}
</div>

<style>
	section>form.row{margin:12px 0}section>form.row input{flex:1;width:auto}.pw{margin-top:12px}code{overflow-wrap:anywhere}.error{margin-top:14px}
</style>
