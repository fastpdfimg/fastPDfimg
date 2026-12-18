// FastPDFimg service worker: offline + fast repeat visits. Bump V to refresh pages cache.
const V='fpi-pages-v1',L='fpi-libs-v1';
const PAGES=["/","/en/"];
const CORE=["/libs/pdf-lib.min.js", "/libs/pdf.min.js", "/libs/pdf.worker.min.js", "/libs/jszip.min.js", "/manifest.json", "/icons/icon-192.png"];
self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(V),l=await caches.open(L);
    await Promise.all(PAGES.map(u=>c.add(u).catch(()=>{})));
    await Promise.all(CORE.map(u=>(u.startsWith('/libs/')?l:c).add(u).catch(()=>{})));
    self.skipWaiting();
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k!==V&&k!==L)await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;
  if(u.pathname.startsWith('/libs/')){
    e.respondWith(caches.open(L).then(async c=>{
      const hit=await c.match(r);if(hit)return hit;
      const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res;
    }));
    return;
  }
  if(r.mode==='navigate'||(r.headers.get('accept')||'').includes('text/html')){
    e.respondWith((async()=>{
      const c=await caches.open(V);
      try{const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res}
      catch(_){return (await c.match(r))||(await c.match(u.pathname.startsWith('/en/')?'/en/':'/'))||Response.error()}
    })());
    return;
  }
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(r);
    const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>hit);
    return hit||net;
  }));
});
