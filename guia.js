/* Guia do app: a tela "O que dá pra fazer" e o passo a passo com destaque nas telas de verdade.
   O guia só mostra: durante o passo a passo nada é marcado, lançado ou enviado. */
window.__startGuia = ({ $, go, LS, openSide, closeSide, toast }) => {
 const cartao = s => () => { const e = $(s); return e && (e.closest('.card') || e) };
 const TOURS = {
  geral: { nome: 'Tour rápido', passos: [
   { go: ['inicio'], sel: '#tiles', t: 'Atalhos', x: 'Oito atalhos para as telas mais usadas. Toque em qualquer um para abrir.' },
   { sel: '.nav', opt: 1, t: 'Barra de baixo', x: 'Início, Roteiro, Explorar e Contas ficam sempre a um toque.' },
   { sel: '#navMenu', opt: 1, t: 'Menu', x: 'O Menu guarda todas as telas do app.' },
   { menu: 1, sel: '#side nav', t: 'Três grupos', x: 'A viagem (roteiro, tempo e lugares), a casa (escalas, comida, checklist e contas) e a turma (quem vai, fotos e amigo secreto).' },
   { menu: 1, sel: '#side .sosl', t: 'Emergência', x: 'Telefones, pronto-socorro e o que fazer com água-viva ou criança perdida. Fica sempre no pé do menu.' },
   { sel: '#meBtn', t: 'Quem é você', x: 'Toque no seu nome para trocar de pessoa ou mudar a sua foto. O app usa a sua família nas contas, no checklist e na viagem.' },
   { sel: '.avs', t: 'Avisos da turma', x: 'Escreva um recado curto e todos veem na hora, aqui no Início.' },
   { t: 'É isso', x: 'O Guia do app, no Menu, tem o passo a passo de cada função. Use o que ajudar a sua família.' }] },
  roteiro: { nome: 'Roteiro e viagem', passos: [
   { go: ['roteiro', 'prog'], sel: '#rtTabs', t: 'Três abas', x: 'A programação da turma, a viagem da sua família e o comboio do dia da estrada.' },
   { sel: '#days', t: 'Programação', x: 'Toque num dia para ver o que está combinado, do pé na estrada ao checkout.' },
   { go: ['roteiro', 'minha'], sel: cartao('#tOri'), t: 'Minha viagem', x: 'Informe de onde sai, a hora, a rota e as paradas. O app calcula a chegada.' },
   { sel: '#tSave', t: 'Salvar', x: 'Ao salvar, o plano da sua família aparece para todos na aba Comboio.' },
   { sel: '#custoBox', opt: 1, t: 'Custo da estrada', x: 'Combustível e pedágio estimados, com o consumo do seu carro.' },
   { go: ['roteiro', 'estrada'], sel: '#bgCard', t: 'Na estrada', x: 'Bingo do comboio entre os carros, brincadeiras por idade e a playlist que todos montam juntos. Para o dia 18 e para a volta.' },
   { go: ['roteiro', 'comboio'], sel: '#vivoBox', t: 'Ao vivo', x: 'No dia da estrada: cole o link do trajeto do Waze para todos acompanharem, ou deixe o app aberto no celular do passageiro para o carro aparecer no mapa. Nada é compartilhado sem você tocar no botão.' },
   { sel: '#convoy', t: 'Comboio', x: 'A viagem de todas as famílias: saída, chegada e, em Ver a viagem completa, cada parada. Embaixo, a ida de todo mundo na ordem. No dia, cada família toca em Saímos e Chegamos na aba Minha viagem.' }] },
  contas: { nome: 'Contas', passos: [
   { go: ['contas', 'resumo'], sel: '#v-contas .tot', t: 'Resumo', x: 'O total da viagem, quanto a sua família já pagou e o saldo dela.' },
   { sel: '#fab', t: 'Lançar gasto', x: 'Toque neste botão para lançar: valor, quem pagou, para quem foi e, se quiser, a foto do cupom.' },
   { sel: cartao('#trs'), t: 'Acerto', x: 'O app divide e mostra quem paga quem. Dá para mandar o resumo no WhatsApp.' },
   { go: ['contas', 'lanc'], sel: '#exList', t: 'Lançamentos', x: 'Tudo o que já foi lançado, com busca e filtro.' },
   { go: ['contas', 'regras'], sel: cartao('#modo'), t: 'Regras e Pix', x: 'Escolha como dividir: por pessoa, por adulto ou por família. O Pix de cada família também fica nesta aba.' }] },
  casa: { nome: 'Casa', passos: [
   { go: ['casa', 'escalas'], sel: '#esc', t: 'Escalas', x: 'Uma sugestão de rodízio entre as famílias. Toque numa tarefa para passar para outra família.' },
   { sel: '#escSort', t: 'Reorganizar', x: 'Sortear de novo redistribui tudo por igual. Voltar à sugestão desfaz.' },
   { go: ['casa', 'regras'], sel: cartao('#quartos'), t: 'Quartos', x: 'Quem dorme onde. Toque numa pessoa para mudar de quarto.' },
   { sel: cartao('#nWifi'), t: 'Anotações da casa', x: 'Wi-Fi, senha e recados. Quem chegar primeiro preenche e todos veem.' },
   { go: ['casa', 'dicas'], sel: '#tips', t: 'Dicas', x: 'Combinados de mar, sol, crianças e convivência na casa.' },
   { go: ['casa', 'chuva'], sel: '#chuva', t: 'Dia de chuva', x: 'Ideias de brincadeiras e programas para quando o tempo fechar.' }] },
  comida: { nome: 'Comida', passos: [
   { go: ['comida', 'cardapio'], sel: '#votoTopo', t: 'Votação do cardápio', x: 'Cada refeição tem três opções. Vote até quarta, 16/12, e veja a prévia na hora.' },
   { sel: '#menu details', t: 'Cada refeição', x: 'Abra a refeição, escolha uma opção ou sugira outra. Em Editar, qualquer um muda o nome, as opções ou tira a refeição.' },
   { sel: '#menu .mladd', t: 'Incluir refeição', x: 'Faltou um lanche da tarde ou uma sobremesa? Inclua a refeição no dia e ela entra na votação.' },
   { go: ['comida', 'despensa'], sel: '#dpCard', t: 'Despensa', x: 'A lista básica da casa. Em cada item, diga quanto você leva de casa ou marque que prefere comprar lá. O app soma o que já está prometido, e o que ninguém levar vai para a lista do mercado.' },
   { go: ['comida', 'churras'], sel: cartao('#cPeople'), t: 'Churrasco', x: 'Diga quanto cada um come e bebe. O app faz a conta e manda para a lista do mercado.' },
   { go: ['comida', 'compras'], sel: cartao('#cIn'), t: 'Mercado', x: 'Uma lista só para a turma. Quem for ao mercado marca o que já pegou.' }] },
  check: { nome: 'Checklist', passos: [
   { go: ['check', 'familia'], sel: '#ckObr', opt: 1, t: 'Obrigatório levar', x: 'A casa não fornece roupa de cama, toalhas de banho nem travesseiros. Estes itens ficam em destaque até serem marcados.' },
   { sel: '#ckCard', t: 'Lista da família', x: 'Uma lista pronta por família. Marque o que já separou: vale para todos os celulares da família.' },
   { sel: '#ckTabs', t: 'Categorias', x: 'A lista é dividida por categoria, para conferir uma parte de cada vez.' },
   { sel: '#ckAdd', t: 'Itens seus', x: 'Faltou alguma coisa? Adicione à lista. No lápis de cada item dá para mudar o texto ou tirar o que não faz sentido, só para a sua família ou para todas.' },
   { go: ['check', 'coletivo'], sel: '#colet', t: 'Quem leva o quê', x: 'Itens que servem a casa toda. Escolham a família que leva cada um, para não repetir.' }] },
  explorar: { nome: 'Explorar', passos: [
   { go: ['explorar'], sel: '.xsearch', t: 'Busca', x: 'Procure pelo nome ou pelo que quer comer.' },
   { sel: '#xcats', t: 'Categorias', x: 'Filtre por tipo de lugar.' },
   { sel: '#roleta', t: 'Onde comer agora?', x: 'Sorteia um lugar aberto agora, perto de casa.' },
   { sel: '.xtools', t: 'Filtros', x: 'Aberto agora, perto de casa, com espaço kids ou bom para dia de chuva. Dá para ver em lista ou no mapa.' },
   { sel: '#xlist', t: 'Lugares', x: 'Cada lugar tem horário, distância, rota e as notas da turma.' }] },
  clima: { nome: 'Tempo', passos: [
   { go: ['clima'], sel: '#wxNow', t: 'Agora', x: 'O tempo em Coroados neste momento.' },
   { sel: '#wxDays', t: 'Dias da viagem', x: 'Toque num dia para ver a previsão dele. Longe da data ela ainda é tendência.' },
   { sel: '#wxDet .wxh', opt: 1, t: 'Hora a hora', x: 'Toque numa hora para ver chuva, vento, UV, umidade e radiação solar naquele momento.' },
   { sel: '#wxDet .wxc', opt: 1, t: 'Gráficos do dia', x: 'Chuva, vento, sol e temperatura ao longo do dia. Deslize o dedo no gráfico para mudar a hora.' },
   { sel: cartao('#seaT'), t: 'Mar e praia', x: 'A temperatura da água e as condições do mar.' }] },
  fotos: { nome: 'Fotos', passos: [
   { go: ['fotos'], sel: '#upLbl', t: 'Adicionar fotos', x: 'Envie fotos do celular para o mural da turma.' },
   { sel: '#gfotos', t: 'Álbum completo', x: 'Quem criar um álbum compartilhado no Google Fotos cola o link aqui, e vira atalho para todos.' },
   { sel: '#mural', t: 'Mural', x: 'As fotos de todos em um lugar só. Toque numa foto para ampliar.' }] },
  amigo: { nome: 'Amigo secreto', passos: [
   { go: ['amigo', 'sorteio'], sel: '#amTabs', t: 'Do sorteio à ceia', x: 'Sorteio, desejos, pistas, palpites e a revelação na ceia de terça, 22.' },
   { sel: '#amBody', t: 'Sorteio', x: 'Alguém sorteia. Cada um abre no próprio celular e vê só quem tirou.' },
   { go: ['amigo', 'desejos'], sel: '#dsMine', t: 'Desejos', x: 'Diga do que gosta, para ajudar quem te tirou.' },
   { go: ['amigo', 'pistas'], sel: '#psForm', t: 'Pistas e palpites', x: 'Mande pistas anônimas e, na aba Palpites, arrisque quem te tirou.' },
   { go: ['amigo', 'revela'], sel: '#rvStage', t: 'Revelação', x: 'Na ceia, esta aba conduz a revelação e conta os pontos de quem acertou.' }] },
  turma: { nome: 'Quem vai', passos: [
   { go: ['turma'], sel: '#mturma', t: 'A turma', x: 'Quatro famílias, quinze pessoas. Toque em alguém para escolher a foto.' },
   { sel: '#fonesTurma', t: 'Telefones', x: 'Cadastre o seu número. Os outros ligam ou chamam no WhatsApp com um toque.' }] },
  familia: { nome: 'Minha família', passos: [
   { go: ['familia'], sel: '#famSel', t: 'Escolha a família', x: 'A página abre na sua família. Toque em outra para ver o resumo dela.' },
   { sel: '#famPg .fpgh', t: 'A família', x: 'Cada família tem o seu carro na caricatura da turma.' },
   { sel: '#famPg .fpgg', t: 'Tudo em um lugar', x: 'Quem são, viagem, quartos, contas, checklist, escala e telefones, com atalho para cada tela.' }] },
  sos: { nome: 'Emergência', passos: [
   { go: ['sos'], sel: '#v-sos .card:nth-of-type(2)', t: 'Telefones de emergência', x: 'SAMU, bombeiros e polícia a um toque.' },
   { sel: '#v-sos .card:nth-of-type(3)', t: 'Pronto-socorro', x: 'O endereço, a rota e as farmácias do Coroados.' },
   { sel: '#v-sos .card:nth-of-type(4)', t: 'O que fazer na hora', x: 'Passos curtos para água-viva e para criança perdida.' }] }
 };
 const GUIA = [
  ['roteiro', 'A programação dos seis dias, a saída de cada família e o custo da estrada.', 'viagem', 'roteiro', 'prog'],
  ['contas', 'Lance os gastos na hora. O app divide e mostra quem paga quem.', 'contas', 'contas', ''],
  ['casa', 'Escala de tarefas, quartos, Wi-Fi, dicas e plano para dia de chuva.', 'casa', 'casa', 'escalas'],
  ['comida', 'Votação do cardápio, conta do churrasco e lista do mercado.', 'mercado', 'comida', 'cardapio'],
  ['check', 'A lista de cada família e quem leva os itens da casa.', 'checklist', 'check', 'familia'],
  ['explorar', 'Praias, passeios e onde comer, com horário, rota e espaço kids.', 'explorar', 'explorar', ''],
  ['clima', 'A previsão de cada dia da viagem e as condições do mar.', '#i-w-parcial', 'clima', ''],
  ['fotos', 'O mural da turma. Cada um envia as suas.', 'fotos', 'fotos', ''],
  ['amigo', 'Sorteio, desejos, pistas, palpites e a revelação na ceia.', 'amigo', 'amigo', 'sorteio'],
  ['familia', 'O resumo de tudo que é da sua família, em uma página.', '#i-users', 'familia', ''],
  ['turma', 'As quatro famílias, as fotos e os telefones de todos.', '#i-heart', 'turma', ''],
  ['sos', 'Telefones, pronto-socorro e o que fazer na hora.', '#i-cross', 'sos', '']
 ];

 /* ---------- a tela ---------- */
 function renderGuia() {
  const visto = LS.get('guiaVisto', {}), box = $('#guiaList'); if (!box) return;
  box.innerHTML = GUIA.map(g => { const n = TOURS[g[0]].passos.length;
   return `<div class="card gz"><span class="gzi">${g[2][0] === '#' ? `<svg class="ic"><use href="${g[2]}"/></svg>` : `<img src="ic/${g[2]}.webp" alt="" loading="lazy">`}</span><div class="gzt"><b>${TOURS[g[0]].nome}</b><p>${g[1]}</p><div class="gzb"><button class="btn sm" data-tour="${g[0]}">Ver em ${n} passos</button><button class="btn ghost sm" data-go="${g[3]}"${g[4] ? ` data-sub="${g[4]}"` : ''}>Abrir</button>${visto[g[0]] ? '<span class="gzok"><svg class="ic"><use href="#i-check"/></svg>visto</span>' : ''}</div></div></div>` }).join('');
  const of = $('#guiaOf'); if (of) of.hidden = !!LS.get('guiaOk', 0);
 }

 /* ---------- o passo a passo ---------- */
 const el = document.createElement('div'); el.className = 'tg'; el.id = 'tg'; el.hidden = true;
 el.innerHTML = '<div class="tgh" id="tgH"></div><div class="tgc" id="tgC" role="dialog" aria-live="polite" aria-label="Passo a passo"><div class="tgk"><span id="tgN"></span><button id="tgX">Sair</button></div><h4 id="tgT"></h4><p id="tgP"></p><div class="tgb"><span class="tgd" id="tgD"></span><button class="btn ghost sm" id="tgV">Voltar</button><button class="btn sm" id="tgA">Próximo</button></div></div>';
 document.body.appendChild(el);
 let T = null, espera = 0;
 const alvoDe = p => { const a = typeof p.sel === 'function' ? p.sel() : p.sel ? $(p.sel) : null; if (!a) return null; const r = a.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(a).visibility !== 'hidden' ? a : null };
 const preso = a => { for (let e = a; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return true } return false };
 function comecar(id) { if (!TOURS[id]) return; T = { id, passos: TOURS[id].passos, i: 0 }; el.hidden = false; document.documentElement.classList.add('tgon'); mostrar(0, 1) }
 function acabar(fim) {
  const id = T && T.id; T = null; clearTimeout(espera); el.hidden = true; document.documentElement.classList.remove('tgon'); closeSide(); LS.set('guiaOk', 1);
  if (fim && id) { const v = LS.get('guiaVisto', {}); v[id] = 1; LS.set('guiaVisto', v); go('guia'); toast(id === 'geral' ? 'Tour concluído. O passo a passo de cada função fica aqui.' : 'Passo a passo concluído.') }
  renderGuia();
 }
 function mostrar(i, dir) {
  if (!T) return; if (i < 0) i = 0; if (i >= T.passos.length) return acabar(true);
  const p = T.passos[i]; T.i = i; clearTimeout(espera);
  if (p.go) go(p.go[0], p.go[1]); if (p.menu) openSide(); else closeSide();
  el.classList.add('tgw');
  espera = setTimeout(() => { if (!T || T.i !== i) return; const a = alvoDe(p); if (p.sel && !a && p.opt) return mostrar(i + dir, dir); por(p, a) }, p.menu || p.go ? 340 : 120);
 }
 function por(p, a) {
  const n = T.passos.length, i = T.i, c = $('#tgC'), h = $('#tgH'), vh = innerHeight, vw = innerWidth;
  $('#tgN').textContent = `${TOURS[T.id].nome} · ${i + 1} de ${n}`; $('#tgT').textContent = p.t; $('#tgP').textContent = p.x;
  $('#tgD').innerHTML = T.passos.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('');
  $('#tgV').hidden = i === 0; $('#tgA').textContent = i === n - 1 ? 'Concluir' : 'Próximo';
  el.classList.remove('tgw');
  if (!a) { el.classList.add('tgs'); c.style.top = ''; c.style.bottom = ''; h.style.cssText = `left:${vw / 2}px;top:${vh / 2}px;width:0;height:0;border-radius:0`; c.classList.remove('up'); c.classList.add('mid'); $('#tgA').focus({ preventScroll: true }); return }
  el.classList.remove('tgs'); c.classList.remove('mid');
  if (!preso(a)) { const r0 = a.getBoundingClientRect(); scrollTo(0, Math.max(0, r0.top + scrollY - 86)) }
  const r = a.getBoundingClientRect(), ch = c.offsetHeight, emCima = r.top > vh * .5;
  c.classList.toggle('up', emCima);
  const minT = emCima ? ch + 26 : 8, maxB = emCima ? vh - 8 : vh - ch - 26;
  const t = Math.max(r.top - 6, minT), b = Math.min(r.bottom + 6, maxB), l = Math.max(r.left - 6, 6), rr = Math.min(r.right + 6, vw - 6);
  if (b - t < 20 || rr - l < 20) { el.classList.add('tgs'); h.style.cssText = `left:${vw / 2}px;top:${vh / 2}px;width:0;height:0`; c.classList.add('mid'); return }
  const raio = Math.min((parseFloat(getComputedStyle(a).borderTopLeftRadius) || 12) + 6, 34);
  h.style.cssText = `left:${l}px;top:${t}px;width:${rr - l}px;height:${b - t}px;border-radius:${raio}px`;
  $('#tgA').focus({ preventScroll: true });
 }
 $('#tgA').addEventListener('click', () => T && mostrar(T.i + 1, 1));
 $('#tgV').addEventListener('click', () => T && mostrar(T.i - 1, -1));
 $('#tgX').addEventListener('click', () => acabar(false));
 $('#tgH').addEventListener('click', () => T && mostrar(T.i + 1, 1));
 el.addEventListener('wheel', e => e.preventDefault(), { passive: false });
 el.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
 addEventListener('keydown', e => { if (!T) return; if (e.key === 'Escape') { e.stopPropagation(); acabar(false) } else if (e.key === 'ArrowRight') mostrar(T.i + 1, 1); else if (e.key === 'ArrowLeft') mostrar(T.i - 1, -1) }, true);
 let rz = 0; addEventListener('resize', () => { if (!T) return; clearTimeout(rz); rz = setTimeout(() => T && por(T.passos[T.i], alvoDe(T.passos[T.i])), 150) });
 document.addEventListener('click', e => {
  const b = e.target.closest('[data-tour]'); if (b) { e.preventDefault(); comecar(b.dataset.tour); return }
  if (e.target.closest('#guiaNao')) { LS.set('guiaOk', 1); renderGuia(); toast('Sem problema. O Guia fica no Menu.') }
 });
 window.renderGuia = renderGuia; window.__guia = { TOURS, comecar, estado: () => T && { id: T.id, i: T.i } };
 renderGuia();
};
