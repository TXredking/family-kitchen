import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import * as auth from '#lib/server/auth.ts';
import { fillTools, migrate, open } from '#lib/server/db.ts';
import { fetchImage, fetchPage, isPublicAddress } from '#lib/server/fetch-page.ts';
import * as repo from '#lib/server/recipes.ts';
import { missingSitePhotos, setSitePhoto } from '#lib/server/site-photo.ts';
import { importLink, looksLikeRecipe } from '#lib/server/import-link.ts';
import { FetchError } from '#lib/server/fetch-page.ts';
import { SAMPLES } from '#lib/server/samples.ts';

let db: DatabaseSync;
beforeEach(() => {
	db = open(':memory:');
	auth.setUp(db, 'correct horse', ['Ann', 'Ben']);
});

describe('recipes', () => {
	it('saves, edits, hides and restores without losing history', () => {
		const id = repo.saveRecipe(db, SAMPLES[0], { by: 1 });
		repo.addLog(db, { recipeId: id, memberId: 1, cookedOn: '2025-07-04', servings: 2 });
		repo.addLog(db, { recipeId: id, memberId: 2, cookedOn: null, servings: 4 });
		repo.saveRecipe(db, { ...SAMPLES[0], name: 'Steak', steps: SAMPLES[0].steps.slice(0, 2) }, { id });
		const r = repo.getRecipe(db, id)!;
		expect([r.name, r.steps.length, r.timesCooked, r.lastCooked]).toEqual(['Steak', 2, 2, '2025-07-04']);
		expect(r.steps[1]).toEqual(SAMPLES[0].steps[1]);
		expect(repo.cookLog(db, { recipeId: id }).map((l) => l.cookedOn)).toEqual(['2025-07-04', null]);
		repo.setDeleted(db, id, true);
		expect(repo.getRecipe(db, id)).toBeUndefined();
		repo.setDeleted(db, id, false);
		expect(repo.getRecipe(db, id)!.timesCooked).toBe(2);
	});
	it('stores the parts of a recipe', () => {
		const input = { ...SAMPLES[0], ingredients: [{ qty: 1, unit: 'cup' as const, name: 'cream', section: 'Topping' }, { qty: 2, unit: 'cup' as const, name: 'flour' }], steps: [{ text: 'Whip.', minutes: 5, handsOff: false, section: 'Topping' }, ...SAMPLES[0].steps] };
		const r = repo.getRecipe(db, repo.saveRecipe(db, input))!;
		expect(r.ingredients).toEqual(input.ingredients);
		expect(r.steps[0]).toMatchObject({ section: 'Topping' });
		expect(r.steps[1]).not.toHaveProperty('section');
		const id = repo.saveRecipe(db, { ...SAMPLES[0], tools: ['pressure cooker', 'blender'] });
		expect(repo.getRecipe(db, id)!.tools).toEqual(['pressure cooker', 'blender']);
		repo.saveRecipe(db, { ...SAMPLES[0], tools: [] }, { id });
		expect(repo.getRecipe(db, id)).not.toHaveProperty('tools');
	});
	it('fills tools once for recipes saved before tools existed', () => {
		const id = repo.saveRecipe(db, { ...SAMPLES[0], name: 'Instant Pot egg bites', tools: [] });
		db.exec("DELETE FROM settings WHERE key = 'tools_filled'");
		fillTools(db);
		expect(repo.getRecipe(db, id)!.tools).toContain('pressure cooker');
		repo.saveRecipe(db, { ...repo.getRecipe(db, id)!, tools: [] }, { id });
		fillTools(db);
		expect(repo.getRecipe(db, id)).not.toHaveProperty('tools');
	});
	it('lists recipes with a link but no site photo, and keeps reviews through a re-import', async () => {
		const a = repo.saveRecipe(db, { ...SAMPLES[0], sourceUrl: 'https://example.com/a' });
		repo.saveRecipe(db, { ...SAMPLES[1], sourceUrl: '' });
		expect(missingSitePhotos(db).map((r) => r.id)).toEqual([a]);
		await setSitePhoto(db, a, 'abc.jpg');
		expect(missingSitePhotos(db)).toEqual([]);
		repo.saveReview(db, a, 1, 4, 'good');
		repo.saveRecipe(db, { ...SAMPLES[2], name: 'Kept name' }, { id: a });
		expect(repo.reviewsFor(db, a)).toHaveLength(1);
		expect(repo.getRecipe(db, a)!.sourcePhoto).toBe('abc.jpg');
	});
	it('bulk-imports one link: saves it to check, skips repeats, explains failures', async () => {
		const pages: Record<string, string> = {
			'https://a.example/soup': '<script type="application/ld+json">{"@type":"Recipe","name":"Soup","recipeIngredient":["1 onion"],"recipeInstructions":"Simmer 20 minutes."}</script>',
			'https://a.example/story': '<p>Just a story.</p>'
		};
		const fetcher = async (u: string) => {
			if (!(u in pages)) throw new FetchError('That site does not allow importing.');
			return { html: pages[u], url: u };
		};
		const first = await importLink(db, 'https://a.example/soup?utm_source=x', { by: 1, tags: ['snack'], photo: false, fetcher });
		expect(first).toMatchObject({ status: 'saved', name: 'Soup', guessed: false });
		const id = (first as { id: number }).id;
		expect(repo.getRecipe(db, id)).toMatchObject({ needsCheck: true, kind: 'Snack', sourceUrl: 'https://a.example/soup' });
		expect(await importLink(db, 'https://a.example/soup', { by: 1, fetcher })).toMatchObject({ status: 'exists', id });
		expect(await importLink(db, 'https://a.example/story', { by: 1, fetcher })).toEqual({ status: 'failed', reason: 'No recipe found on that page.' });
		expect(await importLink(db, 'https://a.example/blocked', { by: 1, fetcher })).toEqual({ status: 'failed', reason: 'That site does not allow importing.' });
		const guess = '<title>A repo</title><div class="rte"><p>4 years after launching the project</p><p>Read the book first.</p></div>';
		expect(await importLink(db, 'https://a.example/repo', { by: 1, fetcher: async (u) => ({ html: guess, url: u }) })).toMatchObject({ status: 'failed', reason: expect.stringContaining('does not look like a recipe') });
		expect(looksLikeRecipe({ ingredients: [{ qty: 1 }, { qty: 2 }, { qty: 0 }], steps: ['Mix.'] })).toBe(true);
		expect(looksLikeRecipe({ ingredients: [{ qty: 1 }, { qty: 0 }, { qty: 0 }], steps: ['Mix.'] })).toBe(false);
		repo.markChecked(db, id);
		expect(repo.getRecipe(db, id)!.needsCheck).toBe(false);
	});
	it('counts saving over a recipe as checking it', () => {
		const id = repo.saveRecipe(db, SAMPLES[0], { needsCheck: true });
		expect(repo.getRecipe(db, id)!.needsCheck).toBe(true);
		repo.saveRecipe(db, SAMPLES[0], { id });
		expect(repo.getRecipe(db, id)!.needsCheck).toBe(false);
	});
	it('keeps favorites personal and the shortlist shared, and clears it on cooking', () => {
		const id = repo.saveRecipe(db, SAMPLES[1]);
		repo.toggleFavorite(db, 1, id);
		repo.toggleShortlist(db, id);
		expect(repo.getRecipe(db, id, 1)).toMatchObject({ favorite: true, shortlisted: true });
		expect(repo.getRecipe(db, id, 2)).toMatchObject({ favorite: false, shortlisted: true });
		repo.addLog(db, { recipeId: id, memberId: 2, cookedOn: '2026-01-01', servings: 4 });
		expect(repo.getRecipe(db, id, 1)!.shortlisted).toBe(false);
	});
	it('averages stars and removes an emptied review', () => {
		const id = repo.saveRecipe(db, SAMPLES[2]);
		repo.saveReview(db, id, 1, 5, '');
		repo.saveReview(db, id, 2, 4, 'Good');
		expect(repo.getRecipe(db, id)!.stars).toBe(4.5);
		repo.saveReview(db, id, 2, 0, '');
		expect(repo.reviewsFor(db, id)).toHaveLength(1);
	});
	it('takes only real past dates', () => {
		const now = Date.parse('2026-12-24T16:00:00Z');
		expect(['2026-12-24', '2020-02-29', '2026-02-30', '2027-01-01', 'soon'].map((d) => repo.isPastDate(d, now))).toEqual([true, true, false, false, false]);
	});
	it('runs migrations once', () => expect(() => migrate(db)).not.toThrow());
});

