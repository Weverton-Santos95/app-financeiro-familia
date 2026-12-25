// Service worker do app Finanças da Família (PWA instalável).
// Cache só da "casca" do app; dados (/api/) sempre vêm da rede, fresquinhos.
const CACHE = 'financas-v80';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/cofrinho.webp', '/cofrinho-base.webp', '/moeda.webp', '/icones/alerta.webp', '/icones/alfinete.webp', '/icones/alvo.webp', '/icones/aviao.webp', '/icones/barras.webp', '/icones/boia.webp', '/icones/bola-cristal.webp', '/icones/caixa.webp', '/icones/camera.webp', '/icones/capsula.webp', '/icones/carrinho.webp', '/icones/carro.webp', '/icones/cartao.webp', '/icones/casa.webp', '/icones/celular.webp', '/icones/coracao.webp', '/icones/dinheiro.webp', '/icones/engrenagem.webp', '/icones/escudo.webp', '/icones/formatura.webp', '/icones/gota.webp', '/icones/grafico-descendo.webp', '/icones/grafico-subindo.webp', '/icones/hamburguer.webp', '/icones/hospital.webp', '/icones/lampada.webp', '/icones/mais.webp', '/icones/pipoca.webp', '/icones/play.webp', '/icones/prancheta.webp', '/icones/sacola.webp', '/icones/wifi.webp', '/icones/menu.webp', '/icones/lapis.webp', '/icones/lixeira.webp', '/icones/cadeado.webp', '/icones/digital.webp', '/icones/sino.webp', '/icones/olho.webp', '/icones/calendario.webp', '/icones/relogio.webp', '/icones/chave.webp', '/icones/email.webp', '/icones/compartilhar.webp', '/icones/baixar.webp', '/icones/sair.webp', '/icones/globo.webp', '/icones/lua.webp', '/icones/sol.webp', '/icones/ajuda.webp', '/icones/foguete.webp', '/icones/trofeu.webp', '/icones/estrela.webp', '/icones/check.webp', '/icones/xis.webp', '/icones/seta-cima.webp', '/icones/seta-baixo.webp', '/icones/repetir.webp', '/icones/festa.webp', '/icones/mao.webp', '/icones/familia.webp', '/icones/etiqueta.webp', '/icones/lupa.webp', '/icones/offline.webp'];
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
