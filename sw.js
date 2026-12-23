/* Curve kick offline support. Change VERSION whenever a file changes, so phones fetch the new one. */
const VERSION='curve-kick-3a48ece8',FILES=['./','players.js','players3d.js','stage.js','sound.js','faces.js','teams.js','theme.mp3','crowd.mp3','voice-kenji.mp3','voice-goro.mp3','voice-taiga.mp3','manifest.webmanifest','icon-192.png','icon-180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>{const old=k.some(n=>n.startsWith('curve-kick-')&&n!==VERSION&&n!=='curve-kick-fonts');return Promise.all(k.filter(n=>n.startsWith('curve-kick-')&&n!==VERSION&&n!=='curve-kick-fonts').map(n=>caches.delete(n))).then(()=>self.clients.claim()).then(()=>{if(old)tell()})})));
/* tell open pages there is a new version; one too old to answer is reloaded from here */
const tell=async()=>{for(const c of await self.clients.matchAll({type:'window'})){const m=new MessageChannel(),ok=new Promise(r=>{m.port1.onmessage=()=>r(true);setTimeout(r,900)});c.postMessage('fresh',[m.port2]);ok.then(y=>{if(!y)return c.navigate(c.url)}).catch(()=>{})}};
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return e.respondWith(caches.open('curve-kick-fonts').then(async c=>await c.match(e.request)||fetch(e.request).then(r=>{c.put(e.request,r.clone());return r})));
  if(u.origin!==location.origin)return;
  e.respondWith(caches.open(VERSION).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
