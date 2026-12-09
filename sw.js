/* КлассЛист: офлайн-режим.
   Страница берётся из сети, когда она есть (так сразу приходят новые версии),
   и из кэша, когда интернета нет. Иконки и шрифт берутся из кэша и тихо обновляются.
   Данные учеников хранятся в localStorage и сюда не попадают. */
const VERSION='klasslist-v5';
const CORE=['./','./index.html','./manifest.webmanifest','./icons/klasslist-32.png','./icons/klasslist-180.png','./icons/klasslist-192.png','./icons/klasslist-512.png'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(VERSION).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  const page=req.mode==='navigate'||(url.origin===location.origin&&/\/(index\.html)?$/.test(url.pathname));
  if(page){
    e.respondWith(fetch(req).then(r=>{if(r.ok){const cp=r.clone();caches.open(VERSION).then(c=>c.put('./index.html',cp))}return r})
      .catch(()=>caches.match('./index.html',{ignoreSearch:true}).then(r=>r||caches.match('./'))));
    return;
  }
  const font=/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if(url.origin===location.origin||font){
    e.respondWith(caches.open(VERSION).then(c=>c.match(req,{ignoreSearch:url.origin===location.origin}).then(hit=>{
      const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}).catch(()=>hit);
      return hit||net;
    })));
  }
});
