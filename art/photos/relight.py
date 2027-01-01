import cv2,numpy as np,sys
def poly(s,pts,f):
    m=np.zeros(s,np.float32);cv2.fillPoly(m,[np.int32(pts)],1,cv2.LINE_AA);return cv2.GaussianBlur(m,(0,0),f)
def go(src,out,robots,hor,scale,sharp):
    im=cv2.imread(src).astype(np.float32)/255;h,w=im.shape[:2]
    if scale!=1: im=cv2.resize(im,None,fx=scale,fy=scale,interpolation=cv2.INTER_LANCZOS4).clip(0,1);robots=[(np.array(r)*scale).tolist() for r in robots];hor*=scale;h,w=im.shape[:2]
    lin=np.power(im,2.2)
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    rob=np.clip(sum(poly((h,w),r,5*scale) for r in robots),0,1)
    hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)
    sky=np.clip((hor-yy)/(12*scale)+.5,0,1)*(1-rob)
    ground=(1-sky)*(1-rob)
    L=im@np.array([.114,.587,.299],np.float32)
    base=cv2.ximgproc.guidedFilter(L,L,int(w/40),.01) if hasattr(cv2,'ximgproc') else cv2.bilateralFilter(cv2.resize(L,None,fx=.25,fy=.25),0,.12,w/160)
    if base.shape!=L.shape: base=cv2.resize(base,(w,h),interpolation=cv2.INTER_CUBIC)
    # white balance: shade on white panels and concrete is too blue
    cool=np.clip((im[...,0]-im[...,2])*5,0,1)*(1-sky)*np.clip(1.1-hsv[...,1]*1.8,0,1)
    for c,g in((0,-.17),(1,.0),(2,.15)): lin[...,c]*=1+g*cool
    # light: robots up, ground down and falling away from the subject, sky deeper toward the top
    cx=np.mean([p[0] for r in robots[:1] for p in r]);cy=np.mean([p[1] for r in robots[:1] for p in r])
    d=np.hypot((xx-cx)/w,(yy-cy)/h*.9); fall=np.clip((d-.28)/.6,0,1)
    stain=.38*poly((h,w),[(420,1560),(1000,1290),(1170,1330),(900,1560),(700,1680),(300,1680)],70) if 'b2' in src else 0
    ev=.34*rob*np.clip((.95-base)*2.2,0,1)+1.25*rob*np.clip((.36-L)/.36,0,1)**1.1*np.clip((.55-base)/.3,0,1)-ground*(.08+.42*fall**1.3)+stain-sky*(.10+.26*np.clip(1-yy/hor,0,1))
    lin*=np.power(2,ev)[...,None]
    # sun from the upper left: gentle warmth in the highlights
    a=np.power(lin.clip(0,None),1/2.2); L2=a@np.array([.114,.587,.299],np.float32)
    # soft shoulder so bright parts never clip
    k=.8; over=np.maximum(a-k,0); a=np.where(a>k,k+(1-k)*(1-np.exp(-over/(1-k))),a)
    # filmic contrast
    s=a*a*(3-2*a); a=a*.78+s*.22; a=.012+a*.988
    hi=np.clip((L2-.55)/.4,0,1)[...,None]; sh=np.clip((.4-L2)/.4,0,1)[...,None]
    low=np.clip(1.15-hsv[...,1]*2.6,0,1)[...,None]
    a*=1+low*hi*np.array([-.045,.004,.03],np.float32)+sh*np.array([.03,0,-.025],np.float32)
    # local detail
    Y=a@np.array([.114,.587,.299],np.float32)
    mid=Y-cv2.GaussianBlur(Y,(0,0),w/70); fine=Y-cv2.GaussianBlur(Y,(0,0),1.3*scale)
    Yn=Y+mid*(.16*(1-sky)+.10*sky)+fine*sharp*(rob*.9+.25*ground)
    a*=(Yn/np.maximum(Y,.02))[...,None].clip(.6,1.6)
    # color: richer sky and bags, calmer neon vest
    hsv=cv2.cvtColor(a.clip(0,1).astype(np.float32),cv2.COLOR_BGR2HSV);H=hsv[...,0]
    vest=np.clip(1-np.abs(H-72)/22,0,1)*np.clip((hsv[...,1]-.45)*4,0,1)
    B=a.clip(0,1).astype(np.float32); sm=cv2.cvtColor(cv2.bilateralFilter(B,0,.10,14*scale) if 0 else cv2.medianBlur((B*255).astype(np.uint8),2*int(5*scale)+1),cv2.COLOR_BGR2HSV).astype(np.float32); h2,s2,v2=sm[...,0]*2,sm[...,1]/255,sm[...,2]/255
    panel=rob*np.clip((65-np.abs(h2-215))/15,0,1)*np.clip((v2-.42)*5,0,1)*np.clip((.52-s2)*6,0,1)*np.clip((.60-hsv[...,1])*6,0,1); panel=np.maximum(panel,rob*np.clip((v2-.75)*8,0,1)*np.clip((.3-s2)*8,0,1)*np.clip((.35-hsv[...,1])*8,0,1)); panel=cv2.GaussianBlur(panel,(0,0),1.5*scale)*np.clip((.66-hsv[...,1])*6,0,1)
    if 'a2' in src:
        side=poly((h,w),np.array([(378,880),(1060,766),(1060,912),(388,1014),(326,1002),(318,760),(352,752)])*scale,4*scale); logo=poly((h,w),np.array([(386,868),(416,868),(416,908),(386,908)])*scale,2*scale)
        panel=np.maximum(panel,side*(1-logo)*np.clip((70-np.abs(h2-215))/15,0,1)*np.clip((v2-.4)*5,0,1))
    else: panel=panel*(1-poly((h,w),[(236,1022),(386,1044),(386,1116),(236,1096)],3))
    hsv[...,1]*=1-.85*panel
    hsv[...,1]=(hsv[...,1]*(1+.10*sky+.10*rob-.24*vest)).clip(0,1); hsv[...,0]-=vest*5; hsv[...,2]*=1-.08*vest
    a=cv2.cvtColor(hsv,cv2.COLOR_HSV2BGR)
    a=a+np.random.default_rng(1).normal(0,.004,(h,w,1)).astype(np.float32)
    cv2.imwrite(out,(a.clip(0,1)*255+.5).astype(np.uint8))
if sys.argv[1]=='a':
    go('ph/a2.png','ph/a3.png',[[(318,757),(345,745),(325,395),(1030,360),(1040,750),(1058,758),(1058,905),(900,935),(388,1012),(330,1000)]],343,1.5,.15)
else:
    go('ph/b2.png','ph/b3.png',[[(80,372),(300,330),(600,350),(1038,420),(1030,1010),(620,1215),(515,1220),(130,1145),(118,930)],[(1092,470),(1172,434),(1680,442),(1680,1000),(1470,1035),(1300,1045),(1230,1030),(1150,970),(1060,905),(1060,785),(1090,770)]],560,1,.15)
