import { json, redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { apiTokenValid, isSetUp, readSession, SESSION_COOKIE, setupCode } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';

const OPEN = new Set(['/login', '/setup']);

export const handle: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;
	event.locals.signedIn = false;
	event.locals.member = null;
	if (path === '/healthz') return resolve(event);

	const store = db();
	if (path.startsWith('/api/')) {
		const bearer = event.request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
		const session = bearer ? null : readSession(store, event.cookies.get(SESSION_COOKIE));
		if (!(bearer ? apiTokenValid(store, bearer) : session)) return json({ error: 'Sign in, or send an API token.' }, { status: 401 });
		event.locals.signedIn = true;
		event.locals.member = session?.member ?? null;
		return resolve(event);
	}
	if (!isSetUp(store)) {
		setupCode();
		if (path !== '/setup') redirect(303, '/setup');
		return resolve(event);
	}
	const session = readSession(store, event.cookies.get(SESSION_COOKIE));
	event.locals.signedIn = !!session;
	event.locals.member = session?.member ?? null;
	if (!OPEN.has(path)) {
		if (!session) redirect(303, '/login');
		if (!session.member && path !== '/who') redirect(303, '/who');
	}
	const res = await resolve(event);
	res.headers.set('x-content-type-options', 'nosniff');
	res.headers.set('referrer-policy', 'same-origin');
	return res;
};
