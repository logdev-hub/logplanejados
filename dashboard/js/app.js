/* ===========================================================================
   app.js — interface do painel LogPlanejados
   Usa Core (core.js) para os dados e CATALOG/SAMPLE_ORDERS (data.js) como
   base de demonstração. Aqui só tem DOM: abas, filtros, gráficos, mapa,
   tabelas e exportações.
   =========================================================================== */
const ORIGEM = { lat: -23.470565, lon: -46.526894 };

/* ---------- Paleta do tema (lida de css/theme.css, nunca hardcoded aqui) ---------- */
const rootStyle = getComputedStyle(document.documentElement);
const cssVar = name => rootStyle.getPropertyValue(name).trim();
function hexToRgba(hex, alpha) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
const LP = {
  goldLight: cssVar('--lp-gold-light'), gold: cssVar('--lp-gold'), bronze: cssVar('--lp-bronze'),
  black: cssVar('--lp-black'), graphite: cssVar('--lp-graphite'), gray: cssVar('--lp-gray'),
  grayLight: cssVar('--lp-gray-light'), ice: cssVar('--lp-ice'),
  danger: cssVar('--lp-danger'), dangerText: cssVar('--lp-danger-text'), success: cssVar('--lp-success')
};

/* Sequência categórica oficial para séries/regiões em gráficos e mapa */
const REGCOR = {
  'Centro': LP.gold, 'Zona Norte – São Paulo': LP.gray, 'Zona Leste – São Paulo': LP.danger,
  'Zona Sul – São Paulo': LP.grayLight, 'Zona Oeste – São Paulo': LP.success, 'Zona Central – São Paulo': LP.bronze,
  'Interior': LP.goldLight
};
const $ = id => document.getElementById(id);

/* ---------- Tema claro/escuro ---------- */
const THEME_KEY = 'lp-theme';
const isLightTheme = () => document.documentElement.getAttribute('data-theme') === 'light';
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme === 'light' ? 'light' : '');
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
  const icon = $('btn-theme') && $('btn-theme').querySelector('i');
  if (icon) icon.className = theme === 'light' ? 'bi bi-moon-stars' : 'bi bi-sun';
  if (ALL.length) render();
}
if ($('btn-theme')) $('btn-theme').onclick = () => applyTheme(isLightTheme() ? 'dark' : 'light');

/* ---------- Tela cheia ---------- */
function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
  else document.exitFullscreen();
}
if ($('btn-fullscreen')) $('btn-fullscreen').onclick = toggleFullscreen;
document.addEventListener('fullscreenchange', () => {
  const icon = $('btn-fullscreen') && $('btn-fullscreen').querySelector('i');
  if (icon) icon.className = document.fullscreenElement ? 'bi bi-fullscreen-exit' : 'bi bi-arrows-fullscreen';
});

const BRL = v => (v == null || isNaN(v)) ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const BRL2 = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const N0 = v => Math.round(v).toLocaleString('pt-BR');
const N1 = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const PCT = v => (v * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
const fdate = d => d.toLocaleDateString('pt-BR');
const iso = d => d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);

let ALL = [], VIEW = [], charts = {}, map = null, layer = null, hiddenRegs = new Set();
let temAvariaPorPedido = true, avariasDeclaradas = null;

/* ---------- Abas com transição fade ---------- */
const panes = [...document.querySelectorAll('.tab-pane')];
const links = [...document.querySelectorAll('#menu a')];

function goToTab(id) {
  const current = panes.find(p => p.classList.contains('active'));
  const next = $(id);
  if (!next || next === current) return;
  links.forEach(l => l.classList.toggle('active', l.dataset.tab === id));

  if (current) {
    current.classList.remove('show');
    setTimeout(() => {
      current.classList.remove('active');
      next.classList.add('active');
      requestAnimationFrame(() => requestAnimationFrame(() => next.classList.add('show')));
      if (id === 'sec-mapa' && map) setTimeout(() => map.invalidateSize(), 80);
    }, 220);
  } else {
    next.classList.add('active');
    requestAnimationFrame(() => requestAnimationFrame(() => next.classList.add('show')));
  }
}
links.forEach(a => a.addEventListener('click', e => { e.preventDefault(); goToTab(a.dataset.tab); }));
// mostra a primeira aba já visível ao abrir a página
requestAnimationFrame(() => requestAnimationFrame(() => panes[0].classList.add('show')));

