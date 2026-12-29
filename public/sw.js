/* rede primeiro; sem rede, usa a última cópia */
const C='cartas-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname==='/versao.json')return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request).then(r=>r||Response.error())));
});
/* notificações (public/avisos.js e supabase/functions/avisos) */
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch(x){}
  e.waitUntil(self.registration.showNotification(d.t||'PKM Community',{body:d.b||'',tag:d.g||'geral',renotify:true,icon:'/icone-iniciais-192.png',badge:'/aviso-96.png',lang:d.l||'pt',data:{u:/^\/#ir=[\w-]+$/.test(d.u)?d.u:'/'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const u=e.notification.data&&e.notification.data.u||'/';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l[0];if(!c)return self.clients.openWindow(u);c.postMessage({ir:u.slice(1)});return c.focus()}));
});
