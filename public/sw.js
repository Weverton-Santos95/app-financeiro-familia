// Service worker do app Finanças da Família (PWA instalável).
// Cache-first na casca (abre instantâneo e offline), com atualização em
// segundo plano; dados (/api/) e /version.json sempre vêm da rede — é o
// check de versão que dispara a atualização obrigatória do app.
// Precache enxuto: casca + barra inferior + essenciais do Início. Os demais
// ícones entram no cache ao usar (runtime), então offline fica completo
// depois de navegar pelas telas.
const CACHE = 'financas-v82';
const SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icon-192.png", "/apple-touch-icon.png", "/cofrinho.webp", "/cofrinho-base.webp", "/moeda.webp", "/icones/casa.webp", "/icones/mais.webp", "/icones/alfinete.webp", "/icones/bola-cristal.webp", "/icones/menu.webp", "/icones/mao.webp", "/icones/repetir.webp", "/icones/sino.webp", "/icones/alerta.webp", "/icones/check.webp", "/icones/olho.webp", "/icones/festa.webp"];
self.addEventListener('install', e => {
  // cache:'reload' — o precache da versão nova busca sempre da rede, nunca
  // do cache HTTP, para não guardar a casca antiga dentro do cache novo.
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(SHELL.map(u => fetch(u, {cache: 'reload'})
      .then(r => { if (r.ok) return c.put(u, r); }).catch(() => {}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && !k.startsWith('ff-')).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.pathname === '/share') { e.respondWith(handleShare(e.request)); return; }
  // Rede direta: dados, check de versão e qualquer coisa fora da nossa origem.
  if (e.request.method !== 'GET' || url.origin !== location.origin ||
      url.pathname.startsWith('/api/') || url.pathname === '/version.json') return;
  // Cache-first com atualização em segundo plano (stale-while-revalidate):
  // responde do cache na hora e busca a versão nova por trás. Na troca de
  // versão do app, o SW novo instala o precache e assume (skipWaiting +
  // clients.claim), e o check de versão força o reload — fluxo de sempre.
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(async r => {
        if (r.ok) { const copy = r.clone(); const c = await caches.open(CACHE); await c.put(e.request, copy); }
        return r;
      }).catch(() => null);
      if (cached) { e.waitUntil(network); return cached; }
      return network.then(r => r || caches.match('/index.html'));
    })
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
  /* Uma janela só: a própria navegação do compartilhamento vira o app
     (redirect 303 na mesma janela). Nada de focar janela antiga, avisar
     por postMessage ou devolver a casca — era isso que criava duas
     janelas disputando o mesmo arquivo, com a da frente vazia. */
  return Response.redirect(new URL('/?shared=1',self.location.origin).href,303);
}
async function checkReminders(){
  try{
    const cache=await caches.open('ff-reminders');
    const res=await cache.match('/reminders');if(!res)return;
    const list=await res.json();
    const today=new Date();const base=new Date(today.getFullYear(),today.getMonth(),today.getDate());
    const todayKey=base.toISOString().slice(0,10);
    // Próxima data real de vencimento (meses curtos: dia 31 vira 28/29).
    const nextDue=day=>{const mk=(y,m)=>new Date(y,m,Math.min(day,new Date(y,m+1,0).getDate()));
      let due=mk(base.getFullYear(),base.getMonth());if(due<base)due=mk(base.getFullYear(),base.getMonth()+1);return due;};
    const due=list.map(r=>({name:r.name,amount:r.amount,diff:Math.round((nextDue(r.day)-base)/86400000)}))
      .filter(r=>r.diff<=3);
    if(!due.length)return;
    // Uma notificação por conta em cada marco (3 dias antes e no dia).
    const seenRes=await cache.match('/notified');
    const seen=seenRes?await seenRes.json():{};
    const fresh=due.filter(r=>seen[r.name+'|'+r.diff]!==todayKey);
    if(!fresh.length)return;
    fresh.forEach(r=>{seen[r.name+'|'+r.diff]=todayKey;});
    await cache.put('/notified',new Response(JSON.stringify(seen),{headers:{'Content-Type':'application/json'}}));
    const lines=fresh.map(r=>(r.diff===0?'Vence hoje: ':'Vence em '+r.diff+(r.diff===1?' dia: ':' dias: '))+r.name+(r.amount?' — R$ '+Number(r.amount).toFixed(2).replace('.',','):''));
    await self.registration.showNotification('Contas vencendo',{body:lines.join('\n'),icon:'/icones/sino.webp',tag:'ff-vencimentos'});
  }catch(err){}
}
self.addEventListener('periodicsync',e=>{if(e.tag==='ff-vencimentos')e.waitUntil(checkReminders());});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow('/'));});
