/* Confraria on the Beach: guarda a casca do app e as fotos para abrir com sinal fraco. Dados da turma não passam por aqui. */
const C = 'cotb-v1';
self.addEventListener('install', e => { self.skipWaiting() });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
const put = (req, res) => { if (res && res.ok && res.status === 200) { const cp = res.clone(); caches.open(C).then(c => c.put(req, cp)).catch(() => {}) } return res };
self.addEventListener('fetch', e => {
 const r = e.request; if (r.method !== 'GET' || r.headers.has('range')) return;
 const u = new URL(r.url);
 if (u.origin === location.origin) {
  if (/\.mp4$/.test(u.pathname)) return;
  e.respondWith((async () => {
   const cache = await caches.open(C), key = r.mode === 'navigate' ? './' : r;
   try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000); const res = await fetch(r, { signal: ctl.signal }); clearTimeout(t); if (res.ok) cache.put(key, res.clone()).catch(() => {}); return res }
   catch (err) { const hit = await cache.match(key, { ignoreSearch: r.mode !== 'navigate' }); if (hit) return hit; throw err }
  })());
  return;
 }
 if (/\/storage\/v1\/object\/public\//.test(u.pathname) || /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
  e.respondWith(caches.open(C).then(c => c.match(r.url).then(hit => hit || fetch(r.url, { mode: 'cors', credentials: 'omit' }).then(res => put(r.url, res)).catch(() => fetch(r)))));
 }
});
