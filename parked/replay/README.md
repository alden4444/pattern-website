# Replay, saved for later

Drag the sun and the ramp rewinds. Not on the site or in the build. To bring it back:

1. Move `frames/` to `public/media/replay/`.
2. Paste `replay.html` after the Connect article in `index.html`.
3. Paste `replay.css` into `src/style.css` (the last two lines belong in the phone section).
4. Move `replay.ts` to `src/` and pass `replay: replay(find('[data-replay]'), calm)` to `products()` in `src/main.ts`.
5. Set `.js .products` back to `height: 340vh`.
