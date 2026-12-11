(() => {
'use strict';
const hero = document.getElementById('hero'); if (!hero) return;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const pan = $('pan'), ov = $('ov'), vid = $('beachVid');

/* vídeo da praia */
if (vid) {
 vid.muted = true;
 if (RM) { vid.removeAttribute('autoplay'); vid.pause() }
 else { const p = vid.play && vid.play(); p && p.catch && p.catch(() => { }) }
 vid.addEventListener('error', () => vid.remove());
 document.addEventListener('visibilitychange', () => { if (!vid.isConnected || RM) return; document.hidden ? vid.pause() : vid.play().catch(() => { }) });
 /* iOS em modo economia bloqueia autoplay: o primeiro toque liga */
 const kickPlay = () => { if (vid.isConnected && vid.paused && !RM) vid.play().catch(() => { }) };
 hero.addEventListener('pointerdown', kickPlay, { passive: true });
}

/* passeio pela praia no celular */
let auto = !RM, dir = 1, pauseUntil = 0, lastT = 0, pos = null;
const canPan = () => pan.scrollWidth - pan.clientWidth > 8;
function panFrame(t) {
 const dt = lastT ? Math.min(64, t - lastT) : 16; lastT = t;
 if (auto && canPan() && t > pauseUntil && !document.hidden) {
  const max = pan.scrollWidth - pan.clientWidth; if (pos === null) pos = pan.scrollLeft;
  pos += dir * dt * .024; if (pos >= max) { pos = max; dir = -1; pauseUntil = t + 1600 } if (pos <= 0) { pos = 0; dir = 1; pauseUntil = t + 1600 }
  pan.scrollLeft = pos;
 }
 requestAnimationFrame(panFrame);
}
const hold = () => { pauseUntil = performance.now() + 7000; pos = null };
['pointerdown', 'touchstart', 'wheel'].forEach(ev => pan.addEventListener(ev, hold, { passive: true }));
function startPan() { if (!canPan()) return; pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) * .32; pos = pan.scrollLeft; pauseUntil = performance.now() + 2500; const h = $('hint'); h.classList.add('on'); setTimeout(() => h.classList.remove('on'), 5200) }
if (document.readyState === 'complete') startPan(); else addEventListener('load', startPan);
requestAnimationFrame(panFrame);

/* toques */
let toques = 0;
const FALAS = {
 sun: ['Protetor a cada 2 horas!', 'Sol de 30 graus garantido', 'Hidrata, Confraria!'],
 beer: ['Saúde, Modão!', 'Estupidamente gelada', 'Essa é a saideira? Nunca é.'],
 surfer: ['Aloha, Coroados!', 'Pegou a onda do dia', 'Rabeta perfeita!'],
 ball: () => [`Altinha da Confraria: ${toques} toques!`, 'Segura que vai alta!', 'Não deixa cair!'],
 kids: ['Castelo oficial da Confraria', 'Mais areia, mais torre!', 'Proibido derrubar o castelo'],
 lady: ['Me acorda às 16h', 'Daqui eu não saio', 'Alguém traz um açaí?'],
 foot: ['Balançando no ritmo do mar', 'Pé na areia, cabeça nas férias'],
 umbrella: ['Sombra e cerveja gelada', 'Guarda-sol da turma, lugar reservado']
};
const pick = a => a[Math.floor(Math.random() * a.length)];
function bubble(text, ex, ey) {
 const r = hero.getBoundingClientRect(); const b = document.createElement('div'); b.className = 'bubble'; b.textContent = text;
 b.style.left = Math.min(r.width - 230, Math.max(8, ex - r.left - 30)) + 'px'; b.style.top = Math.max(8, ey - r.top - 64) + 'px';
 hero.appendChild(b); setTimeout(() => b.remove(), 2700);
}
const kick = (el, cls, ms) => { if (!el) return; el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms) };
function svgPoint(e) { const p = ov.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(ov.getScreenCTM().inverse()) }
function sparkle(e, color) {
 const pt = svgPoint(e); const g = $('pops'); const cols = color ? [color] : ['#fff', '#ffe08a', '#ff8a65', '#7fe0d6'];
 for (let i = 0; i < 12; i++) {
  const a = Math.PI * 2 * i / 12 + Math.random() * .4, d = 40 + Math.random() * 40;
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); c.setAttribute('r', 3 + Math.random() * 4); c.setAttribute('fill', cols[i % cols.length]);
  c.setAttribute('class', 'pop'); c.setAttribute('style', `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;transform-box:fill-box;transform-origin:center`);
  g.appendChild(c); setTimeout(() => c.remove(), 950);
 }
}
function fizz() {
 const g = $('fizz'); g.innerHTML = Array.from({ length: 14 }, (_, i) => `<circle cx="${148 + Math.random() * 26}" cy="${430 + Math.random() * 40}" r="${1.6 + Math.random() * 2.6}" style="--dx:${(Math.random() - .5) * 30}px;animation-delay:${i * .05}s"/>`).join('');
 kick(g, 'go', 1600);
}
ov.addEventListener('click', e => {
 const t = e.target.closest('[data-hit]'); if (!t) return; const k = t.dataset.hit;
 if (k === 'ball') toques++;
 const f = FALAS[k]; bubble(pick(typeof f === 'function' ? f() : f), e.clientX, e.clientY);
 if (k === 'sun') kick($('sunFx'), 'flare', 1400);
 else if (k === 'beer') fizz();
 else sparkle(e, k === 'kids' ? '#f2c27a' : null);
 if (navigator.vibrate) try { navigator.vibrate(12) } catch (er) { }
});
})();
