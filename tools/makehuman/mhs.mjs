import { serve, launch } from '/home/user/the-line/tools/shot.mjs'; import fs from 'fs';
const S=process.env.S,s=await serve(),b=await launch(),p=await b.newPage({viewport:{width:900,height:420},deviceScaleFactor:1}); p.on('pageerror',e=>console.log('PE',e.message)); p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});
await p.route('**/_mh.html',r=>r.fulfill({path:S+'/_mh.html',contentType:'text/html'})); await p.route('**/mh/*',r=>r.fulfill({path:S+'/mh/'+r.request().url().split('/').pop()}));
await p.goto(s.url.replace(/[^/]*$/,'')+'_mh.html'); await p.waitForFunction(()=>window.ready,null,{timeout:50000}); console.log(JSON.stringify(await p.evaluate(()=>info)));
const o=async(n,...a)=>fs.writeFileSync(`${S}/in/${n}.png`,Buffer.from((await p.evaluate(a=>{shot(...a);return document.querySelector('canvas').toDataURL()},a)).split(',')[1],'base64'));
await o('m0',0,.4,.28,-.03); await o('m1',.6,.4,.28,-.03); await o('m2',0,1.9,.8,-.7); await b.close(); s.close();
