"""Second pass on two photos: takes the sensors, screen and cables off the Pathfinders.
Usage: remove_sensors.py W, from the repo root. W needs lama/model/lama.onnx (Carve/LaMa-ONNX), out/, src/3a.jpg (the 3a6e623979f5 ramp photo
from patternlabs.ai) and src/behind.webp (git show 0e35095:public/media/pathfinder_behind.webp)."""
import sys,numpy as np,onnxruntime as ort
from PIL import Image,ImageDraw,ImageFilter
S=sys.argv[1].rstrip('/')
net=ort.InferenceSession(S+'/lama/model/lama.onnx',providers=['CPUExecutionProvider'])
def fill(im,shapes,zoom=2.4,least=256):
    xs=[p[0] for s in shapes for p in s];ys=[p[1] for s in shapes for p in s]
    cx,cy=(min(xs)+max(xs))/2,(min(ys)+max(ys))/2
    s=int(max(max(xs)-min(xs),max(ys)-min(ys))*zoom);s=max(least,min(s,min(im.size)))
    x=int(min(max(0,cx-s/2),im.width-s));y=int(min(max(0,cy-s/2),im.height-s))
    t=im.crop((x,y,x+s,y+s));m=Image.new('L',(s,s));d=ImageDraw.Draw(m)
    for q in shapes:d.polygon([(a-x,b-y) for a,b in q],fill=255)
    a=np.asarray(t.resize((512,512),Image.LANCZOS),np.float32).transpose(2,0,1)[None]/255
    k=(np.asarray(m.resize((512,512)),np.float32)[None,None]>10).astype(np.float32)
    r=net.run(None,{'image':a,'mask':k})[0][0].transpose(1,2,0);r=r*255 if r.max()<2 else r
    r=Image.fromarray(r.clip(0,255).astype(np.uint8)).resize((s,s),Image.LANCZOS)
    t.paste(r,(0,0),m.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1)));im.paste(t,(x,y))
R=lambda *p:[(x/2+620,y/2+80) for x,y in p]
B=lambda a,b,c,d:R((a,b),(c,b),(c,d),(a,d))
im=Image.open(S+'/src/behind.webp').convert('RGB')
for g in [
 [B(366,40,434,140),R((280,95),(372,95),(372,225),(330,215),(280,180))],
 [R((232,180),(366,180),(366,440),(345,425),(250,345),(232,240))],
 [B(30,660,112,750)],
 [B(925,118,1118,325)],
 [B(670,262,735,368),B(740,262,1125,625),B(1105,280,1200,415)],
 [B(1548,92,1640,186),B(1642,150,1745,450)],
 [B(1420,205,1584,262)],[R((1435,300),(1480,300),(1540,390),(1540,470),(1350,475),(1350,420))],
 [B(426,505,800,828)],
 [B(705,340,800,500),B(615,462,1030,560),B(615,540,790,650),B(940,540,1030,612)],
 [B(128,228,345,278)],
]: fill(im,g)
im.save(S+'/out/behind.png')

c=Image.open(S+'/src/3a.jpg').convert('RGB');k=2.343
P=lambda *p:[(x*k,y*k) for x,y in p]
b=lambda a,b_,x,y:P((a,b_),(x,b_),(x,y),(a,y))
for g in [[P((98,240),(139,240),(139,262),(137,296),(114,296),(98,272))],[b(158,241,192,256)],[b(388,241,414,257)],
          [P((433,236),(464,236),(464,284),(442,284),(433,258))],[b(384,290,413,307)],[b(137,379,150,406)],
          [P((134,416),(151,416),(163,452),(163,500),(148,500),(136,452))]]: fill(c,g)
c.save(S+'/out/ramp_full.png')
c=c.crop([round(v*k) for v in (22,128,508,544)]);c.save(S+'/out/side.png');print(c.size)
g=open('art/photos/retouch.py').read();exec(g[g.index('def grade'):g.index('def box')])
c=Image.open(S+'/out/side.png').convert('RGB')
b=lambda a,d,x,y:[(a,d),(x,d),(x,y),(a,y)]
fill(c,[b(276,284,392,305)]);fill(c,[b(254,330,277,392)]);fill(c,[b(862,284,975,322)])
c=grade(c,lift=.3,sat=.95,blue=.85,warm=.02)
c.save(S+'/out/side2.png')
o='public/media/'
c.save(o+'pathfinder_ramp.webp',quality=88,method=6)
d=Image.open(S+'/out/behind.png');d.save(o+'pathfinder_behind.webp',quality=88,method=6)
d.resize((1000,852),Image.LANCZOS).save(o+'pathfinder_behind-small.webp',quality=84,method=6)
print(c.size,d.size)
