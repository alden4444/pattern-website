# Connect on a phone

Source for `public/media/connect-phone.webp`. The map, tasks and figures come from Pattern's own tablet
screenshot (`public/media/connect.webp`), restyled to match the website. It is not a screenshot of the real app.

1. `python3 map.py` recolors the map (needs numpy and Pillow).
2. `node render.mjs <folder with playwright-core installed> out.png`
3. Save `out.png` as `public/media/connect-phone.webp`.
