import { error, json } from '@sveltejs/kit';
import { randomBytes } from 'node:crypto';
import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { dataDir, db } from '#lib/server/db.ts';
import { getRecipe, setPhoto } from '#lib/server/recipes.ts';

const file = (name: string) => join(dataDir(), 'photos', name);
/** The browser sends a JPEG it has already shrunk. */
export const POST = async ({ params, request }) => {
	const r = getRecipe(db(), Number(params.id)) ?? error(404);
	const bytes = Buffer.from(await request.arrayBuffer());
	if (bytes.length > 4e6 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) error(400, 'Send a JPEG under 4 MB.');
	const name = `${randomBytes(12).toString('hex')}.jpg`;
	await writeFile(file(name), bytes);
	setPhoto(db(), r.id, name);
	if (r.photo) await rm(file(r.photo), { force: true });
	return json({ photo: name });
};
export const DELETE = async ({ params }) => {
	const r = getRecipe(db(), Number(params.id)) ?? error(404);
	setPhoto(db(), r.id, '');
	if (r.photo) await rm(file(r.photo), { force: true });
	return json({ photo: '' });
};
