"""Recolor the map from Pattern's own tablet screenshot into the website's blues. Writes map.png."""
import numpy as np
from PIL import Image
src = Image.open('../../art/connect-phone/connect.webp').convert('RGB').crop((180, 320, 950, 1062))
c = np.asarray(src.resize((770 * 3, 742 * 3), Image.LANCZOS)).astype(float)
r, g, b = c[..., 0], c[..., 1], c[..., 2]
route = np.clip((np.minimum(r, b) - g - 4) / 92, 0, 1)          # how purple: the old route and view cone
grey = np.where(route > .02, np.clip((g - route * 45) / np.maximum(1 - route, .08), 0, 255), c.mean(-1))
stops = [0, 60, 105, 190, 215, 250, 255]
tones = np.array([[11, 23, 54], [27, 56, 120], [93, 146, 236], [174, 205, 253], [201, 221, 254], [243, 247, 255], [250, 252, 255]])
base = np.stack([np.interp(grey, stops, tones[:, i]) for i in range(3)], -1)
blue = np.array([27, 98, 222])
out = base * (1 - route[..., None]) + blue * route[..., None]
Image.fromarray(out.round().astype('uint8')).save('map.png')
