# Which part of each crowd figure's flat pattern is top (red), bottom (green) or shoes (blue): writes assets/people/regions.png and CLOTH in wardrobe-data.js.
# S/cl/uv.json: per figure { name, uv, idx, r } = the merged near geometry's uv, index and aFab (people-rig.js), in the order of CAST.
import json,os,re,numpy as np,struct,io
from PIL import Image,ImageDraw,ImageFilter
S=os.environ['S']; R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; D=json.load(open(S+'/cl/uv.json'))
B={'Female_Adult_02':([9,10,13],[3,26,27,6,4,5,14,15]),'Female_Adult_06':([3,4],[]),'Female_Adult_10':([],[]),'Female_Adult_11':([],[9,10,11,21,12,19,3,4]),'Male_Adult_02':([3,4],[]),'Male_Adult_08':([3,4],[0,1,12]),'Male_Adult_12':([3,4],[10,16]),'Male_Adult_15':([5,6],[]),'Male_Adult_19':([],[]),
'Business_Male_02':([3,4],[13,14,11,12,15,18]),'Business_Male_05':([3,4],[11,12,13,14,15,28,29]),'Male_Adult_03':([3,7,14,15],[6,8,13]),'Male_Adult_04':([2,5,26,27],[14,18,17,29,31,6,12,13]),'Male_Adult_21':([],[14,15]),
'Business_Female_01':([3,4,38,39],[2,12,13,16,19]+[17,18,20,21,22,23,26,27,30,31,32,33,36,37,41,42,43,44]),'Business_Female_03':([5,6,20,28,38,42,43],[9,10,11,12,13,14,18,19,23,44]),'Female_Adult_09':([3,4,20,21],[9,10,11,12,13,16,17,18]),'Female_Adult_15':([6,7,15,16,17,19,22],[8,9,10,11,12,18])}
TOP={'Business_Male_02':[21,22],'Business_Male_05':[24,26],'Male_Adult_03':[18,19]}
INNER={'Business_Male_02':lambda a:a.max(2)>.42,'Business_Male_05':lambda a:(a.max(2)-a.min(2))>.12,'Female_Adult_09':lambda a:(a.max(2)>.52),'Male_Adult_04':lambda a:(a.max(2)-a.min(2))>.16}  # shirt, tie or skin that shares a piece with the jacket
Z=Image.new('RGB',(1536,3072)); gains={}
for k,c in enumerate(D):
    n=c['name']; uv=np.array(c['uv']).reshape(-1,2); I=np.array(c['idx']).reshape(-1,3); r=np.array(c['r']).reshape(-1,4); up=list(range(len(uv)))
    def f(i):
        while up[i]!=i: up[i]=up[up[i]]; i=up[i]
        return i
    for a,b,d in I: up[f(b)]=f(a); up[f(d)]=f(a)
    g={}
    for t in I:
        if (uv[t]<.5).all(): g.setdefault(f(t[0]),[]).append(t)
    bot,bare=B[n]; M=Image.new('RGB',(512,512)); d=ImageDraw.Draw(M); E=[]
    for m,(i,ts) in enumerate(sorted(g.items(),key=lambda e:-len(e[1]))):
        q=r[np.array(ts).ravel()]; x=abs(q[:,2]).mean(); y=q[:,3].mean()
        belt=n=='Female_Adult_11' and len(ts)<40 and .1<y<.4 and m not in(0,)
        col=(255,0,0) if m in TOP.get(n,[]) else (0,0,0) if m in bare or belt or x>(.50 if n[0]=='F' else .57) else (0,255,0) if m in bot or (n in('Business_Female_03','Female_Adult_15') and -.5<y<-.05 and x<.13) else (0,0,255) if y<(-.5 if n=='Female_Adult_11' else -.66) and not(n=='Female_Adult_10' and m in(4,5,9,10)) else (255,0,0); E.append((ts,col))
    for w in (11,7,0):
        for ts,col in E:
            for t in ts:
                p=[tuple((uv[v]*2-.002)/.996*512) for v in t]
                if w: d.line(p+[p[0]],fill=col,width=w)
                else: d.polygon(p,fill=col,outline=col)
    j=open(R+f"assets/people/{n}.glb",'rb').read(); q=struct.unpack('<I',j[12:16])[0]; h=json.loads(j[20:20+q]); bb=j[28+q:]; im=[i for i in h['images'] if 'body' in i['name']][0]; v=h['bufferViews'][im['bufferView']]; o=v.get('byteOffset',0)
    a=np.asarray(Image.open(io.BytesIO(bb[o:o+v['byteLength']])).convert('RGB'),float)/255; lin=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); lum=lin@[.3,.6,.1]; m=np.asarray(M).copy(); G=[]
    if n in INNER:
        q=Image.fromarray((INNER[n](a)*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)); m[(np.asarray(q)>0)&(m[...,0]>0)]=0; M=Image.fromarray(m)
    for ch in range(3):
        w=(m[...,ch]>0)&(a.max(2)>.03); G.append([round(float(np.median(lum[w])),4)]+[round(float(x),4) for x in np.median(lin[w],0)] if w.sum()>200 else None)
    gains[n]=G; Z.paste(M,(k%3*512,k//3*512))
Z.save(R+'assets/people/regions.png',optimize=True); Z.resize((900,1800)).save(S+'/cl/mask.jpg')
f=R+'js/systems/wardrobe-data.js'; t=open(f).read(); i=t.index('export const CLOTH'); j=t.index('};',i)+3
t=t[:i]+'export const CLOTH = {\n'+''.join(f'  {n}: {json.dumps(g)},\n' for n,g in gains.items())+'};\n'+t[j:]; open(f,'w').write(t); print(gains)
