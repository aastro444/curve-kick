/* Curve kick offline support. Change VERSION whenever a file changes, so phones fetch the new one. */
const VERSION='curve-kick-aabe82e6',FILES=['./','players.js','players3d.js','stage.js','sound.js','faces.js','teams.js','manifest.webmanifest','icon-192.png','icon-180.png'];
/* Sound files with a fingerprint of each. They live in a cache of their own, so an update only fetches the ones that changed. The first three come along at once, a commentator when he is first picked */
const AUDIO={'theme.mp3':'84131304','crowd.mp3':'ec46d25c','voice-kenji.mp3':'3346953e','voice-goro.mp3':'ea246ede','voice-taiga.mp3':'8b81abc3','voice-tetsu.mp3':'b6918816','voice-raizo.mp3':'63ba403f','voice-hayate.mp3':'32fe9fb8'},NOW=['theme.mp3','crowd.mp3','voice-kenji.mp3'],KEEP=['curve-kick-fonts','curve-kick-audio'];
const tag=f=>new URL(f+'?'+AUDIO[f],self.registration.scope).href;
const sound=async f=>{const c=await caches.open('curve-kick-audio'),k=tag(f),hit=await c.match(k);if(hit)return hit;const r=await fetch(k,{cache:'reload'});if(r.ok)await c.put(k,r.clone());return r};
const tidy=async()=>{const c=await caches.open('curve-kick-audio'),ok=Object.keys(AUDIO).map(tag);for(const r of await c.keys())if(!ok.includes(r.url))await c.delete(r)};
self.addEventListener('install',e=>e.waitUntil(Promise.all(NOW.map(sound)).then(()=>caches.open(VERSION)).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>{const old=k.some(n=>n.startsWith('curve-kick-')&&n!==VERSION&&!KEEP.includes(n));return Promise.all(k.filter(n=>n.startsWith('curve-kick-')&&n!==VERSION&&!KEEP.includes(n)).map(n=>caches.delete(n))).then(tidy).then(()=>self.clients.claim()).then(()=>{if(old)tell()})})));
/* tell open pages there is a new version; one too old to answer is reloaded from here */
const tell=async()=>{for(const c of await self.clients.matchAll({type:'window'})){const m=new MessageChannel(),ok=new Promise(r=>{m.port1.onmessage=()=>r(true);setTimeout(r,900)});c.postMessage('fresh',[m.port2]);ok.then(y=>{if(!y)return c.navigate(c.url)}).catch(()=>{})}};
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return e.respondWith(caches.open('curve-kick-fonts').then(async c=>await c.match(e.request)||fetch(e.request).then(r=>{c.put(e.request,r.clone());return r})));
  if(u.origin!==location.origin)return;
  const f=u.pathname.split('/').pop();if(AUDIO[f])return e.respondWith(sound(f));
  e.respondWith(caches.open(VERSION).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
