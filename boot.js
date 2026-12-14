(() => {
'use strict';
const SB = 'https://pylbhcftpnpaulllizgx.supabase.co', KEY = 'sb_publishable_duEGqkS_SGllUWDGIC9UFA_Pc_YG9dL', DATA = 'base/data-v10.json', BUCKET = 'confraria';
const ls = { get(k) { try { return localStorage.getItem('cotb:' + k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem('cotb:' + k, v) } catch (e) {} }, del(k) { try { localStorage.removeItem('cotb:' + k) } catch (e) {} } };
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY };
const $ = id => document.getElementById(id);
async function rpc(fn, args) {
 let r; try { r = await fetch(SB + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(args) }) } catch (e) { const er = new Error('rede'); er.status = 0; throw er }
 const j = await r.json().catch(() => null);
 if (!r.ok) { const er = new Error((j && j.message) || 'erro'); er.code = j && j.message; er.status = r.status; throw er }
 return j;
}
const rand = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('') };
const clip = s => { s = String(s || '').trim(); const m = s.match(/[#?&]k=([A-Za-z0-9_-]{6,80})/); return (m ? m[1] : s).replace(/\s+/g, '').toLowerCase() };

function gate(msg, busy) {
 document.body.classList.add('boot'); const g = $('gate'); g.hidden = false;
 $('gateLoad').hidden = !busy; $('gateForm').hidden = !!busy;
 $('gateMsg').textContent = msg || ''; $('gateMsg').hidden = !msg;
 if (!busy) setTimeout(() => $('gateIn').focus({ preventScroll: true }), 80);
}
function open(D, code, pasta) {
 const base = SB + '/storage/v1/object/public/' + BUCKET + '/' + pasta + '/';
 const CTX = {
  code, base, rpc, link: location.origin + location.pathname + '#k=' + code,
  async upload(blob) {
   window.__ocup = (window.__ocup || 0) + 1; try {
   const id = rand(24), type = blob.type || 'image/jpeg';
   let r; try { r = await fetch(SB + '/storage/v1/object/' + BUCKET + '/' + pasta + '/u/' + id, { method: 'POST', headers: { ...H, 'Content-Type': type, 'cache-control': 'max-age=31536000' }, body: blob }) } catch (e) { const er = new Error('Sem conexão para enviar'); er.code = 'rede'; throw er }
   if (!r.ok) { const er = new Error(r.status === 415 || r.status === 400 ? 'Tipo de arquivo não aceito. Envie foto em JPG ou PNG, ou PDF.' : r.status === 413 ? 'Arquivo grande demais (limite de 8 MB)' : 'Não enviou'); er.code = r.status === 415 || r.status === 400 || r.status === 413 ? 'unsupported_type' : 'erro'; throw er }
   return { id, contentType: type };
   } finally { window.__ocup-- }
  },
  sair() { ls.del('k'); ls.del('pasta'); location.reload() }
 };
 /* iPhone: o app instalado não enxerga o que o Safari guardou, então o atalho leva o código junto */
 try { const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); if (ios && !navigator.standalone) { const o = location.origin + location.pathname; const mf = { name: 'Confraria on the Beach', short_name: 'Confraria', start_url: o + '#k=' + code, scope: o, display: 'standalone', background_color: '#17a9bd', theme_color: '#f9efd8', icons: [{ src: o + 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: o + 'icon-512.png', sizes: '512x512', type: 'image/png' }] }; const l = document.querySelector('link[rel=manifest]'); if (l) l.href = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(mf)) } } catch (e) {}
 try { window.__startApp(D, CTX) } catch (e) { console.error(e); gate('O app não abriu neste navegador. Atualize a página.'); return }
 document.body.classList.remove('boot'); $('gate').hidden = true;
}
async function getData(pasta) {
 ls.del('data:base/data-v2.json'); ls.del('data:base/data-v3.json'); ls.del('data:base/data-v4.json'); ls.del('data:base/data-v5.json'); ls.del('data:base/data-v6.json'); ls.del('data:base/data-v7.json'); ls.del('data:base/data-v8.json'); ls.del('data:base/data-v9.json');
 const ck = 'data:' + DATA; let c = null; try { c = JSON.parse(ls.get(ck) || 'null') } catch (e) {}
 if (c) return c;
 const r = await fetch(SB + '/storage/v1/object/public/' + BUCKET + '/' + pasta + '/' + DATA); if (!r.ok) throw new Error('dados');
 const j = await r.json(); ls.set(ck, JSON.stringify(j)); return j;
}
async function start(code, typed) {
 if (!code) { gate(); return }
 gate('', true);
 let pasta = null;
 try { const h = await rpc('cb_hello', { p_code: code }); pasta = h.pasta; ls.set('k', code); ls.set('pasta', pasta) }
 catch (e) {
  if (e.code === 'codigo_invalido') { ls.del('k'); ls.del('pasta'); gate(typed ? 'Esse código não confere. Confira o link que veio no grupo.' : 'O link que você abriu não vale mais. Peça o link novo no grupo.'); return }
  pasta = ls.get('k') === code ? ls.get('pasta') : null;
  if (!pasta) { gate('Sem conexão agora. Confira a internet e tente de novo.'); $('gateIn').value = code; return }
 }
 try { open(await getData(pasta), code, pasta) } catch (e) { gate('Não deu para carregar os dados da viagem. Confira a internet e tente de novo.'); $('gateIn').value = code }
}
$('gateForm').addEventListener('submit', e => { e.preventDefault(); const c = clip($('gateIn').value); if (c.length < 6) { gate('Digite o código que veio no link do grupo.'); return } start(c, true) });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__inst = e; document.dispatchEvent(new Event('cotb-inst')) });
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}) });
let code = null; const m = (location.hash + '&' + location.search).match(/[#?&]k=([A-Za-z0-9_-]{6,80})/);
if (m) { code = m[1].toLowerCase(); try { history.replaceState(null, '', location.pathname) } catch (e) {} }
start(code || ls.get('k'), false);
})();
