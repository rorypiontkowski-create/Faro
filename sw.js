const CACHE='faro-v2';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
const FONTS='https://fonts.googleapis.com/css2?family=Rye&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&display=swap';

self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(FILES);
  try{ // fonts are optional: the game falls back to Georgia
    const css=await fetch(FONTS);
    const text=await css.clone().text();
    await c.put(FONTS,css);
    await c.addAll([...text.matchAll(/url\((https:[^)]+)\)/g)].map(m=>m[1]));
  }catch(err){}
  await self.skipWaiting();
})()));

self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('faro-')&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    // pages: try the network first so updates arrive, fall back to the saved copy
    if(e.request.mode==='navigate'){
      try{const r=await fetch(e.request);if(r.ok)await c.put('index.html',r.clone());return r;}
      catch(err){return c.match('index.html');}
    }
    return (await c.match(e.request,{ignoreVary:true}))||fetch(e.request);
  })());
});
