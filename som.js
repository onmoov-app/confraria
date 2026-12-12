/* Som ambiente da capa: mar, brisa, gaivotas, altinha e areia. Tudo recortado do áudio dos próprios clipes da cena (praia-v1.mp3).
   Só toca com a capa na tela, começa no primeiro toque (o navegador não deixa antes) e o botão da capa liga e desliga. */
(() => {
'use strict';
const hero = document.getElementById('hero'), scene = document.getElementById('scene'), vid = document.getElementById('beachVid');
const AC = window.AudioContext || window.webkitAudioContext; if (!hero || !scene || !AC) return;
const ARQ = 'praia-v1.mp3', ARQ2 = 'sons-v1.mp3', K = 'cor3:som', VOL = 1.25, UI = 1.7, AD = .1, LOOP = 16;
const MAPA = {"marA":[0.37,6.9],"marB":[7.89,6.4],"gaiv0":[14.66,0.5],"gaiv1":[15.28,0.57],"gaiv2":[15.97,0.6],"gaiv3":[16.69,0.32],"gaiv4":[17.13,0.4],"bola0":[17.65,0.32],"bola1":[18.09,0.32],"bola2":[18.53,0.32],"bola3":[18.97,0.32],"bola4":[19.41,0.32],"bola5":[19.85,0.32],"pat0":[20.29,0.162],"pat1":[20.572,0.162],"pat2":[20.854,0.162],"pat3":[21.136,0.162],"pat4":[21.418,0.162],"pat5":[21.7,0.162],"pat6":[21.982,0.162],"pat7":[22.264,0.162],"pat8":[22.546,0.162],"pat9":[22.828,0.162],"pat10":[23.11,0.162],"pat11":[23.392,0.162],"pa0":[23.674,0.48],"pa1":[24.274,0.86],"pa2":[25.254,0.42]};
/* sons de momento (sons-v1.mp3: SFX Kit by Wyzowl, CC0, e o motor da abertura) */
const MAPA2 = {"bolha":[0.12,0.126],"some":[0.366,0.1095],"caixa":[0.5955,0.9115],"moedas":[1.627,1.125],"clique":[2.872,0.11],"estouro":[3.102,0.953],"tada":[4.175,0.5235],"flor":[4.8185,0.535],"boa":[5.4735,0.636],"ding":[6.2295,0.9865],"palmas":[7.336,2.9375],"palmasG":[10.3935,4.5765],"catraca":[15.09,0.398],"vidro":[15.608,0.4695],"splash":[16.1975,0.673],"sobe":[16.9905,1.19],"motor":[18.3005,1.85]};
/* nome -> peças tocadas juntas: [peça, ganho, atraso em s, variação de velocidade, velocidade] */
const SONS = {
 tic: [['bolha', .8, 0, .08]], tac: [['some', .45]], boa: [['boa', 1.3]], ding: [['ding', 1.4]],
 festa: [['estouro', .9], ['tada', 1, .12]], pronto: [['estouro', .8], ['flor', 1.1, .1], ['palmas', .9, .35]],
 caixa: [['caixa', 1]], moedas: [['moedas', 1.2], ['boa', .9, .5]], foto: [['clique', 1.1]],
 palmas: [['palmas', 1.1]], palmasG: [['estouro', .8], ['palmasG', 1.2, .05]], suspense: [['sobe', 2, .4]],
 catraca: [['catraca', 1], ['catraca', .9, .4]],
 roleta: [['catraca', 1, 0, 0, 1.1], ['catraca', 1, .36, 0, 1.05], ['catraca', .95, .74, 0, 1], ['catraca', .9, 1.14, 0, .92], ['catraca', .85, 1.58, 0, .84], ['catraca', .8, 2.06, 0, .76], ['catraca', .7, 2.6, 0, .68]],
 motor: [['motor', 1]], brinde: [['vidro', 1.6], ['bolha', .7, .18]], splash: [['splash', 1.2]]
};
/* momentos no vídeo da capa (16 s; os clipes das pessoas têm 8 s e passam duas vezes). x = lugar na cena, de 0 a 1 */
const EV = [];
const add = (t, som, o) => { for (const k of [0, 8]) EV.push(Object.assign({ t: (((t + k) % LOOP) + LOOP) % LOOP, som }, o)) };
[[.448, 4], [1.166, 5], [2.578, 0], [3.156, 1], [4.332, 2], [5.784, 3], [6.564, 4], [7.258, 5]].forEach(([t, i]) => add(t - .02, 'bola' + i, { x: .69, g: .65, v: .1, p: 1 }));
[[1.386, 0], [1.774, 1], [2.086, 2], [2.464, 3], [2.796, 4], [3.148, 5], [3.446, 2], [4.47, 6], [4.822, 7], [5.142, 4], [5.448, 8], [5.754, 9], [6.086, 10], [6.386, 1], [6.696, 3], [7.616, 11]].forEach(([t, i]) => add(t - 4 - .012, 'pat' + i, { x: .54, g: .26, v: .06, p: .5 }));
[[1.14, 0], [4.92, 1], [7.5, 2]].forEach(([t, i]) => add(t, 'pa' + i, { x: .32, g: .55, v: .1, p: .85 }));
add(7.4, 'GAIV', {}); add(12, 'GAIV', {});

const reg = []; const regUi = []; window.__som = () => ({ ui: regUi.slice(), on, estado: ctx ? ctx.state : 'sem contexto', carregado: !!bufs, camadas, volume: master ? +master.gain.value.toFixed(2) : 0, capa: capa(), reg: reg.slice() });   /* para conferência */
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let on = true; try { on = localStorage.getItem(K) !== '0' } catch (e) { }
let ctx = null, master = null, fx = null, ui = null, acordado = 0, bufs = null, carregando = false, camadas = false, falhou = false, gesto = false, mudoDesde = 0, ultGaiv = 0, proxGaiv = 0, last = -1, raf = 0;

/* botão */
const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sombtn'; btn.id = 'somBtn';
btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path class="s1" d="M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="s0" d="m15.5 9.5 5 5m0-5-5 5"/></svg>';
const pinta = () => { btn.classList.toggle('off', !on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.setAttribute('aria-label', on ? 'Som da praia ligado. Tocar para desligar' : 'Som da praia desligado. Tocar para ligar'); btn.title = on ? 'Desligar o som da praia' : 'Ligar o som da praia' };
pinta(); hero.appendChild(btn);
btn.addEventListener('click', e => { e.stopPropagation(); on = !on; try { localStorage.setItem(K, on ? '1' : '0') } catch (er) { } pinta(); gesto = true; if (on) ligar(); vigia() });

/* quanto da capa está na tela: 0 quando a tela é outra, a aba está escondida ou a abertura está tocando */
function capa() {
 if (document.hidden || document.querySelector('.ab')) return 0;
 const r = hero.getBoundingClientRect(); if (!r.height) return 0;
 return clamp(((Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / r.height - .15) / .5, 0, 1);
}
function lugar(x) {
 const r = scene.getBoundingClientRect(), m = innerWidth / 2, d = (r.left + x * r.width - m) / m;
 return { pan: clamp(d, -1, 1) * .7, g: Math.abs(d) <= 1 ? 1 : Math.max(.3, 1 - (Math.abs(d) - 1) * .9) };
}
function toca(nome, g, o) {
 if (!bufs || !bufs[nome]) return; o = o || {};
 const s = ctx.createBufferSource(); s.buffer = bufs[nome]; s.playbackRate.value = o.rate || 1;
 const gn = ctx.createGain(); gn.gain.value = g; let n = s;
 if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; n.connect(f); n = f }
 n.connect(gn); n = gn;
 if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan || 0; if (o.panFim != null) p.pan.linearRampToValueAtTime(o.panFim, (o.quando || ctx.currentTime) + s.buffer.duration); n.connect(p); n = p }
 n.connect(o.saida || fx); s.start(o.quando || 0);
}
function gaivotas(quando) {
 const agora = performance.now(); ultGaiv = agora; proxGaiv = agora + rnd(26, 60) * 1000;
 const n = Math.random() < .35 ? 1 : Math.random() < .7 ? 2 : 3, g = rnd(.2, .45), lp = rnd(4200, 9000), dir = Math.random() < .5 ? -1 : 1; let t = quando, pan = rnd(.15, .7) * dir;
 for (let i = 0; i < n; i++) { const nome = 'gaiv' + Math.floor(Math.random() * 5), fim = pan - dir * rnd(.1, .3); toca(nome, g * rnd(.75, 1), { quando: t, lp, pan, panFim: fim, rate: rnd(.94, 1.06) }); pan = fim; t += bufs[nome].duration + rnd(.12, .55) }
}
function dispara(e, quando) {
 if (e.som === 'GAIV') { if (performance.now() - ultGaiv > 22000 && Math.random() < .42) gaivotas(quando + rnd(0, 1.5)); return }
 if (Math.random() > e.p) return;
 const l = lugar(e.x); reg.push([e.som, +(e.t).toFixed(3), +(vid.currentTime + quando - ctx.currentTime).toFixed(3)]); if (reg.length > 80) reg.shift(); toca(e.som, (e.g + rnd(-e.v, e.v)) * l.g, { quando, pan: l.pan, rate: rnd(.96, 1.04) });
}
/* acompanha o vídeo: cada som sai no quadro do movimento */
function passo() {
 raf = 0; if (!ctx || ctx.state !== 'running' || !bufs) { last = -1; return }
 const t = vid && vid.isConnected && !vid.paused && vid.readyState > 1 ? vid.currentTime : -1;
 if (t >= 0 && last >= 0) {
  let dt = t - last; if (dt < -LOOP / 2) dt += LOOP;
  if (dt > 0 && dt < .5) { const w0 = last + AD; for (const e of EV) { const off = (((e.t - w0) % LOOP) + LOOP) % LOOP; if (off > 0 && off <= dt) dispara(e, ctx.currentTime + Math.max(0, AD + off - dt)) } }
 }
 last = t; raf = requestAnimationFrame(passo);
}
/* volume das camadas passeando devagar, para o som nunca ficar igual */
function vagar(p, a, b, t0, t1) { const f = () => { if (ctx && ctx.state === 'running') { const T = rnd(t0, t1); p.setTargetAtTime(rnd(a, b), ctx.currentTime, T / 3); setTimeout(f, T * 1000) } else setTimeout(f, 4000) }; f() }
function camada(nome, g, o) {
 o = o || {}; const s = ctx.createBufferSource(); s.buffer = bufs[nome]; s.loop = true; s.playbackRate.value = o.rate || 1; let n = s;
 if (o.bp) { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = o.bp; f.Q.value = .6; n.connect(f); n = f; vagar(f.frequency, o.bp * .7, o.bp * 1.5, 7, 15) }
 const gn = ctx.createGain(); gn.gain.value = g[0]; n.connect(gn); gn.connect(master); s.start(0, Math.random() * s.buffer.duration); vagar(gn.gain, g[1], g[2], g[3], g[4]);
}
function comecar() {
 if (camadas || !bufs) return; camadas = true;
 camada('marA', [.8, .6, 1, 9, 20]); camada('marB', [.55, .3, .85, 8, 18]);
 camada('marA', [.32, .12, .65, 5, 12], { rate: .55, bp: 520 });          /* brisa: o próprio mar, mais grave e filtrado */
 proxGaiv = performance.now() + rnd(6, 16) * 1000;
}
function fatia(b, ini, dur) {
 const sr = b.sampleRate, i0 = Math.round(ini * sr), n = Math.min(Math.round(dur * sr), b.length - i0), o = ctx.createBuffer(b.numberOfChannels, n, sr);
 for (let c = 0; c < b.numberOfChannels; c++) o.getChannelData(c).set(b.getChannelData(c).subarray(i0, i0 + n));
 return o;
}
function carregar() {
 if (bufs || carregando || falhou) return; carregando = true;
 const pega = (arq, mapa) => fetch(arq).then(r => { if (!r.ok) throw 0; return r.arrayBuffer() }).then(ab => new Promise((ok, no) => { const p = ctx.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no) }))
  .then(b => { const m = {}; for (const k in mapa) m[k] = fatia(b, mapa[k][0], mapa[k][1]); return m });
 Promise.all([pega(ARQ, MAPA), pega(ARQ2, MAPA2)]).then(([a, b]) => { bufs = Object.assign(a, b); carregando = false; vigia() }).catch(() => { carregando = false; falhou = true });
}
function ligar() {
 if (!ctx) {
  try { ctx = new AC() } catch (e) { return }
  master = ctx.createGain(); master.gain.value = 0; fx = ctx.createGain(); fx.connect(master);
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 10; lim.attack.value = .004; lim.release.value = .2;
  master.connect(lim); ui = ctx.createGain(); ui.connect(lim); lim.connect(ctx.destination);
 }
 if (ctx.state !== 'running') { const p = ctx.resume(); p && p.catch && p.catch(() => { }) }
 carregar();
}
function vigia() {
 const c = on && gesto ? capa() : 0;
 if (!ctx) { if (c > 0) ligar(); return }
 if (c > 0) {
  mudoDesde = 0; if (ctx.state !== 'running') { const p = ctx.resume(); p && p.catch && p.catch(() => { }) }
  if (bufs) { comecar(); if (!raf) raf = requestAnimationFrame(passo); if ((!vid || !vid.isConnected || vid.paused) && performance.now() > proxGaiv) gaivotas(ctx.currentTime + .1) }
  master.gain.setTargetAtTime(VOL * c, ctx.currentTime, .5);
 } else {
  master.gain.setTargetAtTime(0, ctx.currentTime, .18);
  if (!mudoDesde) mudoDesde = performance.now(); else if (performance.now() - mudoDesde > 3000 && performance.now() > acordado && ctx.state === 'running') ctx.suspend();
 }
}
setInterval(vigia, 300); document.addEventListener('visibilitychange', vigia);
/* o navegador só libera som depois de um toque: qualquer toque na página serve */
const solta = () => { gesto = true; if (!on) return; if (!ctx) ligar(); if (ctx && ctx.state !== 'running' && capa() > 0) vigia() };
['pointerup', 'touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, solta, { passive: true, capture: true }));
/* sons de momento, chamados pelo app: som('caixa'), som('festa')... Valem em qualquer tela e obedecem o mesmo botão */
window.som = nome => {
 const def = SONS[nome]; if (!on || !def) return; gesto = true; if (!ctx) ligar(); if (!ctx) return;
 acordado = performance.now() + 7000;
 const vai = () => { if (!bufs) return; regUi.push(nome); if (regUi.length > 60) regUi.shift(); const t0 = ctx.currentTime + .01; def.forEach(([pc, g, d, v, r]) => toca(pc, g * UI, { quando: t0 + (d || 0), rate: (r || 1) * (1 + rnd(-(v || 0), v || 0)), saida: ui })) };
 if (ctx.state === 'running') vai(); else { const p = ctx.resume(); p && p.then ? p.then(vai).catch(() => { }) : vai() }
};
/* marcar e desmarcar qualquer caixinha (checklist, mercado, saída) */
document.addEventListener('change', e => { const t = e.target; if (t && t.matches && t.matches('input[type=checkbox]')) window.som(t.checked ? 'tic' : 'tac') }, true);
/* toques na capa */
const ov = document.getElementById('ov');
ov && ov.addEventListener('click', e => {
 const h = e.target.closest('[data-hit]'); if (!h || !on) return; const k = h.dataset.hit;
 if (k === 'beer') return window.som('brinde'); if (k === 'surfer') return window.som('splash');
 if (!ctx || ctx.state !== 'running' || !bufs) return;
 if (k === 'ball') toca('bola' + Math.floor(Math.random() * 6), .7, { pan: lugar(.69).pan });
 else if (k === 'kids') toca('pat' + Math.floor(Math.random() * 12), .45, { pan: lugar(.45).pan });
 else if (k === 'sun') toca('gaiv' + Math.floor(Math.random() * 5), .4, { pan: .3, lp: 8000 });
});
})();
