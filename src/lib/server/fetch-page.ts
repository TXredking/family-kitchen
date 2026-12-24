import { lookup } from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';

/**
 * Fetches a public web page for the recipe importer.
 *
 * The address comes from a person, and the server can reach things they should not (the home
 * network, a cloud provider's metadata service). So every address, and every redirect, is
 * checked at connect time and refused unless it is public.
 */
const blocked = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) blocked.addSubnet(net, bits, 'ipv4');
const publicV6 = new BlockList();
publicV6.addSubnet('2000::', 3, 'ipv6');
// Ranges inside 2000::/3 that can carry a private IPv4 address.
const tunnelV6 = new BlockList();
tunnelV6.addSubnet('2001::', 32, 'ipv6');
tunnelV6.addSubnet('2002::', 16, 'ipv6');

export function isPublicAddress(ip: string): boolean {
	const v = isIP(ip);
	if (v === 4) return !blocked.check(ip, 'ipv4');
	return v === 6 && publicV6.check(ip, 'ipv6') && !tunnelV6.check(ip, 'ipv6');
}
export class FetchError extends Error {}

const guardedLookup: LookupFunction = (host, options, done) => {
	lookup(host, { ...options, all: true }, (err, found) => {
		if (err) return done(err, '', 4);
		if (!found.length || !found.every((a) => isPublicAddress(a.address))) return done(new FetchError('That address is not on the public web.'), '', 4);
		if (options.all) done(null, found);
		else done(null, found[0].address, found[0].family);
	});
};

interface Options {
	/** For tests, which serve pages from this machine. */
	allowPrivate?: boolean;
	timeoutMs?: number;
}
/** `allowPrivate` exists for tests, which serve pages from this machine. */
export async function fetchPage(address: string, opts: Options = {}): Promise<{ html: string; url: string }> {
	const r = await fetchBytes(address, { ...opts, accept: 'text/html', maxBytes: 5 * 1024 * 1024 });
	return { html: r.body.toString('utf8'), url: r.url };
}

const IMAGE_TYPES: [string, (b: Buffer) => boolean][] = [
	['jpg', (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
	['png', (b) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))],
	['webp', (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP']
];
/** A picture from a recipe page, with the same protections as a page. Only JPEG, PNG or WebP under 4 MB. */
export async function fetchImage(address: string, opts: Options = {}): Promise<{ bytes: Buffer; ext: string }> {
	const r = await fetchBytes(address, { ...opts, accept: 'image/jpeg,image/png,image/webp', maxBytes: 4e6 });
	const ext = IMAGE_TYPES.find(([, test]) => test(r.body))?.[0];
	if (!ext) throw new FetchError('That picture is not a JPEG, PNG or WebP.');
	return { bytes: r.body, ext };
}

async function fetchBytes(address: string, { allowPrivate = false, timeoutMs = 12000, accept, maxBytes }: Options & { accept: string; maxBytes: number }): Promise<{ body: Buffer; url: string }> {
	const deadline = AbortSignal.timeout(timeoutMs);
	let url = new URL(address);
	for (let hop = 0; hop < 6; hop++) {
		if (!/^https?:$/.test(url.protocol)) throw new FetchError('Only web links can be imported.');
		const host = url.hostname.replace(/^\[|\]$/g, '');
		if (!allowPrivate && isIP(host) && !isPublicAddress(host)) throw new FetchError('That address is not on the public web.');
		const res = await get(url, allowPrivate, deadline, accept, maxBytes);
		if (res.redirect) {
			url = new URL(res.redirect, url);
			continue;
		}
		return { body: res.body, url: url.href };
	}
	throw new FetchError('That link redirects too many times.');
}
function get(url: URL, allowPrivate: boolean, signal: AbortSignal, accept: string, maxBytes: number): Promise<{ redirect?: string; body: Buffer }> {
	return new Promise((resolve, reject) => {
		const fail = (e: Error) => reject(e instanceof FetchError ? e : new FetchError(signal.aborted ? 'That site took too long to answer.' : 'Could not reach that site.'));
		const req = (url.protocol === 'https:' ? https : http).get(
			url,
			{ signal, ...(allowPrivate ? {} : { lookup: guardedLookup }), headers: { 'user-agent': 'FamilyKitchen/0.1 (personal recipe importer)', accept, 'accept-encoding': 'identity' } },
			(res) => {
				const status = res.statusCode ?? 0;
				if (status >= 300 && status < 400 && res.headers.location) {
					res.destroy();
					return resolve({ redirect: res.headers.location, body: Buffer.alloc(0) });
				}
				if (status !== 200) {
					res.destroy();
					return reject(new FetchError(status === 401 || status === 403 || status === 429 ? 'That site does not allow importing. Copy the recipe text and paste it instead.' : `That site answered with an error (${status}).`));
				}
				const chunks: Buffer[] = [];
				let size = 0;
				res.on('data', (c: Buffer) => {
					size += c.length;
					if (size > maxBytes) {
						reject(new FetchError('That page is too large to import.'));
						res.destroy();
					} else chunks.push(c);
				});
				res.on('end', () => resolve({ body: Buffer.concat(chunks) }));
				res.on('error', fail);
			}
		);
		req.on('error', fail);
	});
}
