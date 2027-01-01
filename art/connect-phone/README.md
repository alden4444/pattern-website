# Connect on a phone

Source for `art/connect-phone/connect-phone.webp`. The map, tasks and figures come from Pattern's own tablet
screenshot (`art/connect-phone/connect.webp`), restyled to match the website. It is not a screenshot of the real app.

1. `python3 map.py` recolors the map (needs numpy and Pillow).
2. `node render.mjs <folder with playwright-core installed> out.png`
3. Save `out.png` as `art/connect-phone/connect-phone.webp`.
