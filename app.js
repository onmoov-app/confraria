window.__startApp = (D, CTX) => {
'use strict';
const BLOB = CTX.base + 'u/', BASE = CTX.base + 'base/';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const LS = { get(k, d) { try { const v = localStorage.getItem('cor3:' + k); return v ? JSON.parse(v) : d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem('cor3:' + k, JSON.stringify(v)) } catch (e) {} } };
const TZ = 'America/Sao_Paulo';
const spDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const hm = d => d.toLocaleTimeString('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const dmy = d => d.toLocaleDateString('pt-BR', { timeZone: TZ, weekday: 'short', day: '2-digit' }).replace('.', '');
const slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'x';
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ic = (n, st = '') => `<svg class="ic"${st ? ` style="${st}"` : ''}><use href="#i-${n}"/></svg>`;
const AVC = ['#e8664d', '#12707a', '#6f82d8', '#c9843a', '#3f9a6e', '#9b6fd1', '#d0546d', '#2fb3c0'];
const avColor = n => { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) | 0; return AVC[Math.abs(h) % AVC.length] };
const ini = n => String(n).replace(/\(.*\)/, '').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const FACES = Array.from({ length: 31 }, (_, i) => 'f' + String(i + 1).padStart(2, '0'));
const DEF_FACE = D.DEF_FACE || {};
const faceOf = n => { const k = slug(n), m = (S.config.rostos || {}).m || {}; const v = k in m ? m[k] : DEF_FACE[k]; if (!v) return ''; if (/^f\d\d$/.test(v)) return BASE + 'faces/' + v + '.jpg'; if (/^b:[A-Za-z0-9_-]+$/.test(v)) return BLOB + v.slice(2); return '' };
const av = (n, cls = '') => { const src = faceOf(n); return src ? `<img class="av ${cls}" src="${src}" alt="" title="${esc(n)}">` : `<span class="av ${cls}" style="background:${avColor(n)}" title="${esc(n)}">${esc(ini(n))}</span>` };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- toast e cópia ---------- */
let toastT;
function toast(t, undo) { $('#toastT').textContent = t; const b = $('#toastB'); b.hidden = !undo; b.onclick = () => { undo && undo(); $('#toast').classList.remove('on') }; $('#toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('on'), undo ? 5000 : 2400) }
async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Copiado') } catch (e) { openSheet(`<h3>Copiar</h3><p class="small muted">Selecione e copie o texto.</p><textarea class="inp" rows="10" readonly>${esc(t)}</textarea>`) } }

/* ---------- folha ---------- */
function openSheet(html, onMount) { $('#sheet').innerHTML = '<div class="grab"></div>' + html; $('#shade').hidden = false; document.body.style.overflow = 'hidden'; onMount && onMount($('#sheet')); setTimeout(() => { const f = $('#sheet input:not([type=hidden]),#sheet button'); f && f.focus({ preventScroll: true }) }, 60) }
function closeSheet() { $('#shade').hidden = true; document.body.style.overflow = '' }
$('#shade').addEventListener('click', e => { if (e.target.id === 'shade') closeSheet() });
addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); $('#lbx').hidden = true } });

/* ---------- pessoas ---------- */
const PEOPLE = D.PEOPLE;
const person = n => PEOPLE.find(p => p.n === n);
let ME = LS.get('me', '');
/* nome trocado nos dados: quem já tinha escolhido o nome antigo neste aparelho continua identificado */
{ const al = (D.ALIAS || {})[ME]; if (al) { ME = al; LS.set('me', ME) } }
const myFam = () => (person(ME) || {}).f || '';
const turma = () => S.config.turma || D.DEF_TURMA;
const famById = id => turma().familias.find(f => f.id === id);
const famName = id => (famById(id) || {}).nome || 'família removida';

/* ---------- armazenamento ---------- */
const COLS = ['despesas', 'acertos', 'compras', 'check', 'config', 'viagem', 'album', 'quero', 'aval', 'desejos', 'pistas', 'palpites', 'amigo'];
const S = {}; COLS.forEach(c => S[c] = LS.get('c:' + c, {}));
const assets = { upload: b => CTX.upload(b) };
let online = true, firstPull = false, since = null, pulling = false, flushing = false;
const Q = LS.get('q', []);
const ON = {};
const on = (c, fn) => (ON[c] = ON[c] || []).push(fn);
const emit = c => (ON[c] || []).forEach(f => { try { f() } catch (e) { console.error(e) } });
const list = c => Object.entries(S[c]).map(([id, v]) => ({ id, ...v }));
const plain = o => JSON.parse(JSON.stringify(o ?? {}));
const stab = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((r, x) => (r[x] = v[x], r), {}) : v);
function deepMerge(a, b) { const o = JSON.parse(JSON.stringify(a || {})); for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) o[k] = deepMerge(o[k], b[k]); else o[k] = b[k] } return o }
const clean = o => { const { _p, id, ...r } = o; return r };
function setOnline(v) { if (online !== v) { online = v; syncTxt() } }
function enq(f, c, i, d) { Q.push(d === undefined ? { f, c, i } : { f, c, i, d }); LS.set('q', Q); flush() }
async function flush() {
 if (flushing) return; flushing = true;
 try {
  while (Q.length) {
   const o = Q[0], args = { p_code: CTX.code, p_col: o.c, p_id: o.i }; if (o.f === 'cb_set') args.p_data = o.d; if (o.f === 'cb_merge') args.p_patch = o.d;
   try { await CTX.rpc(o.f, args) }
   catch (e) { if (e.code === 'codigo_invalido') { CTX.sair(); return } if (e.status >= 400 && e.status < 500) { toast('Um lançamento não foi aceito e ficou só neste aparelho') } else { setOnline(false); return } }
   Q.shift(); LS.set('q', Q);
  }
  setOnline(true);
 } finally { flushing = false; syncTxt() }
}
async function save(c, id, data) { S[c][id] = clean(plain(data)); LS.set('c:' + c, S[c]); emit(c); enq('cb_set', c, id, S[c][id]); return true }
async function patch(c, id, data) { S[c][id] = clean(deepMerge(S[c][id] || {}, data)); LS.set('c:' + c, S[c]); emit(c); enq('cb_merge', c, id, plain(data)); return true }
async function remove(c, id) { delete S[c][id]; LS.set('c:' + c, S[c]); emit(c); enq('cb_del', c, id) }
async function pull() {
 if (pulling) return; pulling = true;
 try {
  const r = await CTX.rpc('cb_pull', { p_code: CTX.code, p_since: since });
  const pend = new Set(Q.map(o => o.c + '/' + o.i)), ch = new Set();
  if (since === null) {
   const fresh = {}; COLS.forEach(c => fresh[c] = {});
   (r.docs || []).forEach(x => { if (fresh[x.c]) fresh[x.c][x.i] = x.d });
   COLS.forEach(c => { for (const k of Object.keys(S[c])) if (pend.has(c + '/' + k)) fresh[c][k] = S[c][k]; for (const o of Q) if (o.f === 'cb_del' && o.c === c) delete fresh[c][o.i]; if (stab(fresh[c]) !== stab(S[c])) { S[c] = fresh[c]; ch.add(c) } });
  } else (r.docs || []).forEach(x => { if (!S[x.c] || pend.has(x.c + '/' + x.i)) return; if (x.x) { if (x.i in S[x.c]) { delete S[x.c][x.i]; ch.add(x.c) } } else if (stab(S[x.c][x.i]) !== stab(x.d)) { S[x.c][x.i] = x.d; ch.add(x.c) } });
  since = new Date(Date.parse(r.agora) - 5000).toISOString();
  ch.forEach(c => { LS.set('c:' + c, S[c]); emit(c) });
  const was = firstPull; firstPull = true; setOnline(true); if (!was) { syncTxt(); wxRefresh() }
 } catch (e) { if (e.code === 'codigo_invalido') { CTX.sair(); return } setOnline(false) }
 finally { pulling = false }
}
function connect() {
 pull(); flush();
 setInterval(() => { if (!document.hidden) { pull(); if (Q.length) flush() } }, 8000);
 const wake = () => { if (!document.hidden) { pull(); flush(); wxRefresh() } };
 document.addEventListener('visibilitychange', wake); addEventListener('online', wake); addEventListener('focus', wake);
 setInterval(() => { if (!document.hidden) wxRefresh() }, 5 * 6e4);
}
function syncTxt() { const p = $('#syncPill'); p.textContent = !online ? `Sem conexão. ${Q.length ? 'O que você lançou fica salvo e sobe quando a internet voltar.' : 'Mostrando o que já estava salvo neste aparelho.'}` : !firstPull ? 'Conectando com a turma…' : Q.length ? 'Enviando para a turma…' : 'Tudo sincronizado com a turma.'; p.classList.toggle('off', !online) }

/* ---------- quem é você ---------- */
function openWho(first) {
 const opts = PEOPLE.filter(p => p.k === 'a' || p.k === 't');
 openSheet(`<h3>${first ? 'Bem-vindo à Confraria dos Modão' : 'Quem está usando?'}</h3>${first ? '<p class="bvs">Beach Edition 2026</p>' : ''}<p class="muted" style="margin:0">Escolha seu nome. O app usa isso para o checklist da sua família, a sua viagem, as contas e o amigo secreto.</p><div class="who-grid">${opts.map(p => `<button aria-pressed="${p.n === ME}" data-n="${esc(p.n)}">${av(p.n, 'md')}<span>${esc(p.n)}<span>${esc(famName(p.f))}</span></span></button>`).join('')}</div>${ME ? `<button class="btn ghost whofoto" id="whoFoto">${ic('camera')}Trocar minha foto</button>` : ''}`, el => {
  const wf = el.querySelector('#whoFoto'); wf && wf.addEventListener('click', () => openFace(ME));
  el.querySelector('.who-grid').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ME = b.dataset.n; LS.set('me', ME); closeSheet(); renderAll(); toast('Oi, ' + ME.split(' ')[0] + '!') })
 })
}
function renderMe() { const b = $('#meBtn'); b.innerHTML = ME ? `${av(ME)}${esc(ME.split(' ')[0])}` : 'Quem é você?'; b.classList.toggle('none', !ME); $('#sideWho').innerHTML = ME ? `${av(ME, 'md')}<span><b>${esc(ME)}</b><span>${esc(famName(myFam()))} · trocar</span></span>` : `<span><b>Quem é você?</b><span>Escolha seu nome</span></span>` }
$('#meBtn').addEventListener('click', () => openWho());
{ const ib = $('#instBtn'), solo = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; ib.hidden = solo; addEventListener('appinstalled', () => { ib.hidden = true; toast('App instalado') });
 ib.addEventListener('click', async () => { closeSide(); const p = window.__inst; if (p && p.prompt) { try { p.prompt(); await p.userChoice } catch (e) {} window.__inst = null; return }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), and = /android/i.test(navigator.userAgent);
  openSheet(`<h3>Instalar o app</h3><p class="muted" style="margin:0 0 10px">Fica com ícone na tela inicial e abre em tela cheia, como um app.</p><ol class="ul" style="padding-left:20px;margin:0">${ios ? '<li>Abra este endereço no <b>Safari</b>.</li><li>Toque em <b>Compartilhar</b>, o quadrado com a seta para cima.</li><li>Escolha <b>Adicionar à Tela de Início</b> e confirme.</li>' : and ? '<li>Toque nos <b>três pontinhos</b> do Chrome, no canto de cima.</li><li>Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li><li>Confirme em <b>Instalar</b>.</li>' : '<li>No Chrome ou no Edge, clique no ícone de <b>instalar</b> no fim da barra de endereço.</li><li>Confirme em <b>Instalar</b>.</li>'}</ol><div class="row"><button class="btn" id="instOk">Entendi</button></div>`, el => el.querySelector('#instOk').addEventListener('click', closeSheet)) }) }
$('#invBtn').addEventListener('click', async () => { closeSide(); const t = 'Confraria on the Beach: o app da nossa praia. Abra por este link, que já leva o código da turma: ' + CTX.link; if (navigator.share) { try { await navigator.share({ title: 'Confraria on the Beach', text: t }); return } catch (e) { if (e && e.name === 'AbortError') return } } copy(t) });

/* ---------- capa ---------- */
{ const h = $('#h1 .spl'); if (h) { const t = h.textContent; h.innerHTML = [...t].map((ch, i) => `<span class="l" style="animation-delay:${.15 + i * .06}s">${esc(ch)}</span>`).join('') } }
/* ---------- contagem ---------- */
const START = Date.parse('2026-12-18T05:00:00-03:00'), END = Date.parse('2026-12-23T12:00:00-03:00');
let lastCd = {}, cdMode = '';
function setD(id, v) { if (lastCd[id] === v) return; lastCd[id] = v; const e = document.getElementById(id); if (!e) return; e.textContent = v; e.classList.remove('flip'); void e.offsetWidth; e.classList.add('flip') }
function tick() {
 const now = Date.now(), di = D.DAYS.findIndex(x => x.d === spDay()), p2 = n => String(n).padStart(2, '0');
 if (now < START) { let s = Math.floor((START - now) / 1000); setD('cdD', String(Math.floor(s / 86400))); s %= 86400; setD('cdH', p2(Math.floor(s / 3600))); s %= 3600; setD('cdM', p2(Math.floor(s / 60))); setD('cdS', p2(s % 60)); if (cdMode !== 'pre') { cdMode = 'pre'; $('#cdTxt').textContent = 'Faltam' } }
 else if (now < END) { if (cdMode !== 'trip' + di) { cdMode = 'trip' + di; $('#cd').innerHTML = `<div class="cdx"><b>Dia ${di < 0 ? '' : di + 1} de 6</b><span>${esc(di < 0 ? '' : D.DAYS[di].t)}</span></div>`; $('#cdTxt').textContent = 'Estamos na praia' } }
 else if (cdMode !== 'end') { cdMode = 'end'; $('#cd').innerHTML = '<div class="cdx"><b>Valeu, Confraria!</b><span>Até a próxima praia</span></div>'; $('#cdTxt').textContent = 'Coroados 2026' }
}

/* ---------- sol e lua ---------- */
function sunTimes(day) { const rad = Math.PI / 180, lat = D.HOUSE.lat, lw = -D.HOUSE.lon; const t = Date.parse(day + 'T12:00:00-03:00'); const Jd = t / 864e5 + 2440587.5; const n = Math.round(Jd - 2451545 - .0009 - lw / 360); const Js = 2451545 + .0009 + lw / 360 + n; const M = (357.5291 + .98560028 * (Js - 2451545)) % 360; const C = 1.9148 * Math.sin(M * rad) + .02 * Math.sin(2 * M * rad) + .0003 * Math.sin(3 * M * rad); const L = (M + 102.9372 + C + 180) % 360; const Jt = Js + .0053 * Math.sin(M * rad) - .0069 * Math.sin(2 * L * rad); const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.4397 * rad)); const w = Math.acos((Math.sin(-.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec))) / rad; const toD = J => new Date((J - 2440587.5) * 864e5); return { rise: toD(Jt - w / 360), set: toD(Jt + w / 360) } }
function moon(day) { const t = Date.parse(day + 'T21:00:00-03:00'); const a = (((t - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588853 + 29.530588853) % 29.530588853; const N = [[1.8, 'lua nova'], [5.5, 'lua crescente fina'], [9.2, 'quarto crescente'], [12.9, 'crescente gibosa'], [16.6, 'lua cheia'], [20.3, 'minguante gibosa'], [24, 'quarto minguante'], [27.7, 'minguante fina'], [30, 'lua nova']]; return N.find(x => a < x[0])[1] }
function renderSun(dia) { const dd = dia || (D.DAYS.find(x => x.d === spDay()) ? spDay() : '2026-12-18'), dx = D.DAYS.find(x => x.d === dd); const st = sunTimes(dd); $('#sunBox').innerHTML = `<div><span>Nascer</span><b>${hm(st.rise)}</b></div><div><span>Pôr do sol</span><b>${hm(st.set)}</b></div><div><span>Luz do dia</span><b>${Math.round((st.set - st.rise) / 36e5 * 10) / 10} h</b></div>`; $('#moonTxt').textContent = `Noite de ${dx ? dx.w + ' ' + dd.slice(8) : 'hoje'}: ${moon(dd)}. Calculado para Coroados.` }
/* ---------- você sabia: cartões com temas, um por tela ---------- */
const FATOS = D.FATOS || (D.FACTS || []).map(t => ['guaratuba', t]);
const fatoLista = el => { const tm = (el.dataset.fato || '').split(',').filter(Boolean); return FATOS.filter(f => !tm.length || tm.includes(f[0])) };
function fatoMostra(el, passo) {
 const L = fatoLista(el); if (!L.length) { el.hidden = true; return } if (el._i == null) el._i = Math.floor(Math.random() * L.length); else el._i = (el._i + (passo || 0) + L.length) % L.length;
 const [tm, tx] = L[el._i];
 if (!el.firstChild) el.innerHTML = `<div class="k">${ic('star')}Você sabia?<span class="ftm"></span></div><p class="fact"></p><div class="ftb"><button type="button" class="btn ghost sm" data-fn="1">Outra curiosidade</button><span class="small muted"></span></div>`;
 const p = el.querySelector('.fact'); p.style.opacity = 0; setTimeout(() => { p.textContent = tx; p.style.opacity = 1 }, passo ? 180 : 0);
 el.querySelector('.ftm').textContent = (D.FATO_TEMAS || {})[tm] || ''; el.querySelector('.ftb span').textContent = `${el._i + 1} de ${L.length}`;
}
function renderFact() { $$('[data-fato]').forEach(el => { if (!el.firstChild) fatoMostra(el) }) }
document.addEventListener('click', e => { const b = e.target.closest('[data-fn]'); if (!b) return; const el = b.closest('[data-fato]'); if (el) fatoMostra(el, 1) });
$('#cpAddr').addEventListener('click', () => copy(D.HOUSE.addrFull || ''));

/* ---------- tempo ---------- */
const WX = { sol: ['w-sol', 'Sol'], parcial: ['w-parcial', 'Sol entre nuvens'], nublado: ['w-nublado', 'Nublado'], garoa: ['w-garoa', 'Garoa'], chuva: ['w-chuva', 'Chuva'], trovoada: ['w-trovoada', 'Pancadas com trovoada'] };
const CLIMA_MEDIA = { max: 28, min: 21, chuva: 45, cond: 'parcial' };
const wxOk = d => d && isFinite(d.max) && isFinite(d.min) && WX[d.cond];
const wxIcon = c => `<svg class="wi ${WX[c] ? c : 'parcial'}"><use href="#i-${(WX[c] || WX.parcial)[0]}"/></svg>`;
const wxAdvice = d => d.chuva >= 60 ? 'Dia para Mercado Municipal, restaurante e jogos em casa. Praia só nas brechas.' : d.chuva >= 30 ? 'Praia de manhã. À tarde pode vir pancada: piscina e churrasco coberto.' : 'Dia cheio de praia. Protetor a cada 2 horas e guarda-sol.';
const wmo = (c, p) => { c = +c; const k = c <= 1 ? 'sol' : c === 2 ? 'parcial' : c === 3 || c === 45 || c === 48 ? 'nublado' : c >= 51 && c <= 57 ? 'garoa' : c >= 95 ? 'trovoada' : (c >= 61 && c <= 67) || (c >= 80 && c <= 82) ? 'chuva' : 'nublado'; return isFinite(p) && p < 30 && (k === 'chuva' || k === 'garoa' || k === 'trovoada') ? 'parcial' : k };
const uvTxt = u => u >= 11 ? 'extremo' : u >= 8 ? 'muito alto' : u >= 6 ? 'alto' : u >= 3 ? 'moderado' : 'baixo';
const r0 = v => isFinite(v) && v !== null ? Math.round(v) : null;
let wxBusy = false, wxTry = 0;
async function wxRefresh(force) {
 const C = S.config.clima || {};
 if (wxBusy || !firstPull || (!force && C.hx && Date.now() - (C.ts || 0) < 30 * 6e4) || Date.now() - wxTry < 2 * 6e4) return;
 wxBusy = true; wxTry = Date.now();
 try {
  const la = (+D.HOUSE.lat).toFixed(2), lo = (+D.HOUSE.lon).toFixed(2), tz = encodeURIComponent(TZ);
  const u1 = `https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&timezone=${tz}&forecast_days=16&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_gusts_10m_max,uv_index_max&hourly=precipitation_probability`;
  const u2 = `https://marine-api.open-meteo.com/v1/marine?latitude=${la}&longitude=${(+lo + .04).toFixed(2)}&timezone=${tz}&current=wave_height,sea_surface_temperature`;
  const u3 = `https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&timezone=${tz}&forecast_days=16&hourly=${HK.map(k => k[1]).join(',')}`;
  const [f, m, fx] = await Promise.all([fetch(u1).then(r => r.ok ? r.json() : Promise.reject(new Error('tempo ' + r.status))), fetch(u2).then(r => r.ok ? r.json() : null).catch(() => null), fetch(u3).then(r => r.ok ? r.json() : null).catch(() => null)]);
  const dd = f.daily, hh = f.hourly || {}, dias = {};
  if (!dd || !Array.isArray(dd.time)) throw new Error('formato');
  const per = {}; (hh.time || []).forEach((t, i) => { const p = (hh.precipitation_probability || [])[i]; if (!isFinite(p) || p === null) return; const d = t.slice(0, 10), h = +t.slice(11, 13), k = h >= 6 && h < 12 ? 0 : h >= 12 && h < 18 ? 1 : h >= 18 ? 2 : -1; if (k < 0) return; per[d] = per[d] || [null, null, null]; per[d][k] = Math.max(per[d][k] ?? 0, p) });
  dd.time.forEach((d, i) => { const g = k => (dd[k] || [])[i]; const ch = r0(g('precipitation_probability_max')); if (g('temperature_2m_max') == null || g('temperature_2m_min') == null) return; dias[d] = { max: r0(g('temperature_2m_max')), min: r0(g('temperature_2m_min')), chuva: ch ?? 0, cond: wmo(g('weather_code'), ch), raj: r0(g('wind_gusts_10m_max')), mm: g('precipitation_sum') == null ? null : Math.round(g('precipitation_sum') * 10) / 10, uv: r0(g('uv_index_max')), p: per[d] ? per[d].map(r0) : null } });
  if (!Object.keys(dias).length) throw new Error('vazio');
  const quer = new Set([spDay(), ...D.DAYS.map(x => x.d)]), HX = fx && fx.hourly; let horas = {};
  if (HX && Array.isArray(HX.time)) HX.time.forEach((t, i) => { const d = t.slice(0, 10), h = +t.slice(11, 13); if (!quer.has(d) || !(h >= 0 && h < 24)) return; const o = horas[d] = horas[d] || {}; HK.forEach(([k, n, dec]) => { const v = (HX[n] || [])[i]; (o[k] = o[k] || Array(24).fill(null))[h] = v === null || v === undefined || !isFinite(v) ? null : dec ? Math.round(v * 10) / 10 : Math.round(v) }) });
  Object.keys(horas).forEach(d => { if (!horas[d].t.some(v => v !== null)) delete horas[d] });
  if (!Object.keys(horas).length) { horas = {}; Object.keys(C.horas || {}).forEach(d => { if (quer.has(d)) horas[d] = C.horas[d] }) }
  const c = f.current || {}, mc = (m && m.current) || {};
  const doc = { ts: Date.now(), atualizado: new Date().toISOString(), fonte: 'open-meteo', hx: 1, dias, horas, agora: c.temperature_2m == null ? null : { temp: r0(c.temperature_2m), sens: r0(c.apparent_temperature), umid: r0(c.relative_humidity_2m), vento: r0(c.wind_speed_10m), cond: wmo(c.weather_code) }, mar: mc.sea_surface_temperature == null && mc.wave_height == null ? null : { temp: r0(mc.sea_surface_temperature), onda: mc.wave_height == null ? null : Math.round(mc.wave_height * 10) / 10 } };
  await save('config', 'clima', doc);
 } catch (e) { console.warn('previsão', e && e.message) }
 finally { wxBusy = false }
}
/* ---------- tempo: dia escolhido, hora a hora e gráficos ---------- */
const HK = [['t', 'temperature_2m', 0], ['s', 'apparent_temperature', 0], ['u', 'relative_humidity_2m', 0], ['p', 'precipitation_probability', 0], ['mm', 'precipitation', 1], ['c', 'weather_code', 0], ['n', 'cloud_cover', 0], ['v', 'wind_speed_10m', 0], ['r', 'wind_gusts_10m', 0], ['d', 'wind_direction_10m', 0], ['uv', 'uv_index', 1], ['rs', 'shortwave_radiation', 0]];
const DIRS = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];
const dirTxt = g => DIRS[Math.round((((g % 360) + 360) % 360) / 45) % 8];
const nn = v => v !== null && v !== undefined && isFinite(v);
const virg = v => String(v).replace('.', ',');
const CW = 336, CH = 112, CB = CH - 6, CA = CH - 22, CX = h => h * 14 + 7;
let wxDia = '', wxHora = -1, wxKey = '';
function wxLista() { const dias = (S.config.clima || {}).dias || {}, today = spDay(), L = D.DAYS.map(x => ({ d: x.d, w: x.w, n: x.n, t: x.t })); if (today < L[0].d && wxOk(dias[today])) L.unshift({ d: today, w: 'hoje', n: +today.slice(8), t: 'Hoje em Coroados' }); return L }
const NUV = '<path d="M17 37a12 12 0 0 1-1-24 17 17 0 0 1 32 3 11 11 0 0 1 0 21z"/>';
function wxCena(c) { const sol = c === 'sol' || c === 'parcial', nu = c === 'sol' ? 1 : c === 'parcial' ? 2 : 3, ch = c === 'chuva' || c === 'trovoada' ? 14 : c === 'garoa' ? 7 : 0;
 return `<div class="wxsc" aria-hidden="true">${sol ? '<span class="so"></span>' : ''}${Array.from({ length: nu }, (_, i) => `<svg class="nv n${i}" viewBox="0 0 64 40">${NUV}</svg>`).join('')}${Array.from({ length: ch }, (_, i) => `<i style="left:${(6 + i * (88 / ch)).toFixed(1)}%;animation-delay:-${((i * 37) % 100) / 100}s"></i>`).join('')}${c === 'trovoada' ? '<b class="rl"></b>' : ''}</div>` }
const wxY = (v, max, min = 0) => CB - (v - min) / ((max - min) || 1) * CA;
function wxLinha(a, max, min) { let p = '', pen = false; a.forEach((v, h) => { if (!nn(v)) { pen = false; return } p += (pen ? 'L' : 'M') + CX(h) + ' ' + wxY(v, max, min).toFixed(1); pen = true }); return p }
function wxArea(a, max, min) { const P = a.map((v, h) => nn(v) ? [CX(h), wxY(v, max, min)] : null).filter(Boolean); return P.length < 2 ? '' : 'M' + P[0][0] + ' ' + CB + P.map(q => 'L' + q[0] + ' ' + q[1].toFixed(1)).join('') + 'L' + P[P.length - 1][0] + ' ' + CB + 'Z' }
const wxSvg = (inner, rot) => `<svg class="wxg" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="${rot}"><rect class="wxcur" x="0" y="2" width="14" height="${CH - 2}" rx="5"/><path class="bs" d="M0 ${CB + .5}H${CW}"/>${inner}${Array.from({ length: 24 }, (_, h) => `<rect class="ht" data-h="${h}" x="${h * 14}" y="0" width="14" height="${CH}"/>`).join('')}</svg><div class="wxax">${[0, 6, 12, 18, 23].map(h => `<span style="left:${(CX(h) / CW * 100).toFixed(1)}%">${h}h</span>`).join('')}</div>`;
const wxMax = (a, de = 0, ate = 23) => { let m = null, hh = -1; a.forEach((v, h) => { if (h >= de && h <= ate && nn(v) && (m === null || v > m)) { m = v; hh = h } }); return [m, hh] };
const wxFaixa = (a, f, de = 0, ate = 23) => { let b = null, cur = null; for (let h = de; h <= ate + 1; h++) { const ok = h <= ate && nn(a[h]) && f(a[h], h); if (ok) cur = cur ? [cur[0], h] : [h, h]; else { if (cur && (!b || cur[1] - cur[0] > b[1] - b[0])) b = cur; cur = null } } return b };
function wxJanela(H) { if (!H.p.some(nn)) return ''; const j = wxFaixa(H.p, (v, h) => v < 30 && !(nn(H.mm[h]) && H.mm[h] >= .3), 6, 18); if (!j || j[1] - j[0] < 1) return 'Sem janela seca clara entre 6h e 18h: praia nas brechas, com o plano de chuva à mão.'; const pm = Math.max(...H.p.slice(j[0], j[1] + 1).filter(nn)), uv = wxMax(H.uv, j[0], j[1])[0]; return `Melhor janela para a praia: das ${j[0]}h às ${j[1] + 1}h, com chuva até ${pm}%${nn(uv) ? ` e UV até ${Math.round(uv)}` : ''}.` }
function wxHoraHtml(H, h, cd) { const g = k => (H[k] || [])[h], cel = (r, v, x) => `<div><span>${r}</span><b>${v}</b>${x ? `<i>${x}</i>` : ''}</div>`, c = nn(g('c')) ? wmo(g('c'), g('p')) : cd;
 return `<div class="wxhh"><b>${h}h</b><span>${esc(WX[c][1])}</span></div><div class="wxgr">` + [
  nn(g('t')) ? cel('Temperatura', g('t') + '°', nn(g('s')) ? 'sensação ' + g('s') + '°' : '') : '',
  nn(g('p')) ? cel('Chuva', g('p') + '%', nn(g('mm')) ? virg(g('mm')) + ' mm na hora' : '') : nn(g('mm')) ? cel('Chuva', virg(g('mm')) + ' mm') : '',
  nn(g('v')) ? cel('Vento', g('v') + ' km/h', nn(g('d')) ? 'vem de ' + dirTxt(g('d')) : '') : '',
  nn(g('r')) ? cel('Rajadas', g('r') + ' km/h') : '',
  nn(g('uv')) ? cel('Índice UV', Math.round(g('uv')), uvTxt(g('uv'))) : '',
  nn(g('rs')) ? cel('Radiação solar', g('rs') + ' W/m²') : '',
  nn(g('u')) ? cel('Umidade', g('u') + '%') : '',
  nn(g('n')) ? cel('Nuvens', g('n') + '%', g('n') >= 80 ? 'céu fechado' : g('n') >= 40 ? 'céu parcial' : 'céu aberto') : ''].join('') + '</div>' }
function wxSetHora(h, rolar) { const H = ((S.config.clima || {}).horas || {})[wxDia]; if (!H || (h === wxHora && !rolar)) return; wxHora = h;
 $$('#wxHs button').forEach(b => b.classList.toggle('on', +b.dataset.h === h)); $$('#wxDet .wxcur').forEach(r => r.setAttribute('x', h * 14));
 const dd = ((S.config.clima || {}).dias || {})[wxDia]; $('#wxHd').innerHTML = wxHoraHtml(H, h, wxOk(dd) ? dd.cond : 'parcial');
 const ag = $('#wxAg'); if (ag && nn(H.d[h])) { ag.style.transform = `rotate(${H.d[h] + 180}deg)`; $('#wxAgT').textContent = `${h}h: vem de ${dirTxt(H.d[h])}` }
 if (rolar) { const b = $('#wxHs button.on'), s = $('#wxHs'); if (b && s) s.scrollLeft = b.offsetLeft - s.clientWidth / 2 + b.offsetWidth / 2 } }
function wxRenderDet(force) {
 const C = S.config.clima || {}, dias = C.dias || {}, L = wxLista(), today = spDay(), st0 = $('#wxDays'), sl = st0.scrollLeft;
 if (!L.some(x => x.d === wxDia)) wxDia = (D.DAYS.find(x => x.d >= today) || D.DAYS[D.DAYS.length - 1]).d;
 st0.innerHTML = L.map(x => { const d = wxOk(dias[x.d]) ? dias[x.d] : null, m = d || CLIMA_MEDIA; return `<button class="wxb${x.d === wxDia ? ' on' : ''}${d ? '' : ' est'}" data-d="${x.d}" aria-pressed="${x.d === wxDia}"><i>${x.w}</i><b>${+x.n}</b>${wxIcon(m.cond)}<span>${+m.max}°<u>${+m.min}°</u></span><em>${ic('drop')}${+m.chuva}%</em></button>` }).join(''); st0.scrollLeft = sl;
 const key = wxDia + '|' + (C.ts || 0); if (!force && key === wxKey) return; wxKey = key; renderSun(wxDia);
 const x = L.find(q => q.d === wxDia), d = wxOk(dias[wxDia]) ? dias[wxDia] : null, m = d || CLIMA_MEDIA, H = (C.horas || {})[wxDia] && Array.isArray(C.horas[wxDia].t) && C.horas[wxDia].t.some(nn) ? C.horas[wxDia] : null;
 if (H) HK.forEach(([k]) => { if (!Array.isArray(H[k])) H[k] = Array(24).fill(null) });
 const st = sunTimes(wxDia), hr = +hm(st.rise).slice(0, 2), hs = +hm(st.set).slice(0, 2);
 const chips = d ? [`chuva ${+d.chuva}%${nn(d.mm) && d.mm >= 1 ? ' · ' + virg(+d.mm) + ' mm' : ''}`, nn(d.raj) ? `rajadas de ${+d.raj} km/h` : '', nn(d.uv) ? `UV ${+d.uv} (${uvTxt(+d.uv)})` : ''].filter(Boolean) : [];
 let h = `<div class="card wxhero ${m.cond}">${wxCena(m.cond)}<div class="wxht"><span>${esc(x.w)} ${+x.n} · ${esc(x.t || '')}</span><b>${+m.max}°<i>/ ${+m.min}°</i></b><em>${d ? esc(WX[m.cond][1]) : 'Média de dezembro'}</em></div>${chips.length ? `<div class="wxch">${chips.map(c => `<span>${esc(c)}</span>`).join('')}</div>` : ''}<p>${d ? wxAdvice(d) : 'Sem previsão para este dia ainda. Em dezembro o comum é sol de manhã e pancada no fim da tarde.'}${H ? ' ' + wxJanela(H) : ''}</p></div>`;
 if (!H) { h += `<div class="card"><p class="small muted" style="margin:0">O detalhe hora a hora deste dia ainda não chegou. O app busca de novo a cada meia hora.</p></div>`; $('#wxDet').innerHTML = h; return }
 const cond = hh => nn(H.c[hh]) ? wmo(H.c[hh], H.p[hh]) : m.cond, noite = hh => hh < hr || hh > hs, icoH = hh => { const c = cond(hh); return noite(hh) && (c === 'sol' || c === 'parcial') ? `<svg class="wi lua"><use href="#i-moon"/></svg>` : wxIcon(c) };
 h += `<div class="card wxh"><div class="k">${ic('clock')}Hora a hora</div><p class="wxtip">Toque numa hora ou deslize o dedo nos gráficos.</p><div class="wxhs" id="wxHs">${H.t.map((t, hh) => nn(t) ? `<button data-h="${hh}"${noite(hh) ? ' class="nt"' : ''}><i>${hh}h</i>${icoH(hh)}<b>${t}°</b><span>${nn(H.p[hh]) ? H.p[hh] + '%' : nn(H.mm[hh]) ? virg(H.mm[hh]) + ' mm' : ''}</span></button>` : '').join('')}</div><div id="wxHd"></div></div>`;
 /* chuva */
 const [pM, pH] = wxMax(H.p), mmT = Math.round(H.mm.filter(nn).reduce((a, b) => a + b, 0) * 10) / 10, hC = H.mm.filter(v => nn(v) && v >= .1).length, mmS = Math.max(4, ...H.mm.filter(nn)), fx = wxFaixa(H.p, v => v >= 60);
 const chTxt = nn(pM) ? (pM < 30 ? `Dia praticamente seco: a maior chance é de ${pM}%, às ${pH}h.` : `Maior chance de chuva: ${pM}% às ${pH}h.${fx ? ` Acima de 60% das ${fx[0]}h às ${fx[1] + 1}h.` : ''}`) + (mmT >= .1 ? ` Volume previsto: ${virg(mmT)} mm em ${hC} ${hC === 1 ? 'hora' : 'horas'} com chuva.` : ' Sem volume de chuva previsto.') : (mmT >= .1 ? `Volume previsto: ${virg(mmT)} mm em ${hC} ${hC === 1 ? 'hora' : 'horas'}. A chance por hora ainda não está disponível para este dia.` : 'Sem chuva prevista. A chance por hora ainda não está disponível para este dia.');
 const gCh = H.p.map((v, hh) => nn(v) ? `<rect class="b ${v >= 60 ? 'hi' : v >= 30 ? 'mid' : 'lo'}" style="--i:${hh}" x="${hh * 14 + 2}" y="${(CB - Math.max(2, v / 100 * CA)).toFixed(1)}" width="10" height="${Math.max(2, v / 100 * CA).toFixed(1)}" rx="3"/>` : '').join('') + H.mm.map((v, hh) => nn(v) && v >= .1 ? `<rect class="b mm" style="--i:${hh + 6}" x="${hh * 14 + 5}" y="${(CB - Math.max(3, v / mmS * CA)).toFixed(1)}" width="4" height="${Math.max(3, v / mmS * CA).toFixed(1)}" rx="2"/>` : '').join('') + `<text x="2" y="11">100%</text><text x="${CW - 2}" y="11" text-anchor="end">${virg(mmS)} mm</text>`;
 /* vento */
 const [rM, rH] = wxMax(H.r), vs = H.v.filter((v, hh) => nn(v) && hh >= 6 && hh <= 20), vMed = vs.length ? Math.round(vs.reduce((a, b) => a + b, 0) / vs.length) : null, vTop = Math.max(30, Math.ceil(Math.max(...H.r.filter(nn), ...H.v.filter(nn), 0) / 10) * 10);
 let sx = 0, sy = 0; H.d.forEach((g, hh) => { if (nn(g) && nn(H.v[hh]) && hh >= 6 && hh <= 20) { sx += Math.sin(g * Math.PI / 180) * H.v[hh]; sy += Math.cos(g * Math.PI / 180) * H.v[hh] } }); const dom = sx || sy ? (Math.atan2(sx, sy) * 180 / Math.PI + 360) % 360 : null;
 const vTxt = (nn(vMed) ? `Vento ${vMed < 12 ? 'fraco' : vMed < 25 ? 'moderado' : 'forte'}${nn(dom) ? ' de ' + dirTxt(dom) : ''}, ${vMed} km/h em média durante o dia.` : '') + (nn(rM) ? ` Rajada mais forte: ${rM} km/h às ${rH}h.${rM >= 40 ? ' Prenda o guarda-sol.' : ''}` : '');
 const gV = `<path class="ar ar-v" d="${wxArea(H.r, vTop)}"/><path class="ln ln-v" pathLength="1" d="${wxLinha(H.v, vTop)}"/>` + H.d.map((g, hh) => nn(g) && hh % 3 === 1 ? `<path class="sv" transform="translate(${CX(hh)} 12) rotate(${g + 180})" d="M0 -5L3.4 3.5 0 1.6-3.4 3.5z"/>` : '').join('') + `<text x="2" y="30">${vTop} km/h</text>`;
 /* sol e uv */
 const [uM, uH] = wxMax(H.uv), [sM, sH] = wxMax(H.rs), uf = wxFaixa(H.uv, v => v >= 8), sTop = Math.max(1000, Math.ceil((sM || 0) / 100) * 100);
 const uTxt = (nn(uM) && uM >= .5 ? `UV máximo ${Math.round(uM)} (${uvTxt(uM)}) às ${uH}h.${uf ? ` Acima de 8 das ${uf[0]}h às ${uf[1] + 1}h: sombra, chapéu e protetor a cada 2 horas.` : uM >= 3 ? ' Protetor mesmo com nuvens.' : ''}` : 'Índice UV ainda não disponível para este dia.') + (nn(sM) && sM > 0 ? ` Radiação solar no pico: ${sM} W/m² às ${sH}h.` : '') + ` Sol das ${hm(st.rise)} às ${hm(st.set)}.`;
 const BD = [[0, 3, '#6cc070'], [3, 6, '#f4cf4a'], [6, 8, '#f39a3d'], [8, 11, '#e4513a'], [11, 13, '#9b59c4']];
 const gU = BD.map(b => `<rect class="bd" x="0" y="${wxY(b[1], 13).toFixed(1)}" width="${CW}" height="${(wxY(b[0], 13) - wxY(b[1], 13)).toFixed(1)}" fill="${b[2]}"/>`).join('') + `<path class="ar ar-u" d="${wxArea(H.uv, 13)}"/><path class="ln ln-u" pathLength="1" d="${wxLinha(H.uv, 13)}"/><path class="ld ld-s" d="${wxLinha(H.rs, sTop)}"/><text x="2" y="11">UV 13</text><text x="${CW - 2}" y="11" text-anchor="end">${sTop} W/m²</text>`;
 /* temperatura */
 const tt = H.t.concat(H.s).filter(nn), tMin = Math.floor(Math.min(...tt)) - 1, tMax = Math.ceil(Math.max(...tt)) + 1, [tM, tH] = wxMax(H.t), us = H.u.filter(nn);
 const tTxt = `Mais quente às ${tH}h: ${tM}°${nn(H.s[tH]) ? `, com sensação de ${H.s[tH]}°` : ''}.` + (us.length ? ` Umidade entre ${Math.min(...us)}% e ${Math.max(...us)}%.` : '');
 const gT = `<path class="ar ar-t" d="${wxArea(H.t, tMax, tMin)}"/><path class="ld ld-t" d="${wxLinha(H.s, tMax, tMin)}"/><path class="ln ln-t" pathLength="1" d="${wxLinha(H.t, tMax, tMin)}"/><text x="2" y="11">${tMax}°</text><text x="2" y="${CB - 4}">${tMin}°</text>`;
 const lg = (...a) => `<div class="wxlg">${a.map(q => `<span><i class="${q[0]}"></i>${q[1]}</span>`).join('')}</div>`;
 h += `<div class="wxcs">
  <div class="card wxc"><div class="k">${ic('w-chuva')}Chuva</div><p class="sm">${chTxt}</p>${wxSvg(gCh, 'Chance e volume de chuva por hora')}${lg(['l-p', 'chance (%)'], ['l-mm', 'volume (mm)'])}</div>
  <div class="card wxc"><div class="k">${ic('wind')}Vento</div><div class="wxvw"><p class="sm">${vTxt}</p><div class="wxcp"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="27"/><text x="30" y="10.5">N</text><text x="30" y="56">S</text><text x="53" y="33">L</text><text x="7" y="33">O</text><g class="wxag" id="wxAg"><path d="M30 12 36 36 30 32 24 36z"/></g></svg><span id="wxAgT"></span></div></div>${wxSvg(gV, 'Vento e rajadas por hora')}${lg(['l-v', 'vento'], ['l-r', 'rajadas'], ['l-s', 'para onde sopra'])}</div>
  <div class="card wxc"><div class="k">${ic('sun')}Sol e UV</div><p class="sm">${uTxt}</p>${wxSvg(gU, 'Índice UV e radiação solar por hora')}${lg(['l-u', 'índice UV'], ['l-rs', 'radiação solar']) }</div>
  <div class="card wxc"><div class="k">${ic('w-sol')}Temperatura</div><p class="sm">${tTxt}</p>${wxSvg(gT, 'Temperatura e sensação por hora')}${lg(['l-t', 'temperatura'], ['l-st', 'sensação'])}</div>
 </div>`;
 $('#wxDet').innerHTML = h;
 const agora = +hm(new Date()).slice(0, 2); wxHora = -1; wxSetHora(wxDia === today && nn(H.t[agora]) ? agora : nn(H.t[12]) ? 12 : H.t.findIndex(nn), true);
}
$('#wxDays').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b || b.dataset.d === wxDia) return; wxDia = b.dataset.d; wxRenderDet(true) });
const wxPick = e => { const el = document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest && el.closest('#wxDet [data-h]'); if (b) wxSetHora(+b.dataset.h) };
$('#wxDet').addEventListener('click', wxPick);
$('#wxDet').addEventListener('pointermove', e => { if ((e.pointerType !== 'mouse' || e.buttons) && e.target.closest && e.target.closest('.wxg')) wxPick(e) });
window.__wx = f => wxRefresh(f);
function renderClima() {
 const C = S.config.clima || {}, dias = C.dias || {}, today = spDay(), trip = D.DAYS.map(d => d.d), ag = C.agora, mar = C.mar;
 const fresh = C.ts && Date.now() - C.ts < 3 * 36e5;
 const focus = trip.includes(today) ? today : '2026-12-18', fd = wxOk(dias[focus]) ? dias[focus] : null, md = fd || CLIMA_MEDIA, fl = D.DAYS.find(x => x.d === focus);
 $('#wxMini').innerHTML = `<div class="k">${ic('w-parcial')}${trip.includes(today) ? 'Tempo hoje' : 'Tempo dia 18'}</div><div class="wxm">${wxIcon(md.cond)}<b>${+md.max}°</b><span>/ ${+md.min}°</span></div><span class="small muted">${fl.w} ${fl.n} · chuva ${+md.chuva}%${fd ? '' : ' (média)'}</span>`;
 const td = wxOk(dias[today]) ? dias[today] : null, now = fresh && ag && isFinite(ag.temp) && WX[ag.cond] ? ag : null;
 $('#wxNow').hidden = !td && !now;
 if (td || now) {
  const bits = [];
  if (now) { if (isFinite(now.sens) && now.sens !== null) bits.push(`Sensação ${+now.sens}°`); if (isFinite(now.vento) && now.vento !== null) bits.push(`Vento ${+now.vento} km/h`); if (isFinite(now.umid) && now.umid !== null) bits.push(`Umidade ${+now.umid}%`) }
  if (fresh && mar) { if (isFinite(mar.temp) && mar.temp !== null) bits.push(`Mar ${+mar.temp}°`); if (isFinite(mar.onda) && mar.onda !== null) bits.push(`Ondas ${String(+mar.onda).replace('.', ',')} m`) }
  $('#wxNow').innerHTML = `<div class="k">${ic('pin')}Agora em Coroados</div><div class="wxnow"><div class="wxm">${wxIcon(now ? now.cond : td.cond)}<b>${now ? +now.temp : +td.max}°</b>${td ? `<span>máx ${+td.max}° · mín ${+td.min}°</span>` : ''}</div><p class="small" style="margin:0;font-weight:700">${esc(WX[now ? now.cond : td.cond][1])}${td ? ` · chuva hoje ${+td.chuva}%` : ''}</p></div>${bits.length ? `<div class="wxbits">${bits.map(b => `<span>${esc(b)}</span>`).join('')}</div>` : ''}`;
 }
 $('#wxUpd').innerHTML = C.atualizado ? `Atualizado ${new Date(C.atualizado).toLocaleString('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}. Atualiza sozinho a cada meia hora. Fonte: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>.` : 'Buscando a previsão. Enquanto isso, a média de dezembro.';
 wxRenderDet();
 $('#wxTrend').hidden = !D.DAYS.some(x => wxOk(dias[x.d]) && (Date.parse(x.d + 'T12:00:00-03:00') - Date.now()) / 864e5 > 6.5);
 const seaOk = fresh && mar && isFinite(mar.temp) && mar.temp !== null, wvOk = fresh && mar && isFinite(mar.onda) && mar.onda !== null;
 $('#seaT').textContent = seaOk ? `${+mar.temp}°` : '≈ 23°'; $('#seaWl').textContent = wvOk ? 'Ondas agora' : 'Melhor horário'; $('#seaW').textContent = wvOk ? `${String(+mar.onda).replace('.', ',')} m` : 'até 10h30';
}

