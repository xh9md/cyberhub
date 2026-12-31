const CACHE='cyberhub-shell-v1';
const BASE='/cyberhub/';
const SHELL=[
  BASE,BASE+'index.html',BASE+'manifest.webmanifest',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/legacy/build/pdf.min.mjs',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/legacy/build/pdf.worker.min.mjs'
];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(async c=>{
    await Promise.all(SHELL.map(async url=>{try{const r=await fetch(url,{mode:'cors'});if(r.ok)await c.put(url,r)}catch(e){}}));
  }).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cyberhub-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin===location.origin){
    if(req.mode==='navigate'){
      event.respondWith(fetch(req).then(res=>{
        const copy=res.clone();caches.open(CACHE).then(c=>c.put(BASE+'index.html',copy));return res;
      }).catch(()=>caches.match(BASE+'index.html')));
      return;
    }
    event.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{
      if(res.ok)caches.open(CACHE).then(c=>c.put(req,res.clone()));return res;
    })));
    return;
  }
  if(url.hostname==='cdn.jsdelivr.net'){
    event.respondWith(caches.open(CACHE).then(async cache=>{
      const hit=await cache.match(req);if(hit)return hit;
      const res=await fetch(req);if(res.ok)cache.put(req,res.clone());return res;
    }));
  }
});
