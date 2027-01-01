import { defineConfig } from 'vite';

// The main address redirects to option 1. Two options: option 1 (playful) and option 2 (more serious), which used to be at /option-3/.
export default defineConfig({
  base: '/pattern-website/',
  build: { rollupOptions: { input: ['index.html', 'option-1/index.html', 'option-2/index.html', 'option-3/index.html'] } },
});
