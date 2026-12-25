import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { importLink } from '#lib/server/import-link.ts';

/** One link at a time, so the page can show progress and stop between links. */
export const POST = async ({ request, locals }) => {
	if (!locals.member) error(401);
	const body = (await request.json().catch(() => null)) as { url?: unknown; tags?: unknown; photo?: unknown } | null;
	if (!body || typeof body.url !== 'string') error(400, 'Send a url.');
	const tags = Array.isArray(body.tags) ? body.tags.filter((t): t is string => typeof t === 'string').slice(0, 30) : [];
	return json(await importLink(db(), body.url.slice(0, 2000), { by: locals.member.id, tags, photo: body.photo !== false }));
};
