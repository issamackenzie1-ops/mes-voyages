// Hors ligne : pages et données prises en ligne si le réseau répond vite, sinon la dernière copie ; photos gardées une fois vues.
const NOM='voyages-',C=NOM+'1',F=["./","index.html","manifest.webmanifest","icone-180.png","icone-192.png","gabarito-400.woff2","gabarito-600.woff2","gabarito-800.woff2","ajouts.js","donnees.js","dublin-carte.js","dublin-data.js","irlande-relief.js","japon-carte.js","japon-data.js","japon-relief.js","japon.js","paris-fusion.js","relief3d.js","terre.js","three.min.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(NOM)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{const c=await caches.open(C),g=await c.match(e.request,{ignoreSearch:true});
    if(g&&/\.(jpg|png|woff2)$/.test(u.pathname))return g;
    const net=fetch(u.href,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(e.request,r.clone());return r});
    e.waitUntil(net.catch(()=>{}));
    if(!g)return net;
    try{const r=await Promise.race([net,new Promise((_,n)=>setTimeout(n,3000))]);return r.ok?r:g}catch(x){return g}
  })())});
