const root=self.registration.scope, key='robot-hub-15:'+root;
const shortURLs=new URL(root).hostname.endsWith('.chatgpt.site');
const pages=['','lessons.html','contest.html','mipt.html'];
const files=[...pages,'icon192.png','icon512.png','manifest.webmanifest'];
const labels=['id="webinars"','id="v12"','id="guideBtn"','id="mipt"'];
function canonical(path){
 if(['index','index.html','start','start.html'].includes(path))return '';
 if(path==='contest'||path==='lessons'||path==='mipt')return path+'.html';
 return path;
}
async function load(path){
 const target=root+(shortURLs?path.replace(/\.html$/,''):path);
 const response=await fetch(target,{cache:'no-store',credentials:'same-origin'});
 if(response.status!==200||!response.url.startsWith(root))throw Error('Asset unavailable');
 if(!pages.includes(path))return response;
 const body=await response.text();
 if(!response.headers.get('content-type')?.includes('text/html')||!body.includes(labels[pages.indexOf(path)])||!body.includes('</html>'))throw Error('Invalid page');
 // Cache an independent document, never a redirect chain or compressed wire headers.
 const headers=new Headers(response.headers);
 for(const h of ['content-length','content-encoding','transfer-encoding','location','content-location','vary'])headers.delete(h);
 headers.set('content-type','text/html; charset=utf-8');
 return new Response(body,{status:200,headers});
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const responses=await Promise.all(files.map(load));
 const cache=await caches.open(key);
 await Promise.all(files.map((p,i)=>cache.put(root+p,responses[i])));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim();
 for(const k of await caches.keys())if(k!==key&&k.startsWith('robot-hub-')&&k.endsWith(':'+root))await caches.delete(k);
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(root))return;
 const path=canonical(req.url.slice(root.length).split(/[?#]/)[0]);
 if(!files.includes(path))return;
 event.respondWith((async()=>{
  const hit=await caches.match(root+path,{cacheName:key}).catch(()=>null);
  if(!pages.includes(path))return hit||fetch(req);
  const online=load(path).catch(()=>null);
  if(!hit||hit.redirected)return (await online)||fetch(req);
  return (await Promise.race([online,new Promise(resolve=>setTimeout(()=>resolve(null),1900))]))||hit;
 })());
});
