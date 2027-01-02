// A figure for the crowd out of Microsoft Rocketbox (MIT):  S=<work folder> RB=<clone of microsoft/Microsoft-Rocketbox> node crowd-figure.mjs <out> <name>
// S/new/conv/<name>.glb is FBX2glTF --binary of its Export/<name>.fbx; S/new.txt lists the texture files. Needs @gltf-transform/{core,extensions,functions}, sharp,
// python3 with Pillow and numpy. Afterwards tools/crowd-regions.py finds its garments, and js/systems/wardrobe-data.js needs a wardrobe for it.
import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS,EXTTextureWebP} from '@gltf-transform/extensions'; import {quantize,prune,dedup} from '@gltf-transform/functions';
import sharp from 'sharp'; import fs from 'fs'; import {execFileSync} from 'child_process';
// shirts of a loud colour are made neutral, so that the same body can come by more than once without being known by its shirt
const PY=`
import sys; from PIL import Image; I=Image.open(sys.argv[1]); n=sys.argv[3]
R={'Business_Male_05':(190,345,.18,1,lambda v:(.52+.5*v,.57+.5*v,.64+.5*v)),'Male_Adult_04':(160,345,.22,1,lambda v:(.30+.75*v,.30+.74*v,.29+.72*v)),'Male_Adult_03':(330,372,.55,.62,lambda v:(.42+1.05*v,.47+1.05*v,.54+1.05*v))}
if n in R:
    import numpy as np; a0,a1,s0,vm,c=R[n]; a=np.asarray(I.convert('RGB'),float)/255; h=np.asarray(I.convert('RGB').convert('HSV'),float); H=h[...,0]/255*360; H=np.where((a1>360)&(H<a1-360),H+360,H); v=a.max(2)
    m=((H>a0)&(H<a1)&(h[...,1]/255>s0)&(v<vm)&(v>.10))[...,None]; I=Image.fromarray((np.clip(np.where(m,np.stack(c(v),-1),a),0,1)*255).astype('uint8'))
I.save(sys.argv[2])`;
const [A,n]=process.argv.slice(2), N=process.env.S+'/new', list=fs.readFileSync(process.env.S+'/new.txt','utf8').split('\n').filter(l=>l.includes(`/${n}/Tex`)).map(l=>process.env.RB+'/'+l);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS), d=await io.read(`${N}/conv/${n}.glb`); d.createExtension(EXTTextureWebP).setRequired(true); const names=[];
for(const m of d.getRoot().listMaterials()){ const part=m.getName().split('_').slice(1).join('_'), f=list.find(f=>f.endsWith(`_${part}_color.tga`)); names.push(m.getName()); if(!f) throw new Error(n+' no tex '+m.getName());
  const png=`${N}/conv/${n}_${part}.png`, alpha=part==='opacity'; execFileSync('python3',['-I','-c',PY,f,png,part==='body'?n:'']);
  let s=sharp(png).resize(512,512); if(!alpha) s=s.removeAlpha(); const tex=d.createTexture(`${n}_${part}`).setImage(await s.webp({quality:82,alphaQuality:90}).toBuffer()).setMimeType('image/webp');
  for(const x of [m.getNormalTexture(),m.getEmissiveTexture(),m.getOcclusionTexture(),m.getMetallicRoughnessTexture(),m.getBaseColorTexture()]) x&&x.dispose(); for(const e of m.listExtensions()) e.dispose();
  m.setBaseColorTexture(tex).setBaseColorFactor([1,1,1,1]).setMetallicFactor(0).setRoughnessFactor(0.75).setEmissiveFactor([0,0,0]); m.setAlphaMode(alpha?'MASK':'OPAQUE').setDoubleSided(alpha); if(alpha) m.setAlphaCutoff(0.35); }
for(const me of d.getRoot().listMeshes()) for(const p of me.listPrimitives()) for(const s of p.listSemantics()) if(/COLOR|TEXCOORD_1|TANGENT/.test(s)) p.setAttribute(s,null);
let t=0; for(const me of d.getRoot().listMeshes()) for(const p of me.listPrimitives()) t+=p.getIndices().getCount()/3;
await d.transform(dedup(),prune(),quantize({quantizePosition:14})); await io.write(`${A}/${n}.glb`,d);
const prim=d.getRoot().listMeshes().flatMap(m=>m.listPrimitives().map(p=>p.getMaterial().getName()+':'+p.getIndices().getCount()/3)); console.log(n,t,fs.statSync(`${A}/${n}.glb`).size,prim.join(' '),d.getRoot().listSkins().map(s=>s.listJoints().length+s.listJoints()[1].getName()).join());
