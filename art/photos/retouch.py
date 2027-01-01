import sys,glob,numpy as np,onnxruntime as ort
from PIL import Image,ImageDraw,ImageFilter
from concurrent.futures import ThreadPoolExecutor
OUT=sys.argv[1]
o=ort.SessionOptions();o.intra_op_num_threads=6
net=ort.InferenceSession('/tmp/lama/model/lama.onnx',o,providers=['CPUExecutionProvider'])
def clean(im,shapes):
    """Fill small clutter areas from their surroundings. shapes are polygons in image pixels."""
    for pts in shapes:
        xs,ys=zip(*pts);cx,cy=(min(xs)+max(xs))/2,(min(ys)+max(ys))/2
        s=int(max(max(xs)-min(xs),max(ys)-min(ys))*2.6);s=max(256,min(s,min(im.size)))
        x=int(min(max(0,cx-s/2),im.width-s));y=int(min(max(0,cy-s/2),im.height-s))
        t=im.crop((x,y,x+s,y+s));m=Image.new('L',(s,s));ImageDraw.Draw(m).polygon([(a-x,b-y) for a,b in pts],fill=255)
        a=np.asarray(t.resize((512,512),Image.LANCZOS),np.float32).transpose(2,0,1)[None]/255
        k=(np.asarray(m.resize((512,512)),np.float32)[None,None]>10).astype(np.float32)
        r=net.run(None,{'image':a,'mask':k})[0][0].transpose(1,2,0);r=r*255 if r.max()<2 else r
        r=Image.fromarray(r.clip(0,255).astype(np.uint8)).resize((s,s),Image.LANCZOS)
        t.paste(r,(0,0),m.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2)));im.paste(t,(x,y))
    return im
def grade(im,lift=.3,sat=.9,blue=.85,warm=0.,exp=1.,soft=.9):
    a=np.asarray(im,np.float32)/255
    W=np.array([.2126,.7152,.0722],np.float32);L=a@W
    f=lambda r:np.asarray(Image.fromarray((L.clip(0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),np.float32)/255
    wide=f(im.width/28)
    N=wide+(L-wide)*1.0
    N=L*(1+lift*(1-wide)**2)*exp                      # open dark areas softly
    small=np.asarray(Image.fromarray((N.clip(0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(im.width/260)),np.float32)/255
    N=small+(N-small)*soft                            # take the edge off the phone's crunchy detail
    N=1-np.exp(-np.maximum(N,0)*1.9);N/=1-np.exp(-1.9);N=N*.42+.58*np.clip(L*exp*(1+lift*(1-wide)**2),0,1)  # smooth shoulder
    N=.018+N*.982
    a=a*(N/np.maximum(L,2e-2)).clip(0,3)[...,None]
    Y=(a@W)[...,None]
    isblue=np.clip((a[...,2:3]-np.maximum(a[...,0:1],a[...,1:2]*.92))*4,0,1)
    a=Y+(a-Y)*(sat*(1-isblue)+sat*blue*isblue)
    a*=np.array([1+warm,1+warm*.3,1-warm],np.float32)
    return Image.fromarray((a.clip(0,1)*255).astype(np.uint8))
def box(a,b,c,d):return[(a,b),(c,b),(c,d),(a,d)]
J={ # name: source, crop, clutter, look  (all in a 1500-wide view of the source)
'baggage_hall':('013ba191f3ef',(560,447,1347,1125),[[(1232,640),(1250,628),(1302,640),(1302,700),(1232,700)],[(1222,690),(1250,690),(1248,760),(1222,792),(1206,786),(1226,756)]],dict(lift=.42,sat=.9,blue=.9,warm=.0)),
'on_the_ramp':('cd90f0c997cc',(470,356,1110,1008),[[(484,585),(514,585),(516,722),(494,722)],box(534,357,596,410)],dict(lift=.25,sat=.95,blue=.8,warm=.03)),
'crew_at_belt':('cd90f0c997cc',(962,331,1500,869),[],dict(lift=.3,sat=.95,blue=.8,warm=.03)),
'sorting_hall':('013ba191f3ef',(0,40,748,788),[],dict(lift=.3,sat=.88,blue=.88,warm=.0)),
'pathfinder_behind':('013ba191f3ef',(285,90,1500,1125),[[(1232,640),(1250,628),(1302,640),(1302,700),(1232,700)],[(1222,690),(1250,690),(1248,760),(1222,792),(1206,786),(1226,756)]],dict(lift=.38,sat=.92,blue=.9,warm=.0)),
'crew_together':('3a6e623979f5',(636,426,1262,1052),[],dict(lift=.25,sat=.95,blue=.8,warm=.03)),
}
def go(n):
    i,c,sh,look=J[n];im=Image.open(glob.glob(f'/tmp/pl/img/*{i}*')[0]).convert('RGB');k=im.width/1500
    im=clean(im,[[(x*k,y*k) for x,y in p] for p in sh]).crop([round(v*k) for v in c]);im=grade(im,**look)
    im.save(f'{OUT}/{n}.png');return n,im.size
with ThreadPoolExecutor(2) as e:
    for r in e.map(go,J):print(*r)
k=[Image.open(f'{OUT}/{n}.png').resize((500,int(500*Image.open(f'{OUT}/{n}.png').height/Image.open(f'{OUT}/{n}.png').width))) for n in J]
s=Image.new('RGB',(1510,1080));[s.paste(i,(j%3*505,j//3*560)) for j,i in enumerate(k)];s.save(f'{OUT}/sheet.png')
