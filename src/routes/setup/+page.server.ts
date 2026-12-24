import { fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import { createSession, isSetUp, SESSION_COOKIE, SESSION_SECONDS, setUp, setupCode, tooManyTries } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';
import { saveRecipe } from '#lib/server/recipes.ts';
import { SAMPLES } from '#lib/server/samples.ts';

export const load = () => {
	if (isSetUp(db())) redirect(303, '/');
	return { needsCode: !dev };
};
export const actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		if (isSetUp(db())) redirect(303, '/');
		const f = await request.formData();
		const names = [...new Map(String(f.get('names') ?? '').split(/[\n,]/).map((n) => n.trim().slice(0, 40)).filter(Boolean).map((n) => [n.toLowerCase(), n])).values()].slice(0, 20);
		const password = String(f.get('password') ?? '');
		const back = (error: string) => fail(400, { error, names: names.join('\n') });
		if (!dev) {
			if (tooManyTries(getClientAddress())) return back('Too many tries. Wait 10 minutes.');
			if (String(f.get('code') ?? '').trim() !== setupCode()) return back('That setup code does not match the one in the server log.');
		}
		if (!names.length) return back('Add at least one name.');
		if (password.length < 8 || password.length > 200) return back('Use a password of at least 8 characters.');
		setUp(db(), password, names);
		if (f.get('samples')) for (const r of SAMPLES) saveRecipe(db(), r, { art: r.art });
		cookies.set(SESSION_COOKIE, createSession(db()), { path: '/', sameSite: 'lax', maxAge: SESSION_SECONDS, secure: url.protocol === 'https:' });
		redirect(303, '/who');
	}
};
