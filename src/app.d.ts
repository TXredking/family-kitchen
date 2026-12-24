import type { Member } from '#lib/server/auth.ts';
declare global {
	namespace App {
		interface Locals {
			/** Set once the household password has been given. */
			signedIn: boolean;
			/** The person cooking. Null for API tokens and before someone is picked. */
			member: Member | null;
		}
	}
}
export {};
