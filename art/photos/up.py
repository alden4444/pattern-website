import sys, torch, numpy as np
from torch import nn
import torch.nn.functional as F
from PIL import Image

class RDB(nn.Module):
    def __init__(s, n=64, g=32):
        super().__init__()
        for i in range(5):
            setattr(s, f'conv{i+1}', nn.Conv2d(n + i * g, g if i < 4 else n, 3, 1, 1))
    def forward(s, x):
        f = [x]
        for i in range(4):
            f.append(F.leaky_relu(getattr(s, f'conv{i+1}')(torch.cat(f, 1)), .2))
        return s.conv5(torch.cat(f, 1)) * .2 + x

class RRDB(nn.Module):
    def __init__(s):
        super().__init__(); s.rdb1, s.rdb2, s.rdb3 = RDB(), RDB(), RDB()
    def forward(s, x): return s.rdb3(s.rdb2(s.rdb1(x))) * .2 + x

class Net(nn.Module):
    def __init__(s):
        super().__init__()
        c = lambda a, b: nn.Conv2d(a, b, 3, 1, 1)
        s.conv_first = c(3, 64); s.body = nn.Sequential(*[RRDB() for _ in range(23)]); s.conv_body = c(64, 64)
        s.conv_up1, s.conv_up2, s.conv_hr, s.conv_last = c(64, 64), c(64, 64), c(64, 64), c(64, 3)
    def forward(s, x):
        f = s.conv_first(x); f = f + s.conv_body(s.body(f)); l = lambda t: F.leaky_relu(t, .2)
        f = l(s.conv_up1(F.interpolate(f, scale_factor=2))); f = l(s.conv_up2(F.interpolate(f, scale_factor=2)))
        return s.conv_last(l(s.conv_hr(f)))

net = Net(); net.load_state_dict(torch.load('RealESRGAN_x4plus.pth', weights_only=True)['params_ema']); net = net.cuda().half().eval()

def up(src, out, pre, width):
    """pre: shrink first, so soft upscaled pixels hold real detail again."""
    im = Image.open(src).convert('RGB')
    if pre != 1: im = im.resize((round(im.width * pre), round(im.height * pre)), Image.LANCZOS)
    x = torch.from_numpy(np.asarray(im).copy()).cuda().half().permute(2, 0, 1)[None] / 255
    _, _, h, w = x.shape; T, P = 256, 24; o = torch.zeros(1, 3, h * 4, w * 4)
    xp = F.pad(x, (P, P, P, P), 'reflect')
    with torch.no_grad():
        for a in range(0, h, T):
            for b in range(0, w, T):
                hh, ww = min(T, h - a), min(T, w - b)
                r = net(xp[:, :, a:a + hh + 2 * P, b:b + ww + 2 * P]).float().cpu()
                o[:, :, a * 4:(a + hh) * 4, b * 4:(b + ww) * 4] = r[:, :, P * 4:(P + hh) * 4, P * 4:(P + ww) * 4]
    r = Image.fromarray((o[0].clamp(0, 1).permute(1, 2, 0).numpy() * 255 + .5).astype(np.uint8))
    r = r.resize((width, round(width * r.height / r.width)), Image.LANCZOS); r.save(out); print(out, r.size)

for a in sys.argv[1:]:
    s, o, p, w = a.split(','); up(s, o, float(p), int(w))
