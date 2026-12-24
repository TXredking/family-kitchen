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

const MAX_BYTES = 5 * 1024 * 1024;
/** `allowPrivate` exists for tests, which serve pages from this machine. */
export async function fetchPage(address: string, { allowPrivate = false, timeoutMs = 12000 } = {}): Promise<{ html: string; url: string }> {
	const deadline = AbortSignal.timeout(timeoutMs);
	let url = new URL(address);
	for (let hop = 0; hop < 6; hop++) {
		if (!/^https?:$/.test(url.protocol)) throw new FetchError('Only web links can be imported.');
		const host = url.hostname.replace(/^\[|\]$/g, '');
		if (!allowPrivate && isIP(host) && !isPublicAddress(host)) throw new FetchError('That address is not on the public web.');
		const res = await get(url, allowPrivate, deadline);
		if (res.redirect) {
			url = new URL(res.redirect, url);
			continue;
		}
		return { html: res.body, url: url.href };
	}
	throw new FetchError('That link redirects too many times.');
}
function get(url: URL, allowPrivate: boolean, signal: AbortSignal): Promise<{ redirect?: string; body: string }> {
	return new Promise((resolve, reject) => {
		const fail = (e: Error) => reject(e instanceof FetchError ? e : new FetchError(signal.aborted ? 'That site took too long to answer.' : 'Could not reach that site.'));
		const req = (url.protocol === 'https:' ? https : http).get(
			url,
			{ signal, ...(allowPrivate ? {} : { lookup: guardedLookup }), headers: { 'user-agent': 'FamilyKitchen/0.1 (personal recipe importer)', accept: 'text/html', 'accept-encoding': 'identity' } },
			(res) => {
				const status = res.statusCode ?? 0;
				if (status >= 300 && status < 400 && res.headers.location) {
					res.destroy();
					return resolve({ redirect: res.headers.location, body: '' });
				}
				if (status !== 200) {
					res.destroy();
					return reject(new FetchError(status === 401 || status === 403 || status === 429 ? 'That site does not allow importing. Copy the recipe text and paste it instead.' : `That site answered with an error (${status}).`));
				}
				const chunks: Buffer[] = [];
				let size = 0;
				res.on('data', (c: Buffer) => {
					size += c.length;
					if (size > MAX_BYTES) {
						reject(new FetchError('That page is too large to import.'));
						res.destroy();
					} else chunks.push(c);
				});
				res.on('end', () => resolve({ body: Buffer.concat(chunks).toString('utf8') }));
				res.on('error', fail);
			}
		);
		req.on('error', fail);
	});
}