/* ---------- atalhos do início ---------- */
/* atalhos: cartões ilustrados com a arte que o Jô enviou (ver ic/CREDITOS.txt) */
function renderTiles() {
 const f = myFam(), ck = ckProgress(f || 'f1'), v = S.viagem[f], nd = list('despesas').length, tot = list('despesas').reduce((a, e) => a + (+e.valor || 0), 0), nf = list('album').length + 5, pend = list('compras').filter(x => x.txt && !x.ok).length;
 const T = [['check', 'familia', 'checklist', 'Checklist', f ? `${ck.done} de ${ck.total} itens` : 'Uma lista por família'], ['roteiro', 'minha', 'viagem', 'Minha viagem', v ? `Saída ${hm(tripCalc(v, false).start)}` : 'Saída, paradas e chegada'], ['contas', '', 'contas', 'Contas', nd ? `${brl(tot)} em ${nd}` : 'Nenhum gasto ainda'], ['explorar', '', 'explorar', 'Explorar', `${D.PLACES.length - 1} lugares`], ['fotos', '', 'fotos', 'Fotos', `${nf} no mural`], ['amigo', '', 'amigo', 'Amigo secreto', S.amigo.adultos ? 'Sorteio feito' : 'Falta sortear'], ['comida', 'compras', 'mercado', 'Mercado', pend ? `${pend} itens na lista` : 'Lista da turma'], ['casa', 'escalas', 'casa', 'Casa', 'Escalas e regras']];
 $('#tiles').innerHTML = T.map(t => `<button class="tl2${t[3].includes(' ') ? ' l2' : ''}" data-go="${t[0]}"${t[1] ? ` data-sub="${t[1]}"` : ''} title="${esc(t[4])}"><span class="tic"><img src="ic/${t[2]}.webp" alt="" decoding="async"></span><span><b>${t[3]}</b><span>${esc(t[4])}</span></span></button>`).join('');
}

/* ---------- hoje ---------- */
function renderToday() {
 const today = spDay(); let i = D.DAYS.findIndex(x => x.d === today); const pre = Date.now() < START; if (i < 0) i = 0; const Dy = D.DAYS[i];
 $('#todayCard').innerHTML = `<div class="k">${ic('sun')}${pre ? 'O primeiro dia' : 'Hoje'} · ${esc(Dy.w)} ${Dy.n}</div><div class="big">${esc(Dy.t)}</div><ul class="tl">${Dy.i.filter(x => !x[4]).slice(0, 4).map(x => `<li><time>${x[0] === '--:--' ? 'cedo' : x[0]}</time><span>${esc(x[2])}</span></li>`).join('')}</ul><div class="row"><button class="btn ghost" data-go="roteiro" data-sub="prog">Ver o dia todo</button></div>`;
}

/* ---------- agora ---------- */
function renderAgora() {
 const cards = [];
 if (!ME) cards.push(['users', 'Quem é você?', 'Escolha seu nome para personalizar o app.', () => openWho()]);
 const f = myFam();
 if (spDay() === '2026-12-18' || spDay() === '2026-12-23') cards.unshift(['car', 'Diversão na estrada', 'Bingo do comboio, brincadeiras e a playlist da turma.', () => go('roteiro', 'estrada')]);
 if (spDay() >= '2026-12-18' && spDay() <= '2026-12-23' && (S.config.casa || {}).wifi) cards.unshift(['wifi', 'Wi-Fi da casa', 'QR para conectar sem digitar e a senha para copiar.', () => { go('casa', 'regras'); setTimeout(() => { const w = $('#wifiCard'); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, 250) }]);
 if (ME && spDay() <= '2026-12-17' && dpItens().length && !dpMeus()) cards.unshift(['cart', 'Despensa: o que você leva de casa?', 'Diga o que leva e o que prefere comprar em Coroados.', () => go('comida', 'despensa')]);
 if (f) {
  const { done, total } = ckProgress(f);
  const ob = ckObrig(f); if (spDay() < '2026-12-18' && ob.total && ob.done < ob.total) cards.unshift(['flag', 'Levar roupa de cama, toalhas e travesseiros', `A casa não fornece. ${ob.done ? 'Faltam ' + (ob.total - ob.done) + ' de ' + ob.total + ' no checklist.' : 'Marque no checklist quando separar.'}`, () => go('check', 'familia')]);
  if (done < total) cards.push(['check', `Checklist: ${done} de ${total}`, `Faltam ${total - done} itens para conferir.`, () => go('check', 'familia')]);
  const v = S.viagem[f];
  if (!v) cards.push(['car', 'Monte sua viagem', 'Saída, paradas e chegada prevista da sua família.', () => go('roteiro', 'minha')]);
  else { const r = tripCalc(v, false); cards.push(['car', `Saída ${dmy(r.start)} ${hm(r.start)}`, `Chegada prevista ${hm(r.end)} em Coroados.`, () => go('roteiro', 'minha')]) }
 }
 if (ME && votoAberto() && votoMeus() < cardSlots().length) cards.unshift(['fork', 'Vote no cardápio até quarta, 16/12', `Você votou em ${votoMeus()} de ${cardSlots().length} refeições.`, () => go('comida', 'cardapio')]);
 const ga = S.amigo.adultos;
 if (!ga) cards.push(['gift', 'Sortear o amigo secreto', 'Sorteiem antes da viagem para comprar com calma.', () => go('amigo', 'sorteio')]);
 else if (ME && pairsOf('adultos')[ME] && !(ga.vistos || {})[ME]) cards.push(['gift', 'Descubra quem você tirou', 'O sorteio já foi feito.', () => go('amigo', 'sorteio')]);
 else if (ME && pairsOf('adultos')[ME]) cards.push(['gift', 'Mande uma pista anônima', 'Deixe seu amigo secreto curioso.', () => go('amigo', 'pistas')]);
 if (!list('despesas').length) cards.push(['coin', 'Primeiro gasto', 'Lance o Airbnb e o mercado da chegada nas contas.', () => go('contas')]);
 else if (f) { const { B } = calc(); const b = B[f] ? B[f].pago - B[f].deve : 0; cards.push(['coin', `Saldo da família: ${b >= 0 ? '+' : ''}${brl(b)}`, b >= 0 ? 'A turma deve para vocês.' : 'Vocês devem para a turma.', () => go('contas')]) }
 $('#agora').innerHTML = cards.slice(0, 2).map((c, i) => `<button class="ag" data-i="${i}">${ic(c[0])}<span><b>${esc(c[1])}</b><span>${esc(c[2])}</span></span><svg class="ic go"><use href="#i-chev"/></svg></button>`).join('');
 $$('#agora .ag').forEach(b => b.onclick = () => cards[+b.dataset.i][3]());
 renderTiles();
}

/* ---------- checklist por família ---------- */
let ckCat = 'mala';
const ckCats = f => D.CHECK.filter(c => c[0] !== 'bebe' || f === 'f1');
const ckG = () => S.config.checklist || {};
const ckTrava = k => (D.CHECK_OBRIG || []).includes(k);
/* texto e sumiço de cada item: a família vale sobre a turma, que vale sobre a lista de partida */
function ckItems(f, cat, comFora) {
 const F = S.check[f] || {}, G = ckG();
 const base = (D.CHECK.find(c => c[0] === cat) || [, , []])[2].map((t, i) => { const k = cat + ':' + i, ef = (F.ed || {})[k], eg = ((G.e || {})[k] || {}).t, xf = (F.fora || {})[k], xg = (G.x || {})[k], trava = ckTrava(k); return trava ? { k, t: t, t0: t, trava } : { k, c: cat, t0: t, tg: eg || t, t: ef || eg || t, ed: ef ? 'f' : eg ? 'g' : '', fora: xg ? 'g' : xf ? 'f' : '', por: ((xg || xf) || {}).por || '' } });
 const ex = Object.entries(F.extra || {}).filter(([, v]) => v && v.c === cat && v.t).map(([id, v]) => ({ k: 'x:' + id, c: cat, t: v.t, x: 1 }));
 return base.concat(ex).filter(i => comFora || !i.fora);
}
const ckTodos = (f, comFora) => ckCats(f).flatMap(c => ckItems(f, c[0], comFora));
function ckProgress(f) { const dn = (S.check[f] || {}).done || {}; let done = 0, total = 0; ckCats(f).forEach(c => ckItems(f, c[0]).forEach(it => { total++; if (dn[it.k]) done++ })); return { done, total } }
const ckObrig = f => { const dn = (S.check[f] || {}).done || {}, its = []; ckCats(f).forEach(c => ckItems(f, c[0]).forEach(it => { if ((D.CHECK_OBRIG || []).includes(it.k)) its.push({ ...it, ok: !!dn[it.k] }) })); return { its, done: its.filter(i => i.ok).length, total: its.length } };
function ring(p, sz = 54) { const r = sz / 2 - 5, c = 2 * Math.PI * r; return `<svg class="ring" viewBox="0 0 ${sz} ${sz}" style="width:${sz}px;height:${sz}px"><circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="6"/><circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" fill="none" stroke="var(--ok)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${c * p} ${c}" opacity="${p > 0 ? 1 : 0}" transform="rotate(-90 ${sz / 2} ${sz / 2})"/></svg>` }
function renderCheck() {
 const f = myFam() || 'f1'; const dn = (S.check[f] || {}).done || {};
 $('#ckTitle').textContent = 'Família ' + famName(f).replace(/^Família\s+/i, '');
 const { done, total } = ckProgress(f); $('#ckPc').textContent = Math.round(done / Math.max(1, total) * 100) + '%'; $('#ckRing').innerHTML = ring(done / Math.max(1, total));
 const ob = ckObrig(f), obOk = ob.total && ob.done === ob.total;
 $('#ckObr').hidden = !ob.total; $('#ckObr').className = 'ckobr' + (obOk ? ' ok' : '');
 $('#ckObr').innerHTML = ob.total ? `<div class="ckobh">${ic(obOk ? 'check' : 'flag')}<div><b>${obOk ? 'Obrigatórios conferidos' : 'Obrigatório levar'}</b><span>${esc(D.CASA_LEVAR || '')}</span></div><em>${ob.done}/${ob.total}</em></div>${ob.its.map(it => { const [a, b] = it.t.split('|'); return `<label class="it ${it.ok ? 'done' : ''}"><input type="checkbox" data-k="${esc(it.k)}" ${it.ok ? 'checked' : ''}><span>${esc(a)}${b ? `<em>${esc(b.replace(/^obrigatório: /, ''))}</em>` : ''}</span></label>` }).join('')}` : '';
 const cmb = dpDaFamilia(f); $('#ckCmb').hidden = !cmb.length;
 $('#ckCmb').innerHTML = cmb.length ? `<div class="ckobh">${ic('cart')}<div><b>Combinado para a casa</b><span>O que a família disse que leva da despensa.</span></div><button type="button" class="btn ghost sm" data-go="comida" data-sub="despensa">Mudar</button></div><ul class="ul">${cmb.map(x => `<li>${esc(x.t)}: <b>${esc(dpQtd(x.q, x.u))}</b> <span class="muted">(${esc(x.quem.join(', '))})</span></li>`).join('')}</ul>` : '';
 const cats = ckCats(f); if (!cats.find(c => c[0] === ckCat)) ckCat = cats[0][0];
 $('#ckTabs').innerHTML = cats.map(c => { const its = ckItems(f, c[0]); const d = its.filter(i => dn[i.k]).length; return `<button data-c="${c[0]}" class="${c[0] === ckCat ? 'on' : ''} ${d === its.length ? 'done' : ''}">${esc(c[1])}<em>${d}/${its.length}</em></button>` }).join('');
 $('#ckList').innerHTML = ckItems(f, ckCat).map(it => { const [a, b] = it.t.split('|'); return `<label class="it ${dn[it.k] ? 'done' : ''}"><input type="checkbox" data-k="${esc(it.k)}" ${dn[it.k] ? 'checked' : ''}><span>${esc(a)}${b ? `<em>${esc(b)}</em>` : ''}</span>${it.trava ? '' : `<button type="button" class="cked" data-cke="${esc(it.k)}" aria-label="Editar ou tirar ${esc(a)}">${ic('edit')}</button>`}</label>` }).join('') || '<div class="empty">Nenhum item nesta lista.</div>';
 const fora = ckTodos(f, true).filter(i => i.fora).length; $('#ckFora').hidden = !fora; $('#ckFora').innerHTML = fora ? `<button type="button" class="lk" id="ckTir">${fora} ${fora > 1 ? 'itens tirados' : 'item tirado'}: ver e restaurar</button>` : '';
}
function ckEditar(f, k) {
 const it = ckTodos(f, true).find(i => i.k === k); if (!it || it.trava) return; const [a, b] = it.t.split('|'); let sc = 'f';
 const dica = { f: 'Muda só no checklist da sua família.', g: 'Muda no checklist das quatro famílias. O que cada uma já marcou continua marcado.' };
 openSheet(`<p class="k">${ic('check')}Checklist</p><h3>Editar item</h3><form id="ceF" class="erf" style="margin-top:10px"><label>Item<input class="inp" id="ceT" maxlength="60" value="${esc(a)}" required></label><label>Observação (opcional)<input class="inp" id="ceO" maxlength="60" value="${esc(b || '')}" placeholder="Ex.: um por pessoa"></label>${it.x ? '<p class="muted small" style="margin:0">Item incluído pela sua família: a mudança vale só para ela.</p>' : `<div class="cesc" role="group" aria-label="Para quem vale a mudança"><button type="button" class="on" data-sc="f" aria-pressed="true">Só a nossa família</button><button type="button" data-sc="g" aria-pressed="false">Todas as famílias</button></div><p class="muted small" id="ceH" style="margin:0">${dica.f}</p>`}<div class="fpgb"><button class="btn">Salvar</button>${it.ed ? `<button type="button" class="btn ghost" id="ceRes">${it.ed === 'f' ? 'Voltar ao texto da turma' : 'Voltar ao original (todas)'}</button>` : ''}<button type="button" class="btn ghost" id="ceDel">Tirar da lista</button></div></form>`, el => {
  const esc2 = el.querySelector('.cesc'); if (esc2) esc2.addEventListener('click', ev => { const bt = ev.target.closest('[data-sc]'); if (!bt) return; sc = bt.dataset.sc; esc2.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === bt); x.setAttribute('aria-pressed', x === bt) }); el.querySelector('#ceH').textContent = dica[sc] });
  el.querySelector('#ceF').addEventListener('submit', ev => {
   ev.preventDefault(); const t1 = el.querySelector('#ceT').value.replace(/\|/g, ' ').trim().slice(0, 60), o = el.querySelector('#ceO').value.replace(/\|/g, ' ').trim().slice(0, 60); if (!t1) return; const t = t1 + (o ? '|' + o : ''); closeSheet();
   if (it.x) { if (t !== it.t) { patch('check', f, { extra: { [k.slice(2)]: { t } } }); toast('Item atualizado') } return }
   if (sc === 'g') { if (t === it.tg && it.ed !== 'f') return; patch('config', 'checklist', { e: { [k]: t === it.t0 ? '' : { t, ...cardReg() } } }); if (it.ed === 'f') patch('check', f, { ed: { [k]: '' } }); toast('Item atualizado para todas as famílias'); return }
   if (t === it.t) return; patch('check', f, { ed: { [k]: t === it.tg ? '' : t } }); toast('Item atualizado na sua lista');
  });
  const res = el.querySelector('#ceRes'); if (res) res.addEventListener('click', () => { closeSheet(); if (it.ed === 'f') patch('check', f, { ed: { [k]: '' } }); else patch('config', 'checklist', { e: { [k]: '' } }); toast('Item de volta ao texto anterior') });
  el.querySelector('#ceDel').addEventListener('click', () => { closeSheet();
   if (it.x) { const id = k.slice(2), antes = { c: it.c, t: it.t }; patch('check', f, { extra: { [id]: { c: '', t: '' } } }); toast('Item tirado', () => patch('check', f, { extra: { [id]: antes } })); return }
   if (sc === 'g') { patch('config', 'checklist', { x: { [k]: cardReg() } }); toast('Item tirado para todas as famílias', () => patch('config', 'checklist', { x: { [k]: '' } })) }
   else { patch('check', f, { fora: { [k]: cardReg() } }); toast('Item tirado da sua lista', () => patch('check', f, { fora: { [k]: '' } })) } });
 });
}
function ckTirados(f) {
 const L = ckTodos(f, true).filter(i => i.fora);
 openSheet(`<p class="k">${ic('check')}Checklist</p><h3>Itens tirados</h3><div class="erf" style="margin-top:10px">${L.map(i => `<div class="ero"><span class="ert"><b>${esc(i.t.split('|')[0])}</b><small>${i.fora === 'g' ? 'tirado de todas as famílias' : 'tirado da sua lista'}${i.por ? ' por ' + esc(String(i.por).split(' ')[0]) : ''}</small></span><button class="btn ghost sm" data-rest="${esc(i.k)}" data-sc="${i.fora}">Restaurar</button></div>`).join('') || '<p class="muted">Nada foi tirado.</p>'}</div>`, el => el.addEventListener('click', ev => { const b = ev.target.closest('[data-rest]'); if (!b) return; const k = b.dataset.rest; if (b.dataset.sc === 'g') patch('config', 'checklist', { x: { [k]: '' } }); else patch('check', f, { fora: { [k]: '' } }); closeSheet(); toast('Item de volta à lista') }));
}
$('#ckTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { ckCat = b.dataset.c; renderCheck() } });
const ckMarca = e => { const k = e.target.dataset.k; if (!k) return; const f = myFam(); if (!f) { e.target.checked = false; openWho(); return } patch('check', f, { done: { [k]: e.target.checked } }); const pr = ckProgress(f); if (e.target.checked && pr.total && pr.done >= pr.total) confetti(140, 'pronto') };
$('#ckList').addEventListener('change', ckMarca); $('#ckObr').addEventListener('change', ckMarca);
$('#ckList').addEventListener('click', e => { const b = e.target.closest('[data-cke]'); if (!b) return; e.preventDefault(); const f = myFam(); if (!f) { openWho(); return } ckEditar(f, b.dataset.cke) });
$('#ckFora').addEventListener('click', e => { const f = myFam(); if (e.target.closest('#ckTir') && f) ckTirados(f) });
$('#ckAdd').addEventListener('submit', e => { e.preventDefault(); const t = $('#ckIn').value.trim().slice(0, 60); if (!t) return; const f = myFam(); if (!f) { openWho(); return } patch('check', f, { extra: { [uid('i')]: { c: ckCat, t } } }); $('#ckIn').value = '' });
on('check', () => { renderCheck(); renderAgora() });

/* ---------- coletivo ---------- */
function renderColet() {
 const m = (S.config.coletivo || {}).items || {}; const fs = turma().familias;
 $('#colet').innerHTML = D.COLETIVO.map((t, i) => `<div class="r"><span>${esc(t)}</span><select class="inp" data-i="${i}" aria-label="Quem leva ${esc(t)}"><option value="">Ninguém ainda</option>${fs.map(f => `<option value="${esc(f.id)}" ${m[i] === f.id ? 'selected' : ''}>${esc(f.nome)}</option>`).join('')}</select></div>`).join('');
}
$('#colet').addEventListener('change', e => { const s = e.target.closest('select'); if (s) patch('config', 'coletivo', { items: { [s.dataset.i]: s.value } }) });

/* ---------- turma e álbum ---------- */
/* mural: um guarda-sol por família, adultos atrás e crianças na frente */
const MURAL_COR = ['#ee5a3a', '#12a5b4', '#ffc431', '#2f8fe0'];
function guardaSol(cor) {
 const xs = [6, 33, 60, 87, 113, 140, 167, 194], gomos = xs.slice(0, -1).map((x, i) => `<path d="M100 10 Q${x} 10 ${x} 98 Q${(x + xs[i + 1]) / 2} 87 ${xs[i + 1]} 98 Q${xs[i + 1]} 10 100 10 Z" fill="${i % 2 ? '#fff6e2' : cor}"/>`).join('');
 return `<svg class="gsol" viewBox="0 0 200 104" aria-hidden="true">${gomos}<circle cx="100" cy="9" r="5" fill="${cor}"/></svg>`;
}
function renderMural() {
 const el = $('#mturma'); if (!el) return;
 const bt = p => `<button data-face="${esc(p.n)}" aria-label="${esc(p.n.replace(/ \(.*\)/, ''))}">${av(p.n)}</button>`;
 el.innerHTML = `<div class="mtop"><p class="mtit"><b>Confraria</b><em>on the Beach</em></p><p class="msub">Coroados, 18 a 23 de dezembro</p><i class="msun"></i><svg class="monda" viewBox="0 0 400 26" preserveAspectRatio="none" aria-hidden="true"><path d="M0 9 Q25 0 50 9 T100 9 T150 9 T200 9 T250 9 T300 9 T350 9 T400 9 V26 H0 Z" fill="#12a5b4"/><path d="M0 19 Q25 11 50 19 T100 19 T150 19 T200 19 T250 19 T300 19 T350 19 T400 19 V26 H0 Z" fill="#f7e2ad"/><path d="M0 19 Q25 11 50 19 T100 19 T150 19 T200 19 T250 19 T300 19 T350 19 T400 19" fill="none" stroke="#fffdf6" stroke-width="2.4"/></svg></div><div class="mgrid">${turma().familias.map((f, i) => { const ps = PEOPLE.filter(p => p.f === f.id), ad = ps.filter(p => p.k === 'a'), cr = ps.filter(p => p.k !== 'a'); return `<div class="mfam">${guardaSol(MURAL_COR[i % MURAL_COR.length])}<div class="mfaces"><div class="mrow back">${ad.map(bt).join('')}</div>${cr.length ? `<div class="mrow front">${cr.map(bt).join('')}</div>` : ''}</div><span class="mlab">${esc(f.nome)}</span></div>` }).join('')}</div>`;
}
function renderTurma() {
 const role = p => p.k === 'a' ? 'adulto' : p.age ? p.age : p.k === 't' ? 'adolescente' : p.k === 'b' ? 'bebê' : 'criança';
 $('#turmaFam').innerHTML = turma().familias.map(f => { const ps = PEOPLE.filter(p => p.f === f.id); return `<div class="card famc">${carro(f.id, 'famcar')}<div class="famh"><h3>${esc(f.nome)}</h3><span>${ps.length} pessoas</span></div><div class="mem">${ps.map(p => `<button data-face="${esc(p.n)}">${av(p.n, 'lg')}<b>${esc(p.n.replace(/ \(.*\)/, ''))}</b><span>${esc(role(p))}</span></button>`).join('')}</div><div class="fpgb"><button class="btn ghost sm" data-abrefam="${esc(f.id)}">Ver a página da família</button></div></div>` }).join('');
 renderMural();
 const withFace = PEOPLE.filter(p => faceOf(p.n)), rest = PEOPLE.filter(p => !faceOf(p.n));
 $('#tstrip').innerHTML = `<span class="faces">${withFace.concat(rest).slice(0, 6).map(p => av(p.n)).join('')}</span><span><b>Quem vai</b><span>4 famílias, ${PEOPLE.length} pessoas</span></span><svg class="ic" style="color:var(--mute)"><use href="#i-chev"/></svg>`;
}
function openFace(n) {
 const k = slug(n), nome = n.replace(/ \(.*\)/, ''); const cur = ((S.config.rostos || {}).m || {})[k] ?? DEF_FACE[k] ?? '';
 const set = async v => { await patch('config', 'rostos', { m: { [k]: v } }); closeSheet(); toast(v ? 'Foto atualizada' : 'Foto removida') };
 const falha = er => toast(er && er.code === 'unsupported_type' ? (er.message || 'Tipo de arquivo não aceito') : er && er.code === 'rede' ? 'Sem conexão para enviar a foto' : 'Não foi possível enviar a foto');
 /* enquadrar: arrastar para posicionar, barra para aproximar; o que aparece no círculo é o que vai */
 const enquadrar = img => {
  const W = img.naturalWidth, H = img.naturalHeight, lado0 = Math.min(W, H); let z = 1, cx = W / 2, cy = H > W ? Math.max(lado0 / 2, H * .42) : H / 2;
  openSheet(`<h3>Enquadre o rosto</h3><p class="muted small">Arraste a foto para centralizar e use a barra para aproximar.</p><div class="cropbox"><canvas id="cropCv" width="320" height="320" aria-label="Prévia da foto de ${esc(nome)}"></canvas></div><input type="range" class="cropz" id="cropZ" min="1" max="5" step="0.01" value="1" aria-label="Aproximar"><div class="row"><button class="btn coral" id="cropOk">Usar esta foto</button><button class="btn ghost" id="cropNo">Cancelar</button></div>`, el => {
   const cv = el.querySelector('#cropCv'), g = cv.getContext('2d');
   const draw = () => { const lado = lado0 / z; cx = Math.min(W - lado / 2, Math.max(lado / 2, cx)); cy = Math.min(H - lado / 2, Math.max(lado / 2, cy)); g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 320); g.drawImage(img, cx - lado / 2, cy - lado / 2, lado, lado, 0, 0, 320, 320) };
   draw();
   let ult = null;
   cv.addEventListener('pointerdown', e => { ult = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId) });
   cv.addEventListener('pointermove', e => { if (!ult) return; const f = (lado0 / z) / cv.getBoundingClientRect().width; cx -= (e.clientX - ult[0]) * f; cy -= (e.clientY - ult[1]) * f; ult = [e.clientX, e.clientY]; draw() });
   const solta = () => { ult = null }; cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
   const zr = el.querySelector('#cropZ'); zr.addEventListener('input', () => { z = +zr.value; draw() });
   cv.addEventListener('wheel', e => { e.preventDefault(); z = Math.min(5, Math.max(1, z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); zr.value = z; draw() }, { passive: false });
   el.querySelector('#cropNo').addEventListener('click', () => openFace(n));
   el.querySelector('#cropOk').addEventListener('click', async e => {
    const b = e.currentTarget; b.disabled = true; b.textContent = 'Enviando…';
    try { const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .88)); const x = await assets.upload(blob); await set('b:' + x.id) } catch (er) { b.disabled = false; b.textContent = 'Usar esta foto'; falha(er) }
   });
  });
 };
 openSheet(`<h3>Foto de ${esc(nome)}</h3><div class="facenow">${av(n, 'lg')}<div class="row">${assets ? `<label class="btn coral sm">${ic('camera')}Enviar foto<input type="file" id="faceUp" accept="image/*" hidden></label>` : ''}${cur ? '<button class="btn ghost sm" id="faceNo">Tirar a foto</button>' : ''}</div></div><p class="muted small">Escolha uma foto do aparelho e enquadre o rosto. Ela vale para o app todo e para todo mundo.</p><details class="faceold"><summary>Usar um recorte das fotos antigas da turma</summary><div class="facegrid">${FACES.map(f => `<button data-f="${f}" aria-pressed="${cur === f}" aria-label="Rosto ${f.slice(1)}"><img src="${BASE}faces/${f}.jpg" alt="" loading="lazy"></button>`).join('')}</div></details>`, el => {
  el.querySelector('.facegrid').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) set(b.dataset.f) });
  const no = el.querySelector('#faceNo'); no && no.addEventListener('click', () => set(''));
  const up = el.querySelector('#faceUp'); up && up.addEventListener('change', async e => {
   const f = e.target.files[0]; if (!f) return;
   try { const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(f) }); enquadrar(img) }
   catch (er) { toast('Não foi possível abrir essa foto. Tente outra, em JPG ou PNG.') }
  });
 });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-face]'); if (b) openFace(b.dataset.face) });
