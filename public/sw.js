// Service worker do app Finanças da Família (PWA instalável).
// Cache só da "casca" do app; dados (/api/) sempre vêm da rede, fresquinhos.
const CACHE = 'financas-v41';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && !k.startsWith('ff-')).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.pathname === '/share') { e.respondWith(handleShare(e.request)); return; }
  if (e.request.method !== 'GET' || url.pathname.startsWith('/api/')) return; // rede direta
  e.respondWith(
    fetch(e.request)
      .then(r => {
        if (r.ok && url.origin === location.origin) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return r;
      })
      .catch(() => caches.match(e.request).then(m => m || caches.match('/index.html')))
  );
});

async function handleShare(req){
  let fileInfo=null;
  try{
    const fd=await req.formData();
    let file=null;
    for(const v of fd.values()){if(v&&typeof v==='object'&&v.size>0){file=v;break;}}
    const cache=await caches.open('ff-shared');
    if(file){await cache.put('/shared-file',new Response(file,{headers:{'Content-Type':file.type||'application/octet-stream','X-File-Name':file.name||'comprovante'}}));fileInfo={name:file.name||'comprovante',size:file.size,type:file.type||''};}
    await cache.put('/shared-meta',new Response(JSON.stringify({title:fd.get('title')||'',text:fd.get('text')||'',url:fd.get('url')||'',file:fileInfo,at:Date.now()}),{headers:{'Content-Type':'application/json'}}));
  }catch(err){}
  const clientsList=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  let focused=false;
  for(const c of clientsList){try{await c.focus();focused=true;}catch(e){}c.postMessage({type:'ff-shared-file'});}
  if(!focused&&self.clients.openWindow){try{await self.clients.openWindow('/?shared=1');}catch(e){}}
  const shell=await caches.match('/index.html');
  if(shell)return shell;
  return Response.redirect(new URL('/?shared=1',self.location.origin).href,303);
}
async function checkReminders(){
  try{
    const cache=await caches.open('ff-reminders');
    const res=await cache.match('/reminders');if(!res)return;
    const list=await res.json();
    const today=new Date();const d=today.getDate();
    const tomorrow=new Date(today.getTime()+86400000).getDate();
    const due=list.filter(r=>r.day===d||r.day===tomorrow);
    if(!due.length)return;
    const lines=due.map(r=>(r.day===d?'Vence hoje: ':'Vence amanhã: ')+r.name+(r.amount?' — R$ '+Number(r.amount).toFixed(2).replace('.',','):''));
    await self.registration.showNotification('⏰ Contas vencendo',{body:lines.join('\n'),icon:'/icon-192.png',tag:'ff-vencimentos'});
  }catch(err){}
}
self.addEventListener('periodicsync',e=>{if(e.tag==='ff-vencimentos')e.waitUntil(checkReminders());});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow('/'));});
