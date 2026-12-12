/* Aviso de versão nova: confere o que está publicado e atualiza sozinho quando não atrapalha ninguém. Não lê nem grava dado da turma. */
(() => {
'use strict';
const meta = document.querySelector('meta[name="cotb-v"]'); if (!meta || !/^https?:$/.test(location.protocol)) return;
const MINHA = meta.content, hora = v => parseInt(String(v).split('-')[0], 10) || 0, cfg = { cada: 120000, parado: 60000 };
let nova = '', toque = Date.now(), conferindo = false, barra = null, tentou = '', digitado = null;
try { tentou = sessionStorage.getItem('cotb-vt') || '' } catch (e) {}
/* a atualização deixa um ?v= no endereço só para furar o cache; some depois de carregar */
if (/[?&]v=/.test(location.search)) { try { history.replaceState(null, '', location.pathname + location.hash) } catch (e) {} }
const visto = id => { const e = document.getElementById(id); return !!e && !e.hidden && e.getClientRects().length > 0 };
/* não atualiza sozinho com folha, foto, tour ou abertura na tela, com envio de foto em andamento nem com texto sendo digitado */
function ocupado() {
 if (window.__ocup > 0) return true;
 if (visto('shade') || visto('lbx') || visto('tg') || visto('abPu')) return true;
 const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(checkbox|radio|button)$/.test(a.type || '')) return true;
 if (digitado && digitado.isConnected && digitado.value && Date.now() - digitado._t < 600000) return true;
 return false;
}
function atualizar(naMao) {
 try { sessionStorage.setItem('cotb-vt', nova) } catch (e) {}
 location.replace(location.pathname + '?v=' + nova + (naMao ? '-' + Date.now().toString(36) : '') + location.hash);
}
function mostrar() {
 if (barra) return;
 barra = document.createElement('div'); barra.id = 'vnova'; barra.setAttribute('role', 'status');
 barra.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 64px);transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 24px);padding:7px 7px 7px 16px;border-radius:999px;background:#12344d;color:#fff;font:700 13.5px/1.2 var(--font,system-ui,sans-serif);box-shadow:0 8px 22px rgba(8,30,50,.32);white-space:nowrap';
 barra.innerHTML = '<span>Tem versão nova do app</span><button type="button" style="border:0;border-radius:999px;min-height:34px;padding:0 14px;background:#ee5a3a;color:#fff;font:800 13.5px/1 var(--font,system-ui,sans-serif);cursor:pointer">Atualizar</button>';
 document.body.appendChild(barra); barra.querySelector('button').addEventListener('click', () => atualizar(true));
}
function avisar(voltou) { if (voltou && nova !== tentou && !ocupado()) { atualizar(); return } mostrar() }
async function conferir(voltou) {
 if (conferindo || document.visibilityState !== 'visible') return; conferindo = true;
 try { const r = await fetch('versao.json', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); if (j && /^\d{9,12}-[a-f0-9]{6,40}$/.test(j.v || '') && j.v !== MINHA && hora(j.v) > hora(MINHA)) { nova = j.v; avisar(voltou) } } } catch (e) {}
 conferindo = false;
}
['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { toque = Date.now() }, { passive: true, capture: true }));
addEventListener('scroll', () => { toque = Date.now() }, { passive: true, capture: true });
addEventListener('input', e => { const t = e.target; if (t && 'value' in t && !/^(checkbox|radio|range)$/.test(t.type || '')) { digitado = t; t._t = Date.now() } }, true);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') conferir(true) });
addEventListener('online', () => conferir(false));
setInterval(() => { if (nova) { if (nova !== tentou && document.visibilityState === 'visible' && Date.now() - toque > cfg.parado && !ocupado()) atualizar() } }, 5000);
(function ciclo() { setTimeout(() => { if (!nova) conferir(false); ciclo() }, cfg.cada) })();
window.__versao = { conferir, cfg, estado: () => ({ minha: MINHA, nova, barra: !!barra, tentou, ocupado: ocupado() }) };
})();
