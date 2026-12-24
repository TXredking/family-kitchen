import { fail, redirect } from '@sveltejs/kit';
import { addMember, apiTokens, changePassword, createApiToken, endSession, members, passwordMatches, removeApiToken, removeMember, SESSION_COOKIE, tooManyTries } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';
import { deletedRecipes, setDeleted } from '#lib/server/recipes.ts';
import { missingSitePhotos, sitePhotoFromPage } from '#lib/server/site-photo.ts';

export const load = () => ({ members: members(db()), tokens: apiTokens(db()), deleted: deletedRecipes(db()), missingPhotos: missingSitePhotos(db()).length });
const text = async (request: Request, name: string) => String((await request.formData()).get(name) ?? '').trim().slice(0, 40);
export const actions = {
	add: async ({ request }) => {
		const name = await text(request, 'name');
		if (!name) return fail(400, { error: 'Type a name.' });
		addMember(db(), name);
	},
	remove: async ({ request, locals }) => {
		const id = Number(await text(request, 'id'));
		if (id === locals.member!.id) return fail(400, { error: 'Switch to someone else before removing yourself.' });
		removeMember(db(), id);
	},
	/** One at a time, with a pause, so recipe sites do not take it for a bot. */
	sitePhotos: async () => {
		const saved: string[] = [];
		const failed: { name: string; why: string }[] = [];
		for (const [i, r] of missingSitePhotos(db()).entries()) {
			if (i) await new Promise((ok) => setTimeout(ok, 1500));
			const why = await sitePhotoFromPage(db(), r);
			if (why) failed.push({ name: r.name, why });
			else saved.push(r.name);
		}
		return { photos: { saved, failed } };
	},
	restore: async ({ request }) => {
		setDeleted(db(), Number(await text(request, 'id')), false);
	},
	token: async ({ request }) => {
		const name = await text(request, 'name');
		if (!name) return fail(400, { error: 'Name the app this token is for.' });
		return { token: createApiToken(db(), name) };
	},
	revoke: async ({ request }) => {
		removeApiToken(db(), Number(await text(request, 'id')));
	},
	password: async ({ request, getClientAddress }) => {
		const f = await request.formData();
		const next = String(f.get('next') ?? '');
		if (tooManyTries(getClientAddress())) return fail(429, { error: 'Too many tries. Wait 10 minutes.' });
		if (!passwordMatches(db(), String(f.get('current') ?? '').slice(0, 200))) return fail(400, { error: 'The current password is not right.' });
		if (next.length < 8 || next.length > 200) return fail(400, { error: 'Use a new password of at least 8 characters.' });
		changePassword(db(), next);
		redirect(303, '/login');
	},
	signout: ({ cookies }) => {
		endSession(db(), cookies.get(SESSION_COOKIE) ?? '');
		cookies.delete(SESSION_COOKIE, { path: '/' });
		redirect(303, '/login');
	}
};
