// Starts the built app with defaults that work on localhost.
const port = process.env.PORT || '3000';
if (!process.env.ORIGIN) {
	// Without ORIGIN the server assumes https and refuses every form as cross-site.
	process.env.ORIGIN = `http://localhost:${port}`;
	console.log(`Open ${process.env.ORIGIN}. To use another address, set ORIGIN (see .env.example).`);
}
process.env.BODY_SIZE_LIMIT ||= '5M';
await import('../build/index.js');
