import numpy as np, sys, json
from PIL import Image, ImageFilter
D='/home/user/mh/data/x/usr/share/makehuman/data/';T=np.load(D+'targets.npz');B=np.load(D+'3dobjs/base.npz');rng=np.random.default_rng(7)
V=B['coord'].astype(float).copy();pre='targets/'
if '--list' in sys.argv:
    print(' '.join(sorted({k[8:].split('.')[0] for k in T.files if '/nose/' in k or '/neck/' in k}))); print([k for k in T.files if 'macrodetails' in k and 'male-old' in k][:6]); sys.exit()
def add(n,w):
    k=pre+n
    if k+'.index' not in T.files: print('missing',n); return
    v=T[k+'.vector'].astype(float); V[T[k+'.index']]+=w*(v*1e-3 if T[k+'.vector'].dtype.kind=='i' else v)
def both(n,w): add(n%'l',w);add(n%'r',w)
for race,w in (('caucasian',.62),('african',.2),('asian',.18)): add(f'macrodetails/{race}-male-young',w*.75);add(f'macrodetails/{race}-male-old',w*.25)
add('macrodetails/universal-male-young-averagemuscle-averageweight',.75);add('macrodetails/universal-male-old-averagemuscle-averageweight',.25)
for n,w in {'nose/nose-hump-incr':.55,'nose/nose-scale-vert-incr':.3,'nose/nose-point-down':.25,'nose/nose-scale-depth-incr':.25,'eyebrows/eyebrows-trans-forward':.3,'eyebrows/eyebrows-trans-down':.25,'head/head-oval':.4,'chin/chin-width-incr':.25,'mouth/mouth-lowerlip-volume-incr':.3,'mouth/mouth-scale-horiz-incr':.2,'mouth/mouth-angles-up':.45,'eyes/l-eye-height2-incr':.3,'eyes/r-eye-height2-incr':.3}.items(): add(n,w)
both('eyes/%s-eye-scale-incr',.15);both('cheek/%s-cheek-bones-incr',.25);both('eyes/%s-eye-bag-incr',.25)
names=b''.join(B['fgstr']).decode();idx=list(B['fgidx'])+[len(names)];groups=[names[idx[i]:idx[i+1]] for i in range(len(idx)-1)]
J=lambda n:V[np.unique(B['fvert'][B['group']==groups.index(n)])].mean(0)
L,R,N=J('joint-l-eye'),J('joint-r-eye'),J('joint-neck');E=(L+R)/2;print('eyes',L,R,'neck',N)
body=B['fvert'][B['group']==groups.index('body')];buv=B['fuvs'][B['group']==groups.index('body')]
keep=(V[body][:,:,1].min(1)>N[1]-.55)&(np.abs(V[body][:,:,0]).max(1)<1.1)&(V[body][:,:,1].max(1)<E[1]+.62);F,U=body[keep],buv[keep]
nz=np.zeros_like(V);a=V[body];n=np.cross(a[:,2]-a[:,0],a[:,3]-a[:,1]);[np.add.at(nz,body[:,k],n) for k in range(4)];nz/=np.linalg.norm(nz,axis=1,keepdims=True)+1e-9
def split(F,U,V,nn,tx):
    c={};o=[];tri=[]
    for f,u in zip(F,U):
        q=[c.setdefault((int(i),int(j)),len(c)) for i,j in zip(f,u)]
        tri+=[q[0],q[1],q[2]]; 
        if f[3]!=f[0] and f[3]!=f[2]: tri+=[q[0],q[2],q[3]]
    k=np.array(list(c));return V[k[:,0]],nn[k[:,0]],tx[k[:,1]],np.array(tri)
head=split(F,U,V,nz,B['texco'])
# the skin
S2=2048;txt=np.asarray(Image.open(D+'skins/textures/middleage_lightskinned_male_diffuse2.png').convert('RGB')).astype(float)/255;dk=np.asarray(Image.open(D+'skins/textures/young_darkskinned_male_diffuse.png').convert('RGB')).astype(float)/255
pos=np.full((S2,S2,3),np.nan);P,_,uv,tri=head
for t in tri.reshape(-1,3):
    p=uv[t]*[S2,-S2]+[0,S2];lo=np.floor(p.min(0)).astype(int)-1;hi=np.ceil(p.max(0)).astype(int)+2
    y,x=np.mgrid[lo[1]:hi[1],lo[0]:hi[0]];d=(p[1]-p[0]);e=(p[2]-p[0]);q=d[0]*e[1]-d[1]*e[0]
    if abs(q)<1e-9: continue
    X,Y=x+.5-p[0][0],y+.5-p[0][1];b=(X*e[1]-Y*e[0])/q;c=(d[0]*Y-d[1]*X)/q;m=(b>-.02)&(c>-.02)&(b+c<1.02)&(x>=0)&(x<S2)&(y>=0)&(y<S2)
    pos[y[m],x[m]]=P[t[0]]+b[m][:,None]*(P[t[1]]-P[t[0]])+c[m][:,None]*(P[t[2]]-P[t[0]])
