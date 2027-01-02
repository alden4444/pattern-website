import cv2, numpy as np, sys
M='/home/alden/Projects/pattern/website/public/media/'
def one(k):
    o = cv2.imread(f'sr/L{k}.png').astype(np.float32)/255
    L = cv2.cvtColor(o, cv2.COLOR_BGR2GRAY); base = cv2.GaussianBlur(cv2.resize(L,None,fx=.25,fy=.25),(0,0),12); base=cv2.resize(base,(L.shape[1],L.shape[0]))
    lift = 1 + .34*np.clip(1-base/.55,0,1)*np.clip(L/.06,0,1)            # open the shadows, keep true blacks
    hsv = cv2.cvtColor(o, cv2.COLOR_BGR2HSV); pale = np.clip(1-hsv[...,1]/.32,0,1)*np.clip((L-.42)/.2,0,1)
    h = o.shape[0]; yy=np.linspace(0,1,h)[:,None]; pale*=np.clip((yy-.36)/.06,0,1)  # the white panels, never the sky
    pale=cv2.GaussianBlur(pale.astype(np.float32),(0,0),5)
    o = o*lift[...,None]*(1+.13*pale[...,None]); o = np.where(o>.85,.85+.15*np.tanh((o-.85)/.15),o)
    return (np.clip(o,0,1)*255+.5).astype(np.uint8)
for k,n in (('a','pathfinder_golden'),('b','pathfinders_golden')):
    o=one(k); cv2.imwrite(f'sr/F{k}.png',o)
    for w,s,q in ((2600,'',84),(1100,'-small',82)):
        r=cv2.resize(o,(w,round(w*o.shape[0]/o.shape[1])),interpolation=cv2.INTER_AREA); cv2.imwrite(M+n+s+'.webp',r,[cv2.IMWRITE_WEBP_QUALITY,q]); print(n+s,r.shape)