describe('access', () => {
	it('checks the password and refuses a second setup', () => {
		expect(auth.passwordMatches(db, 'correct horse')).toBe(true);
		expect(auth.passwordMatches(db, 'wrong')).toBe(false);
		expect(() => auth.setUp(db, 'x', [])).toThrow();
	});
	it('can be set up again after the password is cleared, keeping people', () => {
		db.exec("DELETE FROM settings WHERE key = 'password'");
		auth.setUp(db, 'another one', ['ann', 'Cy']);
		expect(auth.members(db).map((m) => m.name)).toEqual(['Ann', 'Ben', 'Cy']);
	});
	it('ends every session when the password changes', () => {
		const t = auth.createSession(db, 1);
		expect(auth.readSession(db, t)?.member?.name).toBe('Ann');
		auth.changePassword(db, 'new password');
		expect(auth.readSession(db, t)).toBeNull();
	});
	it('brings a removed member back by name', () => {
		auth.removeMember(db, 2);
		expect(auth.members(db)).toHaveLength(1);
		auth.addMember(db, 'ben');
		expect(auth.members(db).map((m) => m.id)).toEqual([1, 2]);
	});
	it('revokes API tokens', () => {
		const t = auth.createApiToken(db, 'ops');
		expect(auth.apiTokenValid(db, t)).toBe(true);
		auth.removeApiToken(db, 1);
		expect(auth.apiTokenValid(db, t)).toBe(false);
	});
	it('slows guessing', () => {
		const r = Array.from({ length: 9 }, () => auth.tooManyTries('1.2.3.4'));
		expect(r.filter(Boolean)).toHaveLength(1);
	});
});

