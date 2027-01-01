import { defineConfig } from 'vite';

// Two pages: the main demo, and the more serious option at /option-2/.
export default defineConfig({
  base: '/pattern-website/',
  build: { rollupOptions: { input: ['index.html', 'option-2/index.html'] } },
});
