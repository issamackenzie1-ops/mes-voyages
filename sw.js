// Hors ligne : pages et données prises en ligne si le réseau répond vite, sinon la dernière copie ; photos gardées une fois vues.
// Si la copie affichée était ancienne, la page est prévenue (« neuf ») et se recharge.
const NOM='voyages-',C=NOM+'4a9370db',F=["./","index.html","manifest.webmanifest","icone-180.png","icone-192.png","gabarito-400.woff2","gabarito-600.woff2","gabarito-800.woff2","ajouts.js","donnees.js","dublin-carte.js","dublin-data.js","irlande-relief.js","japon-carte.js","japon-data.js","japon-relief.js","japon.js","paris-fusion.js","relief3d.js","terre.js","three.min.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const v=(await caches.keys()).filter(x=>x.startsWith(NOM)&&x!==C);await Promise.all(v.map(x=>caches.delete(x)));await self.clients.claim();
  if(v.length)(await self.clients.matchAll({type:'window'})).forEach(w=>w.postMessage('neuf'))})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  let vieux=false;
  e.respondWith((async()=>{const c=await caches.open(C),g=await c.match(e.request,{ignoreSearch:true});
    if(g&&/\.(jpg|png|woff2)$/.test(u.pathname))return g;
    const net=fetch(u.href,{cache:'no-cache'}).then(async r=>{if(r.ok){await c.put(e.request,r.clone());if(vieux&&g.headers.get('etag')!==r.headers.get('etag'))(await self.clients.matchAll({type:'window'})).forEach(w=>w.postMessage('neuf'))}return r});
    e.waitUntil(net.catch(()=>{}));
    if(!g)return net;
    try{const r=await Promise.race([net,new Promise((_,n)=>setTimeout(n,3000))]);if(r.ok)return r}catch(x){}
    vieux=true;return g;
  })())});