const FOTOS = D.FOTOS || [];
let albumItems = [];
function renderAlbum() {
 const up = list('album').filter(a => a.asset && /^[A-Za-z0-9_-]+$/.test(a.asset)).sort((a, b) => (b.ts || 0) - (a.ts || 0));
 albumItems = up.map(a => ({ id: a.id, asset: a.asset, src: BLOB + a.asset, cap: a.cap || '', by: a.autor, dia: bucket(a.dia || (a.ts ? spDay(new Date(a.ts)) : '')) })).concat(FOTOS.map(f => ({ src: BASE + f[0], cap: f[1], pos: f[2], dia: 'antes' })));
 renderGfotos();
 $('#fotosSub').textContent = `${albumItems.length} fotos no mural da turma.`;
 const groups = {}; albumItems.forEach((f, i) => { (groups[f.dia || 'antes'] = groups[f.dia || 'antes'] || []).push(i) });
 const order = ['depois', ...D.DAYS.map(d => d.d).reverse(), 'antes'];
 const lab = d => d === 'antes' ? 'Antes da viagem' : d === 'depois' ? 'Depois da viagem' : capDia(d).replace('Coroados · ', '');
 $('#mural').innerHTML = order.filter(d => groups[d]).map(d => `<h4>${esc(lab(d))} · ${groups[d].length}</h4><div class="g">${groups[d].map(i => `<button data-i="${i}" aria-label="Abrir foto"><img src="${esc(albumItems[i].src)}" alt="${esc(albumItems[i].cap || '')}" loading="lazy" ${albumItems[i].pos && !/contain/.test(albumItems[i].pos) ? `style="object-position:${albumItems[i].pos}"` : ''}></button>`).join('')}</div>`).join('');
}
$('#mural').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) openLbx(+b.dataset.i) });
const bucket = d => D.DAYS.some(x => x.d === d) ? d : (d && d > '2026-12-23' ? 'depois' : 'antes');
const capDia = d => { const x = D.DAYS.find(y => y.d === d); return x ? `Coroados · ${x.w} ${x.n}` : 'Coroados 2026' };
let lbxI = 0;
function openLbx(i) {
 if (!albumItems.length) return; lbxI = (i + albumItems.length) % albumItems.length; const F = albumItems[lbxI];
 $('#lbxI').src = F.src; $('#lbxI').alt = F.cap || capDia(F.dia); $('#lbxT').textContent = (F.cap || capDia(F.dia)) + (F.by ? ' · por ' + F.by : '');
 const mine = F.id && (F.by === ME || !F.by);
 $('#lbxA').innerHTML = `<a href="${esc(F.src)}" download="confraria-${lbxI + 1}.jpg" target="_blank" rel="noopener">Baixar</a>${F.id ? '<button id="lbxC">Legenda</button>' : ''}${mine ? '<button id="lbxD">Tirar do mural</button>' : ''}`;
 $('#lbx').hidden = false;
}
$('#lbxP').addEventListener('click', () => openLbx(lbxI - 1)); $('#lbxN').addEventListener('click', () => openLbx(lbxI + 1));
addEventListener('keydown', e => { if ($('#lbx').hidden) return; if (e.key === 'ArrowRight') openLbx(lbxI + 1); if (e.key === 'ArrowLeft') openLbx(lbxI - 1) });
{ let sx = null; $('#lbx').addEventListener('touchstart', e => { sx = e.touches[0].clientX }, { passive: true }); $('#lbx').addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) openLbx(lbxI + (dx < 0 ? 1 : -1)); sx = null }, { passive: true }) }
$('#lbxA').addEventListener('click', async e => {
 const F = albumItems[lbxI]; if (!F) return;
 if (e.target.id === 'lbxC') { $('#lbx').hidden = true; openSheet(`<h3>Legenda</h3><img src="${esc(F.src)}" alt="" style="width:100%;max-height:40vh;object-fit:contain;border-radius:14px;background:var(--chip)"><input class="inp" id="capIn" maxlength="70" value="${esc(F.cap)}" placeholder="Ex.: primeiro castelo da viagem" style="margin-top:12px"><button class="btn coral" id="capOk" style="width:100%">Salvar legenda</button>`, el => { el.querySelector('#capOk').onclick = async () => { await patch('album', F.id, { cap: el.querySelector('#capIn').value.trim().slice(0, 70) }); closeSheet() } }) }
 if (e.target.id === 'lbxD') { const b = e.target; if (!b.classList.contains('arm')) { b.classList.add('arm'); b.textContent = 'Toque de novo para tirar'; setTimeout(() => { if (b.isConnected) { b.classList.remove('arm'); b.textContent = 'Tirar do mural' } }, 3000); return } const keep = clean(S.album[F.id] || {}); await remove('album', F.id); $('#lbx').hidden = true; toast('Foto tirada do mural', () => save('album', F.id, keep)) }
});
const GF_OK = u => /^https:\/\/(photos\.app\.goo\.gl|photos\.google\.com|goo\.gl\/photos|drive\.google\.com)\//.test(u);
function renderGfotos() {
 const u = (S.config.fotos || {}).url || ''; const box = $('#gfotos'); if (box.contains(document.activeElement)) return;
 box.innerHTML = GF_OK(u) ? `${ic('share')}<div><b>Álbum completo no Google Fotos</b><span>Todas as fotos e vídeos em qualidade original. Qualquer um da turma adiciona pelo próprio app de fotos.</span></div><a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener">Abrir álbum</a><button class="btn ghost sm" id="gfEdit">Trocar link</button>` : `${ic('share')}<div><b>Álbum completo no Google Fotos</b><span>Crie um álbum compartilhado no Google Fotos, copie o link e cole aqui. Vira um atalho para toda a turma.</span></div><form id="gfForm"><input class="inp" id="gfIn" inputmode="url" placeholder="https://photos.app.goo.gl/…" value="${esc(u)}"><button class="btn sm">Salvar</button></form>`;
}
$('#gfotos').addEventListener('click', e => { if (e.target.id === 'gfEdit') { $('#gfotos').innerHTML = `${ic('share')}<div><b>Trocar o link do álbum</b></div><form id="gfForm"><input class="inp" id="gfIn" inputmode="url" value="${esc((S.config.fotos || {}).url || '')}"><button class="btn sm">Salvar</button></form>`; $('#gfIn').focus() } });
$('#gfotos').addEventListener('submit', async e => { e.preventDefault(); const u = $('#gfIn').value.trim(); if (!GF_OK(u)) { toast('Cole um link do Google Fotos ou do Google Drive'); return } document.activeElement.blur(); await save('config', 'fotos', { url: u, autor: ME || '', ts: Date.now() }); renderGfotos(); toast('Álbum ligado ao app') });
$('#lbxX').addEventListener('click', () => $('#lbx').hidden = true); $('#lbx').addEventListener('click', e => { if (e.target.id === 'lbx') $('#lbx').hidden = true });
async function shrink(file, max = 1600, q = .82) {
 if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
 const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file) });
 const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
 return await new Promise(r => c.toBlob(b => r(b || file), 'image/jpeg', q));
}
async function uploadFile(file) {
 if (!assets) { toast('Sem conexão para enviar o arquivo'); return null }
 try { const blob = await shrink(file); const type = blob.type || file.type || 'image/jpeg'; const r = await assets.upload(blob); return { id: r.id, type: r.contentType || type, name: file.name || '' } }
 catch (e) { toast(e && e.code === 'unsupported_type' ? (e.message || 'Tipo de arquivo não aceito') : 'Não enviou (' + (e && e.code || 'erro') + ')'); return null }
}
$('#upIn').addEventListener('change', async e => {
 const files = [...e.target.files].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)); e.target.value = ''; if (!files.length) return;
 if (!assets) { toast('Sem conexão para enviar fotos'); return }
 const lbl = $('#upLbl'); lbl.style.pointerEvents = 'none'; lbl.style.opacity = '.6'; $('#upBar').hidden = false;
 let ok = 0, fail = 0, done = 0; const today = D.DAYS.find(d => d.d === spDay()) ? spDay() : '';
 const step = () => { $('#upFill').style.width = (done / files.length * 100) + '%'; $('#upMsg').textContent = `Enviando ${Math.min(done + 1, files.length)} de ${files.length}…` };
 step();
 const queue = files.map((f, i) => ({ f, i })); const base = Date.now();
 async function worker() {
  while (queue.length) {
   const { f, i } = queue.shift(); let r = null;
   try { const blob = await shrink(f, 1800, .82); const x = await assets.upload(blob); r = x && x.id } catch (er) { if (er && er.code === 'unsupported_type') toast(er.message || 'Tipo de arquivo não aceito') }
   if (r) { const day = f.lastModified ? spDay(new Date(f.lastModified)) : today; await save('album', uid('a'), { asset: r, cap: '', autor: ME || '', ts: base + i, dia: day || today }); ok++ } else fail++;
   done++; step();
  }
 }
 await Promise.all([worker(), worker()]); if (ok) window.som && window.som('foto');
 $('#upBar').hidden = true; $('#upFill').style.width = '0'; lbl.style.pointerEvents = ''; lbl.style.opacity = '';
 $('#upMsg').textContent = fail ? `${fail} não ${fail > 1 ? 'foram enviadas' : 'foi enviada'}. Tente de novo com essas.` : '';
 if (ok) { toast(`${ok} ${ok > 1 ? 'fotos' : 'foto'} no mural!`); confettiSmall() }
});
on('album', () => { renderAlbum(); renderTiles() });

/* ---------- navegação ---------- */
const VIEWS = ['inicio', 'roteiro', 'clima', 'explorar', 'contas', 'check', 'fotos', 'amigo', 'casa', 'comida', 'sos', 'turma', 'guia', 'familia'];
const TITLES = { inicio: 'Confraria on the Beach', roteiro: 'Roteiro', clima: 'Tempo', explorar: 'Explorar', contas: 'Contas', check: 'Checklist', fotos: 'Fotos', amigo: 'Amigo secreto', casa: 'Casa', comida: 'Comida', sos: 'Emergência', turma: 'Quem vai', guia: 'Guia do app', familia: 'Família' };
const TABS = { roteiro: 'rtTabs', amigo: 'amTabs', casa: 'csTabs', comida: 'cmTabs', contas: 'ctTabs', check: 'ckvTabs' };
let curView = '';
function markNav() { $$('[data-nav]').forEach(a => { const v = a.dataset.go, sb = a.dataset.sub; a.classList.toggle('on', v === curView && (!sb || !TABS[v] || LS.get('sub:' + TABS[v], '') === sb)) }) }
function openSide() { $('#side').classList.add('on'); $('#sideShade').hidden = false }
function closeSide() { $('#side').classList.remove('on'); $('#sideShade').hidden = true }
function route(v) { v = v || location.hash.slice(1); if (!VIEWS.includes(v)) v = 'inicio'; closeSide(); if (v === curView) { markNav(); return } curView = v; $$('.view').forEach(x => x.hidden = x.id !== 'v-' + v); $('#topT').textContent = TITLES[v]; markNav(); scrollTo(0, 0); if (v === 'explorar' && !mapDrawn) { drawMap(); mapDrawn = true } }
const VELHO = { compras: 'comida', churras: 'comida', cardapio: 'comida', sos: 'sos' };
function go(v, sub) { if (v === 'casa' && VELHO[sub]) { v = VELHO[sub]; if (v === 'sos') sub = '' } const same = v === curView; try { history.replaceState(null, '', '#' + v) } catch (e) {} if (sub && TABS[v]) setSub(TABS[v], sub); route(v); if (same && !sub) scrollTo({ top: 0, behavior: 'smooth' }) }
addEventListener('hashchange', () => route());
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go, g.dataset.sub) } });
$('#menuBtn').addEventListener('click', openSide); $('#navMenu').addEventListener('click', openSide); $('#sideShade').addEventListener('click', closeSide);
$('#sideWho').addEventListener('click', () => { closeSide(); openWho() });
addEventListener('keydown', e => { if (e.key === 'Escape') closeSide() });
function setSub(tabsId, t) { const tabs = $('#' + tabsId); const sec = tabs.closest('.view'); tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); sec.querySelectorAll('.pane').forEach(p => p.hidden = p.dataset.p !== t); LS.set('sub:' + tabsId, t); const bo = tabs.querySelector('button.on'); if (bo && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: Math.max(0, bo.offsetLeft - (tabs.clientWidth - bo.offsetWidth) / 2), behavior: 'smooth' }); SUBHOOK[tabsId] && SUBHOOK[tabsId](t); markNav() }
const SUBHOOK = {};
Object.values(TABS).forEach(id => { $('#' + id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) setSub(id, b.dataset.t) }) });
const rvObs = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rvObs.unobserve(e.target) } }), { rootMargin: '0px 0px -6% 0px' }) : null;
function observeRv() { $$('.view:not([hidden]) .rv:not(.in)').forEach(el => { if (RM || !rvObs) el.classList.add('in'); else rvObs.observe(el) }) }

/* ---------- viagem ---------- */
const TRIP_DEF = { ori: 'MGA', outN: '', outH: 7, date: '2026-12-18', time: '05:30', route: 'garuva', stops: { pg: 40 }, extra: null, vdate: '2026-12-23', vtime: '12:00' };
function tripCalc(v, back) {
 v = { ...TRIP_DEF, ...v }; const R = D.ROUTES[v.route] || D.ROUTES.garuva;
 let chain = R.chain.slice(); if (v.ori === 'PVI') chain = ['PVI', ...chain]; if (v.ori === 'CWB') chain = chain.slice(chain.indexOf('CWB'));
 const startStr = back ? `${v.vdate}T${v.vtime || '12:00'}:00-03:00` : `${v.date}T${v.time || '05:30'}:00-03:00`; let t = Date.parse(startStr); const start = new Date(t);
 const pts = []; let km = 0;
 const stopsAt = code => D.STOPS.filter(s => s.at === code && (!s.route || s.route === v.route) && (v.stops || {})[s.id] > 0).map(s => ({ n: s.n, min: +v.stops[s.id] }));
 if (v.ori === 'OUT') {
  const name = v.outN || 'Sua cidade'; const hrs = Math.max(.5, +v.outH || 6);
  const a = back ? ['Casa em Coroados', name] : [name, 'Casa em Coroados']; pts.push({ n: a[0], t: new Date(t), km: 0 });
  let extraMin = v.extra && v.extra.m ? +v.extra.m : 0; if (extraMin) { t += hrs * 18e5; pts.push({ n: v.extra.n || 'Parada', t: new Date(t), stop: extraMin, km: 0 }); t += extraMin * 6e4 + hrs * 18e5 } else t += hrs * 36e5;
  pts.push({ n: a[1], t: new Date(t), km: 0, end: 1 }); return { pts, start, end: new Date(t), km: 0, maps: mapsUrl(v, back) }
 }
 const seq = back ? chain.slice().reverse() : chain;
 for (let i = 0; i < seq.length; i++) {
  const c = seq[i];
  if (i > 0) { const a = seq[i - 1], b = c; const L = D.LEGS[a + '>' + b] || D.LEGS[b + '>' + a]; if (L) { km += L[0]; t += L[0] / L[1] * 36e5 } }
  const isEnd = i === seq.length - 1; pts.push({ n: D.PTS[c].n, t: new Date(t), km: Math.round(km), end: isEnd ? 1 : 0 });
  if (!isEnd && i > 0) { for (const s of stopsAt(c)) { pts.push({ n: s.n, t: new Date(t), stop: s.min, km: Math.round(km) }); t += s.min * 6e4 } }
  if (!isEnd && v.extra && v.extra.n && v.extra.after === c && +v.extra.m > 0) { pts.push({ n: v.extra.n, t: new Date(t), stop: +v.extra.m, km: Math.round(km) }); t += +v.extra.m * 6e4 }
 }
 return { pts, start, end: new Date(t), km: Math.round(km), maps: mapsUrl(v, back) };
}
function mapsUrl(v, back) {
 v = { ...TRIP_DEF, ...v }; const R = D.ROUTES[v.route] || D.ROUTES.garuva; const home = D.HOUSE.g;
 const ori = v.ori === 'OUT' ? (v.outN || '') : D.PTS[v.ori].q;
 const wps = []; D.STOPS.forEach(s => { if ((v.stops || {})[s.id] > 0 && (!s.route || s.route === v.route) && !['GAR', 'MAT', 'PON'].includes(s.at) && !(v.ori === 'CWB' && s.at !== 'CWB' && s.at !== 'GAR')) wps.push(D.PTS[s.at].q) });
 if (v.extra && v.extra.n) wps.push(v.extra.n); if (v.ori !== 'OUT') R.via.forEach(w => wps.push(w));
 const W = back ? wps.slice().reverse() : wps;
 const p = new URLSearchParams({ api: '1', origin: back ? home : ori, destination: back ? ori : home, travelmode: 'driving' }); if (W.length) p.set('waypoints', W.join('|'));
 return 'https://www.google.com/maps/dir/?' + p.toString();
}
function legsHtml(r) { return `<ol class="legs">${r.pts.map((p, i) => `<li class="${p.stop ? 'stop' : ''} ${p.end ? 'end' : ''}" style="animation-delay:${i * 60}ms"><time>${hm(p.t)}</time><span class="dot"></span><div><b>${esc(p.n)}</b><span>${p.stop ? `parada de ${p.stop} min` : i === 0 ? dmy(p.t) + ', saída' : p.km ? p.km + ' km rodados' : ''}</span></div></li>`).join('')}</ol>` }
let tripForm = null;
function readTrip() {
 const stops = {}; $$('#tStops label').forEach(l => { const id = l.dataset.id; const on = l.querySelector('input[type=checkbox]').checked; stops[id] = on ? Math.max(5, +l.querySelector('input[type=number]').value || 0) : 0 });
 const xn = $('#xsN').value.trim();
 return { ori: $('#tOri').value, outN: $('#tOutN').value.trim().slice(0, 60), outH: +$('#tOutH').value || 7, date: $('#tDate').value || '2026-12-18', time: $('#tTime').value || '05:30', route: $('#tRoute .on') ? $('#tRoute .on').dataset.r : 'garuva', stops, extra: xn ? { n: xn.slice(0, 50), m: +$('#xsM').value || 30, after: $('#xsA').value } : null, vdate: $('#vDate').value || '2026-12-23', vtime: $('#vTime').value || '12:00' };
}
function fillTrip() {
 const f = myFam(); const v = { ...TRIP_DEF, ...(S.viagem[f] || {}) }; tripForm = v;
 $('#tripFam').textContent = f ? 'Viagem da família ' + famName(f).replace(/^Família\s+/i, '') : 'Escolha quem é você para salvar';
 $('#tOri').innerHTML = Object.entries(D.ORIGINS).map(([k, n]) => `<option value="${k}" ${v.ori === k ? 'selected' : ''}>${n}</option>`).join('');
 $('#tOutN').value = v.outN || ''; $('#tOutH').value = v.outH || 7; $('#tOutBox').hidden = v.ori !== 'OUT';
 $('#tDate').value = v.date; $('#tTime').value = v.time; $('#vDate').value = v.vdate; $('#vTime').value = v.vtime;
 $$('#tRoute button').forEach(b => b.classList.toggle('on', b.dataset.r === v.route));
 renderStops(v);
 $('#xsN').value = v.extra ? v.extra.n : ''; $('#xsM').value = v.extra ? v.extra.m : 30;
 $('#xsA').innerHTML = ['MGA', 'MAU', 'PG', 'CWB', 'GAR', 'MAT'].map(c => `<option value="${c}" ${v.extra && v.extra.after === c ? 'selected' : ''}>${D.PTS[c].n}</option>`).join('');
 renderTripOut();
}
function renderStops(v) { $('#tStops').innerHTML = D.STOPS.filter(s => !s.route || s.route === v.route).map(s => { const m = (v.stops || {})[s.id]; return `<label data-id="${s.id}"><input type="checkbox" ${m > 0 ? 'checked' : ''}><span>${esc(s.n)}</span><input type="number" min="5" max="240" step="5" value="${m > 0 ? m : s.min}" aria-label="Minutos em ${esc(s.n)}"></label>` }).join('') }
function pedagioDe(v) { const P = D.PEDAGIO; if (v.ori === 'OUT') return 0; const lit = P[v.route] || P.garuva; return Math.round(((v.ori === 'CWB' ? 0 : P.planalto) + (v.ori === 'PVI' ? P.PVI : 0) + lit) * 100) / 100 }
function renderCusto(v, r, b) {
 const c = LS.get('custo', {}), num = (x, d) => { const n = parseFloat(String(x == null ? '' : x).replace(',', '.')); return isFinite(n) && n > 0 ? n : d };
 const kml = num(c.kml, D.COMB.kml), litro = num(c.litro, D.COMB.litro), auto = pedagioDe(v), ped = c.ped === '' || c.ped == null ? auto : Math.max(0, parseFloat(String(c.ped).replace(',', '.')) || 0);
 const km = (r.km || 0) + (b.km || 0), comb = km / kml * litro, pedT = ped * 2;
 const set = (id, val) => { const el = $(id); if (document.activeElement !== el) el.value = val };
 set('#cKml', String(kml).replace('.', ',')); set('#cLitro', litro.toFixed(2).replace('.', ',')); set('#cPed', ped.toFixed(2).replace('.', ','));
 $('#tCusto').innerHTML = km ? `<div class="stat" style="margin:4px 0 10px"><div><span>Combustível</span><b>${brl(comb)}</b></div><div><span>Pedágio</span><b>${brl(pedT)}</b></div><div><span>Ida e volta</span><b>${brl(comb + pedT)}</b></div></div><p class="small muted" style="margin:0 0 10px">${km} km no total, ${String(Math.round(km / kml)).replace('.', ',')} litros. Pedágio de ${brl(ped)} por sentido${c.ped === '' || c.ped == null ? ', estimado para carro sem tag' : ', valor que você informou'}.</p>` : `<p class="small muted" style="margin:4px 0 10px">Para outra cidade o app não sabe a distância. Informe o pedágio do seu trecho e use o Maps para a quilometragem.</p>`;
 $('#cPedAuto').hidden = c.ped === '' || c.ped == null;
}
function renderTripOut() {
 const v = readTrip(); tripForm = v; const r = tripCalc(v, false), b = tripCalc(v, true); const f = myFam();
 const arr = r.end; const early = spDay(arr) === '2026-12-18' && hm(arr) < '15:00';
 $('#tOut').innerHTML = `<div class="stat" style="margin:4px 0 8px"><div><span>Saída</span><b>${hm(r.start)}</b></div><div><span>Chegada</span><b>${hm(r.end)}</b></div><div><span>Estrada</span><b>${r.km ? r.km + ' km' : '—'}</b></div></div>${legsHtml(r)}${early ? `<div class="warn">Vocês chegam às ${hm(arr)}, antes do check-in das 15h. Dá para almoçar com calma no caminho ou ir direto para a areia.</div>` : ''}`;
 $('#vOut').innerHTML = `<div class="stat" style="margin:4px 0 8px"><div><span>Saída</span><b>${dmy(b.start)} ${hm(b.start)}</b></div><div><span>Em casa</span><b>${hm(b.end)}</b></div></div>${legsHtml(b)}`;
 $('#tMaps').href = r.maps; $('#vMaps').href = b.maps;
 renderCusto(v, r, b);
 const st = (S.viagem[f] || {}).status; $('#tStatus').textContent = st ? (st === 'estrada' ? 'Na estrada desde ' : 'Chegaram às ') + hm(new Date(S.viagem[f].statusTs)) : '';
}
$('#v-roteiro').addEventListener('input', e => { if (e.target.closest('.trip')) { $('#tOutBox').hidden = $('#tOri').value !== 'OUT'; renderTripOut() } });
$('#custoBox').addEventListener('input', e => { const c = LS.get('custo', {}); LS.set('custo', { kml: $('#cKml').value, litro: $('#cLitro').value, ped: e.target.id === 'cPed' ? $('#cPed').value : (c.ped == null ? '' : c.ped) }) });
$('#cPedAuto').addEventListener('click', () => { const c = LS.get('custo', {}); LS.set('custo', { ...c, ped: '' }); $('#cPed').blur(); renderTripOut() });
$('#tRoute').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#tRoute button').forEach(x => x.classList.toggle('on', x === b)); const v = readTrip(); renderStops(v); renderTripOut() });
$('#tStops').addEventListener('change', renderTripOut);
$('#tSave').addEventListener('click', async () => { const f = myFam(); if (!f) { openWho(); return } const v = readTrip(); const old = S.viagem[f] || {}; await save('viagem', f, { ...v, status: old.status || '', statusTs: old.statusTs || 0, autor: ME, ts: Date.now() }); toast('Viagem salva. O comboio já vê.'); window.som && window.som('motor') });
$('#tCopy').addEventListener('click', () => { const v = readTrip(); const r = tripCalc(v, false); copy(`*${famName(myFam() || 'f1')} a caminho de Coroados*\nSaída ${dmy(r.start)} às ${hm(r.start)}\n` + r.pts.slice(1).map(p => `${hm(p.t)} · ${p.n}${p.stop ? ` (${p.stop} min)` : ''}`).join('\n') + `\nRota: ${r.maps}`) });
$$('[data-st]').forEach(b => b.addEventListener('click', async () => { const f = myFam(); if (!f) { openWho(); return } if (!S.viagem[f]) { await save('viagem', f, { ...readTrip(), autor: ME, ts: Date.now() }) } await patch('viagem', f, { status: b.dataset.st, statusTs: Date.now() }); toast(b.dataset.st === 'estrada' ? 'Boa viagem! O comboio foi avisado.' : 'Chegaram! Abre a cerveja.'); window.som && window.som(b.dataset.st === 'estrada' ? 'motor' : 'brinde') }));
/* caricatura do carro de cada família (arquivos na pasta privada); família sem desenho fica sem imagem */
const carro = (id, cls) => /^f[1-4]$/.test(id) ? `<img class="${cls}" src="${BASE}carro-${id}-v1.jpg" alt="" loading="lazy" onerror="this.remove()">` : '';
/* ---------- ao vivo: link do Waze ou do Maps e a posição de quem deixa o app aberto ----------
   Tudo fica em viagem/vivo: l = link por família, p = última posição por família (sem histórico). */
