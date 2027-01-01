import { defineConfig } from 'vite';

// The main address redirects to option 1. Three pages: option 1 (playful), option 2 (the same page, refined) and option 3 (more serious).
export default defineConfig({
  base: '/pattern-website/',
  build: { rollupOptions: { input: ['index.html', 'option-1/index.html', 'option-2/index.html', 'option-3/index.html'] } },
});