lum=txt.mean(2,keepdims=True);skin=((txt-txt.mean(2,keepdims=True))*.86+txt.mean(2,keepdims=True))*[.90,.79,.69];skin=.94*skin+.06*dk;red=np.clip((txt[...,0]-txt[...,1]-.30)/.1,0,1)   # lips
M=pos-E;mouth=J('joint-mouth') if 'joint-mouth' in groups else E+[0,-.75,.1];chin=V[np.unique(F)];chin=chin[(np.abs(chin[:,0])<.05)&(chin[:,2]>E[2])];x0=np.abs(pos[...,0]-E[0]);ly=(pos[...,1]-E[1])[(red>.6)&(x0<.2)&(pos[...,2]-E[2]>.05)&(pos[...,1]-E[1]<-.3)];my=-.735;print('mouth',my,np.percentile(ly,[3,97]),'chin',chin[:,1].min()-E[1])
x=np.abs(M[...,0]);y=M[...,1];z=M[...,2];sm=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
side=np.clip((x-.25)/.5,0,1);top=my+.0+side**1.5*.66-.10*np.exp(-((x-.42)/.12)**2);below=(y<my-.13)
beard=sm(.07,-.10,y-top)*sm(my-.60,my-.40,y)*sm(-1.0,-.6,z)*(1-.45*sm(.5,.8,x)*sm(my-.1,my+.4,y))*np.where(x<.27,sm(-.135,-.19,y-my)*(1-.45*np.exp(-((x-.16)/.05)**2-((y-my+.2)/.06)**2)),1)
line=my+.085+.03*np.exp(-(x/.06)**2)*-1-.10*sm(.16,.34,x);tash=sm(.36,.27,x)*sm(-.02,.025,y-line)*sm(.125,.05,y-line)*(z>0)*(1-.5*np.exp(-(x/.022)**2))
gx=sm(.06,.0,np.abs(x-.315))*sm(my-.16,my-.1,y)*sm(my+.05,my-.02,y)*(z>0)
mask=np.nan_to_num(np.maximum(np.maximum(beard*.85,tash*.95),gx*.7))
img=skin*(1-.34*mask[...,None]*[.95,1,1.02]);im=Image.fromarray((np.clip(img,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.1));SS=Image.fromarray(np.asarray(im)).resize((S2*2,S2*2),3)
from PIL import ImageDraw
dr=ImageDraw.Draw(SS,'RGBA');gy=np.stack(np.gradient(np.nan_to_num(pos[...,1],nan=0)),-1);ys,xs=np.nonzero(mask>.04);pick=rng.integers(0,len(ys),230000)
for k in pick:
    a,b=ys[k],xs[k]
    if rng.random()>mask[a,b]**1.5*.8: continue
    g=-gy[a,b];l=np.hypot(*g)
    if l<1e-6 or l>.05: continue
    g=g/l;t=rng.normal(0,.35);g=np.array([g[0]*np.cos(t)-g[1]*np.sin(t),g[0]*np.sin(t)+g[1]*np.cos(t)])*rng.uniform(6,15);c=int(rng.uniform(14,46))
    dr.line([b*2,a*2,b*2+g[1],a*2+g[0]],fill=(c+8,c+2,c,int(rng.uniform(45,130))),width=1)
im=SS.resize((S2,S2),Image.LANCZOS)
lo=np.floor(head[2].min(0)*S2)/S2;hi=np.ceil(head[2].max(0)*S2)/S2;im.crop((int(lo[0]*S2),int((1-hi[1])*S2),int(hi[0]*S2),int((1-lo[1])*S2))).resize((1024,1536),Image.LANCZOS).save(sys.argv[1]+'/head.png')
huv=(head[2]-lo)/(hi-lo)
def proxy(kind,name,tex,out):
    z=np.load(f'{D}{kind}/{name}/{name}.npz');sc=np.ones(3);O=[];on=False
    for l in open(f'{D}{kind}/{name}/{name}.mhclo'):
        w=l.split()
        if not w: continue
        if w[0] in('x_scale','y_scale','z_scale'): k='xyz'.index(w[0][0]);sc[k]=abs(V[int(w[1])][k]-V[int(w[2])][k])/float(w[3])
        elif w[0]=='verts': on=True
        elif on and w[0].lstrip('-').isdigit():
            if len(w)==1: O.append(V[int(w[0])])
            else: i=[int(q) for q in w[:3]];c=[float(q) for q in w[3:9]];O.append(sum(V[i[q]]*c[q] for q in range(3))+np.array(c[3:6])*sc)
        elif on: on=False
    O=np.array(O);f=z['fvert'];a=O[f];n=np.cross(a[:,2]-a[:,0],a[:,3]-a[:,1]);nn=np.zeros_like(O);[np.add.at(nn,f[:,k],n) for k in range(4)];nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
    I=np.asarray(Image.open(tex).convert('RGBA')).astype(float);c=I[...,:3];sat=np.clip((c.max(-1)-c.min(-1)-25)/40,0,1)[...,None]*(out=='eyes');g=c.mean(-1,keepdims=True);I[...,:3]=c*(1-sat)+sat*(g*.45+c*.35)*[1,.92,.8];Image.fromarray(I.clip(0,255).astype('uint8')).save(sys.argv[1]+f'/{out}.png');return split(f,z['fuvs'],O,nn,z['texco'])
import glob;print(glob.glob(D+'eyes/materials/*.png')[:12],glob.glob(D+'eyelashes/*/*.png')[:4])
parts={'head':(head[0],head[1],huv,head[3]),'eyes':proxy('eyes','high-poly',D+'eyes/materials/brown_eye.png','eyes'),'brows':proxy('eyebrows','eyebrow002',glob.glob(D+'eyebrows/eyebrow002/*.png')[0],'brows'),'lashes':proxy('eyelashes','eyelashes01',D+'eyelashes/eyelashes01/eyelashes01.png','lashes')}
json.dump({'L':L.tolist(),'R':R.tolist(),'chin':float(chin[:,1].min()),'parts':{k:[np.round(q,5).ravel().tolist() for q in v] for k,v in parts.items()}},open(sys.argv[1]+'/man.json','w'));print({k:len(v[3])//3 for k,v in parts.items()})