const GEO = { PVI: [-23.0816, -52.4617], MGA: [-23.421, -51.9331], MAU: [-23.9, -51.228], PG: [-25.0916, -50.1668], CWB: [-25.53, -49.2], GAR: [-26.029, -48.852], MAT: [-25.838, -48.542], PON: [-25.865, -48.574] };
const geoDe = c => c === 'CASA' ? [D.HOUSE.lat, D.HOUSE.lon] : GEO[c];
const VV_VELHO = 20 * 6e4, VV_SOME = 24 * 36e5, VV_MAX = 16 * 36e5;
const vvCfg = () => S.viagem.vivo || {};
const vvPos = f => { const p = (vvCfg().p || {})[f]; return p && p.ts && Date.now() - p.ts < VV_SOME && isFinite(+p.la) && isFinite(+p.lo) ? p : null };
function vvUrl(txt) {
 try { const m = String(txt || '').match(/https?:\/\/[^\s<>"']+/); if (!m) return null; const u = new URL(m[0]); if (u.protocol !== 'https:') return null; const h = u.hostname.toLowerCase().replace(/^www\./, '');
  if (h === 'waze.com' || h.endsWith('.waze.com')) return { u: u.href, t: 'waze' };
  if (h === 'maps.app.goo.gl' || h === 'maps.google.com' || h === 'maps.google.com.br' || ((h === 'google.com' || h === 'google.com.br' || h === 'goo.gl') && /^\/maps/.test(u.pathname))) return { u: u.href, t: 'maps' };
  return null } catch (e) { return null }
}
const vvLink = f => { const l = (vvCfg().l || {})[f]; if (!l || !l.u || Date.now() - (l.ts || 0) > 36 * 36e5) return null; const ok = vvUrl(l.u); return ok ? { ...ok, ts: l.ts, por: l.por || '' } : null };
const vvHa = ts => { const m = Math.round((Date.now() - ts) / 6e4); return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : `há ${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}` };
/* quanto falta: projeta a posição na rota da família e soma os trechos que restam (sem paradas e sem trânsito) */
function vvResta(f, p) {
 const v = { ...TRIP_DEF, ...(S.viagem[f] || {}) }, R = D.ROUTES[v.route] || D.ROUTES.garuva, chain = ['PVI', ...R.chain], here = { lat: +p.la, lon: +p.lo }, reta = km(here, D.HOUSE);
 if (reta < 1.5) return { km: 0, min: 0, perto: '', casa: 1 };
 let perto = ''; chain.forEach(c => { if (c !== 'CASA') { const g = geoDe(c); if (km(here, { lat: g[0], lon: g[1] }) < 25) perto = D.PTS[c].n.replace(/ \(.*\)| · .*/, '') } });
 const cs = Math.cos(here.lat * Math.PI / 180); let best = null;
 for (let i = 0; i < chain.length - 1; i++) { const A = geoDe(chain[i]), B = geoDe(chain[i + 1]), ax = (A[1] - here.lon) * cs, ay = A[0] - here.lat, dx = (B[1] - A[1]) * cs, dy = B[0] - A[0], t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(ax + t * dx, ay + t * dy) * 111.2; if (!best || d < best.d) best = { i, t, d } }
 if (v.ori === 'OUT' || best.d > 45) return { km: reta * 1.3, min: reta * 1.3 / 75 * 60, perto, aprox: 1 };
 let k = 0, m = 0; for (let i = best.i; i < chain.length - 1; i++) { const L = D.LEGS[chain[i] + '>' + chain[i + 1]] || [0, 70], fr = i === best.i ? 1 - best.t : 1; k += L[0] * fr; m += L[0] * fr / L[1] * 60 }
 return { km: Math.max(k, reta), min: m, perto };
}
function vvLinha(f) {
 const v = S.viagem[f] || {}, p = vvPos(f), l = vvLink(f);
 if (v.status === 'chegou') return { t: 'Chegaram às ' + hm(new Date(v.statusTs)), ok: 1 };
 if (p) { const r = vvResta(f, p), velho = Date.now() - p.ts > VV_VELHO, volta = spDay(new Date(p.ts)) >= (v.vdate || TRIP_DEF.vdate), d = Math.round(r.km);
  if (r.casa) return { t: 'Na casa · ' + vvHa(p.ts), ok: 1 };
  if (volta) return { t: `Na volta${r.perto ? ', perto de ' + r.perto : ''} · ${vvHa(p.ts)}`, velho };
  if (velho) return { t: `Última posição ${vvHa(p.ts)}${r.perto ? ', perto de ' + r.perto : ''}, a ${d} km da casa`, velho: 1 };
  return { t: `${r.perto ? 'Perto de ' + r.perto + ' · ' : ''}a ${d} km da casa · chega por volta das ${hm(new Date(p.ts + r.min * 6e4))} · ${vvHa(p.ts)}`, vivo: 1 } }
 if (l) return { t: 'Trajeto compartilhado às ' + hm(new Date(l.ts)) };
 return { t: v.status === 'estrada' ? 'Na estrada desde ' + hm(new Date(v.statusTs)) + ', sem posição no app' : 'Sem sinal ainda', vazio: 1 };
}
let vvW = null, vvWl = null, vvUlt = null, vvC = null, vvErr = '', vvMapa = null, vvMk = {}, vvMexeu = false, vvAuto = false, lfP = null; const vvLimpo = new Set();
const vvOn = () => { const o = LS.get('vivoOn', null), f = myFam(); return o && f && o.f === f && Date.now() - o.t < VV_MAX ? o : null };
function vvManda(c) {
 const f = myFam(); if (!f || !isFinite(c.latitude) || !isFinite(c.longitude)) return; const now = Date.now(), la = +c.latitude.toFixed(4), lo = +c.longitude.toFixed(4);
 vvC = { latitude: c.latitude, longitude: c.longitude, accuracy: c.accuracy };
 /* manda ao andar 500 m, a cada 45 s em movimento e a cada 3 min parado */
 if (vvUlt) { const dt = now - vvUlt.ts, d = km({ lat: la, lon: lo }, { lat: vvUlt.la, lon: vvUlt.lo }); if (dt < 10000 || c.accuracy > 3000) return; if (!(d >= .5 || (dt >= 45000 && d >= .1) || dt >= 180000)) return }
 vvUlt = { la, lo, ts: now }; patch('viagem', 'vivo', { p: { [f]: { la, lo, ts: now, por: ME } } });
}
async function vvTela() { try { if (navigator.wakeLock && document.visibilityState === 'visible' && !vvWl) { vvWl = await navigator.wakeLock.request('screen'); vvWl.addEventListener('release', () => { vvWl = null; renderVivo() }) } } catch (e) { vvWl = null } renderVivo() }
function vvLiga(quieto) {
 const f = myFam(); if (!f) { if (!quieto) openWho(); return } if (!navigator.geolocation) { if (!quieto) toast('Este navegador não deixa ler a localização'); return } if (vvW != null) return;
 if (!vvOn()) LS.set('vivoOn', { f, t: Date.now() }); vvErr = '';
 vvW = navigator.geolocation.watchPosition(p => { vvErr = ''; vvManda(p.coords) }, e => { vvErr = e.code === 1 ? 'negado' : 'sinal'; if (e.code === 1) vvDesliga(false); else renderVivo() }, { enableHighAccuracy: true, maximumAge: 15000, timeout: 60000 });
 vvTela();
}
function vvDesliga(limpa) {
 if (vvW != null) { try { navigator.geolocation.clearWatch(vvW) } catch (e) {} vvW = null } if (vvWl) { try { vvWl.release() } catch (e) {} vvWl = null }
 const f = (LS.get('vivoOn', null) || {}).f || myFam(), mandei = !!vvUlt; LS.set('vivoOn', null); vvUlt = null; vvC = null;
 if (limpa && f && (mandei || (vvCfg().p || {})[f])) patch('viagem', 'vivo', { p: { [f]: '' } }); renderVivo();
}
const lfLoad = () => lfP || (lfP = new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'lf/leaflet.css'; document.head.appendChild(l); const sc = document.createElement('script'); sc.src = 'lf/leaflet.js'; sc.onload = () => ok(); sc.onerror = () => { lfP = null; no(new Error('mapa')) }; document.head.appendChild(sc) }));
function vvEnquadra() { if (!vvMapa) return; const pts = Object.values(vvMk).map(m => m.getLatLng()).concat([window.L.latLng(D.HOUSE.lat, D.HOUSE.lon)]); vvAuto = true; vvMapa.fitBounds(window.L.latLngBounds(pts), { paddingTopLeft: [60, 44], paddingBottomRight: [60, 56], maxZoom: 12, animate: false }); setTimeout(() => { vvAuto = false }, 300) }
async function vvDesenha(L0) {
 const box = $('#vivoMapa'); if (!L0.length) { box.hidden = true; return } try { await lfLoad() } catch (e) { box.hidden = true; return } box.hidden = false; const L = window.L; if (!$('#vivoMap').getClientRects().length) return;
 if (!vvMapa) { vvMapa = L.map('vivoMap', { scrollWheelZoom: false, zoomSnap: .5 }); vvMapa.attributionControl.setPrefix(false); L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(vvMapa); L.marker([D.HOUSE.lat, D.HOUSE.lon], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'vvmk casa', html: '<b>Casa</b>', iconSize: [0, 0] }) }).addTo(vvMapa); vvMapa.on('dragstart zoomstart', () => { if (!vvAuto) vvMexeu = true }); vvMapa.setView([D.HOUSE.lat, D.HOUSE.lon], 8) }
 vvMapa.invalidateSize(false); let mudou = false;
 Object.keys(vvMk).forEach(f => { if (!L0.find(x => x.f === f)) { vvMk[f].remove(); delete vvMk[f]; mudou = true } });
 L0.forEach(x => { const ll = [+x.p.la, +x.p.lo], html = `<img src="${BASE}carro-${x.f}-v1.jpg" alt=""><b>${esc(x.nome)}</b>`, cls = 'vvmk' + (x.velho ? ' velho' : ''); if (vvMk[x.f]) { vvMk[x.f].setLatLng(ll); if (vvMk[x.f]._cls !== cls) { vvMk[x.f].setIcon(L.divIcon({ className: cls, html, iconSize: [0, 0] })); vvMk[x.f]._cls = cls } } else { vvMk[x.f] = L.marker(ll, { keyboard: false, icon: L.divIcon({ className: cls, html, iconSize: [0, 0] }) }).addTo(vvMapa); vvMk[x.f]._cls = cls; mudou = true } });
 if (!vvMexeu || mudou) vvEnquadra();
}
function vvPill() { let p = $('#vvPill'); if (vvW == null) { if (p) p.remove(); return } if (!p) { p = document.createElement('button'); p.id = 'vvPill'; p.type = 'button'; p.className = 'vvpill'; p.innerHTML = '<i></i>Ao vivo'; p.setAttribute('aria-label', 'Compartilhando a localização. Abrir o Comboio'); p.addEventListener('click', () => go('roteiro', 'comboio')); document.body.appendChild(p) } }
function renderVivo() {
 vvPill(); const el = $('#vivoRows'); if (!el) return; const fs = turma().familias, eu = myFam(), raw = vvCfg().p || {};
 /* posição com mais de 24 horas sai do banco na primeira vez que alguém abre o app */
 Object.entries(raw).forEach(([f, p]) => { if (p && p.ts && Date.now() - p.ts > VV_SOME && !vvLimpo.has(f)) { vvLimpo.add(f); patch('viagem', 'vivo', { p: { [f]: '' } }) } });
 el.innerHTML = fs.map(f => { const x = vvLinha(f.id), l = vvLink(f.id); return `<div class="vvr${x.velho ? ' velho' : ''}${x.vazio ? ' vazio' : ''}">${carro(f.id, 'vvcar')}<div><b>${esc(f.nome.replace(/^Família\s+/i, ''))}${x.vivo ? '<i class="vvdot" aria-hidden="true"></i>' : ''}</b><span>${esc(x.t)}</span></div>${l ? `<a class="btn ghost sm" href="${esc(l.u)}" target="_blank" rel="noopener noreferrer">${l.t === 'waze' ? 'Ver no Waze' : 'Ver no Maps'}</a>` : ''}</div>` }).join('');
 const on = vvW != null, meuL = eu ? vvLink(eu) : null;
 $('#vivoAcoes').innerHTML = eu ? `${on ? `<button type="button" class="btn coral" data-vv="parar">Parar de compartilhar</button>` : `<button type="button" class="btn" data-vv="ligar">${ic('pin')}Compartilhar minha localização</button>`}<button type="button" class="btn ghost" data-vv="link">${meuL ? 'Trocar o link do Waze' : 'Colar link do Waze'}</button><a class="btn ghost" href="https://waze.com/ul?ll=${D.HOUSE.lat.toFixed(5)}%2C${D.HOUSE.lon.toFixed(5)}&navigate=yes" target="_blank" rel="noopener noreferrer">Abrir no Waze até a casa</a>` : `<button type="button" class="btn ghost" data-vv="quem">Escolha quem é você para compartilhar</button>`;
 $('#vivoNota').textContent = vvErr === 'negado' ? 'A localização está bloqueada para este app. Libere nas permissões do navegador e toque de novo em Compartilhar.' : on ? `Compartilhando${vvUlt ? ', último envio às ' + hm(new Date(vvUlt.ts)) : ': procurando o GPS'}. ${vvErr === 'sinal' ? 'Sem sinal de GPS agora. ' : ''}Deixe esta tela aberta: se trocar de app ou a tela apagar, a posição para de atualizar. ${vvWl ? 'A tela fica acesa sozinha enquanto estiver aqui.' : 'Este celular pode apagar a tela: aumente o tempo de bloqueio nos ajustes durante a viagem.'}` : 'A posição só aparece para quem tem o link da turma, guarda só o último ponto e some 24 horas depois.';
 vvDesenha(fs.map(f => ({ f: f.id, nome: f.nome.replace(/^Família\s+/i, ''), p: vvPos(f.id), velho: vvPos(f.id) && Date.now() - vvPos(f.id).ts > VV_VELHO })).filter(x => x.p && (S.viagem[x.f] || {}).status !== 'chegou'));
}
function vvFolhaLigar() {
 openSheet(`<p class="k">${ic('pin')}Ao vivo</p><h3>Compartilhar a localização deste celular</h3><ul class="ul" style="margin-top:8px"><li>O carro da sua família aparece no mapa do Comboio, para quem tem o link da turma.</li><li>Funciona com este app aberto na tela. Para navegar, use o Waze em outro celular do carro.</li><li>Fica só a última posição, sem histórico, e ela some 24 horas depois.</li><li>Desliga em Parar, quando a família marcar Chegamos ou depois de 16 horas.</li></ul><div class="fpgb" style="margin-top:14px"><button type="button" class="btn" id="vvOk">Começar a compartilhar</button><button type="button" class="btn ghost" id="vvNo">Agora não</button></div>`, el => { el.querySelector('#vvNo').addEventListener('click', closeSheet); el.querySelector('#vvOk').addEventListener('click', () => { closeSheet(); vvLiga(false); toast('Localização ligada. Deixe o app aberto.') }) });
}
function vvFolhaLink() {
 const f = myFam(), cur = vvLink(f);
 openSheet(`<p class="k">${ic('route')}Ao vivo</p><h3>Link do trajeto</h3><ol class="ul" style="padding-left:20px;margin:8px 0 10px"><li>No Waze, com a rota iniciada, toque no horário de chegada, na parte de baixo.</li><li>Toque em compartilhar o trajeto e copie o link.</li><li>Cole aqui. Todos da turma abrem e veem o carro e a previsão do Waze.</li></ol><p class="muted small" style="margin:0 0 10px">Também vale o link de Compartilhar local do Google Maps.</p><form id="vlF" class="erf"><label>Link<input class="inp" id="vlIn" inputmode="url" autocomplete="off" maxlength="600" placeholder="Cole o link aqui" value="${cur ? esc(cur.u) : ''}"></label><p class="small" id="vlMsg" style="margin:0;color:var(--coral);font-weight:700" hidden></p><div class="fpgb"><button class="btn">Salvar</button>${cur ? '<button type="button" class="btn ghost" id="vlDel">Tirar o link</button>' : ''}</div></form>`, el => {
  el.querySelector('#vlF').addEventListener('submit', ev => { ev.preventDefault(); const ok = vvUrl(el.querySelector('#vlIn').value); if (!ok) { const m = el.querySelector('#vlMsg'); m.hidden = false; m.textContent = 'Não reconheci. Cole o link que o Waze ou o Google Maps gerou.'; return } closeSheet(); patch('viagem', 'vivo', { l: { [f]: { u: ok.u.slice(0, 600), por: ME, ts: Date.now() } } }); toast('Link salvo: a turma já pode acompanhar') });
  const dl = el.querySelector('#vlDel'); if (dl) dl.addEventListener('click', () => { closeSheet(); patch('viagem', 'vivo', { l: { [f]: '' } }); toast('Link tirado') });
 });
}
$('#vivoAcoes').addEventListener('click', e => { const b = e.target.closest('[data-vv]'); if (!b) return; const a = b.dataset.vv; if (a === 'quem') openWho(); else if (a === 'ligar') vvFolhaLigar(); else if (a === 'parar') { vvDesliga(true); toast('Localização desligada') } else if (a === 'link') vvFolhaLink() });
$('#vivoFit').addEventListener('click', () => { vvMexeu = false; vvEnquadra() });
$('#rtTabs').addEventListener('click', () => setTimeout(renderVivo, 80));
addEventListener('hashchange', () => { if (location.hash.slice(1).split('/')[0] === 'roteiro') setTimeout(renderVivo, 120) });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && vvW != null) vvTela() });
setInterval(() => { if (vvW != null && vvC) vvManda(vvC) }, 15000);
setInterval(() => { if (vvW != null && (!vvOn() || (S.viagem[myFam()] || {}).status === 'chegou')) { vvDesliga(true); toast('Localização desligada') } }, 30000);
const cvOpen = new Set();
function renderConvoy() {
 const fs = turma().familias; const now = Date.now(); const rows = fs.map(f => ({ f, v: S.viagem[f.id] })).map(x => ({ ...x, r: x.v ? tripCalc(x.v, false) : null }));
 $('#convoy').innerHTML = rows.map(({ f, v, r }) => { if (!r) return `<div class="card cv">${carro(f.id, 'cvcar')}<div class="k">${ic('car')}${esc(f.nome)}</div><p class="muted" style="margin:6px 0 0">Ainda não montou a viagem.</p></div>`;
  const lp = vvPos(f.id), lv = lp && now - lp.ts < VV_VELHO && r.km ? vvResta(f.id, lp) : null; const pct = Math.max(0, Math.min(1, lv ? 1 - lv.km / r.km : (now - r.start) / (r.end - r.start))); const st = v.status === 'chegou' ? '<span class="pill ok">Chegou</span>' : v.status === 'estrada' ? '<span class="pill">Na estrada</span>' : now < r.start ? '<span class="pill">Ainda em casa</span>' : '';
  return `<div class="card cv">${carro(f.id, 'cvcar')}<div class="k" style="justify-content:space-between">${esc(f.nome)} ${st}</div><div class="stat"><div><span>Sai de ${esc(v.ori === 'OUT' ? v.outN || 'outra cidade' : D.ORIGINS[v.ori])}</span><b>${hm(r.start)}</b></div><div><span>Chega</span><b>${hm(r.end)}</b></div></div><div class="bar"><i style="width:${(v.status === 'chegou' ? 1 : pct) * 100}%"></i><svg class="ic car-ic" style="left:${(v.status === 'chegou' ? 1 : pct) * 100}%"><use href="#i-car"/></svg></div><span class="small muted">${esc(D.ROUTES[v.route] ? D.ROUTES[v.route].n : '')}${r.pts.filter(p => p.stop).length ? ' · paradas: ' + r.pts.filter(p => p.stop).map(p => p.n.split(':')[0]).join(', ') : ''}</span>${(() => { const bk = tripCalc(v, true); return `<details class="cvd" data-f="${f.id}"${cvOpen.has(f.id) ? ' open' : ''}><summary>Ver a viagem completa</summary><p class="casag">Ida, ${dmy(r.start)}${r.km ? ' · ' + r.km + ' km' : ''}</p>${legsHtml(r)}<p class="casag">Volta, ${dmy(bk.start)}</p>${legsHtml(bk)}<div class="row" style="margin-top:10px"><a class="btn ghost sm" href="${esc(r.maps)}" target="_blank" rel="noopener">${ic('map')}Rota da ida no Maps</a></div></details>` })()}</div>` }).join('');
 const ev = []; rows.forEach(({ f, r }) => { if (r) r.pts.forEach((p, i) => { if (i === 0) ev.push({ t: p.t, f, x: 'saem de ' + p.n }); else if (p.stop) ev.push({ t: p.t, f, x: `param em ${p.n.split(':')[0]} (${p.stop} min)` }); else if (p.end) ev.push({ t: p.t, f, x: 'chegam em Coroados', fim: 1 }) }) });
 ev.sort((a, b) => a.t - b.t); let dia = '';
 $('#convoyTl').innerHTML = ev.length ? `<div class="card" style="margin-top:14px"><div class="k">${ic('route')}Todos na estrada</div><h3>A ida de todo mundo, na ordem</h3><ul class="tl cvtl">${ev.map(e => { const d = dmy(e.t), cab = d !== dia ? `<li class="cvdia">${d}</li>` : ''; dia = d; return `${cab}<li class="${e.fim ? 'fim' : ''}"><time>${hm(e.t)}</time><div>${carro(e.f.id, 'cvmini')}<span><b>${esc(e.f.nome.replace(/^Família\s+/i, ''))}</b> ${esc(e.x)}</span></div></li>` }).join('')}</ul>${rows.some(x => !x.r) ? `<p class="small muted" style="margin:10px 0 0">Falta montar a viagem: ${esc(rows.filter(x => !x.r).map(x => x.f.nome.replace(/^Família\s+/i, '')).join('; '))}.</p>` : ''}</div>` : '';
 const ok = rows.filter(x => x.r); const notes = [];
 if (ok.length) { const first = ok.slice().sort((a, b) => a.r.end - b.r.end)[0]; notes.push(`<b>${esc(first.f.nome)}</b> chega primeiro, às ${hm(first.r.end)}${hm(first.r.end) < '15:00' && spDay(first.r.end) === '2026-12-18' ? ', antes do check-in: pegue a chave pelo app do Airbnb e faça a compra grande do mercado' : ''}.`) }
 for (let i = 0; i < ok.length; i++) for (let j = i + 1; j < ok.length; j++) { for (const p of ok[i].r.pts) { const q = ok[j].r.pts.find(x => x.n === p.n && !p.end && Math.abs(x.t - p.t) < 45 * 6e4); if (q && !/Casa|Paranavaí|Maringá/.test(p.n)) { notes.push(`Encontro possível em <b>${esc(p.n.split(':')[0])}</b> por volta das ${hm(p.t)}: ${esc(ok[i].f.nome)} e ${esc(ok[j].f.nome)}.`); break } } }
 $('#convoyNotes').innerHTML = notes.length ? `<div class="card" style="margin-top:14px"><div class="k">${ic('flag')}Leitura do comboio</div>${notes.map(n => `<p style="margin:6px 0">${n}</p>`).join('')}</div>` : '';
 renderVivo();
}
$('#convoy').addEventListener('toggle', e => { const d = e.target.closest && e.target.closest('details.cvd'); if (d) d.open ? cvOpen.add(d.dataset.f) : cvOpen.delete(d.dataset.f) }, true);
on('viagem', () => { renderConvoy(); renderAgora(); if (curView !== 'roteiro') fillTrip(); else renderTripOut() });

/* ---------- programação ---------- */
let selDay = Math.max(0, D.DAYS.findIndex(x => x.d === spDay()));
const ICON = { car: 'car', fork: 'fork', home: 'home', cart: 'cart', sun: 'sun', wave: 'wave', kid: 'kid', flame: 'flame', star: 'star', boat: 'boat' };
function renderDays() {
 const today = spDay(); $('#days').innerHTML = D.DAYS.map((x, i) => `<button role="tab" aria-selected="${i === selDay}" class="${i === selDay ? 'on' : ''} ${x.d === today ? 'today' : ''}" data-i="${i}"><span>${x.w}</span><b>${x.n}</b><span>dez</span></button>`).join('');
 const Dy = D.DAYS[selDay], st = sunTimes(Dy.d); const items = [...Dy.i].sort((a, b) => (a[4] && !b[4]) ? 1 : (!a[4] && b[4]) ? -1 : a[0].localeCompare(b[0]));
 $('#dayPanel').innerHTML = `<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-end;flex-wrap:wrap;margin:16px 0 10px"><div><h3 style="font-size:22px">${esc(Dy.t)}</h3><span class="muted">${esc(Dy.s)}</span></div><span class="pill">${ic('sun', 'width:15px;height:15px')}${hm(st.rise)} · ${hm(st.set)}</span></div><ol class="steps">${items.map((x, k) => `<li class="${x[4] ? 'opt' : ''}" style="animation-delay:${k * 60}ms"><time>${x[0] === '--:--' ? 'cedo' : x[0]}</time><span class="dot"></span><div class="st"><h4>${ic(ICON[x[1]] || 'star')}${esc(x[2])}${x[4] ? ' <span class="tag">opcional</span>' : ''}</h4><p>${esc(x[3])}</p></div></li>`).join('')}</ol>${Dy.d === '2026-12-18' || Dy.d === '2026-12-23' ? `<button type="button" class="card esl" data-go="roteiro" data-sub="estrada"><i aria-hidden="true">🚗</i><div><b>Diversão na estrada</b><span>Bingo do comboio, brincadeiras por idade e a playlist da turma.</span></div>${ic('chev')}</button>` : ''}`;
}
$('#days').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; selDay = +b.dataset.i; renderDays() });

