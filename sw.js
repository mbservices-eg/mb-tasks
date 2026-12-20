const V='mbt-v33';const FILES=['./','index.html','style.css','core.js','ui.js','ui2.js','debts.js','admin.js','push.js','logo.svg','icon-192.png','icon-512.png','icon-maskable-192.png','icon-maskable-512.png','apple-touch-icon.png','manifest.webmanifest','fonts/Tajawal-Regular.ttf','fonts/Tajawal-Medium.ttf','fonts/Tajawal-Bold.ttf','fonts/Tajawal-ExtraBold.ttf'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES).catch(()=>{})).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.indexOf('mbt-')===0).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))))});

/* ---------- push reminders ---------- */
function pushData(e){let d={};try{d=e.data?e.data.json():{}}catch(x){try{d={title:'MB Tasks',body:e.data.text()}}catch(y){d={}}}
 return d||{}}
function pushOptions(d){return {body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',image:d.image||undefined,
 lang:'ar',dir:'rtl',tag:d.tag||'mbt',renotify:true,requireInteraction:true,silent:false,
 vibrate:[700,250,700,250,700],timestamp:Date.now(),data:{url:d.url||'./'},actions:[{action:'open',title:'افتح'}]}}
self.addEventListener('push',e=>{const d=pushData(e);const o=pushOptions(d);
 e.waitUntil(Promise.all([
  self.registration.showNotification(d.title||'MB Tasks',o),
  caches.open('mbt-lastpush').then(c=>c.put('/__last',new Response(JSON.stringify({title:d.title||'',body:o.body,at:Date.now()})))).catch(()=>{})
 ]))});
self.addEventListener('notificationclick',e=>{e.notification.close();
 const url=(e.notification.data&&e.notification.data.url)||'./';
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
  for(const c of l){if(c.url.indexOf(self.location.origin)===0){c.focus();try{if(c.navigate)c.navigate(url).catch(()=>{})}catch(x){}return Promise.resolve()}}
  return self.clients.openWindow(url)}))});
self.addEventListener('notificationclose',e=>{try{caches.open('mbt-lastpush').then(c=>c.put('/__closed',new Response(String(Date.now()))))}catch(x){}});
/* browser rotated the push subscription: keep it, the app uploads it next time it opens */
self.addEventListener('pushsubscriptionchange',e=>{e.waitUntil((async()=>{
 try{const sub=await self.registration.pushManager.subscribe(e.oldSubscription?{userVisibleOnly:true,applicationServerKey:e.oldSubscription.options.applicationServerKey}:{userVisibleOnly:true});
  const c=await caches.open('mbt-lastpush');await c.put('/__resub',new Response(JSON.stringify(sub.toJSON())))}catch(x){}})())});
