let audio: AudioContext | undefined;
/** Browsers allow sound only after a tap, so the layout calls this on every tap. */
export function unlockSound() {
	try {
		audio ??= new AudioContext();
		void audio.resume();
	} catch {
		/* no sound on this device */
	}
}
export function chime(beeps: number) {
	if (!audio) return;
	for (let i = 0; i < beeps; i++) {
		const osc = audio.createOscillator();
		const gain = audio.createGain();
		const t = audio.currentTime + i * 0.28;
		osc.frequency.value = i % 2 ? 1050 : 800;
		gain.gain.setValueAtTime(0.0001, t);
		gain.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
		gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
		osc.connect(gain).connect(audio.destination);
		osc.start(t);
		osc.stop(t + 0.26);
	}
}
/** Keeps the screen on. Needs HTTPS (or localhost) and iPadOS 16.4 or later. */
export function keepAwake(onchange: (on: boolean) => void): () => void {
	let lock: WakeLockSentinel | undefined;
	let done = false;
	const ask = async () => {
		if (done || document.hidden) return;
		try {
			lock = await navigator.wakeLock.request('screen');
			if (done) return void lock.release();
			onchange(true);
			lock.addEventListener('release', () => onchange(false));
		} catch {
			onchange(false);
		}
	};
	document.addEventListener('visibilitychange', ask);
	void ask();
	return () => {
		done = true;
		document.removeEventListener('visibilitychange', ask);
		void lock?.release();
	};
}
/** A photo small enough to store: at most 1200px a side, JPEG. */
export async function shrinkPhoto(file: File): Promise<Blob> {
	const url = URL.createObjectURL(file);
	try {
		const img = new Image();
		img.src = url;
		await img.decode();
		const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(img.naturalWidth * k);
		canvas.height = Math.round(img.naturalHeight * k);
		canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
		return await new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('Could not read that photo'))), 'image/jpeg', 0.8));
	} finally {
		URL.revokeObjectURL(url);
	}
}
