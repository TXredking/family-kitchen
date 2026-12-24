export const duration = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}`);
export const clock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
/** Today on this device, not on the server, as YYYY-MM-DD. */
export function today(): string {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** Shows a stored YYYY-MM-DD without shifting it by time zone. */
export const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export function countdown(seconds: number): string {
	const s = Math.max(0, Math.ceil(seconds));
	const h = Math.floor(s / 3600);
	const m = Math.floor((s % 3600) / 60);
	return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`;
}
/** The family's photo, else the one saved from the recipe's page, else a drawing. */
export const picture = (r: { photo: string; art: string; sourcePhoto?: string }) => (r.photo ? `/photos/${r.photo}` : r.sourcePhoto ? `/photos/${r.sourcePhoto}` : `/art/${r.art || 'plate'}.svg`);
