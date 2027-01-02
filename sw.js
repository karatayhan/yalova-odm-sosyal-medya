const scope=self.registration.scope;
const prefix='yalova-odm-social:'+scope+':',cacheId=prefix+'11.0.0';
const urls=['./','odm-media11.js','odm-fonts11.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','maskable-512.png'].map(path=>new URL(path,scope).href);
async function valid(r,url){
 if(!r.ok||r.redirected||r.type==='opaque')return false;
 const type=r.headers.get('content-type')||'';
 if(url===urls[0])return type.includes('text/html')&&(await r.clone().text()).includes('<title>Yalova ÖDM Sosyal Medya</title>');
 return url.endsWith('.png')?type.includes('image/png'):!type.includes('text/html')
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheId);
 await Promise.all(urls.map(async url=>{
  const r=await fetch(url,{cache:'reload'});
  if(!await valid(r,url))throw Error('Uygulama dosyası alınamadı');
  await cache.put(url,r)
 }));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const id of await caches.keys())if(id.startsWith(prefix)&&id!==cacheId)await caches.delete(id);
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return; if(url.search){if(req.mode!=='navigate')return;url.search=''}
 const key=url.href===new URL('index.html',scope).href?urls[0]:url.href;
 if(!urls.includes(key))return;
 e.respondWith((async()=>{
  const cache=await caches.open(cacheId);
  if(key.endsWith('11.js')){const hit=await cache.match(key);if(hit)return hit}
  let r;
  try{r=await fetch(req,{signal:AbortSignal.timeout(10000)});if(r.status>=500)return await cache.match(key)||r}catch{return await cache.match(key)||Response.error()}
  if(!new URL(req.url).search&&await valid(r,key))try{await cache.put(key,r.clone())}catch{}
  return r
 })())
});