/* ---------- explorar ---------- */
const DOW = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
function spNow() { const p = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()); const g = t => p.find(x => x.type === t).value; return { dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday')), min: (+g('hour') % 24) * 60 + +g('minute') } }
const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0) };
function dayRanges(p, dow) { if (!p.h) return null; if (p.h === '24h') return [[0, 1440]]; const part = p.h.split('|')[dow]; if (part === undefined || part === '') return null; if (part === '-') return []; return part.split(',').map(r => r.split('-').map(toMin)) }
function isOpen(p) { const n = spNow(); const r = dayRanges(p, n.dow); if (r === null) return null; return r.some(([a, b]) => n.min >= a && n.min < (b === 0 ? 1440 : b)) }
const fmtR = r => r === null ? 'horário não informado' : !r.length ? 'fechado' : r.map(([a, b]) => `${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')} às ${b >= 1440 ? '00:00' : String(Math.floor(b / 60)).padStart(2, '0') + ':' + String(b % 60).padStart(2, '0')}`).join(' e ');
function km(a, b) { const R = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)) }
const routeUrl = p => p.g ? `https://www.google.com/maps/dir/?api=1&destination=${p.g}` : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.q || p.n + ', Guaratuba, PR')}`;
const googleUrl = p => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.q || p.n + ' Guaratuba PR')}`;
let xCat = 'todos', xF = new Set(), xView = 'lista';
const queroOf = pid => list('quero').filter(q => q.p === pid && q.on !== false);
const avalOf = pid => list('aval').filter(a => a.p === pid && a.nota > 0);
function starHtml(n) { return `<span class="stars">${[1, 2, 3, 4, 5].map(i => `<svg viewBox="0 0 24 24" class="${i <= Math.round(n) ? '' : 'o'}"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>`).join('')}</span>` }
function placeCard(p) {
 const d = km(D.HOUSE, p); const o = isOpen(p); const n = spNow(); const qs = queroOf(p.id); const avs = avalOf(p.id); const mine = ME && qs.find(q => q.who === ME); const avg = avs.length ? avs.reduce((s, a) => s + a.nota, 0) / avs.length : 0; const last = avs.filter(a => a.txt).sort((a, b) => b.ts - a.ts)[0];
 const ranges = DOW.map((w, i) => `<tr><td>${w}</td><td class="n" style="font-weight:600">${fmtR(dayRanges(p, i))}</td></tr>`).join('');
 return `<article class="card place"><div class="ptop"><div><div class="k" style="color:${D.CATS[p.c][1]};margin:0">${esc(D.CATS[p.c][0])} · ${esc(p.area || '')}${p.far ? '' : ` · ${d.toFixed(1).replace('.', ',')} km`}${p.p ? ` · ${'$'.repeat(+p.p || 1)}` : ''}</div><h3>${esc(p.n)}</h3></div>${o === true ? '<span class="pill ok">Aberto agora</span>' : o === false ? '<span class="pill no">Fechado agora</span>' : ''}</div>
 <div class="bd"><p>${esc(p.d)}</p>${p.h ? `<details class="small" style="margin-top:8px"><summary style="cursor:pointer;font-weight:700">${ic('clock', 'width:15px;height:15px;vertical-align:-3px')} Hoje: ${fmtR(dayRanges(p, n.dow))}</summary><table class="small">${ranges}</table></details>` : ''}${p.tip ? `<div class="tip"><b>Dica:</b> ${esc(p.tip)}</div>` : ''}${p.cur ? `<div class="cur"><b>Curiosidade:</b> ${esc(p.cur)}</div>` : ''}
 ${avs.length ? `<div style="margin-top:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${starHtml(avg)}<span class="small muted">${avg.toFixed(1).replace('.', ',')} da turma · ${avs.length} ${avs.length > 1 ? 'notas' : 'nota'}</span></div>${last ? `<div class="rvw">“${esc(last.txt)}”<br><span class="small muted">${esc(last.who)}</span></div>` : ''}` : ''}
 ${qs.length ? `<div style="margin-top:10px;display:flex;gap:8px;align-items:center"><span class="likes">${qs.slice(0, 6).map(q => av(q.who)).join('')}</span><span class="small muted">${qs.length} ${qs.length > 1 ? 'querem ir' : 'quer ir'}</span></div>` : ''}</div>
 <div class="ft"><a class="btn" href="${routeUrl(p)}" target="_blank" rel="noopener">Rota</a><button class="btn ghost" data-q="${p.id}" aria-pressed="${!!mine}" style="${mine ? 'color:var(--coral);border-color:var(--coral)' : ''}">${ic('heart')}${mine ? 'Quero!' : 'Quero ir'}</button><button class="btn ghost" data-a="${p.id}">${ic('star')}Avaliar</button><a class="btn ghost" href="${googleUrl(p)}" target="_blank" rel="noopener">Google</a></div></article>`;
}
const KIDS_TAGS = ['espaço kids', 'parquinho', 'boliche', 'parque aquático'];
function xFiltered() {
 const q = $('#xq').value.trim().toLowerCase(); const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); const nq = norm(q);
 return D.PLACES.filter(p => p.c !== 'casa').filter(p => xCat === 'todos' || p.c === xCat || (xCat === 'kids' && (p.tags || []).includes('crianças')))
  .filter(p => !nq || norm(p.n + ' ' + p.d + ' ' + (p.area || '') + ' ' + D.CATS[p.c][0] + ' ' + (p.tags || []).join(' ')).includes(nq))
  .filter(p => !xF.has('aberto') || isOpen(p) === true).filter(p => !xF.has('quero') || queroOf(p.id).length).filter(p => !xF.has('perto') || km(D.HOUSE, p) <= 3).filter(p => !xF.has('kids') || (p.tags || []).some(t => KIDS_TAGS.includes(t))).filter(p => !xF.has('chuva') || (p.tags || []).includes('chuva'))
  .map(p => ({ p, d: p.far ? 999 : km(D.HOUSE, p), s: queroOf(p.id).length * 2 + avalOf(p.id).length })).sort((a, b) => xF.has('quero') ? b.s - a.s : a.d - b.d).map(x => x.p);
}
function renderX() {
 $('#xcats').innerHTML = `<button class="chip ${xCat === 'todos' ? 'on' : ''}" data-c="todos">Tudo</button>` + Object.entries(D.CATS).filter(([k]) => k !== 'casa').map(([k, v]) => `<button class="chip ${xCat === k ? 'on' : ''}" data-c="${k}"><i style="background:${v[1]}"></i>${v[0]}</button>`).join('');
 $$('.xtools [data-f]').forEach(b => b.classList.toggle('on', xF.has(b.dataset.f))); $$('#xview button').forEach(b => b.classList.toggle('on', b.dataset.v === xView));
 const L = xFiltered(); $('#xlist').hidden = xView !== 'lista'; $('#xmap').hidden = xView !== 'mapa';
 if (xView === 'lista') $('#xlist').innerHTML = L.length ? L.map(placeCard).join('') : '<div class="empty">Nada com esse filtro. Tente outro.</div>'; else applyMapFilter(L);
}
$('#xcats').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; xCat = b.dataset.c; renderX() });
$('.xtools').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { xF.has(b.dataset.f) ? xF.delete(b.dataset.f) : xF.add(b.dataset.f); renderX(); return } const v = e.target.closest('#xview button'); if (v) { xView = v.dataset.v; if (xView === 'mapa' && !mapDrawn) { drawMap(); mapDrawn = true } renderX() } });
$('#xq').addEventListener('input', () => renderX());
document.addEventListener('click', async e => {
 const q = e.target.closest('[data-q]'); if (q) { if (!ME) { openWho(); return } const id = q.dataset.q + '__' + slug(ME); if (S.quero[id] && S.quero[id].on !== false) await remove('quero', id); else await save('quero', id, { p: q.dataset.q, who: ME, on: true, ts: Date.now() }); return }
 const a = e.target.closest('[data-a]'); if (a) { if (!ME) { openWho(); return } openRate(a.dataset.a) }
});
function openRate(pid) {
 const p = D.PLACES.find(x => x.id === pid); const id = pid + '__' + slug(ME); const cur = S.aval[id] || {}; let nota = cur.nota || 0;
 openSheet(`<h3>${esc(p.n)}</h3><p class="muted" style="margin:0 0 10px">Sua nota e um comentário curto para a turma.</p><div class="pick" id="rStars">${[1, 2, 3, 4, 5].map(i => `<button aria-pressed="${i <= nota}" data-n="${i}" aria-label="${i} estrelas">${i}★</button>`).join('')}</div><label class="lb" for="rTxt">Comentário</label><textarea class="inp" id="rTxt" maxlength="200" placeholder="Ex.: pastel enorme, peça o pequeno">${esc(cur.txt || '')}</textarea><div class="row"><button class="btn coral" id="rOk">Salvar avaliação</button>${cur.nota ? '<button class="btn ghost" id="rDel">Apagar minha nota</button>' : ''}</div>`, el => {
  el.querySelector('#rStars').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; nota = +b.dataset.n; el.querySelectorAll('#rStars button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.n <= nota)) });
  el.querySelector('#rOk').addEventListener('click', async () => { if (!nota) { toast('Escolha de 1 a 5 estrelas'); return } await save('aval', id, { p: pid, who: ME, nota, txt: el.querySelector('#rTxt').value.trim().slice(0, 200), ts: Date.now() }); closeSheet(); toast('Avaliação salva') });
  const dl = el.querySelector('#rDel'); dl && dl.addEventListener('click', async () => { await remove('aval', id); closeSheet() });
 });
}
on('quero', () => { if (curView === 'explorar') renderX() }); on('aval', () => { if (curView === 'explorar') renderX() });
$('#roleta').addEventListener('click', () => {
 const b = $('#roleta'); b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin'); window.som && window.som('catraca');
 const pool = D.PLACES.filter(p => ['rest', 'pizza', 'lanche', 'sorvete', 'kids'].includes(p.c) && isOpen(p) === true && km(D.HOUSE, p) < 12);
 setTimeout(() => { if (!pool.length) { $('#roletaTxt').textContent = 'Nada aberto agora por perto. Churrasco em casa, então!'; return } const p = pool[Math.floor(Math.random() * pool.length)]; $('#roletaTxt').textContent = `Deu ${p.n}!`; openSheet(`<p class="k">${ic('dice')}A roleta escolheu</p>` + placeCard(p)) }, 800);
});
/* mapa */
let mapDrawn = false;
const BB = { n: -25.825, s: -26.03, w: -48.66, e: -48.53 }, MW = 360, MH = 620;
const P = (lat, lon) => [((lon - BB.w) / (BB.e - BB.w)) * MW, ((lat - BB.n) / (BB.s - BB.n)) * MH];
const path = pts => pts.map((p, i) => { const [x, y] = P(p[0], p[1]); return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1) }).join(' ') + 'Z';
function drawMap() {
 const south = [[-25.873, -48.66], [-25.868, -48.64], [-25.866, -48.615], [-25.871, -48.592], [-25.8705, -48.579], [-25.875, -48.5725], [-25.881, -48.5675], [-25.8865, -48.5625], [-25.892, -48.5615], [-25.905, -48.5685], [-25.92, -48.5765], [-25.936, -48.5835], [-25.953, -48.5885], [-25.97, -48.5935], [-25.99, -48.598], [-26.0, -48.6], [-26.003, -48.6005], [-26.03, -48.605], [-26.03, -48.66]];
 const north = [[-25.825, -48.66], [-25.825, -48.53], [-25.848, -48.533], [-25.853, -48.541], [-25.857, -48.553], [-25.861, -48.566], [-25.86, -48.585], [-25.856, -48.61], [-25.859, -48.64], [-25.86, -48.66]];
 const [rx1, ry1] = P(-26.0015, -48.6005), [rx2, ry2] = P(-26.004, -48.625), [rx3, ry3] = P(-26.0, -48.66), [b1x, b1y] = P(-25.8712, -48.5775), [b2x, b2y] = P(-25.8605, -48.5705);
 const lab = (t, lat, lon) => { const [x, y] = P(lat, lon); return `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" style="font:700 12px Plus Jakarta Sans,sans-serif;fill:light-dark(#5c6c66,#a9c5c3)">${t}</text>` };
 const pins = [...D.PLACES].filter(p => !p.far).sort((a, b) => (a.c === 'casa') - (b.c === 'casa')).map(p => { const [x, y] = P(p.lat, p.lon); const col = D.CATS[p.c][1]; if (p.c === 'casa') return `<g class="pin casa" data-id="${p.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" tabindex="0" role="button" aria-label="${esc(p.n)}"><circle class="pulse" r="10" fill="${col}" opacity=".6"/><circle class="c" r="12" fill="${col}"/><path d="M-6 1 0-5 6 1M-4 0v5h8V0" fill="none" stroke="#fff" stroke-width="2"/></g>`; return `<g class="pin" data-id="${p.id}" data-c="${p.c}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" tabindex="0" role="button" aria-label="${esc(p.n)}"><circle r="16" fill="transparent"/><circle class="c" r="7" fill="${col}"/></g>` }).join('');
 $('#map').innerHTML = `<defs><pattern id="mwv" width="24" height="12" patternUnits="userSpaceOnUse"><path d="M0 8q6-4 12 0t12 0" fill="none" stroke="#fff" stroke-width=".8" opacity=".14"/></pattern></defs><rect width="${MW}" height="${MH}" fill="url(#mwv)"/><path d="${path(south)}" stroke-width="2" style="fill:light-dark(#efe5d2,#173640);stroke:light-dark(#fff7e8,#2a5260)"/><path d="${path(north)}" stroke-width="2" style="fill:light-dark(#e6dbc5,#142f38);stroke:light-dark(#fff7e8,#2a5260)"/><path d="M${rx1} ${ry1} Q${rx2} ${ry2 + 14} ${rx3} ${ry3}" fill="none" stroke-width="7" stroke-linecap="round" style="stroke:light-dark(#7ccfc4,#2b8f98)"/><line x1="${b1x}" y1="${b1y}" x2="${b2x}" y2="${b2y}" stroke-width="4" stroke-linecap="round" style="stroke:light-dark(#5b6770,#cfd8dc)"/><line x1="${b1x}" y1="${b1y}" x2="${b2x}" y2="${b2y}" stroke-width="1.4" stroke-dasharray="3 3" style="stroke:var(--sun)"/>${lab('Caiobá · Matinhos', -25.84, -48.575)}${lab('Cabaraquara', -25.836, -48.655)}${lab('Baía de Guaratuba', -25.8645, -48.655)}${lab('Centro', -25.893, -48.61)}${lab('Eliane', -25.92, -48.62)}${lab('Coroados', -25.965, -48.64)}${lab('Barra do Saí', -26.012, -48.64)}<text transform="translate(${P(-25.925, -48.566).join(' ')}) rotate(72)" style="font:700 15px Plus Jakarta Sans,sans-serif;fill:#cfeee8" opacity=".85">Oceano Atlântico</text>${pins}`;
}
function applyMapFilter(L) { const ids = new Set(L.map(p => p.id)); $$('#map .pin[data-c]').forEach(g => g.classList.toggle('hide', !ids.has(g.dataset.id))) }
$('#map').addEventListener('click', e => { const g = e.target.closest('.pin'); if (!g) return; $$('#map .pin').forEach(x => x.classList.toggle('sel', x === g)); const p = D.PLACES.find(x => x.id === g.dataset.id); $('#sheetMap').innerHTML = p.c === 'casa' ? `<div class="card"><h3>${esc(p.n)}</h3><p>${esc(p.d)}</p></div>` : placeCard(p) });

/* ---------- contas ---------- */
const ECATS = [['mercado', 'Mercado', '#2e9a73', 'cart'], ['churrasco', 'Churrasco', '#e8664d', 'flame'], ['bebidas', 'Bebidas', '#e0a43a', 'beer'], ['restaurante', 'Restaurante', '#1f9e9a', 'fork'], ['padaria', 'Padaria e café', '#b98b5e', 'sun'], ['peixaria', 'Peixaria', '#3f7fd6', 'wave'], ['passeios', 'Passeios', '#c95f86', 'boat'], ['hospedagem', 'Hospedagem', '#6f82d8', 'home'], ['casa', 'Casa e limpeza', '#7aa892', 'shell'], ['farmacia', 'Farmácia', '#d0546d', 'cross'], ['outros', 'Outros', '#8a8f98', 'receipt']];
const catOf = c => ECATS.find(x => x[0] === c) || ECATS.find(x => x[1].toLowerCase() === String(c || '').toLowerCase()) || ECATS[ECATS.length - 1];
const peso = (f, m) => !f ? 0 : m === 'familia' ? 1 : m === 'adulto' ? (+f.a || 0) : (+f.a || 0) + .5 * (+f.c || 0);
function shares(e, fs) {
 const v = +e.valor || 0; const out = {}; const split = e.split || (e.entre && e.entre.length ? 'escolher' : 'todas');
 if (split === 'valores' && e.partes) { for (const [id, x] of Object.entries(e.partes)) out[id] = +x || 0; return out }
 if (split === 'uma' && e.para) { out[e.para] = v; return out }
 const ids = (split === 'escolher' && e.entre && e.entre.length ? e.entre : fs.map(f => f.id)).filter(id => fs.find(f => f.id === id));
 const m = e.regra || turma().modo; const tw = ids.reduce((s, id) => s + peso(fs.find(f => f.id === id), m), 0);
 ids.forEach(id => out[id] = tw > 0 ? v * peso(fs.find(f => f.id === id), m) / tw : 0); return out;
}
function calc() {
 const fs = turma().familias, B = {}; fs.forEach(f => B[f.id] = { pago: 0, deve: 0 }); let total = 0;
 for (const e of list('despesas')) { const v = +e.valor || 0; total += v; if (B[e.pagou]) B[e.pagou].pago += v; const sh = shares(e, fs); for (const [id, x] of Object.entries(sh)) if (B[id]) B[id].deve += x }
 for (const a of list('acertos')) { const v = +a.valor || 0; if (B[a.de]) B[a.de].pago += v; if (B[a.para]) B[a.para].pago -= v }
 return { B, total };
}
function transfers(B, fs) { const L = fs.map(f => ({ id: f.id, v: Math.round((B[f.id].pago - B[f.id].deve) * 100) })).filter(x => x.v !== 0); const cr = L.filter(x => x.v > 0).sort((a, b) => b.v - a.v), de = L.filter(x => x.v < 0).map(x => ({ ...x, v: -x.v })).sort((a, b) => b.v - a.v); const out = []; let i = 0, j = 0; while (i < de.length && j < cr.length) { const m = Math.min(de[i].v, cr[j].v); if (m > 0) out.push([de[i].id, cr[j].id, m / 100]); de[i].v -= m; cr[j].v -= m; if (de[i].v === 0) i++; if (cr[j].v === 0) j++ } return out }
let exCat = 'todos';
function renderContas() {
 const fs = turma().familias; const { B, total } = calc(); const f = myFam();
 $('#tTot').textContent = brl(total); $('#tQtd').textContent = list('despesas').length;
 if (f && B[f]) { $('#tMine').textContent = brl(list('despesas').filter(e => e.pagou === f).reduce((s, e) => s + (+e.valor || 0), 0)); const b = B[f].pago - B[f].deve; $('#tBal').textContent = (b > .004 ? '+' : '') + brl(b); $('#tBalL').textContent = b > .004 ? 'a receber' : b < -.004 ? 'a pagar' : 'tudo certo' } else { $('#tMine').textContent = '—'; $('#tBal').textContent = '—' }
 const max = Math.max(1, ...fs.map(x => Math.abs(B[x.id].pago - B[x.id].deve)));
 $('#bal').innerHTML = fs.map(x => { const s = B[x.id].pago - B[x.id].deve; const w = Math.abs(s) / max * 50; return `<div class="r"><span><b>${esc(x.nome)}</b><span class="small muted"> · pagou ${brl(B[x.id].pago)}, parte ${brl(B[x.id].deve)}</span></span><span class="num ${s > .004 ? 'pos' : s < -.004 ? 'neg' : ''}">${s > .004 ? '+' : ''}${brl(s)}</span><div class="bar2"><i style="${s >= 0 ? 'left:50%' : 'right:50%'};width:${w}%;background:${s >= 0 ? 'var(--ok)' : 'var(--bad)'}"></i></div></div>` }).join('');
 const tr = transfers(B, fs);
 $('#trs').innerHTML = tr.length ? tr.map((t, i) => { const pix = (famById(t[1]) || {}).pix; return `<div class="tr"><span class="who">${esc(famName(t[0]))} → ${esc(famName(t[1]))}</span><span class="num">${brl(t[2])}</span><div class="act">${pix ? `<button class="btn ghost sm" data-pix="${esc(t[1])}">${ic('copy')}Pix de ${esc(famName(t[1]).split(' ')[0])}</button>` : `<span class="small muted">Sem chave Pix cadastrada</span>`}<button class="btn sm" data-paid="${i}">${ic('check')}Marcar como pago</button></div></div>` }).join('') : `<p class="muted small">${list('despesas').length ? 'Tudo certo: ninguém deve nada.' : 'Nenhum gasto lançado ainda.'}</p>`;
 $('#trs').onclick = async e => { const p = e.target.closest('[data-paid]'); if (p) { const t = tr[+p.dataset.paid]; const id = uid('p'); await save('acertos', id, { de: t[0], para: t[1], valor: Math.round(t[2] * 100) / 100, ts: Date.now(), autor: ME || '' }); confetti(140, 'moedas'); toast('Pix registrado', () => remove('acertos', id)) } const x = e.target.closest('[data-pix]'); if (x) copy((famById(x.dataset.pix) || {}).pix || '') };
 const byC = {}; list('despesas').forEach(e => { const c = catOf(e.cat)[0]; byC[c] = (byC[c] || 0) + (+e.valor || 0) }); const cm = Math.max(1, ...Object.values(byC));
 $('#catbars').innerHTML = Object.keys(byC).length ? Object.entries(byC).sort((a, b) => b[1] - a[1]).map(([k, v]) => { const c = catOf(k); return `<div class="r"><span class="small"><b>${esc(c[1])}</b></span><span class="b" style="width:${Math.max(3, v / cm * 100)}%;background:${c[2]}"></span><span class="num small">${brl(v)}</span></div>` }).join('') : '<p class="muted small">Os gastos aparecem aqui por categoria.</p>';
 const byD = {}; D.DAYS.forEach(d => byD[d.d] = 0); list('despesas').forEach(e => { if (byD[e.data] !== undefined) byD[e.data] += +e.valor || 0 }); const dm = Math.max(1, ...Object.values(byD));
 $('#daych').innerHTML = D.DAYS.map(d => `<div><em>${byD[d.d] ? brl(byD[d.d]).replace(',00', '') : ''}</em><i style="height:${Math.max(2, byD[d.d] / dm * 100)}%"></i><span>${d.w} ${d.n}</span></div>`).join('');
 const cats = [...new Set(list('despesas').map(e => catOf(e.cat)[0]))];
 $('#exF').innerHTML = `<button class="chip ${exCat === 'todos' ? 'on' : ''}" data-c="todos">Todos</button><button class="chip ${exCat === 'rc' ? 'on' : ''}" data-c="rc">${ic('camera', 'width:15px;height:15px')}Com comprovante</button>` + (f ? `<button class="chip ${exCat === 'meus' ? 'on' : ''}" data-c="meus">Pagos por nós</button>` : '') + cats.map(c => `<button class="chip ${exCat === c ? 'on' : ''}" data-c="${c}"><i style="background:${catOf(c)[2]}"></i>${esc(catOf(c)[1])}</button>`).join('');
 const q = $('#exQ').value.trim().toLowerCase();
 const L = list('despesas').filter(e => exCat === 'todos' || (exCat === 'rc' ? (e.rc || (e.nota && notaDe(e.nota))) : exCat === 'meus' ? e.pagou === f : catOf(e.cat)[0] === exCat)).filter(e => !q || (e.desc || '').toLowerCase().includes(q)).sort((a, b) => (b.data || '').localeCompare(a.data || '') || (b.ts || 0) - (a.ts || 0));
 let lastD = ''; $('#exList').innerHTML = L.length ? L.map(e => { const c = catOf(e.cat); const mine = f ? (shares(e, fs)[f] || 0) : 0; const dh = e.data !== lastD ? `<div class="dayh"><span>${e.data ? dmy(new Date(e.data + 'T12:00:00-03:00')) : 'Sem data'}</span><span>${brl(L.filter(x => x.data === e.data).reduce((s, x) => s + (+x.valor || 0), 0))}</span></div>` : ''; lastD = e.data; return dh + `<div class="ex" data-ex="${esc(e.id)}" tabindex="0" role="button"><span class="ci" style="background:${c[2]}">${ic(c[3])}</span><span><b>${esc(e.desc)}</b><span>${esc(famName(e.pagou))} pagou${e.split === 'uma' ? ' por ' + esc(famName(e.para)) : e.split === 'valores' ? ' · valores diferentes' : e.split === 'escolher' ? ' · entre ' + (e.entre || []).length + ' famílias' : ''}${f && mine ? ' · sua parte ' + brl(mine) : ''}${e.rc ? ` · <span class="rc">${ic('camera', 'width:14px;height:14px')}cupom</span>` : ''}${e.autor ? ' · por ' + esc(e.autor) : ''}</span>${e.nota && notaDe(e.nota) ? `<button type="button" class="nlk" data-nota="${esc(e.nota)}">${ic('receipt')}Ver nota e itens</button>` : ''}</span><span class="num">${brl(e.valor)}</span></div>` }).join('') : '<div class="empty">Nenhum lançamento por aqui. Toque em “Lançar gasto”.</div>';
 const A = list('acertos').sort((a, b) => b.ts - a.ts);
 $('#acList').innerHTML = A.length ? `<div class="dayh"><span>Pix já feitos</span></div>` + A.map(a => `<div class="ex" style="cursor:default"><span class="ci" style="background:var(--ok)">${ic('check')}</span><span><b>${esc(famName(a.de))} → ${esc(famName(a.para))}</b><span>${new Date(a.ts).toLocaleDateString('pt-BR', { timeZone: TZ })}${a.autor ? ' · por ' + esc(a.autor) : ''}</span></span><span style="display:flex;gap:4px;align-items:center"><span class="num">${brl(a.valor)}</span><button class="del" data-ua="${esc(a.id)}" aria-label="Desfazer Pix">${ic('x')}</button></span></div>`).join('') : '';
 $$('#modo button').forEach(b => b.classList.toggle('on', b.dataset.m === turma().modo));
 const ed = $('#turmaEd'); if (!(document.activeElement && ed.contains(document.activeElement))) ed.innerHTML = fs.map(x => `<div data-id="${esc(x.id)}"><div class="fam"><input class="inp" data-k="nome" value="${esc(x.nome)}" maxlength="30" aria-label="Nome da família"><input class="inp" data-k="a" type="number" min="0" max="20" value="${+x.a || 0}" aria-label="Adultos"><input class="inp" data-k="c" type="number" min="0" max="20" value="${+x.c || 0}" aria-label="Crianças"></div><input class="inp" data-k="pix" value="${esc(x.pix || '')}" maxlength="80" placeholder="Chave Pix (celular, e-mail ou CPF)" aria-label="Chave Pix de ${esc(x.nome)}" style="margin:8px 0 0"></div>`).join('');
 const sa = fs.reduce((s, x) => s + (+x.a || 0), 0), sc = fs.reduce((s, x) => s + (+x.c || 0), 0); $('#turmaSum').innerHTML = `Somando <b>${sa} adultos e ${sc} crianças</b>${sa === 9 && sc === 5 ? ', igual à reserva' : ''}. Colunas: nome, adultos, crianças.`;
}
$('#exF').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) { exCat = b.dataset.c; renderContas() } });
$('#exQ').addEventListener('input', renderContas);
$('#exList').addEventListener('click', e => { const nt = e.target.closest('[data-nota]'); if (nt) { e.stopPropagation(); abrirNota(nt.dataset.nota); return } const r = e.target.closest('[data-ex]'); if (r) openExpense(S.despesas[r.dataset.ex] ? { id: r.dataset.ex, ...S.despesas[r.dataset.ex] } : null) });
$('#exList').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.target.closest('[data-nota]')) { const r = e.target.closest('[data-ex]'); r && r.click() } });
$('#acList').addEventListener('click', async e => { const b = e.target.closest('[data-ua]'); if (!b) return; const a = S.acertos[b.dataset.ua]; await remove('acertos', b.dataset.ua); toast('Pix desfeito', () => save('acertos', b.dataset.ua, clean(a))) });
$('#modo').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const t = JSON.parse(JSON.stringify(turma())); t.modo = b.dataset.m; save('config', 'turma', t) });
$('#turmaEd').addEventListener('change', e => { const row = e.target.closest('[data-id]'); if (!row) return; const t = JSON.parse(JSON.stringify(turma())); const x = t.familias.find(y => y.id === row.dataset.id); const k = e.target.dataset.k; x[k] = k === 'nome' ? (e.target.value.trim().slice(0, 30) || 'Família') : k === 'pix' ? e.target.value.trim().slice(0, 80) : Math.max(0, Math.min(20, parseInt(e.target.value) || 0)); save('config', 'turma', t) });
$('#fab').addEventListener('click', () => openExpense(null));
/* ---------- nota do mercado: divisão, itens e fotos do cupom, só ao tocar (config/notas) ---------- */
const notaDe = id => (S.config.notas || {})[id] || null;
function abrirNota(id) {
 const n = notaDe(id); if (!n) return; const fotos = (n.fotos || []).filter(x => /^[a-z0-9]{8,40}$/.test(x)), nIt = (n.grupos || []).reduce((a, g) => a + g[1].length, 0);
 const div = (n.div || []).map(([t, quem, v, det]) => `<div class="ntd"><div><b>${esc(t)}</b><span>${esc(quem)}</span></div><em>${brl(v)}</em>${det && det.length ? `<ul>${det.map(([a, b]) => `<li><span>${esc(a)}</span><span>${brl(b)}</span></li>`).join('')}</ul>` : ''}</div>`).join('');
 const itens = (n.grupos || []).map(([g, L]) => `<p class="casag">${esc(g)}<span>${brl(L.reduce((a, i) => a + (+i[2] || 0), 0))}</span></p><ul class="nti">${L.map(([t, q, v, tag]) => `<li><div><b>${esc(t)}</b><span>${esc(q)}${tag === '3' ? ' · <i>só os 3</i>' : tag ? ' · <i>' + esc(tag) + '</i>' : ''}</span></div><em>${brl(v)}</em></li>`).join('')}</ul>`).join('');
 openSheet(`<p class="k">${ic('receipt')}Nota do mercado</p><h3>${esc(n.t || 'Nota')}</h3><p class="muted small" style="margin:2px 0 12px">${esc(n.sub || '')}${n.n ? ' · ' + n.n + ' itens' : ''}</p>
  <div class="ntt"><span>Total da nota</span><b>${brl(n.total)}</b></div>
  ${(n.pag || []).length ? `<p class="small" style="margin:8px 0 0"><b>Quem pagou:</b> ${n.pag.map(([q, v]) => esc(q) + ' ' + brl(v)).join(' · ')}</p>` : ''}
  <p class="casag">Como foi dividido</p>${div}
  <details class="ntx"><summary>Itens da nota${nIt ? ' (' + nIt + ' linhas)' : ''}</summary>${itens}${n.obs ? `<p class="small muted" style="margin:10px 0 0">${esc(n.obs)}</p>` : ''}</details>
  ${fotos.length ? `<details class="ntx" id="ntFotos"><summary>Fotos do cupom (${fotos.length})</summary><div class="ntf"></div><p class="small muted" style="margin:8px 0 0">Toque na foto para abrir em tamanho cheio.</p></details>` : ''}`, el => {
  const d = el.querySelector('#ntFotos'); if (d) d.addEventListener('toggle', () => { const box = d.querySelector('.ntf'); if (d.open && !box.firstChild) box.innerHTML = fotos.map((f, i) => `<a href="${BLOB}${f}" target="_blank" rel="noopener"><img src="${BLOB}${f}" alt="Foto ${i + 1} do cupom" loading="lazy"></a>`).join('') });
 });
}
const parseVal = s => { s = String(s || '').replace(/[^\d,.-]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); return Math.round((parseFloat(s) || 0) * 100) / 100 };
function openExpense(ex) {
 const fs = turma().familias; const isNew = !ex; const today = spDay(); const defDate = D.DAYS.find(d => d.d === today) ? today : '2026-12-18';
 const e = ex ? JSON.parse(JSON.stringify(ex)) : { valor: '', desc: '', cat: 'mercado', pagou: myFam() || fs[0].id, split: 'todas', entre: [], partes: {}, regra: '', data: defDate };
 e.split = e.split || (e.entre && e.entre.length ? 'escolher' : 'todas'); e.cat = catOf(e.cat)[0]; let rc = e.rc || null;
 const QUICK = [['Mercado', 'mercado'], ['Padaria', 'padaria'], ['Gelo', 'bebidas'], ['Carvão', 'churrasco'], ['Carne do churrasco', 'churrasco'], ['Cerveja', 'bebidas'], ['Peixe e camarão', 'peixaria'], ['Restaurante', 'restaurante'], ['Pizza', 'restaurante'], ['Sorvete', 'restaurante'], ['Passeio de barco', 'passeios'], ['Airbnb', 'hospedagem'], ['Farmácia', 'farmacia'], ['Gás', 'casa']];
 openSheet(`<h3>${isNew ? 'Novo gasto' : 'Editar gasto'}</h3>
 <div class="amt"><span>R$</span><input id="eVal" inputmode="decimal" placeholder="0,00" value="${e.valor ? String(e.valor).replace('.', ',') : ''}" aria-label="Valor"></div>
 <label class="lb" for="eDesc">O que foi</label><input class="inp" id="eDesc" maxlength="80" value="${esc(e.desc)}" placeholder="Ex.: mercado da chegada" style="margin-bottom:6px">
 <div class="sug" id="eQuick" style="margin:0 0 10px">${QUICK.map(q => `<button type="button" data-d="${esc(q[0])}" data-c="${q[1]}">${esc(q[0])}</button>`).join('')}</div>
 <label class="lb">Categoria</label><div class="pick" id="eCat">${ECATS.map(c => `<button type="button" data-c="${c[0]}" aria-pressed="${e.cat === c[0]}"><i style="background:${c[2]}"></i>${c[1]}</button>`).join('')}</div>
 <label class="lb">Quem pagou</label><div class="pick" id="ePag">${fs.map(f => `<button type="button" data-f="${esc(f.id)}" aria-pressed="${e.pagou === f.id}">${esc(f.nome)}</button>`).join('')}</div>
 <label class="lb">Dividir</label><div class="seg" id="eSplit" style="margin:4px 0 10px"><button type="button" data-s="todas">Todas</button><button type="button" data-s="escolher">Escolher</button><button type="button" data-s="valores">Valores</button><button type="button" data-s="uma">Pagou por outra</button></div>
 <div id="eSplitBox"></div>
 <div class="f2"><div><label class="lb" for="eData">Dia</label><input class="inp" id="eData" type="date" value="${esc(e.data || defDate)}" min="2026-12-01" max="2027-01-31"></div><div><label class="lb">Comprovante</label><div class="rcpt" id="eRc"></div></div></div>
 <div class="row"><button class="btn coral" id="eOk" style="flex:1">${isNew ? 'Lançar gasto' : 'Salvar alterações'}</button>${isNew ? '' : '<button class="btn ghost" id="eDel">Apagar</button>'}</div>`, el => {
  const g = s => el.querySelector(s);
  const setPick = (box, attr, val) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] === val));
  g('#eQuick').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; g('#eDesc').value = b.dataset.d; e.cat = b.dataset.c; setPick(g('#eCat'), 'c', e.cat) });
  g('#eCat').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { e.cat = b.dataset.c; setPick(g('#eCat'), 'c', e.cat) } });
  g('#ePag').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { e.pagou = b.dataset.f; setPick(g('#ePag'), 'f', e.pagou); splitBox() } });
  const splitBox = () => {
   g('#eSplit').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.s === e.split)); const box = g('#eSplitBox'); const regra = `<label class="lb" for="eRegra">Regra deste gasto</label><select class="inp" id="eRegra"><option value="">Padrão da turma (${{ pessoa: 'por pessoa', adulto: 'por adulto', familia: 'por família' }[turma().modo]})</option><option value="pessoa" ${e.regra === 'pessoa' ? 'selected' : ''}>Por pessoa (criança = ½)</option><option value="adulto" ${e.regra === 'adulto' ? 'selected' : ''}>Só adultos (bom para cerveja)</option><option value="familia" ${e.regra === 'familia' ? 'selected' : ''}>Igual por família</option></select>`;
   if (e.split === 'todas') box.innerHTML = regra;
   else if (e.split === 'escolher') box.innerHTML = `<div class="pick" id="eEntre">${fs.map(f => `<button type="button" data-f="${esc(f.id)}" aria-pressed="${(e.entre || []).includes(f.id)}">${esc(f.nome)}</button>`).join('')}</div>` + regra;
   else if (e.split === 'valores') box.innerHTML = fs.map(f => `<div class="f2" style="align-items:center"><span>${esc(f.nome)}</span><input class="inp" data-pf="${esc(f.id)}" inputmode="decimal" placeholder="0,00" value="${e.partes && e.partes[f.id] ? String(e.partes[f.id]).replace('.', ',') : ''}" style="margin:3px 0"></div>`).join('') + '<p class="small muted" id="eSum" style="margin:4px 0 10px"></p>';
   else box.innerHTML = `<label class="lb">Pagou por qual família?</label><div class="pick" id="ePara">${fs.filter(f => f.id !== e.pagou).map(f => `<button type="button" data-f="${esc(f.id)}" aria-pressed="${e.para === f.id}">${esc(f.nome)}</button>`).join('')}</div><p class="small muted" style="margin:0 0 10px">A outra família devolve o valor inteiro. Bom para quem adiantou uma compra só de alguém.</p>`;
   const en = g('#eEntre'); en && en.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const id = b.dataset.f; e.entre = (e.entre || []).includes(id) ? e.entre.filter(x => x !== id) : [...(e.entre || []), id]; b.setAttribute('aria-pressed', e.entre.includes(id)) });
   const pa = g('#ePara'); pa && pa.addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { e.para = b.dataset.f; setPick(pa, 'f', e.para) } });
   const rg = g('#eRegra'); rg && rg.addEventListener('change', () => e.regra = rg.value);
   const upd = () => { const s = [...el.querySelectorAll('[data-pf]')].reduce((t, i) => t + parseVal(i.value), 0); const v = parseVal(g('#eVal').value); const sm = g('#eSum'); if (sm) sm.innerHTML = `Soma ${brl(s)} de ${brl(v)}${Math.abs(s - v) > .009 ? ' · <b style="color:var(--bad)">ajuste para bater</b>' : ' · ok'}` };
   el.querySelectorAll('[data-pf]').forEach(i => i.addEventListener('input', upd)); upd();
  };
  g('#eSplit').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { e.split = b.dataset.s; splitBox() } }); splitBox();
  g('#eVal').addEventListener('input', () => { const sm = g('#eSum'); sm && el.querySelector('[data-pf]').dispatchEvent(new Event('input')) });
  const rcBox = () => { g('#eRc').innerHTML = rc ? `${/^image\//.test(rc.type) ? `<img src="${BLOB}${esc(rc.id)}" alt="Comprovante">` : `<a class="btn ghost sm" href="${BLOB}${esc(rc.id)}" target="_blank" rel="noopener">${ic('receipt')}Ver PDF</a>`}<button class="btn ghost sm" type="button" id="eRcX">Tirar</button>` : assets ? `<label class="btn ghost sm">${ic('camera')}Foto ou arquivo<input type="file" id="eRcIn" accept="image/*,application/pdf" hidden></label>` : `<span class="small muted">Sem conexão para anexar</span>`; const x = g('#eRcX'); x && (x.onclick = () => { rc = null; rcBox() }); const i = g('#eRcIn'); i && i.addEventListener('change', async ev => { const f = ev.target.files[0]; if (!f) return; g('#eRc').innerHTML = '<span class="small muted">Enviando…</span>'; const r = await uploadFile(f); rc = r || rc; rcBox() }) }; rcBox();
  g('#eOk').addEventListener('click', async () => {
   const v = parseVal(g('#eVal').value); if (!(v > 0)) { toast('Informe o valor'); g('#eVal').focus(); return }
   const desc = g('#eDesc').value.trim().slice(0, 80) || catOf(e.cat)[1];
   const doc = { desc, valor: v, cat: e.cat, pagou: e.pagou, split: e.split, regra: e.regra || '', data: g('#eData').value || defDate, ts: ex && ex.ts || Date.now(), autor: ex && ex.autor || ME || '', entre: [], partes: {}, para: '' };
   if (e.split === 'escolher') { if (!(e.entre || []).length) { toast('Escolha as famílias'); return } doc.entre = e.entre }
   if (e.split === 'valores') { const p = {}; el.querySelectorAll('[data-pf]').forEach(i => { const x = parseVal(i.value); if (x > 0) p[i.dataset.pf] = x }); const s = Object.values(p).reduce((a, b) => a + b, 0); if (Math.abs(s - v) > .009) { toast('A soma das partes precisa bater com o valor'); return } doc.partes = p }
   if (e.split === 'uma') { if (!e.para) { toast('Escolha a família'); return } doc.para = e.para }
   if (rc) doc.rc = rc;
   if (ex && ex.nota) doc.nota = ex.nota;
   const id = ex ? ex.id : uid('d'); const ok = await save('despesas', id, doc); if (ok) { closeSheet(); toast(isNew ? 'Gasto lançado' : 'Gasto atualizado'); if (isNew) confetti(40, 'caixa') }
  });
  const dl = g('#eDel'); dl && dl.addEventListener('click', async () => { const keep = clean(ex); await remove('despesas', ex.id); closeSheet(); toast('Gasto apagado', () => save('despesas', ex.id, keep)) });
  setTimeout(() => g('#eVal').focus(), 80);
 });
}
$('#cpRes').addEventListener('click', () => { const fs = turma().familias, { B, total } = calc(), tr = transfers(B, fs); const ml = { pessoa: 'por pessoa (criança conta ½)', adulto: 'por adulto', familia: 'por família' }[turma().modo]; copy(`*Coroados 2026: acerto da Confraria*\nTotal: ${brl(total)} (${list('despesas').length} lançamentos) · divisão ${ml}\n\n` + fs.map(f => `${f.nome}: pagou ${brl(B[f.id].pago)}, parte ${brl(B[f.id].deve)}`).join('\n') + '\n\n*Pix para acertar:*\n' + (tr.length ? tr.map(t => `${famName(t[0])} → ${famName(t[1])}: ${brl(t[2])}${(famById(t[1]) || {}).pix ? ' (Pix: ' + famById(t[1]).pix + ')' : ''}`).join('\n') : 'Ninguém deve nada.')) });
$('#cpCsv').addEventListener('click', () => { const fs = turma().familias; const rows = [['Data', 'Descrição', 'Categoria', 'Valor', 'Pagou', ...fs.map(f => 'Parte ' + f.nome)]]; list('despesas').sort((a, b) => (a.data || '').localeCompare(b.data || '')).forEach(e => { const sh = shares(e, fs); rows.push([e.data || '', e.desc, catOf(e.cat)[1], String(e.valor).replace('.', ','), famName(e.pagou), ...fs.map(f => (sh[f.id] || 0).toFixed(2).replace('.', ','))]) }); copy(rows.map(r => r.map(c => /[;"\n]/.test(c) ? '"' + String(c).replace(/"/g, '""') + '"' : c).join(';')).join('\n')) });
on('despesas', () => { renderContas(); renderAgora() }); on('acertos', renderContas);
on('config', () => { churras(); renderGfotos(); renderClima(); renderMe(); renderContas(); renderTurma(); renderColet(); renderEsc(); renderMenu(); renderDesp(); renderEstrada(); renderWifi(); renderCheck(); renderAgora(); renderQuartos(); renderFones(); renderAvisos(); renderMe(); fillCasa() });

/* ---------- confete ---------- */
function confetti(n = 140, s) { window.som && window.som(s || (n > 100 ? 'festa' : 'boa')); if (RM) return; const c = $('#confetti'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; const cols = ['#e8664d', '#f0b44c', '#3cc0b6', '#6f82d8', '#fff']; const P2 = Array.from({ length: n }, () => ({ x: innerWidth / 2, y: innerHeight * .35, vx: (Math.random() - .5) * 14, vy: Math.random() * -14 - 4, r: Math.random() * 6 + 3, c: cols[Math.floor(Math.random() * cols.length)], a: Math.random() * 6 })); let t = 0; (function f() { x.clearRect(0, 0, c.width, c.height); P2.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.a += .2; x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore() }); if (++t < 110) requestAnimationFrame(f); else x.clearRect(0, 0, c.width, c.height) })() }
const confettiSmall = () => confetti(40);

/* ---------- amigo secreto ---------- */
const enc = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).split('').reverse().join('');
const dec = s => { try { return JSON.parse(decodeURIComponent(escape(atob(String(s).split('').reverse().join(''))))) } catch (e) { return {} } };
const pairsOf = g => S.amigo[g] ? dec(S.amigo[g].pares) : {};
const AM = JSON.parse(JSON.stringify(D.AM_DEF)); let amShown = null, amG = 'adultos', amOff = { adultos: new Set(), criancas: new Set() }, amShowT;
function myGame() { return Object.keys(pairsOf('adultos')).includes(ME) ? 'adultos' : Object.keys(pairsOf('criancas')).includes(ME) ? 'criancas' : '' }
function sortear(L, bloq) { for (let t = 0; t < 4000; t++) { const r = L.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[r[i], r[j]] = [r[j], r[i]] } if (L.every((g, i) => g[0] !== r[i][0] && (!bloq || g[1] !== r[i][1]))) return Object.fromEntries(L.map((g, i) => [g[0], r[i][0]])) } return null }
function renderAm() {
 $$('#amG button').forEach(b => b.classList.toggle('on', b.dataset.g === amG)); const Df = AM[amG], cur = S.amigo[amG], B = $('#amBody');
 if (!cur) { const off = amOff[amG]; B.innerHTML = `<span class="small muted">Quem participa (toque para tirar)</span><div class="chk">${Df.p.map(x => `<button aria-pressed="${!off.has(x[0])}" data-n="${esc(x[0])}">${esc(x[0])}</button>`).join('')}</div><label class="it" style="border:0;padding:0 0 10px"><input type="checkbox" id="amBl" ${Df.bloq ? 'checked' : ''}><span>Ninguém tira alguém da própria família</span></label><label class="lb" for="amV">Valor combinado (R$)</label><input class="inp" id="amV" inputmode="numeric" value="${Df.valor}"><button class="btn coral" id="amGo" style="width:100%">${ic('gift')}Sortear agora</button>`; return }
 const pares = dec(cur.pares), nomes = Object.keys(pares), vis = cur.vistos || {}; const nv = nomes.filter(n => vis[n]).length;
 B.innerHTML = `<div class="big">Sorteado · valor R$ ${esc(cur.valor || '')}</div><p class="small muted" style="margin:4px 0 0">${new Date(cur.ts || 0).toLocaleDateString('pt-BR', { timeZone: TZ })} · ${nv} de ${nomes.length} já viram</p><div class="vis">${nomes.map(n => `<span class="${vis[n] ? 'ok' : ''}">${vis[n] ? '✓ ' : ''}${esc(n)}</span>`).join('')}</div><label class="lb" for="amMe">Quem é você?</label><select class="inp" id="amMe"><option value="">Escolha seu nome</option>${nomes.map(n => `<option ${n === ME ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select><button class="btn" id="amRev" style="width:100%">Revelar meu amigo secreto</button><div id="amOut">${amShown && amShown.g === amG && Date.now() < amShown.until ? amShown.html : ''}</div><div class="row"><button class="btn ghost sm" id="amRedo">Refazer sorteio</button></div>`;
}
$('#amG').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { amG = b.dataset.g; renderAm() } });
$('#amBody').addEventListener('click', async e => {
 const t = e.target.closest('button'); if (!t) return;
 if (t.dataset.n) { const off = amOff[amG]; off.has(t.dataset.n) ? off.delete(t.dataset.n) : off.add(t.dataset.n); t.setAttribute('aria-pressed', !off.has(t.dataset.n)); return }
 if (t.id === 'amGo') { const L = AM[amG].p.filter(x => !amOff[amG].has(x[0])); if (L.length < 3) { toast('Precisa de pelo menos 3 pessoas'); return } const bl = $('#amBl').checked; const pares = sortear(L, bl); if (!pares) { toast('Com essa regra não fecha. Desmarque a regra da família.'); return } await save('amigo', amG, { pares: enc(pares), ts: Date.now(), valor: $('#amV').value.replace(/\D/g, '').slice(0, 5) || '0', vistos: {} }); confetti(); toast('Sorteio feito! Cada um revela no próprio celular.'); return }
 if (t.id === 'amRev') { const me = $('#amMe').value; if (!me) { toast('Escolha seu nome'); return } const cur = S.amigo[amG]; const to = dec(cur.pares)[me]; const vis = cur.vistos || {}; const warn = vis[me] ? `${me} já tinha revelado antes, às ${hm(new Date(vis[me]))}. Se não foi você, refaçam o sorteio.` : '';
  const html = `<div class="gift"><span>${esc(me)}, você tirou</span><b>${esc(to)}</b><span class="small">Some em 15 segundos. Guarde segredo!</span></div>${warn ? `<p class="small" style="color:var(--bad);font-weight:700;margin:8px 0 0">${esc(warn)}</p>` : ''}`; amShown = { g: amG, html, until: Date.now() + 15000 }; $('#amOut').innerHTML = html; clearTimeout(amShowT); amShowT = setTimeout(() => { amShown = null; const o = $('#amOut'); if (o) o.innerHTML = '' }, 15000);
  if (!vis[me]) patch('amigo', amG, { vistos: { [me]: Date.now() } }); return }
 if (t.id === 'amRedo') { if (!t.classList.contains('arm')) { t.classList.add('arm'); t.textContent = 'Toque de novo para apagar o sorteio'; setTimeout(() => { if (t.isConnected) { t.classList.remove('arm'); t.textContent = 'Refazer sorteio' } }, 3000); return } await remove('amigo', amG) }
});
/* desejos */
function renderDesejos() {
 const mineFor = $('#dsFor') ? $('#dsFor').value : ME; const all = [...AM.adultos.p, ...AM.criancas.p].map(x => x[0]);
 const fam = myFam(); const opts = all.filter(n => (person(n) || {}).f === fam); const who = opts.includes(mineFor) ? mineFor : (opts.includes(ME) ? ME : opts[0]);
 const cur = S.desejos[slug(who || 'x')] || {}; const isAdult = AM.adultos.p.some(x => x[0] === who);
 $('#dsMine').innerHTML = !ME ? `<p>Escolha quem é você para preencher seus desejos.</p><button class="btn" data-who>Quem é você?</button>` : `<div class="k">${ic('heart')}Meus desejos</div><label class="lb" for="dsFor">Preencher para</label><select class="inp" id="dsFor">${opts.map(n => `<option ${n === who ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>${isAdult ? `<label class="lb">Estilos de cerveja que curto</label><div class="pick" id="dsSt">${D.BEERS.map(b => `<button type="button" data-s="${esc(b[0])}" aria-pressed="${(cur.estilos || []).includes(b[0])}">${esc(b[0])}</button>`).join('')}</div>` : ''}<label class="lb" for="dsG">Gosto de</label><input class="inp" id="dsG" maxlength="120" value="${esc(cur.gosta || '')}" placeholder="${isAdult ? 'Ex.: IPA bem amarga, cervejas belgas' : 'Ex.: Lego, slime, livros de mistério'}"><label class="lb" for="dsE">Não curto</label><input class="inp" id="dsE" maxlength="120" value="${esc(cur.evita || '')}" placeholder="Ex.: cerveja de fruta"><button class="btn" id="dsOk">Salvar desejos</button>`;
 const D2 = Object.values(S.desejos).filter(x => x && x.n);
 $('#dsList').innerHTML = D2.length ? D2.sort((a, b) => a.n.localeCompare(b.n)).map((x, i) => `<div class="note" style="--r:${(i % 3 - 1) * .8}deg"><b>${esc(x.n)}</b>${(x.estilos || []).length ? `<p class="small">${x.estilos.map(s => `<span class="pill" style="margin:2px 4px 2px 0">${esc(s)}</span>`).join('')}</p>` : ''}${x.gosta ? `<p><b style="font-weight:800;font-size:13px">Gosta:</b> ${esc(x.gosta)}</p>` : ''}${x.evita ? `<p><b style="font-weight:800;font-size:13px">Evita:</b> ${esc(x.evita)}</p>` : ''}</div>`).join('') : '<div class="empty">Ninguém preencheu ainda. Comece pelo seu.</div>';
}
$('#dsMine').addEventListener('change', e => { if (e.target.id === 'dsFor') renderDesejos() });
$('#dsMine').addEventListener('click', async e => { const s = e.target.closest('[data-s]'); if (s) { s.setAttribute('aria-pressed', s.getAttribute('aria-pressed') !== 'true'); return } if (e.target.closest('[data-who]')) { openWho(); return } if (e.target.id === 'dsOk') { const n = $('#dsFor').value; await save('desejos', slug(n), { n, estilos: $$('#dsSt [aria-pressed=true]').map(b => b.dataset.s), gosta: $('#dsG').value.trim(), evita: $('#dsE').value.trim(), ts: Date.now() }); toast('Desejos salvos') } });
on('desejos', () => { if (!($('#dsMine').contains(document.activeElement))) renderDesejos() });
/* pistas */
function renderPistas() {
 const g = myGame(); const to = g ? pairsOf(g)[ME] : '';
 $('#psForm').innerHTML = !ME ? `<button class="btn" data-who>Quem é você?</button>` : !to ? `<p class="muted" style="margin:0">As pistas abrem depois do sorteio. Você manda pistas anônimas para quem tirou.</p>` : `<div class="k">${ic('flag')}Pista anônima</div><p style="margin:0 0 8px">Sua pista vai para <b>${esc(to)}</b>, sem seu nome. Não entregue o ouro!</p><div class="sug" id="psIdeas">${D.PISTAS_IDEIAS.map(x => `<button type="button">${esc(x)}</button>`).join('')}</div><textarea class="inp" id="psTxt" maxlength="160" placeholder="Ex.: Seu amigo secreto já errou o caminho do Mercadão"></textarea><button class="btn coral" id="psOk">Mandar pista</button>`;
 const L = list('pistas').sort((a, b) => b.ts - a.ts);
 $('#psList').innerHTML = L.length ? L.map((p, i) => `<div class="note" style="--r:${(i % 3 - 1) * .9}deg"><b>Para ${esc(p.para)}</b><p>${esc(p.txt)}</p><small>${new Date(p.ts).toLocaleString('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small></div>`).join('') : '<div class="empty">Nenhuma pista ainda. As pistas aparecem aqui para todo mundo, sem o nome de quem mandou.</div>';
}
$('#psForm').addEventListener('click', async e => { if (e.target.closest('[data-who]')) { openWho(); return } const b = e.target.closest('#psIdeas button'); if (b) { $('#psTxt').placeholder = b.textContent + '…'; $('#psTxt').focus(); return } if (e.target.id === 'psOk') { const t = $('#psTxt').value.trim().slice(0, 160); if (!t) return; const g = myGame(); await save('pistas', uid('k'), { para: pairsOf(g)[ME], txt: t, g, ts: Date.now() }); $('#psTxt').value = ''; toast('Pista enviada, anônima') } });
on('pistas', renderPistas);
/* palpites */
function renderPalp() {
 const g = myGame(); const P2 = list('palpites'); const mine = P2.find(p => p.n === ME);
 const part = g ? Object.keys(pairsOf(g)).filter(n => n !== ME) : [];
 $('#ppForm').innerHTML = !ME ? `<button class="btn" data-who>Quem é você?</button>` : !g ? `<p class="muted" style="margin:0">Palpites abrem depois do sorteio.</p>` : `<div class="k">${ic('search')}Seu palpite</div><h3>Quem te tirou?</h3><p class="muted" style="margin:2px 0 10px">Fica em segredo até a revelação na ceia. Acertou, ganha ponto no placar dos detetives.</p><div class="pick" id="ppPick">${part.map(n => `<button type="button" data-n="${esc(n)}" aria-pressed="${mine && mine.palpite === n}">${esc(n)}</button>`).join('')}</div><p class="small muted">${P2.filter(p => p.g === g).length} de ${Object.keys(pairsOf(g)).length} já palpitaram.</p>`;
}
$('#ppForm').addEventListener('click', async e => { if (e.target.closest('[data-who]')) { openWho(); return } const b = e.target.closest('[data-n]'); if (!b) return; await save('palpites', slug(ME), { n: ME, g: myGame(), palpite: b.dataset.n, ts: Date.now() }); toast('Palpite guardado') });
on('palpites', () => { renderPalp(); renderScore() });
/* revelação */
let rvG = 'adultos', rvI = -1; const rvDone = new Set();
function rvOrder() { const p = pairsOf(rvG); const names = Object.keys(p); const seed = (S.amigo[rvG] || {}).ts || 1; return names.sort((a, b) => ((slug(a).length * 7 + seed) % 13) - ((slug(b).length * 7 + seed) % 13) || a.localeCompare(b)) }
function guessOf(n) { const x = list('palpites').find(p => p.n === n); return x ? x.palpite : '' }
function renderRv() {
 $$('#rvG button').forEach(b => b.classList.toggle('on', b.dataset.g === rvG)); const p = pairsOf(rvG); const ord = rvOrder();
 if (!ord.length) { $('#rvStage').innerHTML = '<p class="q">O sorteio ainda não foi feito.</p>'; $('#rvGo').hidden = true; return } $('#rvGo').hidden = false;
 if (rvI < 0) { $('#rvStage').innerHTML = `<p class="q">${ord.length} presentes embaixo da árvore</p><p class="muted">Um de cada vez: o app pergunta quem tirou cada pessoa e conta os acertos dos palpites.</p>`; $('#rvGo').textContent = 'Começar a revelação'; return }
 if (rvI >= ord.length) { $('#rvStage').innerHTML = `<p class="q">Fim da revelação!</p><p class="muted">Feliz Natal, Confraria dos Modão.</p>`; $('#rvGo').hidden = true; confetti(200); return }
 const rec = ord[rvI]; $('#rvStage').innerHTML = `<p class="muted">${rvI + 1} de ${ord.length}</p><p class="q">Quem tirou <b style="font-weight:400;color:var(--coral)">${esc(rec)}</b>?</p>${guessOf(rec) ? `<p class="muted">Palpite de ${esc(rec)}: ${esc(guessOf(rec))}</p>` : ''}`; $('#rvGo').textContent = 'Revelar';
 $('#rvGo').dataset.stage = 'ask';
}
$('#rvGo').addEventListener('click', () => {
 const ord = rvOrder(); if (rvI < 0) { rvI = 0; renderRv(); return }
 if ($('#rvGo').dataset.stage === 'ask') { const rec = ord[rvI]; const giver = Object.keys(pairsOf(rvG)).find(k => pairsOf(rvG)[k] === rec); const st = $('#rvStage'); st.classList.add('drum'); if (!RM) window.som && window.som('suspense'); setTimeout(() => { st.classList.remove('drum'); const ok = guessOf(rec) && guessOf(rec) === giver; rvDone.add(rec); renderScore(); st.innerHTML = `<p class="muted">${esc(rec)} foi tirado por</p><p class="a">${esc(giver)}</p>${guessOf(rec) ? `<p>${ok ? '<span class="pill ok">Palpite certeiro! +1 ponto</span>' : '<span class="pill no">Errou o palpite</span>'}</p>` : ''}`; confetti(ok ? 160 : 70, ok ? 'palmasG' : 'palmas') }, RM ? 0 : 1400); $('#rvGo').dataset.stage = 'next'; $('#rvGo').textContent = 'Próximo'; return }
 rvI++; renderRv();
});
$('#rvReset').addEventListener('click', () => { rvI = -1; rvDone.clear(); renderRv(); renderScore() });
$('#rvG').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { rvG = b.dataset.g; rvI = -1; renderRv() } });
function renderScore() { const rows = []; ['adultos', 'criancas'].forEach(g => { const p = pairsOf(g); Object.keys(p).filter(rec => rvDone.has(rec)).forEach(rec => { const giver = Object.keys(p).find(k => p[k] === rec); const gs = guessOf(rec); if (gs) rows.push({ n: rec, ok: gs === giver }) }) }); $('#score').innerHTML = rows.length ? rows.sort((a, b) => b.ok - a.ok).map((r, i) => `<div class="r"><b>${i + 1}</b><span>${esc(r.n)}</span><span class="pill ${r.ok ? 'ok' : ''}">${r.ok ? '1 ponto' : 'palpitou'}</span></div>`).join('') + '' : `<p class="muted small">${list('palpites').length} palpites guardados. O placar vai se formando durante a revelação.</p>` }
/* roleta */
let wheelRot = 0;
function drawWheel() { const n = D.DESAFIOS.length, cols = ['#e8664d', '#f0b44c', '#3cc0b6', '#6f82d8', '#c95f86', '#2e9a73']; let s = ''; for (let i = 0; i < n; i++) { const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2; s += `<path d="M0 0L${(96 * Math.cos(a0)).toFixed(2)} ${(96 * Math.sin(a0)).toFixed(2)}A96 96 0 0 1 ${(96 * Math.cos(a1)).toFixed(2)} ${(96 * Math.sin(a1)).toFixed(2)}Z" fill="${cols[i % cols.length]}" stroke="#fff" stroke-width="1.5"/><text x="${(62 * Math.cos((a0 + a1) / 2)).toFixed(1)}" y="${(62 * Math.sin((a0 + a1) / 2)).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" style="font:800 13px Plus Jakarta Sans,sans-serif;fill:#fff">${i + 1}</text>` } s += '<circle r="16" fill="#fff"/><circle r="7" fill="#e8664d"/>'; $('#wheel').innerHTML = s }
$('#spin').addEventListener('click', () => { const n = D.DESAFIOS.length; const k = Math.floor(Math.random() * n); wheelRot += 360 * 5 + (360 - (k + .5) * 360 / n) - (wheelRot % 360); $('#wheel').style.transform = `rotate(${wheelRot}deg)`; $('#dare').textContent = '…'; setTimeout(() => { $('#dare').textContent = D.DESAFIOS[k]; confetti(40, 'ding') }, RM ? 0 : 3200); if (!RM) window.som && window.som('roleta') });
$('#beers').innerHTML = D.BEERS.map(b => `<div class="card"><div class="k">${ic('beer')}${esc(b[2])}</div><h3>${esc(b[0])}</h3><p style="margin:6px 0 0">${esc(b[1])}</p></div>`).join('');
on('amigo', () => { renderAm(); renderPistas(); renderPalp(); renderRv(); renderScore(); renderAgora() });
document.addEventListener('click', e => { if (e.target.closest('[data-who]')) openWho() });

/* ---------- casa ---------- */
const escFora = (d, t) => ((D.ESCALA_FORA || {})[d] || []).includes(D.ESCALA_TAREFAS[t][0]);
const escCels = () => { const L = []; D.DAYS.forEach((_, d) => D.ESCALA_TAREFAS.forEach((_, t) => { if (!escFora(d, t)) L.push([d, t]) })); return L };
function escFam(d, t) { const fs = turma().familias, ov = (S.config.escalas || {}).m || {}, v = ov[d + '_' + t]; return v && famById(v) ? v : fs[(d + t) % fs.length].id }
const famCor = f => AVC[Math.max(0, turma().familias.findIndex(x => x.id === f)) % AVC.length], famCurto = f => ((famById(f) || {}).nome || '').split(' e ')[0];
function renderEsc() {
 const fs = turma().familias, today = spDay(), di = D.DAYS.findIndex(d => d.d === today), cnt = {};
 $('#esc').innerHTML = D.DAYS.map((d, a) => { const nota = (D.ESCALA_NOTA || {})[a]; return `<div class="escd ${d.d === today ? 'today' : ''}"><div class="eh"><b>${d.w} ${d.n}</b>${nota ? `<span>${esc(nota)}</span>` : ''}</div><div class="et">${D.ESCALA_TAREFAS.map((t, ti) => { if (escFora(a, ti)) return ''; const f = escFam(a, ti); cnt[f] = (cnt[f] || 0) + 1; return `<button data-d="${a}" data-t="${ti}" aria-label="${esc(t[1])}, ${d.w} ${d.n}: ${esc(famName(f))}. Tocar para trocar"><span>${esc(t[1])}</span><b style="background:${famCor(f)}">${esc(famCurto(f))}</b></button>` }).join('')}</div></div>` }).join('');
 $('#escSoma').innerHTML = fs.map(f => `<span><i style="background:${famCor(f.id)}"></i>${esc(famCurto(f.id))}: ${cnt[f.id] || 0}</span>`).join('');
 const d0 = di < 0 ? 0 : di, t0 = D.ESCALA_TAREFAS.findIndex((_, t) => !escFora(d0, t));
 $('#escHoje').innerHTML = t0 < 0 ? 'Escalas da casa' : `${di < 0 ? 'No primeiro dia' : 'Hoje'}: ${esc(D.ESCALA_TAREFAS[t0][1].toLowerCase())} com <em>${esc(famName(escFam(d0, t0)))}</em>`;
}
$('#esc').addEventListener('click', e => {
 const b = e.target.closest('button[data-d]'); if (!b) return; const d = +b.dataset.d, t = +b.dataset.t, cur = escFam(d, t), day = D.DAYS[d];
 openSheet(`<p class="k">${ic('users')}${esc(day.w)} ${day.n}</p><h3>${esc(D.ESCALA_TAREFAS[t][1])}</h3><p class="muted small" style="margin:4px 0 12px">Quem fica com esta tarefa? A troca vale para todos.</p><div class="escpick">${turma().familias.map(f => `<button data-f="${esc(f.id)}" class="${f.id === cur ? 'on' : ''}"><i style="background:${famCor(f.id)}"></i>${esc(f.nome)}</button>`).join('')}</div>`, el => el.querySelector('.escpick').addEventListener('click', ev => { const x = ev.target.closest('button'); if (!x) return; closeSheet(); if (x.dataset.f === cur) return; patch('config', 'escalas', { m: { [d + '_' + t]: x.dataset.f } }); window.som && window.som('tic'); toast('Escala trocada', () => patch('config', 'escalas', { m: { [d + '_' + t]: cur } })) }));
});
function escTudo(novo, msg) { const ov = (S.config.escalas || {}).m || {}, antes = {}; escCels().forEach(([d, t]) => antes[d + '_' + t] = ov[d + '_' + t] || ''); patch('config', 'escalas', { m: novo }); toast(msg, () => patch('config', 'escalas', { m: antes })) }
$('#escSort').addEventListener('click', () => {
 const fs = turma().familias.map(f => f.id), C = escCels(); let m = {};
 for (let n = 0; n < 300; n++) { const saco = C.map((_, i) => fs[i % fs.length]); for (let i = saco.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[saco[i], saco[j]] = [saco[j], saco[i]] } m = {}; const dia = {}; let ok = true; C.forEach(([d, t], i) => { m[d + '_' + t] = saco[i]; const k = d + saco[i]; dia[k] = (dia[k] || 0) + 1; if (dia[k] > 2) ok = false }); if (ok) break }
 escTudo(m, 'Escala sorteada: mesma quantidade para cada família');
});
$('#escReset').addEventListener('click', () => { const m = {}; escCels().forEach(([d, t]) => m[d + '_' + t] = ''); escTudo(m, 'Escala voltou à sugestão') });

/* ---------- cardápio: votação até 16/12, com a parcial virando a prévia ---------- */
function votoAberto() { return Date.now() < Date.parse(D.VOTO_FIM) }
const votoOpen = new Set();
/* cardápio: a base (D.MENU e D.VOTO) mais o que a turma mudou em config.cardapio:
   v votos, s opções incluídas, r refeições incluídas, e textos trocados, x itens tirados. Todos podem mudar; cada mudança guarda quem fez. */
const cardCfg = () => S.config.cardapio || {};
const cardE = key => { const e = (cardCfg().e || {})[key]; return e && e.t ? e : null };
const cardX = key => !!(cardCfg().x || {})[key];
const cardPeso = n => /caf/i.test(n) ? 1 : /almo/i.test(n) ? 2 : /lanch|tarde|petisc/i.test(n) ? 3 : /jant/i.test(n) ? 4 : /ceia/i.test(n) ? 5 : 3.5;
const cardDias = () => D.MENU.map(x => x[0]);
function cardSlots(comFora) {
 const L = D.VOTO.map(v => ({ k: v[0], d: v[1], n0: v[2] })).concat(Object.entries(cardCfg().r || {}).filter(([, v]) => v && v.n && cardDias().includes(v.d)).map(([id, v]) => ({ k: 'r_' + id, d: v.d, n0: v.n, novo: 1, por: v.por || '' })));
 return L.map(s => { const e = cardE('m_' + s.k); return { ...s, n: e ? e.t : s.n0, fora: cardX('m_' + s.k) } }).filter(s => comFora || !s.fora);
}
function cardFixos(d, comFora) {
 const ms = (D.MENU.find(x => x[0] === d) || [, []])[1].filter(m => !D.VOTO.some(v => v[1] === d && (v[2] === m[0] || (v[2] === 'Ceia' && m[0] === 'Jantar'))));
 return ms.map(m => { const key = 'f_' + slug(d) + '_' + slug(m[0]), e = cardE(key); return { key, d, n: m[0], t0: m[1], t: e ? e.t : m[1], por: e ? e.por || '' : '', fora: cardX(key) } }).filter(m => comFora || !m.fora);
}
function votoDe(k, comFora) {
 const cv = cardCfg(), base = (D.VOTO.find(x => x[0] === k) || [, , , []])[3].map((t, i) => { const key = k + '_o' + i, e = cardE(key); return { id: 'o' + i, key, t0: t, t: e ? e.t : t, ed: e ? e.por || 'alguém' : '', fora: cardX(key) } });
 const sug = Object.entries(cv.s || {}).filter(([, v]) => v && v.k === k && v.t).map(([id, v]) => ({ id: 's_' + id, sid: id, t: v.t, por: v.por || '' }));
 const todas = base.concat(sug), ops = todas.filter(o => !o.fora), quem = {}; ops.forEach(o => quem[o.id] = []);
 Object.entries(cv.v || {}).forEach(([p, m]) => { const o = m && m[k]; if (o && quem[o]) quem[o].push(p) });
 let lider = ops[0] || null, tot = 0; ops.forEach(o => { tot += quem[o.id].length; if (quem[o.id].length > quem[lider.id].length) lider = o });
 const meu = ME ? ((cv.v || {})[slug(ME)] || {})[k] || '' : '';
 return { ops: comFora ? todas : ops, quem, lider, tot, meu: quem[meu] ? meu : '' };
}
function votoMeus() { return ME ? cardSlots().filter(x => votoDe(x.k).meu).length : 0 }
function renderMenu() {
 const aberto = votoAberto(), nomes = {}; D.PEOPLE.forEach(p => nomes[slug(p.n)] = p.n);
 const slots = cardSlots(), votaram = Object.entries(cardCfg().v || {}).filter(([, m]) => m && Object.values(m).some(Boolean)).length;
 const livre = 'Todos podem incluir refeição, sugerir, mudar ou tirar opções: toque em Editar dentro da refeição.';
 $('#votoTopo').innerHTML = aberto ? `<div class="k">${ic('fork')}Votação do cardápio</div><h3>Aberta até quarta, 16/12</h3><p class="small muted" style="margin:4px 0 10px">Cada pessoa tem um voto por refeição e pode trocar quando quiser. O que está na frente já aparece como prévia. ${livre}</p><div class="vtnum"><span><b>${ME ? votoMeus() : 0} de ${slots.length}</b>${ME ? 'refeições com seu voto' : 'escolha quem é você para votar'}</span><span><b>${votaram} de ${D.PEOPLE.length}</b>pessoas já votaram</span></div>` : `<div class="k">${ic('fork')}Cardápio da turma</div><h3>Votação encerrada em 16/12</h3><p class="small muted" style="margin:4px 0 0">Este é o cardápio escolhido. ${votaram} de ${D.PEOPLE.length} pessoas votaram. O cardápio continua aberto para ajustes: toque em Editar dentro da refeição.</p>`;
 const tirados = cardSlots(true).filter(s => s.fora).length + cardDias().reduce((a, d) => a + cardFixos(d, true).filter(m => m.fora).length, 0);
 $('#menu').innerHTML = cardDias().map(d => {
  const itens = cardFixos(d).map(m => ({ p: cardPeso(m.n), fx: m })).concat(slots.filter(s => s.d === d).map(s => ({ p: cardPeso(s.n), sl: s }))).map((x, i) => ({ ...x, i })).sort((a, b) => a.p - b.p || a.i - b.i);
  return `<div class="card"><h3>${d}</h3>${itens.map(({ fx, sl }) => { if (fx) return `<div class="meal fx"><b>${esc(fx.n)}</b><span>${esc(fx.t)}</span><button class="mled" data-fx="${esc(fx.key)}" data-d="${esc(d)}" aria-label="Editar ${esc(fx.n)} de ${esc(d)}">${ic('edit')}</button></div>`;
   const r = votoDe(sl.k), mx = Math.max(1, ...r.ops.map(o => r.quem[o.id].length));
   return `<details class="vt" data-k="${esc(sl.k)}" ${votoOpen.has(sl.k) ? 'open' : ''}><summary><b>${esc(sl.n)}</b><span>${r.lider ? esc(r.lider.t) : 'sem opções ainda'}</span><em class="${r.meu ? 'ok' : ''}">${r.tot ? r.tot + (r.tot > 1 ? ' votos' : ' voto') : aberto ? 'votar' : 'sem votos'}</em></summary><div class="vto">${r.ops.map(o => { const n = r.quem[o.id].length; return `<button data-o="${esc(o.id)}" class="${r.meu === o.id ? 'on' : ''}" ${aberto ? '' : 'disabled'} aria-pressed="${r.meu === o.id}"><i style="width:${n ? Math.max(8, n / mx * 100) : 0}%"></i><span>${esc(o.t)}${o.por ? `<small>sugestão de ${esc(o.por.split(' ')[0])}</small>` : o.ed ? `<small>editado por ${esc(o.ed.split(' ')[0])}</small>` : ''}</span><span class="likes">${r.quem[o.id].slice(0, 5).map(p => nomes[p] ? av(nomes[p]) : '').join('')}</span><b>${n}</b></button>` }).join('')}${aberto ? `<form class="vts"><input class="inp" maxlength="60" placeholder="Sugerir outra opção" aria-label="Sugerir outra opção para ${esc(sl.n)} de ${d}"><button class="btn ghost" aria-label="Enviar sugestão">${ic('plus')}</button></form>` : ''}<div class="vtf">${sl.novo && sl.por ? `<span class="small muted">Refeição incluída por ${esc(sl.por.split(' ')[0])}</span>` : '<span></span>'}<button class="btn ghost sm" data-ed="${esc(sl.k)}">${ic('edit')}Editar</button></div></div></details>` }).join('')}<button class="mladd" data-add="${esc(d)}">${ic('plus')}Incluir refeição</button></div>` }).join('') + (tirados ? `<button class="btn ghost sm" id="cardRest" style="justify-self:start">${tirados} ${tirados === 1 ? 'refeição tirada' : 'refeições tiradas'}: ver e restaurar</button>` : '');
}
const cardQuem = () => { if (!ME) { openWho(); return false } return true };
const cardReg = () => ({ por: ME, ts: Date.now() });
/* folha: editar uma refeição que está em votação */
function cardEditar(k) {
 const sl = cardSlots(true).find(s => s.k === k); if (!sl) return; const r = votoDe(k, true), tem = cardE('m_' + k) || r.ops.some(o => o.ed || o.fora);
 openSheet(`<p class="k">${ic('fork')}${esc(sl.d)}</p><h3>Editar refeição</h3><p class="muted small" style="margin:0 0 12px">A mudança vale para todos na hora. Os votos de uma opção continuam nela quando o texto muda.</p><form id="erF" class="erf"><label>Nome da refeição<input class="inp" id="erN" maxlength="30" value="${esc(sl.n)}" required></label><p class="erl">Opções</p><div id="erO">${r.ops.map(o => { const n = (r.quem[o.id] || []).length; return `<div class="ero${o.fora ? ' fora' : ''}" data-id="${esc(o.id)}"><input class="inp" maxlength="60" value="${esc(o.t)}" aria-label="Texto da opção"><span>${o.fora ? 'tirada' : n ? n + (n > 1 ? ' votos' : ' voto') : ''}</span><button type="button" class="btn ghost sm" data-rm>${o.fora ? 'Voltar' : 'Tirar'}</button></div>` }).join('')}</div><label>Nova opção<input class="inp" id="erNew" maxlength="60" placeholder="Ex.: Moqueca com arroz"></label><div class="fpgb"><button class="btn">Salvar</button>${tem ? '<button type="button" class="btn ghost" id="erRes">Voltar ao original</button>' : ''}<button type="button" class="btn ghost" id="erDel">Tirar esta refeição</button></div></form>`, el => {
  el.querySelector('#erO').addEventListener('click', ev => { const b = ev.target.closest('[data-rm]'); if (!b) return; const row = b.closest('.ero'), f = row.classList.toggle('fora'); b.textContent = f ? 'Voltar' : 'Tirar'; row.querySelector('span').textContent = f ? 'tirada' : '' });
  el.querySelector('#erF').addEventListener('submit', ev => {
   ev.preventDefault(); const P = { e: {}, x: {}, s: {} }, nome = el.querySelector('#erN').value.trim().slice(0, 30); if (!nome) return;
   if (nome !== sl.n) P.e['m_' + k] = nome === sl.n0 ? '' : { t: nome, ...cardReg() };
   let vivas = 0; const textos = [];
   el.querySelectorAll('.ero').forEach(row => { const o = r.ops.find(q => q.id === row.dataset.id), fora = row.classList.contains('fora'), t = row.querySelector('input').value.trim().slice(0, 60) || o.t; if (!fora) { vivas++; textos.push(t.toLowerCase()) }
    if (o.sid) { if (fora) P.s[o.sid] = { t: '' }; else if (t !== o.t) P.s[o.sid] = { t } }
    else { if (fora !== !!o.fora) P.x[o.key] = fora ? cardReg() : ''; if (t !== o.t) P.e[o.key] = t === o.t0 ? '' : { t, ...cardReg() } } });
   const nv = el.querySelector('#erNew').value.trim().slice(0, 60);
   if (nv) { if (textos.includes(nv.toLowerCase())) { toast('Essa opção já está na lista'); return } if (vivas >= 8) { toast('Já são 8 opções nesta refeição'); return } P.s[uid('s')] = { k, t: nv, ...cardReg() } }
   Object.keys(P).forEach(q => { if (!Object.keys(P[q]).length) delete P[q] }); closeSheet(); if (!Object.keys(P).length) return;
   patch('config', 'cardapio', P); votoOpen.add(k); window.som && window.som('tic'); toast('Refeição atualizada');
  });
  const res = el.querySelector('#erRes'); if (res) res.addEventListener('click', () => { const P = { e: { ['m_' + k]: '' }, x: {} }; r.ops.forEach(o => { if (o.key) { P.e[o.key] = ''; P.x[o.key] = '' } }); closeSheet(); patch('config', 'cardapio', P); toast('Voltou ao original. As opções incluídas pela turma continuam.') });
  el.querySelector('#erDel').addEventListener('click', () => { closeSheet(); patch('config', 'cardapio', { x: { ['m_' + k]: cardReg() } }); votoOpen.delete(k); toast('Refeição tirada do cardápio', () => patch('config', 'cardapio', { x: { ['m_' + k]: '' } })) });
 });
}
/* folha: refeição fixa (sem votação) */
function cardEditarFixo(key, d) {
 const m = cardFixos(d, true).find(x => x.key === key); if (!m) return;
 openSheet(`<p class="k">${ic('fork')}${esc(d)} · ${esc(m.n)}</p><h3>Editar refeição</h3><form id="efF" class="erf"><label>O que vai ser<input class="inp" id="efT" maxlength="60" value="${esc(m.t)}" required></label><div class="fpgb"><button class="btn">Salvar</button><button type="button" class="btn ghost" id="efV">Colocar em votação</button><button type="button" class="btn ghost" id="efD">Tirar</button></div></form>`, el => {
  const txt = () => el.querySelector('#efT').value.trim().slice(0, 60);
  el.querySelector('#efF').addEventListener('submit', ev => { ev.preventDefault(); const t = txt(); closeSheet(); if (!t || t === m.t) return; patch('config', 'cardapio', { e: { [key]: t === m.t0 ? '' : { t, ...cardReg() } } }); toast('Refeição atualizada') });
  el.querySelector('#efV').addEventListener('click', () => { const t = txt() || m.t, id = uid('r'), sid = uid('s'); closeSheet(); patch('config', 'cardapio', { x: { [key]: cardReg() }, r: { [id]: { d, n: m.n, ...cardReg() } }, s: { [sid]: { k: 'r_' + id, t, ...cardReg() } } }); votoOpen.add('r_' + id); toast('Agora está em votação. Sugira outras opções.') });
  el.querySelector('#efD').addEventListener('click', () => { closeSheet(); patch('config', 'cardapio', { x: { [key]: cardReg() } }); toast('Refeição tirada do cardápio', () => patch('config', 'cardapio', { x: { [key]: '' } })) });
 });
}
/* folha: incluir refeição */
function cardNova(d) {
 openSheet(`<p class="k">${ic('fork')}Cardápio</p><h3>Incluir refeição</h3><p class="muted small" style="margin:0 0 12px">Ela entra na votação para todos. Depois é só sugerir mais opções.</p><form id="nrF" class="erf"><label>Dia<select class="inp" id="nrD">${cardDias().map(x => `<option${x === d ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label><label>Refeição<input class="inp" id="nrN" maxlength="30" list="nrL" placeholder="Ex.: Lanche da tarde" required><datalist id="nrL"><option>Café<option>Almoço<option>Lanche da tarde<option>Petiscos<option>Jantar<option>Ceia<option>Sobremesa</datalist></label><label>Primeira opção<input class="inp" id="nrO" maxlength="60" placeholder="Ex.: Bolo de cenoura e café"></label><div class="fpgb"><button class="btn">Incluir</button></div></form>`, el => el.querySelector('#nrF').addEventListener('submit', ev => {
  ev.preventDefault(); const dd = el.querySelector('#nrD').value, n = el.querySelector('#nrN').value.trim().slice(0, 30), o = el.querySelector('#nrO').value.trim().slice(0, 60); if (!n) return;
  if (cardSlots().filter(s => s.d === dd).length + cardFixos(dd).length >= 8) { toast('Este dia já tem 8 refeições'); return }
  const id = uid('r'), P = { r: { [id]: { d: dd, n, ...cardReg() } } }; if (o) { const sid = uid('s'); P.s = { [sid]: { k: 'r_' + id, t: o, ...cardReg() } }; P.v = { [slug(ME)]: { ['r_' + id]: 's_' + sid } } }
  closeSheet(); patch('config', 'cardapio', P); votoOpen.add('r_' + id); window.som && window.som('tic'); toast('Refeição incluída na votação', () => patch('config', 'cardapio', { x: { ['m_r_' + id]: cardReg() } }));
 }));
}
/* folha: o que foi tirado */
function cardTirados() {
 const L = cardSlots(true).filter(s => s.fora).map(s => ({ key: 'm_' + s.k, t: `${s.d} · ${s.n}` })).concat(cardDias().flatMap(d => cardFixos(d, true).filter(m => m.fora).map(m => ({ key: m.key, t: `${d} · ${m.n}: ${m.t}` }))));
 openSheet(`<p class="k">${ic('fork')}Cardápio</p><h3>Refeições tiradas</h3><div class="erf">${L.map(x => { const q = (cardCfg().x || {})[x.key] || {}; return `<div class="ero"><span class="ert"><b>${esc(x.t)}</b>${q.por ? `<small>tirada por ${esc(String(q.por).split(' ')[0])}</small>` : ''}</span><button class="btn ghost sm" data-rest="${esc(x.key)}">Restaurar</button></div>` }).join('') || '<p class="muted">Nada foi tirado.</p>'}</div>`, el => el.addEventListener('click', ev => { const b = ev.target.closest('[data-rest]'); if (!b) return; patch('config', 'cardapio', { x: { [b.dataset.rest]: '' } }); closeSheet(); toast('Refeição de volta ao cardápio') }));
}
$('#menu').addEventListener('toggle', e => { const d = e.target.closest && e.target.closest('details.vt'); if (d) d.open ? votoOpen.add(d.dataset.k) : votoOpen.delete(d.dataset.k) }, true);
$('#menu').addEventListener('click', e => {
 const ed = e.target.closest('[data-ed]'), fx = e.target.closest('[data-fx]'), ad = e.target.closest('[data-add]');
 if (ed || fx || ad) { e.preventDefault(); if (!cardQuem()) return; if (ed) cardEditar(ed.dataset.ed); else if (fx) cardEditarFixo(fx.dataset.fx, fx.dataset.d); else cardNova(ad.dataset.add); return }
 if (e.target.closest('#cardRest')) { cardTirados(); return }
 const b = e.target.closest('.vto > button'); if (!b || !votoAberto()) return; if (!ME) { openWho(); return }
 const k = b.closest('details').dataset.k, r = votoDe(k), o = r.meu === b.dataset.o ? '' : b.dataset.o;
 patch('config', 'cardapio', { v: { [slug(ME)]: { [k]: o } } }); window.som && window.som(o ? 'tic' : 'tac');
});
$('#menu').addEventListener('submit', e => {
 e.preventDefault(); const f = e.target.closest('.vts'); if (!f || !votoAberto()) return; if (!ME) { openWho(); return }
 const t = f.querySelector('input').value.trim().slice(0, 60); if (!t) return; const k = f.closest('details').dataset.k, r = votoDe(k);
 if (r.ops.some(o => o.t.toLowerCase() === t.toLowerCase())) { toast('Essa opção já está na lista'); return }
 if (r.ops.length >= 8) { toast('Já são 8 opções nesta refeição'); return }
 const id = uid('s'); patch('config', 'cardapio', { s: { [id]: { k, t, por: ME, ts: Date.now() } }, v: { [slug(ME)]: { [k]: 's_' + id } } }); window.som && window.som('tic'); toast('Sugestão incluída, com o seu voto');
});
renderMenu();

/* ---------- quartos ---------- */
const QSALA = 'sala', nomeCurto = n => { const x = String(n || '').replace(/ \(.*\)/, ''); return /^(Maria|Anne) /.test(x) ? x : x.split(' ')[0] };
function quartoDe(n) { const cq = S.config.quartos || {}, v = (cq.p || {})[slug(n)]; if (v && (v === QSALA || D.QUARTOS.some(q => q[0] === v))) return v; const pe = D.PEOPLE.find(x => x.n === n), i = turma().familias.findIndex(f => f.id === (pe || {}).f); return (D.QUARTOS[Math.max(0, i) % D.QUARTOS.length] || D.QUARTOS[0])[0] }
const quartoInfo = id => { const r = ((S.config.quartos || {}).r || {})[id] || {}; return { n: r.n || (D.QUARTOS.find(q => q[0] === id) || [, 'Sala ou colchão extra'])[1], c: r.c || '' } };
function renderQuartos() {
 const ids = D.QUARTOS.map(q => q[0]).concat(D.PEOPLE.some(p => quartoDe(p.n) === QSALA) ? [QSALA] : []);
 $('#quartos').innerHTML = ids.map(id => { const q = quartoInfo(id), ps = D.PEOPLE.filter(p => quartoDe(p.n) === id); return `<div class="qrt"><button class="qh" data-q="${id}" aria-label="Editar ${esc(q.n)}"><b>${esc(q.n)}</b><span>${esc(q.c || (id === QSALA ? 'Para quem não coube nos quartos' : 'Toque para descrever as camas'))}</span><em>${ps.length} ${ps.length === 1 ? 'pessoa' : 'pessoas'}</em></button><div class="qp">${ps.map(p => `<button data-qp="${esc(p.n)}">${av(p.n)}${esc(nomeCurto(p.n))}</button>`).join('') || '<span class="small muted">Ninguém aqui ainda.</span>'}</div></div>` }).join('');
}
$('#quartos').addEventListener('click', e => {
 const h = e.target.closest('[data-q]'), pb = e.target.closest('[data-qp]');
 if (pb) { const n = pb.dataset.qp, cur = quartoDe(n); openSheet(`<p class="k">${ic('key')}Quartos</p><h3>Onde dorme ${esc(n.replace(/ \(.*\)/, ''))}?</h3><div class="escpick" style="margin-top:12px">${D.QUARTOS.map(q => q[0]).concat([QSALA]).map(id => `<button data-f="${id}" class="${id === cur ? 'on' : ''}">${esc(quartoInfo(id).n)}</button>`).join('')}</div>`, el => el.querySelector('.escpick').addEventListener('click', ev => { const x = ev.target.closest('button'); if (!x) return; closeSheet(); if (x.dataset.f === cur) return; patch('config', 'quartos', { p: { [slug(n)]: x.dataset.f } }); window.som && window.som('tic'); toast('Quarto trocado', () => patch('config', 'quartos', { p: { [slug(n)]: cur } })) })); return }
 if (h && h.dataset.q !== QSALA) { const id = h.dataset.q, q = quartoInfo(id); openSheet(`<p class="k">${ic('key')}Quartos</p><h3>${esc(q.n)}</h3><form id="qForm" style="margin-top:10px"><label class="lb" for="qN">Nome do quarto</label><input class="inp" id="qN" maxlength="30" value="${esc(q.n)}"><label class="lb" for="qC">Camas</label><input class="inp" id="qC" maxlength="60" placeholder="Ex.: 1 de casal, 1 beliche e berço" value="${esc(q.c)}"><button class="btn" style="width:100%;margin-top:12px">Salvar</button></form>`, el => el.querySelector('#qForm').addEventListener('submit', ev => { ev.preventDefault(); patch('config', 'quartos', { r: { [id]: { n: el.querySelector('#qN').value.trim().slice(0, 30), c: el.querySelector('#qC').value.trim().slice(0, 60) } } }); closeSheet() })) }
});
function quartosTudo(novo, msg) { const antes = {}; D.PEOPLE.forEach(p => antes[slug(p.n)] = ((S.config.quartos || {}).p || {})[slug(p.n)] || ''); patch('config', 'quartos', { p: novo }); toast(msg, () => patch('config', 'quartos', { p: antes })) }
$('#qSort').addEventListener('click', () => { const fs = turma().familias.map(f => f.id), qs = D.QUARTOS.map(q => q[0]); for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[qs[i], qs[j]] = [qs[j], qs[i]] } const m = {}; D.PEOPLE.forEach(p => m[slug(p.n)] = qs[Math.max(0, fs.indexOf(p.f)) % qs.length]); quartosTudo(m, 'Quartos sorteados entre as famílias'); confetti(40, 'boa') });
$('#qReset').addEventListener('click', () => { const m = {}; D.PEOPLE.forEach(p => m[slug(p.n)] = ''); quartosTudo(m, 'Quartos voltaram à sugestão') });

/* ---------- telefones da turma ---------- */
const foneLimpo = t => { let d = String(t || '').replace(/\D/g, ''); if (d.length === 10 || d.length === 11) d = '55' + d; return d.length === 12 || d.length === 13 ? d : '' };
const foneBonito = d => d ? `(${d.slice(2, 4)}) ${d.slice(4, d.length - 4)}-${d.slice(-4)}` : '';
function fonesLinhas(gente) { const fo = S.config.fones || {}; return gente.map(p => { const d = foneLimpo(fo[slug(p.n)]); return `<div class="fn">${av(p.n)}<span><b>${esc(p.n.replace(/ \(.*\)/, ''))}</b><span>${d ? foneBonito(d) : 'sem número'}</span></span><div class="fa">${d ? `<a class="btn ghost sm" href="tel:+${d}" aria-label="Ligar para ${esc(p.n)}">Ligar</a><a class="btn sm" href="https://wa.me/${d}" target="_blank" rel="noopener" aria-label="WhatsApp de ${esc(p.n)}">WhatsApp</a>` : ''}<button class="btn ghost sm" data-fone="${esc(p.n)}" aria-label="${d ? 'Editar' : 'Adicionar'} telefone de ${esc(p.n)}">${d ? ic('edit') : 'Adicionar'}</button></div></div>` }).join('') }
function renderFones() {
 const gente = D.PEOPLE.filter(p => p.k === 'a' || p.k === 't');
 const html = `<div class="k">${ic('users')}Telefones da turma</div><h3>Ligar ou chamar no WhatsApp</h3><p class="small muted" style="margin:2px 0 8px">Cada um coloca o seu. Os números ficam só no app da turma.</p><div class="fones">${fonesLinhas(gente)}</div>`;
 ['#fonesSos', '#fonesTurma'].forEach(id => { const el = $(id); if (el) el.innerHTML = html });
}
document.addEventListener('click', e => {
 const b = e.target.closest('[data-fone]'); if (!b) return; const n = b.dataset.fone, cur = foneLimpo((S.config.fones || {})[slug(n)]);
 openSheet(`<p class="k">${ic('users')}Telefones da turma</p><h3>${esc(n.replace(/ \(.*\)/, ''))}</h3><form id="fnForm" style="margin-top:10px"><label class="lb" for="fnIn">Celular com DDD</label><input class="inp" id="fnIn" type="tel" inputmode="tel" autocomplete="off" maxlength="20" placeholder="(44) 99999-9999" value="${cur ? foneBonito(cur) : ''}"><p class="small muted" id="fnMsg" style="margin:6px 0 0"></p><button class="btn" style="width:100%;margin-top:12px">Salvar</button>${cur ? '<button type="button" class="btn ghost" id="fnDel" style="width:100%;margin-top:8px">Tirar o número</button>' : ''}</form>`, el => {
  el.querySelector('#fnForm').addEventListener('submit', ev => { ev.preventDefault(); const d = foneLimpo(el.querySelector('#fnIn').value); if (!d) { el.querySelector('#fnMsg').textContent = 'Confira o número: DDD mais 8 ou 9 dígitos.'; return } patch('config', 'fones', { [slug(n)]: d }); closeSheet(); toast('Telefone salvo') });
  const dl = el.querySelector('#fnDel'); dl && dl.addEventListener('click', () => { patch('config', 'fones', { [slug(n)]: '' }); closeSheet(); toast('Número tirado', () => patch('config', 'fones', { [slug(n)]: cur })) });
 });
});

/* ---------- avisos da turma ---------- */
let avVisto = LS.get('avVisto', 0), avPronto = false, avTocado = 0;
const avLista = () => Object.entries((S.config.avisos || {}).a || {}).filter(([, v]) => v && v.t && v.ts).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.ts - a.ts).slice(0, 30);
function avQuando(ts) { const m = Math.round((Date.now() - ts) / 6e4), d = new Date(ts); return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : spDay(d) === spDay() ? `hoje ${hm(d)}` : `${dmy(d)} ${hm(d)}` }
function renderAvisos() {
 const L = avLista(), linha = a => `<div class="av1 ${a.ts > avVisto && a.por !== ME ? 'novo' : ''}">${av(a.por || '?')}<span><b>${esc((a.por || 'Alguém').replace(/ \(.*\)/, '').split(' ')[0])}<i>${avQuando(a.ts)}</i></b><span>${esc(a.t)}</span></span>${a.por === ME ? `<button class="del" data-avx="${esc(a.id)}" aria-label="Apagar aviso">${ic('x')}</button>` : ''}</div>`;
 $('#avList').innerHTML = L.length ? L.slice(0, 3).map(linha).join('') + (L.length > 3 ? `<details class="avmais"><summary>Ver anteriores (${L.length - 3})</summary>${L.slice(3).map(linha).join('')}</details>` : '') : '<p class="small muted" style="margin:0 0 10px">Nenhum aviso ainda. Use para recados curtos do dia: horário de saída, o que faltou, onde a turma está.</p>';
 const novo = L.find(a => a.ts > avVisto && a.por !== ME);
 if (novo && avPronto && firstPull && novo.ts > avTocado) { avTocado = novo.ts; toast(`${(novo.por || 'Aviso').replace(/ \(.*\)/, '').split(' ')[0]}: ${novo.t}`); window.som && window.som('ding') }
 if (L.length && curView === 'inicio' && avPronto) { avVisto = Math.max(avVisto, L[0].ts); LS.set('avVisto', avVisto) }
}
$('#avForm').addEventListener('submit', e => { e.preventDefault(); if (!ME) { openWho(); return } const i = $('#avIn'), t = i.value.trim().slice(0, 140); if (!t) return; const ts = Date.now(); avVisto = ts; LS.set('avVisto', ts); patch('config', 'avisos', { a: { [uid('v')]: { t, por: ME, ts } } }); i.value = ''; window.som && window.som('tic') });
$('#avList').addEventListener('click', e => { const b = e.target.closest('[data-avx]'); if (!b) return; const id = b.dataset.avx, old = ((S.config.avisos || {}).a || {})[id]; patch('config', 'avisos', { a: { [id]: { t: '' } } }); toast('Aviso apagado', () => patch('config', 'avisos', { a: { [id]: { t: old.t } } })) });
setTimeout(() => { avPronto = true; renderAvisos() }, 6000);
renderQuartos(); renderFones(); renderAvisos();

/* ---------- dia de chuva ---------- */
function renderChuva() {
 const sai = D.PLACES.filter(p => (p.tags || []).includes('chuva'));
 $('#chuva').innerHTML = `<div class="card chv"><div class="k">${ic('w-chuva')}Plano anti-tédio</div><h3>Choveu? A casa vira parque</h3><p class="small muted" style="margin:4px 0 12px">Ideias testadas para sete crianças de 1 a 15 anos presas em casa. Sem saber por onde começar, sorteie uma.</p><div class="chvr" id="chvR" hidden></div><div class="row"><button class="btn" id="chvGo">${ic('dice')}Sortear uma brincadeira</button></div></div>`
  + D.CHUVA.map(([h, sub, l]) => `<div class="card"><h3>${esc(h)}</h3><p class="small muted" style="margin:2px 0 6px">${esc(sub)}</p><ul class="ul">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')
  + `<div class="card"><h3>Um dia de chuva, do começo ao fim</h3>${D.CHUVA_DIA.map(m => `<div class="meal"><b>${esc(m[0])}</b><span>${esc(m[1])}</span></div>`).join('')}</div>`
  + `<div class="card"><h3>Saídas cobertas</h3><p class="small muted" style="margin:2px 0 6px">Para quando a casa ficar pequena.</p>${sai.map(p => `<div class="meal"><b>${esc(p.area || '')}</b><span>${esc(p.n)}</span></div>`).join('')}<div class="row" style="margin-top:10px"><button class="btn ghost" id="chvX">${ic('compass')}Ver no Explorar</button></div></div>`
  + `<div class="card"><h3>Combinados</h3><ul class="ul">${D.CHUVA_REGRAS.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="row" style="margin-top:10px"><button class="btn ghost" id="chvK">${ic('check')}Kit de chuva no checklist</button></div></div>`;
}
renderChuva();
$('#chuva').addEventListener('click', e => {
 if (e.target.closest('#chvGo')) { const g = D.CHUVA[Math.floor(Math.random() * D.CHUVA.length)], t = g[2][Math.floor(Math.random() * g[2].length)], r = $('#chvR'); r.hidden = false; r.innerHTML = `<span>${esc(g[0])}</span><b>${esc(t)}</b>`; r.classList.remove('in'); void r.offsetWidth; r.classList.add('in'); confetti(40, 'boa'); return }
 if (e.target.closest('#chvX')) { xF.add('chuva'); xCat = 'todos'; go('explorar'); renderX(); return }
 if (e.target.closest('#chvK')) { ckCat = 'jogos'; go('check', 'familia'); renderCheck() }
});
let churrasList = [];
const CH_F = [0, .7, 1, 1.3], CH_BEER = [0, 2, 4, 7], CH_C = ['não come', 'pouco', 'normal', 'muito'], CH_B = ['não bebe', 'pouco', 'normal', 'muito'];
const chDef = p => ({ c: p.k === 'b' || /^[1-3] ano/.test(p.age || '') ? 1 : 2, b: p.k === 'a' ? 2 : 0 });
const chOf = p => { const d = chDef(p), m = ((S.config.churras || {}).m || {})[slug(p.n)] || {}; const lv = v => Number.isInteger(v) && v >= 0 && v <= 3; return { c: lv(m.c) ? m.c : d.c, b: p.k === 'a' ? (lv(m.b) ? m.b : d.b) : 0 } };
function churras() {
 const f = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR'); let carne = 0, a = 0, c = 0, pres = 0, latas = 0, semCerveja = 0, nE = 0, nB = 0, fam = '';
 $('#cPeople').innerHTML = `<div class="cpr cph" aria-hidden="true"><span></span><span>${ic('flame')}Come</span><span>${ic('beer')}Cerveja</span></div>` + PEOPLE.map(p => {
  const L = chOf(p), adulto = p.k === 'a' || p.k === 't', F = CH_F[L.c];
  carne += (adulto ? .45 : p.k === 'b' ? .1 : .2) * F; if (adulto) a += F; else c += F;
  if (L.c > 0) nE++; if (L.b > 0) nB++; const aqui = L.c > 0 || L.b > 0; if (aqui) { pres++; if (!L.b) semCerveja++ } latas += CH_BEER[L.b];
  const head = p.f !== fam ? `<p class="cpf">${esc(famName(p.f))}</p>` : ''; fam = p.f; const nm = p.n.replace(/ \(.*\)/, '');
  return `${head}<div class="cpr"><span class="nm">${av(p.n)}<span>${esc(nm)}</span></span><button type="button" class="lv" data-ch="${esc(p.n)}" data-k="c" data-v="${L.c}" aria-label="${esc(nm)}: comida, ${CH_C[L.c]}. Toque para mudar">${CH_C[L.c]}</button>${p.k === 'a' ? `<button type="button" class="lv" data-ch="${esc(p.n)}" data-k="b" data-v="${L.b}" aria-label="${esc(nm)}: cerveja, ${CH_B[L.b]}. Toque para mudar">${CH_B[L.b]}</button>` : '<span class="lv none"></span>'}</div>`
 }).join('');
 $('#cSum').textContent = `${nE} ${nE === 1 ? 'pessoa come' : 'pessoas comem'} · ${nB} ${nB === 1 ? 'bebe' : 'bebem'} cerveja`;
 const rows = [['Carne bovina (picanha, maminha, fraldinha)', f(carne * .6) + ' kg'], ['Linguiça', f(carne * .2) + ' kg'], ['Frango (coxinha da asa, coração)', f(carne * .2) + ' kg'], ['Pão de alho', Math.ceil(a * 1.5 + c) + ' un'], ['Pão francês', Math.ceil((a + c) * 1.5) + ' un'], ['Farofa pronta', f((a + c) * .04) + ' kg'], ['Tomate e cebola (vinagrete)', f((a + c) * .12) + ' kg'], ['Carvão', Math.ceil(carne) + ' kg'], ['Gelo', pres + ' kg'], ['Cerveja', latas + ' latas'], ['Refrigerante e suco', f(semCerveja * .7 + pres * .3) + ' L'], ['Água', f(pres * .5) + ' L']];
 churrasList = rows.map(r => r[0].split(' (')[0] + ' ' + r[1]); $('#cT').innerHTML = rows.map(r => `<tr><td>${r[0]}</td><td class="n">${r[1]}</td></tr>`).join('')
}
$('#cPeople').addEventListener('click', e => { const b = e.target.closest('[data-ch]'); if (!b) return; const p = person(b.dataset.ch); if (!p) return; const k = b.dataset.k, cur = chOf(p)[k]; patch('config', 'churras', { m: { [slug(p.n)]: { [k]: (cur + 1) % 4 } } }) });
$('#cAdd').addEventListener('click', async () => { for (const t of churrasList) await save('compras', uid('c'), { txt: 'Churrasco: ' + t, ok: false, ts: Date.now() }); toast('Itens na lista do mercado'); setSub('cmTabs', 'compras') });
function renderComp() { const L = list('compras').filter(x => x.txt).sort((a, b) => (a.ok - b.ok) || ((a.ts || 0) - (b.ts || 0))); const pend = L.filter(x => !x.ok).length; $('#cList').innerHTML = L.length ? `<p class="small muted" style="margin:6px 0">${pend} para pegar · ${L.length - pend} no carrinho</p>` + L.map(x => `<label class="it ${x.ok ? 'done' : ''}"><input type="checkbox" data-id="${esc(x.id)}" ${x.ok ? 'checked' : ''}><span>${esc(x.txt)}</span><button class="del" data-rmc="${esc(x.id)}" aria-label="Tirar ${esc(x.txt)}">${ic('x')}</button></label>`).join('') : '<div class="empty">Lista vazia. Toque nas sugestões ou escreva um item.</div>' }
$('#sug').innerHTML = D.SUG.map(s => `<button type="button">+ ${esc(s)}</button>`).join('');
$('#sug').addEventListener('click', e => { const b = e.target.closest('button'); if (b) save('compras', uid('c'), { txt: b.textContent.slice(2), ok: false, ts: Date.now() }) });
$('#fc').addEventListener('submit', e => { e.preventDefault(); const t = $('#cIn').value.trim().slice(0, 60); if (!t) return; save('compras', uid('c'), { txt: t, ok: false, ts: Date.now() }); $('#cIn').value = '' });
$('#cList').addEventListener('change', e => { const i = e.target.closest('input[data-id]'); if (!i) return; const x = S.compras[i.dataset.id]; if (x) save('compras', i.dataset.id, { ...clean(x), ok: i.checked }) });
$('#cList').addEventListener('click', e => { const b = e.target.closest('[data-rmc]'); if (b) { e.preventDefault(); remove('compras', b.dataset.rmc) } });
$('#cClr').addEventListener('click', async () => { for (const x of list('compras').filter(c => c.ok)) await remove('compras', x.id) });
$('#cCp').addEventListener('click', () => copy('*Mercado Coroados*\n' + list('compras').filter(x => !x.ok && x.txt).map(x => '• ' + x.txt).join('\n')));
on('compras', () => { renderComp(); renderTiles() });
/* ---------- despensa: levar de casa ou comprar lá ---------- */
const DP_UN = ['unidade', 'pacote', 'kg', 'litro', 'garrafa', 'frasco', 'rolo', 'caixa', 'lata', 'sachê', 'kit'];
const DP_ST = { casa: 'Alguém leva', la: 'Comprar lá', aberto: 'Em aberto' };
const dpCfg = () => S.config.despensa || {};
const dpQtd = (q, u) => { const w = String(u || 'unidade').split(' '); if (q !== 1 && !/^(kg|g|l|ml)$/i.test(w[0]) && !/s$/.test(w[0])) w[0] += 's'; return q + ' ' + w.join(' ') };
const dpNome = p => p.n.replace(/ \(.*\)/, '');
function dpItens(comFora) {
 const c = dpCfg(), L = [];
 (D.DESPENSA || []).forEach(g => g[1].forEach(it => { const key = 'b_' + it[0], e = (c.e || {})[key] || null; L.push({ key, base: 1, g: g[0], t0: it[1], u0: it[2], m0: it[3], t: (e && e.t) || it[1], u: (e && e.u) || it[2], m: (e && +e.m) || it[3], ed: !!e, fora: !!(c.x || {})[key] }) }));
 Object.entries(c.n || {}).forEach(([id, v]) => { if (v && v.t) L.push({ key: 'n_' + id, id, g: 'Incluídos pela turma', t: v.t, u: v.u || 'unidade', m: +v.m || 1, por: v.por || '', fora: !!(c.x || {})['n_' + id] }) });
 return L.filter(i => comFora || !i.fora);
}
function dpDe(it) {
 const p = (dpCfg().p || {})[it.key] || {}, lev = [], la = [];
 Object.entries(p).forEach(([sl, v]) => { const pe = PEOPLE.find(x => slug(x.n) === sl); if (!pe) return; if (v === 'la') la.push(pe); else if (v && +v.q > 0) lev.push({ p: pe, q: +v.q }) });
 const tot = lev.reduce((a, x) => a + x.q, 0), meu = ME ? p[slug(ME)] : null;
 return { lev, la, tot, st: tot > 0 ? 'casa' : la.length ? 'la' : 'aberto', meuQ: meu && meu !== 'la' ? +meu.q || 0 : 0, meuLa: meu === 'la', merc: (dpCfg().k || {})[it.key] || null };
}
const dpMeus = () => ME ? dpItens().filter(it => { const r = dpDe(it); return r.meuQ || r.meuLa }).length : 0;
const dpDaFamilia = f => dpItens().map(it => { const lev = dpDe(it).lev.filter(x => x.p.f === f); return lev.length ? { t: it.t, q: lev.reduce((a, x) => a + x.q, 0), u: it.u, quem: lev.map(x => dpNome(x.p)) } : null }).filter(Boolean);
const dpPraMercado = () => dpItens().map(it => ({ it, r: dpDe(it) })).filter(x => !x.r.tot && !x.r.merc);
function renderDesp() {
 const el = $('#dpList'); if (!el) return; const R = dpItens().map(it => ({ it, r: dpDe(it) })), n = st => R.filter(x => x.r.st === st).length;
 $('#dpSum').innerHTML = ['casa', 'la', 'aberto'].map(st => `<div class="${st}"><b>${n(st)}</b><span>${DP_ST[st]}</span></div>`).join('');
 let g = '';
 el.innerHTML = R.map(({ it, r }) => {
  const head = it.g !== g ? `<p class="casag">${esc(it.g)}</p>` : ''; g = it.g;
  const quem = r.lev.map(x => `<span class="dpc">${av(x.p.n)}${esc(dpNome(x.p))} <b>${x.q}</b></span>`).join('') + (r.la.length ? `<span class="dpc la">${ic('cart')}Comprar lá: ${esc(r.la.map(dpNome).join(', '))}</span>` : '');
  const acoes = r.meuQ ? `<div class="dpst"><button type="button" data-dpm aria-label="Levar menos ${esc(it.t)}">−</button><b>Levo ${esc(dpQtd(r.meuQ, it.u))}</b><button type="button" data-dpp aria-label="Levar mais ${esc(it.t)}">+</button></div><button type="button" class="btn ghost sm" data-dpc>Comprar lá</button>` : `<button type="button" class="btn sm" data-dpl>${ic('car')}Eu levo</button><button type="button" class="btn ghost sm${r.meuLa ? ' on' : ''}" data-dpc aria-pressed="${r.meuLa}">${ic(r.meuLa ? 'check' : 'cart')}Comprar lá</button>`;
  const conta = [r.tot ? `<b class="c">De casa: ${esc(dpQtd(r.tot, it.u))}</b>` : '', r.la.length ? `<b class="l">Comprar lá: ${r.la.length} ${r.la.length > 1 ? 'votos' : 'voto'}</b>` : ''].filter(Boolean).join(' · ');
  return `${head}<div class="dp ${r.st}" data-k="${esc(it.key)}"><div class="dph"><div><b>${esc(it.t)}</b><span>${conta || 'Unidade: ' + esc(it.u) + '. Ninguém respondeu ainda.'}</span></div><button type="button" class="mled" data-dpe aria-label="Editar ${esc(it.t)}">${ic('edit')}</button></div>${quem ? `<div class="dpq">${quem}</div>` : ''}${r.merc ? `<p class="dpmk">${ic('check')}Na lista do mercado</p>` : ''}<div class="dpa">${acoes}</div></div>`
 }).join('') || '<div class="empty">Lista vazia. Inclua o primeiro item.</div>';
 const fora = dpItens(true).filter(i => i.fora).length; $('#dpFora').hidden = !fora; $('#dpFora').innerHTML = fora ? `<button type="button" class="lk" id="dpTir">${fora} ${fora > 1 ? 'itens tirados' : 'item tirado'}: ver e restaurar</button>` : '';
 const pm = dpPraMercado(), ja = R.filter(x => x.r.merc).length, antes = spDay() < '2026-12-16';
 $('#dpFimTx').textContent = (antes ? 'Combinado: a turma responde até quarta, 16/12, junto com o cardápio. Depois, o que ninguém levar de casa vai para a lista do mercado.' : 'O que ninguém levar de casa vai para a lista do mercado.') + (ja ? ` Já estão lá: ${ja}.` : '');
 $('#dpMerc').disabled = !pm.length; $('#dpMerc').innerHTML = pm.length ? `${ic('cart')}Mandar ${pm.length} ${pm.length > 1 ? 'itens' : 'item'} para o mercado` : 'Nada para mandar ao mercado';
}
function dpEditar(key) {
 const it = key ? dpItens(true).find(i => i.key === key) : null; if (key && !it) return; const un = it && !DP_UN.includes(it.u) ? [it.u].concat(DP_UN) : DP_UN;
 openSheet(`<p class="k">${ic('cart')}Despensa</p><h3>${it ? 'Editar item' : 'Incluir item'}</h3><p class="muted small" style="margin:0 0 12px">Vale para todos na hora.</p><form id="dpF" class="erf"><label>Item<input class="inp" id="dpN" maxlength="40" value="${it ? esc(it.t) : ''}" placeholder="Ex.: Maionese" required></label><label>Unidade<select class="inp" id="dpU">${un.map(u => `<option${it && it.u === u ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select></label><div class="fpgb"><button class="btn">Salvar</button>${it && it.base && it.ed ? '<button type="button" class="btn ghost" id="dpRes">Voltar ao original</button>' : ''}${it ? '<button type="button" class="btn ghost" id="dpDel">Tirar da lista</button>' : ''}</div></form>`, el => {
  el.querySelector('#dpF').addEventListener('submit', ev => {
   ev.preventDefault(); const t = el.querySelector('#dpN').value.trim().slice(0, 40), u = el.querySelector('#dpU').value; if (!t) return;
   if (dpItens().some(i => i.key !== key && i.t.toLowerCase() === t.toLowerCase())) { toast('Esse item já está na lista'); return }
   closeSheet();
   if (!it) { if (Object.values(dpCfg().n || {}).filter(v => v && v.t).length >= 40) { toast('A lista já tem muitos itens incluídos'); return } patch('config', 'despensa', { n: { [uid('i')]: { t, u, ...cardReg() } } }); toast('Item incluído na despensa'); return }
   if (t === it.t && u === it.u) return;
   if (it.base) patch('config', 'despensa', { e: { [key]: t === it.t0 && u === it.u0 ? '' : { t, u, ...cardReg() } } }); else patch('config', 'despensa', { n: { [it.id]: { t, u } } });
   toast('Item atualizado');
  });
  const res = el.querySelector('#dpRes'); if (res) res.addEventListener('click', () => { closeSheet(); patch('config', 'despensa', { e: { [key]: '' } }); toast('Item de volta ao original') });
  const dl = el.querySelector('#dpDel'); if (dl) dl.addEventListener('click', () => { closeSheet(); patch('config', 'despensa', { x: { [key]: cardReg() } }); toast('Item tirado da despensa', () => patch('config', 'despensa', { x: { [key]: '' } })) });
 });
}
function dpTirados() {
 const L = dpItens(true).filter(i => i.fora);
 openSheet(`<p class="k">${ic('cart')}Despensa</p><h3>Itens tirados</h3><div class="erf">${L.map(i => { const q = (dpCfg().x || {})[i.key] || {}; return `<div class="ero"><span class="ert"><b>${esc(i.t)}</b>${q.por ? `<small>tirado por ${esc(String(q.por).split(' ')[0])}</small>` : ''}</span><button class="btn ghost sm" data-rest="${esc(i.key)}">Restaurar</button></div>` }).join('') || '<p class="muted">Nada foi tirado.</p>'}</div>`, el => el.addEventListener('click', ev => { const b = ev.target.closest('[data-rest]'); if (!b) return; patch('config', 'despensa', { x: { [b.dataset.rest]: '' } }); closeSheet(); toast('Item de volta à despensa') }));
}
function dpMandar() {
 const pm = dpPraMercado(); if (!pm.length || !cardQuem()) return; const antes = spDay() < '2026-12-16';
 openSheet(`<p class="k">${ic('cart')}Despensa</p><h3>Mandar para a lista do mercado</h3><p class="muted small" style="margin:0 0 10px">${antes ? 'A turma ainda pode responder até quarta, 16/12. Se mandar agora, vai o que ninguém disse que leva até este momento.' : 'Vai o que ninguém disse que leva de casa.'}</p><ul class="ul">${pm.map(x => `<li>${esc(x.it.t)}</li>`).join('')}</ul><div class="fpgb" style="margin-top:14px"><button type="button" class="btn" id="dpOk">Mandar ${pm.length} ${pm.length > 1 ? 'itens' : 'item'}</button><button type="button" class="btn ghost" id="dpNo">Agora não</button></div>`, el => {
  el.querySelector('#dpNo').addEventListener('click', closeSheet);
  el.querySelector('#dpOk').addEventListener('click', async () => { closeSheet(); const k = {}; for (const x of pm) { await save('compras', uid('c'), { txt: x.it.t, ok: false, ts: Date.now() }); k[x.it.key] = cardReg() } await patch('config', 'despensa', { k }); toast(`${pm.length} ${pm.length > 1 ? 'itens' : 'item'} na lista do mercado`) });
 });
}
$('#dpList').addEventListener('click', e => {
 const row = e.target.closest('.dp'); if (!row) return; const key = row.dataset.k, it = dpItens().find(i => i.key === key); if (!it) return;
 if (e.target.closest('[data-dpe]')) { if (cardQuem()) dpEditar(key); return }
 const b = e.target.closest('[data-dpl],[data-dpp],[data-dpm],[data-dpc]'); if (!b || !cardQuem()) return; const r = dpDe(it), d = b.dataset;
 const v = 'dpl' in d ? { q: 1 } : 'dpp' in d ? { q: Math.min(60, r.meuQ + 1) } : 'dpm' in d ? (r.meuQ > 1 ? { q: r.meuQ - 1 } : '') : (r.meuLa ? '' : 'la');
 patch('config', 'despensa', { p: { [key]: { [slug(ME)]: v } } }); window.som && window.som('tic');
});
$('#dpAdd').addEventListener('click', () => { if (cardQuem()) dpEditar(null) });
$('#dpFora').addEventListener('click', e => { if (e.target.closest('#dpTir')) dpTirados() });
$('#dpMerc').addEventListener('click', dpMandar);
/* ---------- na estrada: bingo do comboio, brincadeiras e música (config/estrada) ---------- */
const esCfg = () => S.config.estrada || {};
let bgRonda = spDay() >= '2026-12-23' ? 'volta' : 'ida';
const bgMarcas = (r, f) => (((esCfg().b || {})[r] || {})[f]) || {};
function bgFam(r, f) { const m = bgMarcas(r, f), ok = (D.BINGO || []).filter(b => +m[b[0]] > 0); return { n: ok.length, fim: ok.length === D.BINGO.length ? Math.max(...ok.map(b => +m[b[0]])) : 0, mar: +m.mar || 0 } }
function renderEstrada() {
 const grid = $('#bgGrid'); if (!grid) return; const fs = turma().familias, eu = myFam(), nome = f => f.nome.replace(/^Família\s+/i, ''), tot = (D.BINGO || []).length;
 $('#bgRonda').innerHTML = [['ida', 'Ida, dia 18'], ['volta', 'Volta, dia 23']].map(([k, t]) => `<button type="button" data-bgr="${k}" class="${bgRonda === k ? 'on' : ''}" aria-pressed="${bgRonda === k}">${t}</button>`).join('');
 const R = fs.map(f => ({ f, ...bgFam(bgRonda, f.id) })), ven = R.filter(x => x.fim).sort((a, b) => a.fim - b.fim)[0], mar = R.filter(x => x.mar).sort((a, b) => a.mar - b.mar)[0], lider = Math.max(0, ...R.map(x => x.n));
 $('#bgMar').innerHTML = mar ? `<p class="bgmar">🌊 <b>${esc(nome(mar.f))}</b> viu o mar primeiro, às ${hm(new Date(mar.mar))}.</p>` : '';
 $('#bgPlacar').innerHTML = R.map(x => `<div class="bgl${x.f.id === eu ? ' eu' : ''}${ven && ven.f.id === x.f.id ? ' ven' : ''}">${carro(x.f.id, 'bgcar')}<div><b>${esc(nome(x.f))}${ven && ven.f.id === x.f.id ? ' · cartela cheia!' : x.n && x.n === lider && !ven ? ' · na frente' : ''}</b><span class="bgb"><i style="width:${Math.round(x.n / tot * 100)}%"></i></span></div><em>${x.n}/${tot}</em></div>`).join('');
 const m = eu ? bgMarcas(bgRonda, eu) : {};
 grid.innerHTML = (D.BINGO || []).map(([k, e, t]) => `<button type="button" class="bgi${+m[k] > 0 ? ' on' : ''}" data-bg="${k}" aria-pressed="${+m[k] > 0}"><i aria-hidden="true">${e}</i><span>${esc(t)}</span></button>`).join('') + (eu ? '' : `<p class="small muted" style="grid-column:1/-1;margin:4px 0 0">Escolha quem é você para marcar a cartela da sua família.</p>`);
 /* brincadeiras */
 const br = $('#brList'); if (!br.firstChild) br.innerHTML = (D.BRINC || []).map(([g, quem, L]) => `<details class="brg"${g === 'Para os de 7 a 10' ? ' open' : ''}><summary><b>${esc(g)}</b><span>${esc(quem)}</span></summary><ul class="brl">${L.map(([n, c]) => `<li><b>${esc(n)}</b><span>${esc(c)}</span></li>`).join('')}</ul></details>`).join('');
 /* música */
 const ms = Object.entries(esCfg().m || {}).filter(([, v]) => v && v.t).sort((a, b) => (a[1].ts || 0) - (b[1].ts || 0));
 $('#muList').innerHTML = ms.length ? `<ol class="mul">${ms.map(([id, v]) => `<li><div><b>${esc(v.t)}</b><span>${v.a ? esc(v.a) + ' · ' : ''}sugestão de ${esc(String(v.por || '').split(' ')[0] || 'alguém')}</span></div><a class="btn ghost sm" href="https://open.spotify.com/search/${encodeURIComponent((v.t + ' ' + (v.a || '')).trim())}" target="_blank" rel="noopener noreferrer">Ouvir</a><button type="button" class="mux" data-mux="${esc(id)}" aria-label="Tirar ${esc(v.t)}">${ic('x')}</button></li>`).join('')}</ol>` : '<p class="small muted" style="margin:0">Ninguém sugeriu ainda. Comece a lista.</p>';
 const mj = $('#muJogos'); if (!mj.firstChild) mj.innerHTML = `<ul class="brl">${((D.MUSICA || {}).jogos || []).map(([n, c]) => `<li><b>${esc(n)}</b><span>${esc(c)}</span></li>`).join('')}</ul>`;
 $('#muPeq').textContent = (D.MUSICA || {}).pequenos ? 'Para os pequenos: ' + D.MUSICA.pequenos.join(', ') + '.' : '';
}
$('#bgRonda').addEventListener('click', e => { const b = e.target.closest('[data-bgr]'); if (!b) return; bgRonda = b.dataset.bgr; renderEstrada() });
$('#bgGrid').addEventListener('click', e => {
 const b = e.target.closest('[data-bg]'); if (!b) return; const f = myFam(); if (!f) { openWho(); return } const k = b.dataset.bg, on = +bgMarcas(bgRonda, f)[k] > 0, antes = bgFam(bgRonda, f).n;
 const marEra = turma().familias.some(x => bgFam(bgRonda, x.id).mar);
 patch('config', 'estrada', { b: { [bgRonda]: { [f]: { [k]: on ? '' : Date.now() } } } });
 if (on) { window.som && window.som('tic'); return }
 if (antes + 1 === D.BINGO.length) confetti(160, 'festa'); else if (k === 'mar' && !marEra) { confetti(110, 'boa'); toast('Vocês viram o mar primeiro!') } else window.som && window.som('tic');
});
$('#brSort').addEventListener('click', () => { const L = (D.BRINC || []).flatMap(([g, , l]) => l.map(x => [g, ...x])), x = L[Math.floor(Math.random() * L.length)], el = $('#brSorteio'); el.hidden = false; el.innerHTML = `<span>${esc(x[0])}</span><b>${esc(x[1])}</b><p>${esc(x[2])}</p>`; window.som && window.som('catraca') });
$('#muForm').addEventListener('submit', e => { e.preventDefault(); if (!ME) { openWho(); return } const t = $('#muT').value.trim().slice(0, 60), a = $('#muA').value.trim().slice(0, 40); if (!t) return; if (Object.values(esCfg().m || {}).filter(v => v && v.t).length >= 80) { toast('A playlist já está cheia'); return } patch('config', 'estrada', { m: { [uid('m')]: { t, a, por: ME, f: myFam() || '', ts: Date.now() } } }); $('#muT').value = ''; $('#muA').value = ''; $('#muT').blur(); toast('Música sugerida') });
$('#muList').addEventListener('click', e => { const b = e.target.closest('[data-mux]'); if (!b) return; const id = b.dataset.mux, antes = (esCfg().m || {})[id]; if (!antes) return; patch('config', 'estrada', { m: { [id]: '' } }); toast('Música tirada da lista', () => patch('config', 'estrada', { m: { [id]: antes } })) });
function renderCasaTem() { const el = $('#casaTem'); if (!el || !D.CASA_TEM) return; el.innerHTML = `<div class="k">${ic('home')}A casa</div><h3>O que tem lá</h3><p class="casalv">${ic('flag')}<span>${esc(D.CASA_LEVAR || '')}</span></p>${D.CASA_TEM.map(g => `<p class="casag">${esc(g[0])}</p><ul class="ul">${g[1].map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}<p class="small muted" style="margin-top:10px">Conforme o anúncio do Airbnb.</p>` }
/* ---------- Wi-Fi da casa: QR que a câmera do celular lê e conecta, mais copiar a senha ---------- */
let qrP = null;
const qrLoad = () => qrP || (qrP = new Promise((ok, no) => { if (window.qrcode) return ok(); const sc = document.createElement('script'); sc.src = 'qr/qrcode.js'; sc.onload = () => ok(); sc.onerror = () => { qrP = null; no(new Error('qr')) }; document.head.appendChild(sc) }));
const wifiEsc = t => String(t).replace(/([\\;,:"])/g, '\\$1');
const wifiTxt = (rede, senha) => `WIFI:T:${senha ? 'WPA' : 'nopass'};S:${wifiEsc(rede)};${senha ? 'P:' + wifiEsc(senha) + ';' : ''};`;
function qrSvg(txt) { const q = window.qrcode(0, 'M'); q.addData(unescape(encodeURIComponent(txt))); q.make(); return q.createSvgTag({ cellSize: 6, margin: 3, scalable: true }) }
async function renderWifi() {
 const el = $('#wifiCard'); if (!el) return; const c = S.config.casa || {}, redes = [c.wifi, c.wifi5].map(x => String(x || '').trim()).filter(Boolean), senha = String(c.senha || '');
 if (!redes.length) { el.innerHTML = `<div class="k">${ic('wifi')}Wi-Fi da casa</div><p class="small muted" style="margin:4px 0 0">Ainda sem os dados. Preencha a rede e a senha em Anotações da casa, mais abaixo, e o QR aparece aqui para todos.</p>`; return }
 const chave = JSON.stringify([redes, senha]); if (el._k === chave && el.querySelector('svg')) return; el._k = chave;
 try { await qrLoad() } catch (e) { }
 const qr = r => window.qrcode ? `<button type="button" class="wfq" data-wfq="${esc(r)}" aria-label="Ampliar o QR da rede ${esc(r)}">${qrSvg(wifiTxt(r, senha))}</button>` : '';
 el.innerHTML = `<div class="k">${ic('wifi')}Wi-Fi da casa</div><h3>Conectar sem digitar</h3><p class="small muted" style="margin:4px 0 12px">Aponte a câmera de outro celular para o QR e toque em Conectar. Funciona no iPhone e no Android. Pelo mesmo celular, copie a senha.</p><div class="wfg">${redes.map((r, i) => `<div class="wfi">${qr(r)}<b>${esc(r)}</b><span>${redes.length > 1 ? (i ? 'Rede 5G, mais rápida perto do roteador' : 'Rede 2,4G, alcança mais longe') : 'Rede da casa'}</span></div>`).join('')}</div><div class="wfp"><span>Senha</span><b>${esc(senha) || 'sem senha'}</b>${senha ? `<button type="button" class="btn sm" id="wfCopy">${ic('copy')}Copiar senha</button>` : ''}</div>`;
}
$('#wifiCard').addEventListener('click', async e => {
 if (e.target.closest('#wfCopy')) { const c = S.config.casa || {}; try { await navigator.clipboard.writeText(String(c.senha || '')); toast('Senha copiada. Agora é só colar no Wi-Fi do celular') } catch (er) { toast('Não deu para copiar. A senha está na tela') } return }
 const b = e.target.closest('[data-wfq]'); if (!b) return; const r = b.dataset.wfq;
 openSheet(`<p class="k">${ic('wifi')}Wi-Fi da casa</p><h3>${esc(r)}</h3><div class="wfbig">${b.innerHTML}</div><p class="small muted" style="margin:10px 0 0;text-align:center">Aumente o brilho da tela para a câmera ler mais rápido.</p>`);
});
function fillCasa() { const c = S.config.casa || {}; const a = document.activeElement; if (a && ['nWifi', 'nWifi5', 'nPass', 'nObs'].includes(a.id)) return; $('#nWifi').value = c.wifi || ''; $('#nWifi5').value = c.wifi5 || ''; $('#nPass').value = c.senha || ''; $('#nObs').value = c.obs || '' }
$('#nSave').addEventListener('click', async () => { await save('config', 'casa', { wifi: $('#nWifi').value.slice(0, 80), wifi5: $('#nWifi5').value.slice(0, 80), senha: $('#nPass').value.slice(0, 80), obs: $('#nObs').value.slice(0, 400) }); $('#nMsg').textContent = 'Salvo' });
const OUT = ['Louça lavada e guardada', 'Lixo para fora', 'Geladeira vazia', 'Ar-condicionado e luzes desligados', 'Janelas e portas fechadas', 'Chaves no lugar combinado', 'Carregadores e brinquedos recolhidos', 'Fotos dos cômodos na saída'];
let OC = LS.get('out', {});
function renderOut() { $('#outCk').innerHTML = OUT.map((t, i) => `<label class="it ${OC[i] ? 'done' : ''}"><input type="checkbox" data-o="${i}" ${OC[i] ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('') }
$('#outCk').addEventListener('change', e => { const i = e.target.dataset.o; OC[i] = e.target.checked; LS.set('out', OC); renderOut() });
$('#tips').innerHTML = D.TIPS.map(([h, l]) => `<div class="card"><h3>${h}</h3><ul class="small" style="padding-left:18px;margin:8px 0 0">${l.map(x => `<li style="margin:4px 0">${esc(x)}</li>`).join('')}</ul></div>`).join('') + `<div class="card"><h3>Marés e bandeiras</h3><p class="small" style="margin:8px 0 0">A Barra do Saí é melhor na maré baixa. Consulte a tábua de marés de Guaratuba no dia.</p><p class="small"><span class="flag2" style="background:#d33"></span>perigo · <span class="flag2" style="background:#f2c200"></span>atenção · <span class="flag2" style="background:#2a9d55"></span>tranquilo</p><a class="btn ghost sm" target="_blank" rel="noopener" href="https://www.google.com/search?q=t%C3%A1bua+de+mar%C3%A9s+Guaratuba">Tábua de marés</a></div>`;

/* ---------- textos e imagens que não ficam no código ---------- */
{ const T = D.TXT || {}; $$('[data-txt]').forEach(e => { const v = T[e.dataset.txt]; if (v != null) e.innerHTML = v }); $$('[data-img]').forEach(e => { e.src = BASE + e.dataset.img }); $$('[data-geo]').forEach(e => { e.href = e.dataset.geo === 'waze' ? `https://waze.com/ul?ll=${D.HOUSE.g}&navigate=yes` : `https://www.google.com/maps/dir/?api=1&destination=${D.HOUSE.g}` }) }
/* ---------- abertura: vídeo da turma, uma vez por dia, só começa com um toque (por causa do som) ---------- */
const AB_ARQ = 'abertura-v1.mp4';
function abertura(forcar) {
 const hoje = spDay();
 if (!forcar && (LS.get('ab', '') === hoje || navigator.onLine === false)) return false;
 if (document.querySelector('.ab')) return true;
 LS.set('ab', hoje);
 const el = document.createElement('div'); el.className = 'ab'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Abertura da Confraria');
 el.innerHTML = `<video class="abv" src="${BASE + AB_ARQ}" playsinline preload="auto"></video><div class="abi"><p class="abt"><b>Confraria</b><em>on the Beach</em></p><button class="abgo" id="abGo">${ic('car')}Dar a partida</button><p class="abn">A abertura tem som e dura 10 segundos.</p><button class="abpu" id="abPu">Entrar sem ver</button></div><button class="abx" id="abX" hidden>Pular</button>`;
 document.body.appendChild(el);
 const v = el.querySelector('video'); let fim = false, espera;
 const fechar = () => { if (fim) return; fim = true; clearTimeout(espera); try { v.pause() } catch (e) {} el.classList.add('sai'); setTimeout(() => el.remove(), 380); document.removeEventListener('keydown', tecla); if (!ME) setTimeout(() => openWho(true), 400) };
 const tecla = e => { if (e.key === 'Escape') fechar() };
 document.addEventListener('keydown', tecla);
 v.addEventListener('ended', fechar); v.addEventListener('error', fechar);
 el.querySelector('#abPu').addEventListener('click', fechar); el.querySelector('#abX').addEventListener('click', fechar);
 el.querySelector('#abGo').addEventListener('click', () => {
  el.classList.add('toca'); el.querySelector('#abX').hidden = false;
  const p = v.play(); if (p && p.catch) p.catch(fechar);
  espera = setTimeout(() => { if (v.currentTime < .05) fechar() }, 7000);   /* sem sinal: não prende ninguém */
 });
 setTimeout(() => { const b = el.querySelector('#abGo'); b && b.focus({ preventScroll: true }) }, 80);
 return true;
}
{ const b = $('#abBtn'); b && b.addEventListener('click', () => { closeSide(); abertura(true) }) }
/* ---------- start ---------- */
/* ---------- página da família: o resumo de tudo que é de uma família ---------- */
let famVer = '';
const papel = p => p.k === 'a' ? 'adulto' : p.age ? p.age : p.k === 't' ? 'adolescente' : p.k === 'b' ? 'bebê' : 'criança';
function abrirFamilia(id) { famVer = id || myFam() || ''; renderFamilia(); go('familia'); scrollTo(0, 0) }
function renderFamilia() {
 const box = $('#famPg'); if (!box) return;
 const fs = turma().familias, meu = myFam(); if (!fs.some(f => f.id === famVer)) famVer = fs.some(f => f.id === meu) ? meu : fs[0].id;
 const f = famById(famVer), ps = PEOPLE.filter(p => p.f === f.id), eu = f.id === meu, today = spDay();
 $('#famSel').innerHTML = fs.map(x => `<button class="chip${x.id === famVer ? ' on' : ''}" data-fam="${esc(x.id)}" aria-pressed="${x.id === famVer}">${esc(x.nome)}${x.id === meu ? ' · a sua' : ''}</button>`).join('');
 const img = carro(f.id, 'fpgcar');
 let h = `<div class="fpgh${img ? '' : ' sem'}">${img}<div class="fpgt"><span>${eu ? 'A sua família' : 'Família'}</span><h2>${esc(f.nome)}</h2></div></div>`;
 h += `<div class="fpgg">`;
 /* quem são */
 h += `<div class="card"><div class="k">${ic('heart')}Quem são</div><div class="mem" style="margin-top:8px">${ps.map(p => `<button data-face="${esc(p.n)}">${av(p.n, 'lg')}<b>${esc(p.n.replace(/ \(.*\)/, ''))}</b><span>${esc(papel(p))}</span></button>`).join('')}</div></div>`;
 /* viagem */
 const v = S.viagem[f.id], r = v ? tripCalc(v, false) : null;
 if (r) { const dia = D.DAYS.find(x => x.d === spDay(r.start)), st = v.status === 'chegou' ? '<span class="pill ok">Chegou</span>' : v.status === 'estrada' ? '<span class="pill">Na estrada</span>' : '';
  h += `<div class="card"><div class="k" style="justify-content:space-between"><span style="display:inline-flex;gap:6px;align-items:center">${ic('car')}Viagem</span>${st}</div><div class="stat" style="margin-top:8px"><div><span>Sai de ${esc(v.ori === 'OUT' ? v.outN || 'outra cidade' : D.ORIGINS[v.ori])}${dia ? ', ' + dia.w + ' ' + dia.n : ''}</span><b>${hm(r.start)}</b></div><div><span>Chega em Coroados</span><b>${hm(r.end)}</b></div></div><p class="small muted" style="margin:8px 0 0">${esc(D.ROUTES[v.route] ? D.ROUTES[v.route].n : '')}${r.pts.filter(p => p.stop).length ? ' · paradas: ' + esc(r.pts.filter(p => p.stop).map(p => p.n.split(':')[0]).join(', ')) : ''}${v.vdate ? `. Volta: ${esc((D.DAYS.find(x => x.d === v.vdate) || { w: '', n: v.vdate.slice(8) }).w)} ${+v.vdate.slice(8)}, saída ${esc(v.vtime || '12:00')}.` : ''}</p><div class="fpgb">${eu ? `<button class="btn sm" data-go="roteiro" data-sub="minha">Ajustar a viagem</button>` : ''}<button class="btn ghost sm" data-go="roteiro" data-sub="comboio">Ver o comboio</button></div></div>` }
 else h += `<div class="card"><div class="k">${ic('car')}Viagem</div><p class="muted" style="margin:8px 0 0">Ainda não montou a viagem.</p><div class="fpgb">${eu ? `<button class="btn sm" data-go="roteiro" data-sub="minha">Planejar agora</button>` : ''}<button class="btn ghost sm" data-go="roteiro" data-sub="comboio">Ver o comboio</button></div></div>`;
 /* quarto */
 const qs = {}; ps.forEach(p => { const q = quartoDe(p.n); (qs[q] = qs[q] || []).push(nomeCurto(p.n)) });
 h += `<div class="card"><div class="k">${ic('key')}Onde dormem</div><div class="fpgl">${Object.keys(qs).map(q => { const i = quartoInfo(q); return `<div><b>${esc(i.n)}</b><span>${esc(qs[q].join(', '))}${i.c ? ' · ' + esc(i.c) : ''}</span></div>` }).join('')}</div><div class="fpgb"><button class="btn ghost sm" data-go="casa" data-sub="regras">Ver os quartos</button></div></div>`;
 /* contas */
 const { B } = calc(), b = B[f.id] || { pago: 0, deve: 0 }, sal = b.pago - b.deve, pg = list('despesas').filter(e => e.pagou === f.id).reduce((s, e) => s + (+e.valor || 0), 0);
 h += `<div class="card"><div class="k">${ic('coin')}Contas</div><div class="stat" style="margin-top:8px"><div><span>${sal > .004 ? 'A receber' : sal < -.004 ? 'A pagar' : 'Saldo: tudo certo'}</span><b>${brl(Math.abs(sal))}</b></div><div><span>Já pagou</span><b>${brl(pg)}</b></div><div><span>Parte da família</span><b>${brl(b.deve)}</b></div></div><div class="fpgb"><button class="btn ghost sm" data-go="contas" data-sub="resumo">Abrir as contas</button></div></div>`;
 /* checklist e itens da casa */
 const pr = ckProgress(f.id), pc = pr.total ? Math.round(pr.done / pr.total * 100) : 0, ci = (S.config.coletivo || {}).items || {}, leva = D.COLETIVO.filter((_, i) => ci[i] === f.id);
 h += `<div class="card"><div class="k">${ic('check')}Checklist</div><div class="fpgp"><div><i style="width:${Math.max(2, pc)}%"></i></div><span>${pr.done} de ${pr.total} itens separados</span></div>${(() => { const c = dpDaFamilia(f.id); return c.length ? `<p class="small" style="margin:10px 0 0"><b>Da despensa:</b> ${c.map(x => esc(x.t) + ' (' + esc(dpQtd(x.q, x.u)) + ')').join(', ')}.</p>` : '' })()}${(() => { const ob = ckObrig(f.id); return ob.total ? `<p class="small" style="margin:10px 0 0"><b${ob.done < ob.total ? ' style="color:var(--coral)"' : ''}>Obrigatórios: ${ob.done} de ${ob.total}.</b> Roupa de cama, toalhas e travesseiros: a casa não fornece.</p>` : '' })()}<p class="small" style="margin:10px 0 0"><b>Leva para a casa:</b> ${leva.length ? esc(leva.join(', ')) + '.' : 'nenhum item escolhido ainda.'}</p><div class="fpgb">${eu ? `<button class="btn sm" data-go="check" data-sub="familia">Abrir o checklist</button>` : ''}<button class="btn ghost sm" data-go="check" data-sub="coletivo">Quem leva o quê</button></div></div>`;
 /* escala */
 let nt = 0; const es = D.DAYS.map((d, a) => { const ts = D.ESCALA_TAREFAS.map((t, ti) => !escFora(a, ti) && escFam(a, ti) === f.id ? t[1] : '').filter(Boolean); nt += ts.length; return ts.length ? `<div class="${d.d === today ? 'hoje' : ''}"><b>${d.w} ${d.n}</b><span>${esc(ts.join(', '))}</span></div>` : '' }).join('');
 h += `<div class="card"><div class="k">${ic('flag')}Escala da casa</div><p class="small muted" style="margin:6px 0 0">${nt} ${nt === 1 ? 'tarefa' : 'tarefas'} nos seis dias.</p><div class="fpgl">${es || '<div><span>Nenhuma tarefa nesta escala.</span></div>'}</div><div class="fpgb"><button class="btn ghost sm" data-go="casa" data-sub="escalas">Ver a escala</button></div></div>`;
 /* telefones */
 const gente = ps.filter(p => p.k === 'a' || p.k === 't');
 if (gente.length) h += `<div class="card"><div class="k">${ic('users')}Telefones</div><div class="fones" style="margin-top:6px">${fonesLinhas(gente)}</div></div>`;
 box.innerHTML = h + '</div>';
}
$('#famSel').addEventListener('click', e => { const b = e.target.closest('[data-fam]'); if (!b) return; famVer = b.dataset.fam; renderFamilia() });
document.addEventListener('click', e => { const b = e.target.closest('[data-abrefam]'); if (b) { e.preventDefault(); abrirFamilia(b.dataset.abrefam) } });
['config', 'viagem', 'check', 'despesas', 'acertos'].forEach(c => on(c, () => { if (curView === 'familia') renderFamilia() }));
addEventListener('hashchange', () => { if (location.hash.slice(1).split('/')[0] === 'familia') renderFamilia() });
function renderAll() { renderEstrada(); renderWifi(); renderCasaTem(); renderFamilia(); renderMenu(); renderDesp(); renderMe(); renderClima(); renderAgora(); renderCheck(); renderColet(); renderToday(); renderTurma(); renderAlbum(); fillTrip(); renderConvoy(); renderDays(); renderX(); renderContas(); renderAm(); renderDesejos(); renderPistas(); renderPalp(); renderRv(); renderScore(); renderEsc(); renderComp(); fillCasa(); renderOut() }
Object.values(TABS).forEach(id => { const btns = [...document.querySelectorAll('#' + id + ' button')].map(b => b.dataset.t), sv = LS.get('sub:' + id, btns[0]); setSub(id, btns.includes(sv) ? sv : btns[0]) });
drawWheel(); churras(); renderSun(); renderFact(); renderAll(); syncTxt(); tick(); if (vvOn()) vvLiga(true); setInterval(tick, 1000); setInterval(() => { renderAgora(); if (curView === 'roteiro') renderConvoy() }, 60000);
window.__startGuia && window.__startGuia({ $, go, LS, openSide, closeSide, toast });
route();
if (!abertura()) { if (!ME) setTimeout(() => openWho(true), 1800) }
connect();
};
