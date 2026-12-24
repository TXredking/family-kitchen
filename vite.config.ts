import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
			},
			adapter: adapter(),
			csp: {
				directives: {
					'default-src': ['self'],
					// https: shows a recipe page's picture on the check screen before it is downloaded.
					'img-src': ['self', 'data:', 'blob:', 'https:'],
					'style-src': ['self', 'unsafe-inline'],
					'font-src': ['self', 'data:'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					'frame-ancestors': ['none']
				}
			}
		})
	],
	test: { include: ['tests/**/*.test.ts'], environment: 'node' }
});