/* ---------- carga ---------- */
function setData(res) {
  ALL = res.rows;
  $('status').textContent = ALL.length.toLocaleString('pt-BR') + ' pedidos carregados (' + res.sheet + ')';

  /* Carrega TODOS os dados da planilha: além dos pedidos, as premissas da
     frota (aba "Parâmetros"), quando existirem, substituem os valores
     padrão dos campos em "Parâmetros da Frota". */
  const f = res.fleet;
  if (f) {
    if (f.veic != null) $('p-veic').value = f.veic;
    if (f.capM3 != null) $('p-cap').value = f.capM3;
    if (f.viagens != null) $('p-via').value = f.viagens;
    if (f.dias != null) $('p-dias').value = f.dias;
    if (f.horas != null) $('p-hor').value = f.horas;
    if (f.parPlan != null) $('p-ppl').value = f.parPlan;
    if (f.parNaoPlan != null) $('p-pnp').value = f.parNaoPlan;
    if (f.ref) $('p-ref').value = iso(f.ref);
  }

  /* Avarias: esta planilha pode não ter coluna "Avaria" por pedido (modelo
     antigo, com um único número declarado na aba "Parâmetros"). Guardamos
     essa informação para a aba Avarias explicar o que está acontecendo em
     vez de simplesmente aparecer vazia. */
  temAvariaPorPedido = !!res.hdrHasAvaria;
  avariasDeclaradas = (f && f.avariasParam != null) ? f.avariasParam : null;

  let msg = '';
  if (res.warn.semKm) msg += `<div class="alert alert-warning py-1 my-2">${res.warn.semKm} linha(s) sem distância (Km): o bairro não está no catálogo.</div>`;
  if (res.warn.semCat) msg += `<div class="alert alert-warning py-1 my-2">${res.warn.semCat} linha(s) com produto fora do catálogo (categoria "Outros").</div>`;
  if (!temAvariaPorPedido) {
    msg += `<div class="alert alert-warning py-1 my-2">⚠️ Esta planilha não tem a coluna "Avaria" por pedido${avariasDeclaradas != null ? ` — a aba "Parâmetros" declara ${N0(avariasDeclaradas)} avaria(s) no período, mas sem detalhamento por pedido` : ''}.</div>`;
  }
  $('alert').innerHTML = msg;
  initFilters(); apply();
}

function load(file) {
  const rd = new FileReader();
  rd.onload = e => {
    try {
      const wb = XLSX.read(e.target.result, { type: 'array', cellDates: true });
      const res = Core.parse(XLSX, wb, CATALOG);
      $('fname').textContent = file.name;
      setData(res);
    } catch (err) {
      $('alert').innerHTML = '<div class="alert alert-danger py-1 my-2">' + err.message + '</div>';
    }
  };
  rd.readAsArrayBuffer(file);
}
$('file').addEventListener('change', e => { if (e.target.files[0]) load(e.target.files[0]); e.target.value = ''; });
const drop = $('drop');
/* #drop agora é um <label> com o <input type=file> aninhado: o navegador já
   abre o seletor de arquivo nativamente ao clicar, sem precisar de JS (e sem
   o risco de disparo duplicado que um listener de click causava aqui). */
