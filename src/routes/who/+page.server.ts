import { fail, redirect } from '@sveltejs/kit';
import { members, SESSION_COOKIE, setSessionMember } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';

export const load = () => ({ members: members(db()) });
export const actions = {
	default: async ({ request, cookies }) => {
		const id = Number((await request.formData()).get('member'));
		if (!members(db()).some((m) => m.id === id)) return fail(400);
		setSessionMember(db(), cookies.get(SESSION_COOKIE)!, id);
		redirect(303, '/');
	}
};
