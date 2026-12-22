const CACHE='psi-shell-29.0.394';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('psi-shell-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==self.location.origin)return;if(u.pathname.startsWith('/sgc-chemical')||u.pathname==='/version.json')return;if(e.request.mode==='navigate')e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>new Response('Sin conexión. Conéctese para utilizar LAB-PSI.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));});
self.addEventListener('message',e=>{if(e.data?.type==='PSI_SKIP_WAITING')e.waitUntil(self.skipWaiting())});
