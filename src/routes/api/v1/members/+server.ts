import { json } from '@sveltejs/kit';
import { members } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';

export const GET = () => json(members(db()));