['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => e.dataTransfer.files[0] && load(e.dataTransfer.files[0]));
if ($('btn-upload')) $('btn-upload').onclick = () => $('file').click();

/* "Limpar dados": apaga tudo (KPIs, gráficos, tabelas, mapa e filtros),
   sem recarregar a base de amostra — deixa o painel realmente vazio,
   pronto para carregar uma planilha nova (ou a mesma de novo). */
function clearAll() {
  ALL = []; VIEW = []; PED_VIEW = []; REPORT = []; hiddenRegs.clear();

  Object.keys(charts).forEach(id => charts[id].destroy());
  charts = {};
  if (map) { map.remove(); map = null; layer = null; }

  ['kpis', 'cats', 't-reg', 'legenda-mapa', 'kpis-avarias', 't-rel'].forEach(id => $(id).innerHTML = '');
  $('t-avarias').innerHTML = '';
  $('t-ped').innerHTML = '';
  $('ped-n').textContent = '';
  $('alert').innerHTML = '';
  $('avarias-info').innerHTML = '';
  temAvariaPorPedido = true; avariasDeclaradas = null;

  ['f-regs', 'f-muns', 'f-cats', 'f-prods', 'pf-cats', 'pf-prods'].forEach(id => $(id).innerHTML = '');
  ['f-from', 'f-to', 'f-vmin', 'f-vmax', 'f-rmin', 'f-rmax', 'f-kmin', 'f-kmax',
    'pf-from', 'pf-to', 'pf-vmin', 'pf-vmax', 'pf-kmin', 'pf-kmax'].forEach(id => $(id).value = '');
  $('f-avarias').checked = false;
  $('pf-avaria').value = 'todos';

  $('file').value = '';
  $('fname').textContent = 'Nenhum arquivo carregado';
  $('status').textContent = 'Nenhum dado carregado — carregue uma planilha para começar.';
}
if ($('btn-clear-data')) $('btn-clear-data').onclick = clearAll;

function fill(id, vals) { $(id).innerHTML = [...new Set(vals)].sort((a, b) => a.localeCompare(b, 'pt-BR')).map(v => `<option>${v}</option>`).join(''); }
function initFilters() {
  fill('f-regs', ALL.map(r => r.regiao)); fill('f-muns', ALL.map(r => r.municipio)); fill('f-cats', ALL.map(r => r.categoria)); fill('f-prods', ALL.map(r => r.merc));
  $('f-from').value = iso(ALL[0].data); $('f-to').value = iso(ALL[ALL.length - 1].data);
  ['f-vmin', 'f-vmax', 'f-rmin', 'f-rmax', 'f-kmin', 'f-kmax'].forEach(i => $(i).value = '');
  $('f-avarias').checked = false;
  initPedFilters();
}

/* ---------- Filtros próprios da aba Pedidos ---------- */
function initPedFilters() {
  fill('pf-cats', ALL.map(r => r.categoria)); fill('pf-prods', ALL.map(r => r.merc));
  ['pf-from', 'pf-to', 'pf-vmin', 'pf-vmax', 'pf-kmin', 'pf-kmax'].forEach(i => $(i).value = '');
  [...$('pf-cats').options].forEach(o => o.selected = false);
  [...$('pf-prods').options].forEach(o => o.selected = false);
  $('pf-avaria').value = 'todos';
}
function pedFilters() {
  return {
    from: $('pf-from').value, to: $('pf-to').value, cats: sel('pf-cats'), prods: sel('pf-prods'),
    vmin: nv('pf-vmin'), vmax: nv('pf-vmax'), kmin: nv('pf-kmin'), kmax: nv('pf-kmax'), avariaFiltro: $('pf-avaria').value
  };
}
let PED_VIEW = [];
function applyPed() {
  PED_VIEW = ALL.length ? Core.filter(VIEW, pedFilters()) : [];
  renderPedidos();
}
$('pf-apply').onclick = applyPed;
$('pf-clear').onclick = () => { initPedFilters(); applyPed(); };
const sel = id => [...$(id).selectedOptions].map(o => o.value);
const nv = id => $(id).value === '' ? null : parseFloat($(id).value);
function filters() {
  return {
    from: $('f-from').value, to: $('f-to').value, regs: sel('f-regs'), muns: sel('f-muns'), cats: sel('f-cats'), prods: sel('f-prods'),
    vmin: nv('f-vmin'), vmax: nv('f-vmax'), rmin: nv('f-rmin'), rmax: nv('f-rmax'), kmin: nv('f-kmin'), kmax: nv('f-kmax'),
    apenasAvarias: $('f-avarias').checked
  };
}
function fleet() { return { veic: +$('p-veic').value || 0, capM3: +$('p-cap').value || 0, viagens: +$('p-via').value || 0, dias: +$('p-dias').value || 0, horas: +$('p-hor').value || 1, parPlan: +$('p-ppl').value || 0, parNaoPlan: +$('p-pnp').value || 0 }; }
$('btn-apply').onclick = apply;
$('btn-clear').onclick = () => { if (!ALL.length) return; initFilters(); ['f-regs', 'f-muns', 'f-cats', 'f-prods'].forEach(i => [...$(i).options].forEach(o => o.selected = false)); hiddenRegs.clear(); apply(); };
document.querySelectorAll('.fl').forEach(i => i.addEventListener('change', () => ALL.length && render()));
['r-dim', 'r-ord'].forEach(i => $(i).addEventListener('change', () => ALL.length && renderReport()));

function apply() { if (!ALL.length) return; VIEW = Core.filter(ALL, filters()); render(); }

/* ---------- render ---------- */
function kcard(label, val, icon, alerta) { return `<div class="col-6 col-md-4 col-xl"><div class="klabel">${label}</div><div class="kcard${alerta ? ' alerta' : ''}"><i class="bi ${icon}"></i><span>${val}</span></div></div>`; }

function render() {
  const ref = new Date(($('p-ref').value || '2026-11-13') + 'T23:59:59');
  const k = Core.kpis(VIEW, fleet(), ref, ALL); const fl = fleet(); const nm = k.meses;
  $('kpis').innerHTML =
    kcard('Grau de Disponibilidade', PCT(k.disp), 'bi-clock') + kcard('Grau de Utilização', PCT(k.util), 'bi-bar-chart') + kcard('Índice de Eficiência', PCT(k.efic), 'bi-layers') +
    kcard('Taxa de Avarias', PCT(k.taxaAvaria), 'bi-exclamation-triangle', k.taxaAvaria > 0.06) + kcard('Veículos', N0(fl.veic), 'bi-truck') +
    '<div class="w-100"></div>' +
    kcard('Paradas Não Planejadas', N0(fl.parNaoPlan * nm) + ' h', 'bi-tools') + kcard('Parada Planejada', N0(fl.parPlan * nm) + ' h', 'bi-calendar-check') + kcard('Número de Pedidos', N0(k.pedidos), 'bi-file-earmark-text') +
    kcard('Entregas Feitas', N0(k.entregas), 'bi-truck-flatbed') + kcard('Variação (último mês)', k.variacao == null ? '—' : (k.variacao >= 0 ? '+' : '') + PCT(k.variacao), 'bi-graph-up-arrow') +
    '<div class="w-100"></div>' +
    kcard('Faturamento Anual', BRL(k.faturamento), 'bi-safe') + kcard('Faturamento Mensal (média)', BRL(k.faturamentoMensal), 'bi-piggy-bank') + kcard('Custo por Pedido', BRL2(k.custoPedido), 'bi-cash-stack') +
    kcard('Km Médio por Pedido', N1(k.km) + ' km', 'bi-geo-alt') + kcard('Ticket Médio', BRL(k.ticket), 'bi-ticket-perforated');

  const byLoc = Core.report(VIEW, 'bairro').sort((a, b) => b.pedidos - a.pedidos).slice(0, 10);
  draw('ch-bairros', byLoc.map(x => x.chave), byLoc.map(x => x.pedidos), 'Pedidos', LP.gold);
  const mm = Core.MESES.map((m, i) => VIEW.filter(r => r.mes === i).length);
  draw('ch-meses', Core.MESES, mm, 'Pedidos', LP.grayLight);

  const cats = Core.report(VIEW, 'categoria').sort((a, b) => b.ticket - a.ticket);
  $('cats').innerHTML = cats.map(c => `<div class="col-6 col-md-4 col-xl"><div class="cat"><div class="small">${c.chave}</div><div class="v">${BRL(c.ticket)}</div><div class="small">${N0(c.pedidos)} pedidos · ${BRL(c.faturamento)}</div></div></div>`).join('');
  draw('ch-cat', cats.map(c => c.chave), cats.map(c => Math.round(c.ticket)), 'Ticket médio (R$)', LP.goldLight);

  const regs = Core.report(VIEW, 'regiao').sort((a, b) => b.faturamento - a.faturamento);
  $('t-reg').innerHTML = '<tr><th>Região</th><th class="text-end">Pedidos</th><th class="text-end">Faturamento</th><th class="text-end">Ticket</th><th class="text-end">Km médio</th></tr>' +
    regs.map(r => `<tr><td>${r.chave}</td><td class="text-end">${N0(r.pedidos)}</td><td class="text-end">${BRL(r.faturamento)}</td><td class="text-end">${BRL(r.ticket)}</td><td class="text-end">${N1(r.km)}</td></tr>`).join('');

  renderMap(); renderReport(); applyPed(); renderAvarias();
}

function draw(id, labels, data, label, color) {
  if (charts[id]) charts[id].destroy();
  const light = isLightTheme();
  const tickColor = light ? LP.graphite : LP.grayLight;
  const gridColor = light ? hexToRgba(LP.black, .10) : hexToRgba(LP.ice, .08);
  charts[id] = new Chart($(id), {
    type: 'bar',
    data: { labels, datasets: [{ label, data, backgroundColor: color || LP.gold, borderRadius: 4 }] },
    options: {
      plugins: { legend: { display: false }, tooltip: { backgroundColor: LP.black, titleColor: LP.goldLight, bodyColor: LP.ice, borderColor: LP.bronze, borderWidth: 1 } },
      scales: {
        x: { ticks: { color: tickColor, maxRotation: 55, font: { size: 10 } }, grid: { display: false } },
        y: { ticks: { color: tickColor }, grid: { color: gridColor }, beginAtZero: true }
      }
    }
  });
}

function renderMap() {
  if (!map) {
    map = L.map('map').setView([-23.53, -46.62], 10);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    L.marker([ORIGEM.lat, ORIGEM.lon], { icon: L.divIcon({ className: '', html: `<div style="background:${LP.gold};border:3px solid ${LP.black};width:22px;height:22px;border-radius:50%"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] }) })
      .addTo(map).bindPopup('<b>LogPlanejados</b><br>Rua Padre Celestino, 108 – Guarulhos');
  }
  if (layer) layer.remove();
  layer = L.layerGroup().addTo(map);
  const regsAll = [...new Set(ALL.map(r => r.regiao))];
  $('legenda-mapa').innerHTML = regsAll.map(r => `<span class="${hiddenRegs.has(r) ? 'off' : ''}" data-r="${r}"><i style="background:${REGCOR[r] || LP.gray}"></i>${r}</span>`).join('');
  $('legenda-mapa').querySelectorAll('span').forEach(s => s.onclick = () => { const r = s.dataset.r; hiddenRegs.has(r) ? hiddenRegs.delete(r) : hiddenRegs.add(r); renderMap(); });
  const g = Core.group(VIEW, r => r.local); const mx = Math.max(1, ...Object.values(g).map(a => a.length));
  Object.keys(g).forEach(n => {
    const a = g[n], r0 = a[0]; if (r0.lat == null || hiddenRegs.has(r0.regiao)) return; const s = Core.stats(a);
    L.circleMarker([r0.lat, r0.lon], { radius: 6 + 22 * Math.sqrt(a.length / mx), color: LP.black, weight: 1, fillColor: REGCOR[r0.regiao] || LP.gray, fillOpacity: .78 }).addTo(layer)
      .bindPopup(`<b>${n}</b> (${r0.municipio})<br>${r0.regiao}<br>Pedidos: ${N0(s.pedidos)}<br>Faturamento: ${BRL(s.faturamento)}<br>Ticket médio: ${BRL(s.ticket)}<br>Avarias: ${N0(s.avarias)}<br>Distância: ${r0.km == null ? '—' : N1(r0.km) + ' km'}`);
  });
  setTimeout(() => map.invalidateSize(), 50);
}

let REPORT = [];
function renderReport() {
  const dim = $('r-dim').value, ord = $('r-ord').value; REPORT = Core.report(VIEW, dim);
  REPORT.sort((a, b) => ord === 'chave' ? a.chave.localeCompare(b.chave, 'pt-BR') : b[ord] - a[ord]);
  const tot = Core.stats(VIEW);
  $('t-rel').innerHTML = '<thead><tr><th>' + $('r-dim').selectedOptions[0].text + '</th><th>Pedidos</th><th>Qtd. itens</th><th>Faturamento</th><th>Ticket médio</th><th>Km médio</th><th>Avarias</th></tr></thead><tbody>' +
    REPORT.map(r => `<tr><td>${r.chave}</td><td>${N0(r.pedidos)}</td><td>${N0(r.qtd)}</td><td>${BRL(r.faturamento)}</td><td>${BRL(r.ticket)}</td><td>${N1(r.km)}</td><td>${N0(r.avarias)}</td></tr>`).join('') +
    `</tbody><tfoot><tr class="fw-bold"><td>TOTAL</td><td>${N0(tot.pedidos)}</td><td>${N0(tot.qtd)}</td><td>${BRL(tot.faturamento)}</td><td>${BRL(tot.ticket)}</td><td>${N1(tot.km)}</td><td>${N0(tot.avarias)}</td></tr></tfoot>`;
}

function renderPedidos() {
  $('ped-n').textContent = '(' + PED_VIEW.length.toLocaleString('pt-BR') + ' registros; exibindo os 300 primeiros)';
  $('t-ped').innerHTML = '<thead><tr><th>Nº</th><th>Data</th><th>Bairro</th><th>Município</th><th>Região</th><th>Mercadoria</th><th>Categoria</th><th>Qtd</th><th>Valor un.</th><th>Valor a receber</th><th>Km</th><th>Avaria</th><th>Cliente</th></tr></thead><tbody>' +
    PED_VIEW.slice(0, 300).map(r => `<tr><td>${r.pedido}</td><td>${fdate(r.data)}</td><td>${r.local}</td><td>${r.municipio}</td><td>${r.regiao}</td><td>${r.merc}</td><td>${r.categoria}</td><td>${r.qtd}</td><td>${BRL(r.valor)}</td><td>${BRL(r.receber)}</td><td>${r.km == null ? '—' : N1(r.km)}</td><td><span class="badge ${r.avaria ? 'badge-avaria-sim' : 'badge-avaria-nao'}">${r.avaria ? '⚠️ Sim' : 'Não'}</span></td><td>${r.cliente}</td></tr>`).join('') + '</tbody>';
}

/* ---------- Aba Avarias ---------- */
function renderAvarias() {
  const comAvaria = VIEW.filter(r => r.avaria);
  const s = Core.stats(VIEW);

  $('avarias-info').innerHTML = temAvariaPorPedido ? '' :
    `<div class="alert alert-warning py-2 my-2">⚠️ A planilha carregada não tem a coluna <b>Avaria</b> por pedido, então não é possível detalhar tipo/custo por pedido aqui.${avariasDeclaradas != null ? ` A aba <b>Parâmetros</b> da planilha declara <b>${N0(avariasDeclaradas)}</b> avaria(s) no período.` : ''} Para ver o detalhamento completo, use uma planilha com as colunas <b>Avaria</b>, <b>Tipo de Avaria</b> e <b>Custo da Avaria</b> (como na base de amostra).</div>`;
  $('kpis-avarias').innerHTML =
    kcard('Pedidos com Avaria', N0(s.avarias), 'bi-exclamation-triangle', s.avarias > 0) +
    kcard('Taxa de Avarias', PCT(s.taxaAvaria), 'bi-percent', s.taxaAvaria > 0.06) +
    kcard('Custo Total de Avarias', BRL(s.custoAvarias), 'bi-cash-coin', s.custoAvarias > 0) +
    kcard('Custo Médio por Avaria', s.avarias ? BRL(s.custoAvarias / s.avarias) : '—', 'bi-receipt');

  const porTipo = Core.report(comAvaria, 'tipoAvaria').sort((a, b) => b.avarias - a.avarias);
  draw('ch-avaria-tipo', porTipo.map(t => t.chave), porTipo.map(t => t.avarias), 'Ocorrências', LP.danger);

  const porRegiao = Core.report(comAvaria, 'regiao').sort((a, b) => b.avarias - a.avarias);
  draw('ch-avaria-regiao', porRegiao.map(t => t.chave), porRegiao.map(t => t.avarias), 'Ocorrências', LP.bronze);

  $('t-avarias').innerHTML = '<thead><tr><th>Nº</th><th>Data</th><th>Bairro</th><th>Região</th><th>Produto</th><th>Tipo de Avaria</th><th>Custo</th><th>Cliente</th></tr></thead><tbody>' +
    comAvaria.map(r => `<tr><td>${r.pedido}</td><td>${fdate(r.data)}</td><td>${r.local}</td><td>${r.regiao}</td><td>${r.merc}</td><td>${r.avariaTipo}</td><td>${BRL(r.avariaCusto)}</td><td>${r.cliente}</td></tr>`).join('') +
    '</tbody>';
}

/* ---------- exportações ---------- */
function dl(wb, name) { XLSX.writeFile(wb, name); }
$('r-xlsx').onclick = () => {
  if (!REPORT.length) return;
  const ws = XLSX.utils.json_to_sheet(REPORT.map(r => ({ [$('r-dim').selectedOptions[0].text]: r.chave, Pedidos: r.pedidos, 'Qtd itens': r.qtd, 'Faturamento (R$)': Math.round(r.faturamento * 100) / 100, 'Ticket médio (R$)': Math.round(r.ticket * 100) / 100, 'Km médio': Math.round(r.km * 10) / 10, Avarias: r.avarias })));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Relatório'); dl(wb, 'relatorio_logistico.xlsx');
};
$('r-csv').onclick = () => {
  if (!REPORT.length) return;
  const rows = [['Grupo', 'Pedidos', 'Qtd', 'Faturamento', 'Ticket', 'Km medio', 'Avarias']].concat(REPORT.map(r => [r.chave, r.pedidos, r.qtd, r.faturamento.toFixed(2), r.ticket.toFixed(2), r.km.toFixed(1), r.avarias]));
  const csv = rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'relatorio_logistico.csv'; a.click();
};
$('p-xlsx').onclick = () => {
  if (!PED_VIEW.length) return;
  const ws = XLSX.utils.json_to_sheet(PED_VIEW.map(r => ({ 'Nº Pedido': r.pedido, Data: fdate(r.data), Bairro: r.local, Município: r.municipio, Região: r.regiao, Mercadoria: r.merc, Categoria: r.categoria, Qtd: r.qtd, 'Valor un.': r.valor, 'Valor a receber': r.receber, 'Distância (Km)': r.km, Avaria: r.avaria ? 'Sim' : 'Não', 'Tipo de Avaria': r.avariaTipo, 'Custo da Avaria': r.avariaCusto, Cliente: r.cliente, Contato: r.contato })));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Pedidos filtrados'); dl(wb, 'pedidos_filtrados.xlsx');
};

/* Sincroniza o ícone do botão com o tema já aplicado pelo script anti-flash do <head> */
applyTheme(isLightTheme() ? 'light' : 'dark');

/* carrega automaticamente os dados de amostra (com avarias) ao abrir a página */
setData(Core.parseSample(SAMPLE_ORDERS, CATALOG));
