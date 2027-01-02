const CACHE='cyberhub-shell-v5';
const BASE='/cyberhub/';
const CDN='https://cdn.jsdelivr.net/npm/';
const SHELL=[
  BASE+'index.html',BASE+'manifest.webmanifest',BASE+'icon.png.JPG',
  CDN+'@supabase/supabase-js@2',
  CDN+'pdfjs-dist@6.2.108/legacy/build/pdf.min.mjs',
  CDN+'pdfjs-dist@6.2.108/legacy/build/pdf.worker.min.mjs'
];
const keep=async(key,res)=>{if(res.ok){const c=await caches.open(CACHE);await c.put(key,res.clone())}return res};
self.addEventListener('install',e=>{
  e.waitUntil(Promise.all(SHELL.map(u=>fetch(u,{cache:'reload'}).then(r=>keep(u,r)).catch(()=>{}))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE&&/^cyber-?hub/.test(n)).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin===location.origin){
    // online: newest version. offline: saved copy
    const key=req.mode==='navigate'?BASE+'index.html':req;
    const live=fetch(req,{cache:'no-cache'}).then(r=>keep(key,r));
    e.waitUntil(live.catch(()=>{}));
    // no answer within 3s: show the saved copy
    const slow=new Promise(ok=>setTimeout(()=>caches.open(CACHE).then(c=>c.match(key)).then(hit=>hit&&ok(hit)),3000));
    e.respondWith(Promise.race([live,slow]).catch(()=>caches.open(CACHE).then(c=>c.match(key))));
  }else if(req.url.startsWith(CDN)||url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com'){
    e.respondWith(caches.match(req.url).then(hit=>hit||fetch(req).then(r=>keep(req.url,r))));
  }
});