describe('fetching pages', () => {
	let web: Server;
	let at: string;
	beforeAll(async () => {
		web = createServer((q, s) => {
			if (q.url === '/go') s.writeHead(302, { location: '/page' }).end();
			else if (q.url === '/loop') s.writeHead(302, { location: '/loop' }).end();
			else if (q.url === '/no') s.writeHead(403).end();
			else if (q.url === '/pic.png') s.end(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
			else s.end('hello');
		});
		await new Promise<void>((r) => web.listen(0, '127.0.0.1', r));
		at = `http://127.0.0.1:${(web.address() as AddressInfo).port}`;
	});
	afterAll(() => web.close());
	it('follows redirects', async () => expect(await fetchPage(`${at}/go`, { allowPrivate: true })).toEqual({ html: 'hello', url: `${at}/page` }));
	it('stops loops and explains refusals', async () => {
		await expect(fetchPage(`${at}/loop`, { allowPrivate: true })).rejects.toThrow('too many');
		await expect(fetchPage(`${at}/no`, { allowPrivate: true })).rejects.toThrow('paste it instead');
	});
	it('downloads only real pictures, with the same protections', async () => {
		expect(await fetchImage(`${at}/pic.png`, { allowPrivate: true })).toMatchObject({ ext: 'png' });
		await expect(fetchImage(`${at}/page`, { allowPrivate: true })).rejects.toThrow('not a JPEG');
		await expect(fetchImage(`${at}/pic.png`)).rejects.toThrow('public web');
	});
	it('refuses private addresses, by number and by name', async () => {
		await expect(fetchPage(at)).rejects.toThrow('public web');
		await expect(fetchPage(at.replace('127.0.0.1', 'localhost'))).rejects.toThrow('public web');
		await expect(fetchPage('file:///etc/passwd')).rejects.toThrow('Only web links');
		expect(['10.0.0.1', '100.100.1.1', '169.254.169.254', '::1', 'fd00::1', '::ffff:10.0.0.1', '64:ff9b::a00:1', '2002:a00:1::', '8.8.8.8', '2606:4700::1'].map(isPublicAddress)).toEqual([false, false, false, false, false, false, false, false, true, true]);
	});
});
