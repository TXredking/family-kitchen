import { error } from '@sveltejs/kit';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { dataDir } from '#lib/server/db.ts';

export const GET = async ({ params }) => {
	if (!/^[a-f0-9]{24}\.jpg$/.test(params.file)) error(404);
	const bytes = await readFile(join(dataDir(), 'photos', params.file)).catch(() => error(404));
	return new Response(new Uint8Array(bytes), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=31536000, immutable' } });
};
