import { fail, redirect } from '@sveltejs/kit';
import { clearTries, createSession, passwordMatches, SESSION_COOKIE, SESSION_SECONDS, tooManyTries } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';

export const load = ({ locals }) => {
	if (locals.signedIn) redirect(303, '/');
};
export const actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		const from = getClientAddress();
		if (tooManyTries(from)) return fail(429, { error: 'Too many tries. Wait 10 minutes.' });
		const password = String((await request.formData()).get('password') ?? '').slice(0, 200);
		if (!passwordMatches(db(), password)) return fail(400, { error: 'That password is not right.' });
		clearTries(from);
		cookies.set(SESSION_COOKIE, createSession(db()), { path: '/', sameSite: 'lax', maxAge: SESSION_SECONDS, secure: url.protocol === 'https:' });
		redirect(303, '/who');
	}
};
