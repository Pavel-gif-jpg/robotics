const root=self.registration.scope, home=root+'index.html', key='vsosh-robot:'+root+':1';
const assets=['manifest.webmanifest','icon192.png','icon512.png'].map(f=>root+f);
async function save(response){
 if(!response.ok||response.redirected||!response.headers.get('content-type')?.includes('text/html'))throw Error('Invalid response');
 const body=await response.clone().text();
 if(!body.includes('id="v12"')||!body.includes('id="offline"')||!body.includes('<!--robot-end-->'))throw Error('Incomplete course');
 await (await caches.open(key)).put(home,response);
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(key);
 await c.addAll(assets);
 await save(await fetch(home,{cache:'reload'}));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET')return;
 u.hash='';u.search='';
 if(assets.includes(u.href)){
  e.respondWith(caches.match(u.href,{cacheName:key}).then(r=>r||fetch(req)));return;
 }
 if(req.mode!=='navigate'||![root,home].includes(u.href))return;
 const network=fetch(req,{cache:'no-cache'});
 e.waitUntil(network.then(r=>save(r.clone())).catch(()=>{}));
 e.respondWith((async()=>{
  const local=await caches.match(home,{cacheName:key});
  if(!local)return network;
  return Promise.race([network.then(r=>r.status>=500?local:r,()=>local),new Promise(resolve=>setTimeout(()=>resolve(local),2400))]);
 })());
});
