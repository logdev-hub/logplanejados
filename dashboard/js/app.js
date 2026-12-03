/* ===========================================================================
   app.js — interface do painel LogPlanejados
   Usa Core (core.js) para os dados e CATALOG/SAMPLE_ORDERS (data.js) como base
   de demonstração. Aqui só tem DOM: navegação, filtros, gráficos, mapa,
   tabelas e exportações.
   =========================================================================== */
const ORIGEM = { lat: -23.470565, lon: -46.526894 };
const $ = id => document.getElementById(id);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
/* textos vindos de planilhas nunca entram no HTML sem escape */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const BRL = v => (v == null || isNaN(v)) ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const BRL2 = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const BRLk = v => Math.abs(v) >= 1e6 ? 'R$ ' + (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi' : Math.abs(v) >= 1e3 ? 'R$ ' + (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil' : BRL(v);
const N0 = v => Math.round(v).toLocaleString('pt-BR');
const N1 = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const PCT = v => N1(v * 100) + '%';
const fdate = d => d.toLocaleDateString('pt-BR');
const iso = d => d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);

let ALL = [], VIEW = [], PED_VIEW = [], REPORT = [];
let SOURCE = { file: '', sheet: '' };
let temAvariaPorPedido = true, avariasDeclaradas = null;
const state = { page: 'visao', tabs: {}, evo: 'faturamento', mapMetric: 'pedidos', dim: 'regiao', hidden: new Set() };

/* ═════════ componente de seleção múltipla ═════════ */
const picks = {};
function makePick(id, options, allLabel) {
  const host = $(id);
  host.innerHTML = `<details class="pick"><summary><span>${allLabel}</span></summary><div class="box">${options.length > 7 ? '<input type="search" placeholder="Procurar…" aria-label="Procurar">' : ''}<div class="list">${options.map(o => `<label><input type="checkbox" value="${esc(o)}">${esc(o)}</label>`).join('')}</div></div></details>`;
  const label = () => { const v = picks[id].get(); host.querySelector('summary span').textContent = !v.length ? allLabel : v.length === 1 ? v[0] : v.length + ' selecionados'; };
  picks[id] = {
    get: () => $$('.list input:checked', host).map(i => i.value),
    remove: v => { $$('.list input', host).forEach(i => { if (i.value === v) i.checked = false; }); label(); }
  };
  host.querySelector('.list').addEventListener('change', label);
  const s = host.querySelector('input[type=search]');
  if (s) s.addEventListener('input', () => { const q = Core.norm(s.value); $$('.list label', host).forEach(l => l.hidden = !Core.norm(l.textContent).includes(q)); });
}
const uniq = f => [...new Set(ALL.map(f))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
const sel = id => picks[id] ? picks[id].get() : [];
const nv = id => $(id).value === '' ? null : parseFloat($(id).value);

/* ═════════ filtros ═════════ */
const NUMS = ['f-vmin', 'f-vmax', 'f-rmin', 'f-rmax', 'f-kmin', 'f-kmax'];
function initFilters() {
  makePick('f-regs', uniq(r => r.regiao), 'Todas as regiões');
  makePick('f-muns', uniq(r => r.municipio), 'Todos os municípios');
  makePick('f-cats', uniq(r => r.categoria), 'Todas as categorias');
  makePick('f-prods', uniq(r => r.merc), 'Todos os produtos');
  $('f-from').value = ALL.length ? iso(ALL[0].data) : ''; $('f-to').value = ALL.length ? iso(ALL[ALL.length - 1].data) : '';
  NUMS.forEach(i => $(i).value = '');
  $('f-avarias').checked = false;
}
function initPedFilters() {
  makePick('pf-cats', uniq(r => r.categoria), 'Todas');
  makePick('pf-prods', uniq(r => r.merc), 'Todas');
  ['pf-from', 'pf-to', 'pf-vmin', 'pf-vmax', 'pf-kmin', 'pf-kmax', 'p-search'].forEach(i => $(i).value = '');
  $('pf-avaria').value = 'todos';
}
const filters = () => ({
  from: $('f-from').value, to: $('f-to').value, regs: sel('f-regs'), muns: sel('f-muns'), cats: sel('f-cats'), prods: sel('f-prods'),
  vmin: nv('f-vmin'), vmax: nv('f-vmax'), rmin: nv('f-rmin'), rmax: nv('f-rmax'), kmin: nv('f-kmin'), kmax: nv('f-kmax'), apenasAvarias: $('f-avarias').checked
});
const pedFilters = () => ({
  from: $('pf-from').value, to: $('pf-to').value, cats: sel('pf-cats'), prods: sel('pf-prods'),
  vmin: nv('pf-vmin'), vmax: nv('pf-vmax'), kmin: nv('pf-kmin'), kmax: nv('pf-kmax'), avariaFiltro: $('pf-avaria').value
});

/* etiquetas dos filtros ativos, removíveis uma a uma */
function renderChips() {
  const chips = [];
  if (ALL.length) {
    const from = $('f-from').value, to = $('f-to').value, first = iso(ALL[0].data), last = iso(ALL[ALL.length - 1].data);
    const br = s => s.split('-').reverse().join('/');
    if (from && from !== first) chips.push(['Desde ' + br(from), () => $('f-from').value = first]);
    if (to && to !== last) chips.push(['Até ' + br(to), () => $('f-to').value = last]);
    ['f-regs', 'f-muns', 'f-cats', 'f-prods'].forEach(id => sel(id).forEach(v => chips.push([v, () => picks[id].remove(v)])));
    [['v', 'Preço'], ['r', 'A receber'], ['k', 'Distância']].forEach(([k, n]) => ['min', 'max'].forEach(m => { const e = $('f-' + k + m); if (e.value !== '') chips.push([`${n} ${m === 'min' ? '≥' : '≤'} ${e.value}`, () => e.value = '']); }));
    if ($('f-avarias').checked) chips.push(['Somente com avaria', () => $('f-avarias').checked = false]);
  }
  const box = $('chips'); box.innerHTML = '';
  chips.forEach(([text, undo]) => {
    const c = document.createElement('span'); c.className = 'chip'; c.innerHTML = `${esc(text)}<button type="button" aria-label="Remover filtro ${esc(text)}">✕</button>`;
    c.querySelector('button').onclick = () => { undo(); apply(); }; box.append(c);
  });
  $('filter-n').hidden = !chips.length; $('filter-n').textContent = chips.length;
}

function apply() {
  VIEW = ALL.length ? Core.filter(ALL, filters()) : [];
  tables.ped.page = tables.av.page = 0;
  applyPed(); renderChips(); render();
}
function applyPed() {
  const q = Core.norm($('p-search').value);
  PED_VIEW = ALL.length ? Core.filter(VIEW, pedFilters()) : [];
  if (q) PED_VIEW = PED_VIEW.filter(r => Core.norm([r.pedido, r.cliente, r.local, r.merc, r.municipio].join(' ')).includes(q));
}

/* ═════════ cálculos auxiliares ═════════ */
const fleet = () => ({ veic: +$('p-veic').value || 0, capM3: +$('p-cap').value || 0, viagens: +$('p-via').value || 0, dias: +$('p-dias').value || 0, horas: +$('p-hor').value || 1, parPlan: +$('p-ppl').value || 0, parNaoPlan: +$('p-pnp').value || 0 });
const refDate = () => new Date(($('p-ref').value || '2026-11-13') + 'T23:59:59');
function monthly() {
  const g = Core.group(VIEW, r => r.data.getFullYear() * 12 + r.mes);
  return Object.keys(g).map(Number).sort((a, b) => a - b).map(k => {
    const s = Core.stats(g[k]); const y = Math.floor(k / 12);
    s.label = Core.MESES[k % 12].slice(0, 3) + '/' + String(y).slice(2); return s;
  });
}
const by = (dim, key, n) => { const a = Core.report(VIEW, dim).sort((x, y) => y[key] - x[key]); return n ? a.slice(0, n) : a; };

/* ═════════ gráficos ═════════ */
const charts = {};
function chart(id, cfg) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
  const canvas = $(id), box = canvas.parentElement, card = canvas.closest('.card');
  const ink = cssVar('--text-2'), grid = cssVar('--grid');
  const series = cfg.bad ? cssVar('--series-bad') : cssVar('--series');
  const fmt = cfg.fmt || N0, short = cfg.short || fmt;
  const h = !!cfg.horizontal, line = cfg.type === 'line';
  const value = { beginAtZero: true, grid: { color: grid }, border: { display: false }, ticks: { color: ink, maxTicksLimit: 6, callback: v => short(v) } };
  const cat = { grid: { display: false }, border: { color: grid }, ticks: { color: ink, autoSkip: !h, maxRotation: 45, font: { size: 11 }, callback(v) { const s = String(this.getLabelForValue(v)); return s.length > 34 ? s.slice(0, 33) + '…' : s; } } };
  const datasets = [{
    label: cfg.label, data: cfg.data, backgroundColor: line ? series + '22' : series, borderColor: series,
    borderWidth: line ? 2 : 0, fill: line, tension: .3, pointRadius: line ? 4 : 0, pointHoverRadius: 6, pointBackgroundColor: series,
    borderRadius: line ? 0 : 4, maxBarThickness: h ? 22 : 36, order: 2
  }];
  if (cfg.reference) datasets.push({ type: 'line', label: cfg.reference.label, data: cfg.reference.data, borderColor: cssVar('--series-ref'), borderDash: [6, 4], borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, order: 1 });
  charts[id] = new Chart(canvas, {
    type: line ? 'line' : 'bar',
    data: { labels: cfg.labels, datasets },
    options: {
      responsive: true, maintainAspectRatio: false, indexAxis: h ? 'y' : 'x',
      animation: { duration: 450 },
      interaction: { mode: 'index', intersect: false, axis: h ? 'y' : 'x' },
      plugins: {
        legend: { display: !!cfg.reference, labels: { color: ink, boxWidth: 14, boxHeight: 3 } },
        tooltip: { backgroundColor: '#0F0F0E', titleColor: '#EAD384', bodyColor: '#F0EFEC', borderColor: '#90623B', borderWidth: 1, padding: 10, callbacks: { label: c => ` ${c.dataset.label}: ${fmt(c.raw)}` } }
      },
      scales: h ? { x: value, y: cat } : { x: cat, y: value }
    }
  });
  /* cada gráfico tem uma visão em tabela com os mesmos números */
  let btn = card.querySelector('.as-table'), tbl = box.nextElementSibling;
  if (!btn) {
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn sm icon as-table noprint'; btn.title = 'Alternar entre gráfico e tabela'; btn.setAttribute('aria-label', btn.title); btn.innerHTML = '<i class="bi bi-table"></i>';
    card.querySelector('.card-h').append(btn);
    tbl = document.createElement('div'); tbl.className = 'mini-table'; tbl.hidden = true; box.after(tbl);
    btn.onclick = () => { tbl.hidden = !tbl.hidden; box.hidden = !tbl.hidden; btn.innerHTML = `<i class="bi bi-${tbl.hidden ? 'table' : 'bar-chart'}"></i>`; if (!box.hidden) render(); };
  }
  const ref = cfg.reference;
  tbl.innerHTML = `<table><thead><tr><th>Item</th><th class="num">${esc(cfg.label)}</th>${ref ? `<th class="num">${esc(ref.label)}</th>` : ''}</tr></thead><tbody>${cfg.labels.map((l, i) => `<tr><td>${esc(l)}</td><td class="num">${fmt(cfg.data[i])}</td>${ref ? `<td class="num">${fmt(ref.data[i])}</td>` : ''}</tr>`).join('')}</tbody></table>`;
}
const rankChart = (id, rows, key, label, extra = {}) => chart(id, Object.assign({ labels: rows.map(r => r.chave), data: rows.map(r => Math.round(r[key] * 100) / 100), label, horizontal: true }, extra));

/* ═════════ cartões ═════════ */
function spark(values) {
  if (values.length < 2) return '';
  const max = Math.max(...values), min = Math.min(...values), r = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1) * 100).toFixed(2)},${(30 - (v - min) / r * 26).toFixed(2)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,34 ${pts} 100,34"/><polyline points="${pts}"/></svg>`;
}
const kpi = (label, value, icon, o = {}) => `<div class="kpi${o.alert ? ' alert' : ''}"><div class="kpi-top"><span>${label}</span><i class="bi ${icon}"></i></div><div class="kpi-v">${value}</div><div class="kpi-s">${o.sub || ''}</div>${o.spark ? spark(o.spark) : ''}</div>`;
/* o último mês só entra na comparação se os dados chegarem ao fim dele */
function lastMonthPartial() {
  if (!VIEW.length) return false;
  const d = VIEW[VIEW.length - 1].data;
  return d.getDate() < new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - 2;
}
function delta(all, key, goodWhenUp = true) {
  const partial = lastMonthPartial(), m = partial ? all.slice(0, -1) : all;
  if (m.length < 2 || !m[m.length - 2][key]) return '';
  const d = m[m.length - 1][key] / m[m.length - 2][key] - 1, good = (d >= 0) === goodWhenUp;
  return `<span class="${good ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${PCT(Math.abs(d))}</span> ${m[m.length - 1].label} vs. ${m[m.length - 2].label}${partial ? ` · ${all[all.length - 1].label} parcial` : ''}`;
}
function gauges(id, k) {
  const C = 2 * Math.PI * 45;
  $(id).innerHTML = [['Grau de disponibilidade', k.disp, 'Horas sem paradas ÷ horas programadas'], ['Grau de utilização', k.util, 'Cubagem transportada ÷ capacidade'], ['Índice de eficiência', k.efic, 'Disponibilidade × utilização']]
    .map(([n, v, d]) => `<div class="card gauge c4"><svg viewBox="0 0 110 110" role="img" aria-label="${n}: ${PCT(v)}"><circle class="bg" cx="55" cy="55" r="45"/><circle class="fg" cx="55" cy="55" r="45" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - v)}"/></svg><div><div class="kpi-top">${n}</div><div class="kpi-v">${PCT(v)}</div><div class="kpi-s">${d}</div></div></div>`).join('');
}
const empty = '<tbody><tr><td class="empty">Nenhum registro para o filtro atual.</td></tr></tbody>';

/* ═════════ tabelas ordenáveis e paginadas ═════════ */
const tables = {
  ped: { id: 't-ped', pager: 'pg-ped', page: 0, size: 25, key: 'data', dir: -1 },
  av: { id: 't-avarias', pager: 'pg-avarias', page: 0, size: 25, key: 'data', dir: -1 }
};
const col = (key, title, html, num) => ({ key, title, html: html || (r => esc(r[key])), num });
const C = {
  pedido: col('pedido', 'Nº'), data: col('data', 'Data', r => fdate(r.data)), local: col('local', 'Bairro'), municipio: col('municipio', 'Município'), regiao: col('regiao', 'Região'),
  merc: col('merc', 'Mercadoria'), categoria: col('categoria', 'Categoria'), qtd: col('qtd', 'Qtd', r => N0(r.qtd), true), valor: col('valor', 'Valor un.', r => BRL(r.valor), true),
  receber: col('receber', 'A receber', r => BRL(r.receber), true), km: col('km', 'Km', r => r.km == null ? '—' : N1(r.km), true),
  avaria: col('avaria', 'Avaria', r => r.avaria ? '<span class="tag bad"><i class="bi bi-exclamation-triangle"></i>Sim</span>' : '<span class="tag">Não</span>'),
  avariaTipo: col('avariaTipo', 'Tipo de avaria'), avariaCusto: col('avariaCusto', 'Custo', r => BRL(r.avariaCusto), true), cliente: col('cliente', 'Cliente')
};
function dataTable(t, rows, cols) {
  const sorted = rows.slice().sort((a, b) => {
    const x = a[t.key], y = b[t.key];
    return t.dir * (typeof x === 'string' || typeof y === 'string' ? String(x).localeCompare(String(y), 'pt-BR', { numeric: true }) : (x ?? -1) - (y ?? -1));
  });
  const pages = Math.max(1, Math.ceil(rows.length / t.size)); t.page = Math.min(t.page, pages - 1);
  const table = $(t.id);
  table.innerHTML = rows.length ? `<thead><tr>${cols.map(c => `<th class="sort${c.num ? ' num' : ''}" data-k="${c.key}" tabindex="0" aria-sort="${t.key === c.key ? (t.dir > 0 ? 'ascending' : 'descending') : 'none'}">${c.title}${t.key === c.key ? (t.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead><tbody>${sorted.slice(t.page * t.size, (t.page + 1) * t.size).map(r => `<tr>${cols.map(c => `<td${c.num ? ' class="num"' : ''}>${c.html(r)}</td>`).join('')}</tr>`).join('')}</tbody>` : empty;
  $$('th.sort', table).forEach(th => {
    th.onclick = () => { const k = th.dataset.k; t.dir = t.key === k ? -t.dir : 1; t.key = k; t.page = 0; dataTable(t, rows, cols); };
    th.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); th.click(); } };
  });
  const pg = $(t.pager);
  pg.innerHTML = `<span>${N0(rows.length)} registros</span><select aria-label="Linhas por página">${[25, 50, 100].map(n => `<option value="${n}"${n === t.size ? ' selected' : ''}>${n} por página</option>`).join('')}</select><button type="button" class="btn sm icon" data-d="-1" aria-label="Página anterior"${t.page ? '' : ' disabled'}><i class="bi bi-chevron-left"></i></button><span>Página ${t.page + 1} de ${pages}</span><button type="button" class="btn sm icon" data-d="1" aria-label="Próxima página"${t.page < pages - 1 ? '' : ' disabled'}><i class="bi bi-chevron-right"></i></button>`;
  pg.querySelector('select').onchange = e => { t.size = +e.target.value; t.page = 0; dataTable(t, rows, cols); };
  $$('button', pg).forEach(b => b.onclick = () => { t.page += +b.dataset.d; dataTable(t, rows, cols); });
}
function groupTable(id, rows, title, total) {
  const line = (r, name) => `<td>${name}</td><td class="num">${N0(r.pedidos)}</td><td class="num">${N0(r.qtd)}</td><td class="num">${BRL(r.faturamento)}</td><td class="num">${BRL(r.ticket)}</td><td class="num">${N1(r.km)}</td><td class="num">${N0(r.avarias)}</td>`;
  $(id).innerHTML = rows.length ? `<thead><tr><th>${esc(title)}</th><th class="num">Pedidos</th><th class="num">Itens</th><th class="num">Faturamento</th><th class="num">Ticket médio</th><th class="num">Km médio</th><th class="num">Avarias</th></tr></thead><tbody>${rows.map(r => `<tr>${line(r, esc(r.chave))}</tr>`).join('')}</tbody>${total ? `<tfoot><tr>${line(total, 'TOTAL')}</tr></tfoot>` : ''}` : empty;
}

/* ═════════ páginas ═════════ */
const R = {
  'visao/resumo'() {
    const s = Core.stats(VIEW), m = monthly();
    $('period').textContent = VIEW.length ? `${fdate(VIEW[0].data)} – ${fdate(VIEW[VIEW.length - 1].data)}` : 'Sem dados';
    $('period-n').textContent = `${N0(s.pedidos)} pedidos no filtro`;
    $('kpi-resumo').innerHTML =
      kpi('Faturamento', BRL(s.faturamento), 'bi-cash-stack', { sub: delta(m, 'faturamento'), spark: m.map(x => x.faturamento) }) +
      kpi('Pedidos', N0(s.pedidos), 'bi-box-seam', { sub: delta(m, 'pedidos'), spark: m.map(x => x.pedidos) }) +
      kpi('Ticket médio', BRL(s.ticket), 'bi-ticket-perforated', { sub: delta(m, 'ticket'), spark: m.map(x => x.ticket) }) +
      kpi('Taxa de avarias', PCT(s.taxaAvaria), 'bi-exclamation-triangle', { alert: s.taxaAvaria > .06, sub: delta(m, 'taxaAvaria', false), spark: m.map(x => x.taxaAvaria) });
    const E = { faturamento: ['Faturamento', BRL, BRLk], pedidos: ['Pedidos', N0, N0], ticket: ['Ticket médio', BRL, BRLk] }[state.evo];
    $('evo-sub').textContent = E[0] + ' por mês' + (m.length ? ' · o último mês pode estar incompleto' : '');
    chart('ch-evo', { type: 'line', labels: m.map(x => x.label), data: m.map(x => Math.round(x[state.evo] * 100) / 100), label: E[0], fmt: E[1], short: E[2] });
    rankChart('ch-bairros', by('bairro', 'pedidos', 10), 'pedidos', 'Pedidos');
    rankChart('ch-topprod', by('produto', 'faturamento', 10), 'faturamento', 'Faturamento', { fmt: BRL, short: BRLk });

    const items = [];
    if (VIEW.length) {
      const reg = by('regiao', 'faturamento')[0], bai = by('bairro', 'pedidos')[0], cat = by('categoria', 'ticket')[0];
      const peak = m.slice().sort((a, b) => b.faturamento - a.faturamento)[0];
      items.push(['bi-trophy', `<b>${esc(reg.chave)}</b> lidera o faturamento, com ${PCT(reg.faturamento / (s.faturamento || 1))} do total.`]);
      items.push(['bi-geo-alt', `<b>${esc(bai.chave)}</b> é o bairro com mais pedidos (${N0(bai.pedidos)}).`]);
      items.push(['bi-gem', `<b>${esc(cat.chave)}</b> tem o maior ticket médio: ${BRL(cat.ticket)}.`]);
      items.push(['bi-calendar-event', `<b>${peak.label}</b> foi o mês de maior faturamento (${BRL(peak.faturamento)}).`]);
      const av = VIEW.filter(r => r.avaria);
      if (av.length) { const t = Core.report(av, 'tipoAvaria').sort((a, b) => b.custoAvarias - a.custoAvarias)[0]; items.push(['bi-tools', `<b>${esc(t.chave)}</b> é a avaria mais cara: ${BRL(t.custoAvarias)} em ${N0(t.avarias)} ocorrência(s).`]); }
    }
    $('insights').innerHTML = items.length ? items.map(([i, t]) => `<li><i class="bi ${i}"></i><span>${t}</span></li>`).join('') : '<li>Nenhum registro para o filtro atual.</li>';
  },
  'visao/operacao'() {
    const fl = fleet(), k = Core.kpis(VIEW, fl, refDate(), ALL), m = monthly();
    gauges('gauges', k);
    $('kpi-oper').innerHTML =
      kpi('Veículos', N0(fl.veic), 'bi-truck', { sub: `${N0(fl.capM3)} m³ cada` }) +
      kpi('Entregas feitas', N0(k.entregas), 'bi-truck-flatbed', { sub: 'até ' + fdate(refDate()) }) +
      kpi('Km médio por pedido', N1(k.km) + ' km', 'bi-signpost-2', { sub: `${N0(k.kmTotal)} km no total` }) +
      kpi('Paradas planejadas', N0(fl.parPlan * k.meses) + ' h', 'bi-calendar-check', { sub: `${N0(fl.parPlan)} h por mês` }) +
      kpi('Paradas não planejadas', N0(fl.parNaoPlan * k.meses) + ' h', 'bi-wrench-adjustable', { sub: `${N0(fl.parNaoPlan)} h por mês` });
    const cap = fl.veic * fl.capM3 * fl.viagens * fl.dias;
    chart('ch-util', { labels: m.map(x => x.label), data: m.map(x => cap ? Math.round(Math.min(1, x.cubagem / cap) * 1000) / 10 : 0), label: 'Utilização', fmt: v => N1(v) + '%', short: v => v + '%' });
    chart('ch-km', { labels: m.map(x => x.label), data: m.map(x => Math.round(x.kmTotal)), label: 'Km', fmt: v => N0(v) + ' km', short: N0 });
  },
  'visao/financeiro'() {
    const k = Core.kpis(VIEW, fleet(), refDate(), ALL), s = Core.stats(VIEW), m = monthly();
    $('kpi-fin').innerHTML =
      kpi('Faturamento anual', BRL(k.faturamento), 'bi-safe') +
      kpi('Média mensal', BRL(k.faturamentoMensal), 'bi-piggy-bank', { sub: k.variacao == null ? '' : `<span class="${k.variacao >= 0 ? 'up' : 'down'}">${k.variacao >= 0 ? '▲' : '▼'} ${PCT(Math.abs(k.variacao))}</span> no último mês${lastMonthPartial() ? ' (parcial)' : ''}` }) +
      kpi('Custo por pedido', BRL2(k.custoPedido), 'bi-receipt', { sub: 'pedágio/gastos + montagem' }) +
      kpi('Pedágio e gastos', BRL(s.pedagio), 'bi-signpost') +
      kpi('Montagem', BRL(s.montagem), 'bi-hammer') +
      kpi('Custo das avarias', BRL(s.custoAvarias), 'bi-exclamation-octagon', { alert: s.custoAvarias > 0, sub: s.faturamento ? PCT(s.custoAvarias / s.faturamento) + ' do faturamento' : '' });
    chart('ch-fat', { labels: m.map(x => x.label), data: m.map(x => Math.round(x.faturamento)), label: 'Faturamento', fmt: BRL, short: BRLk });
    $('t-meses').innerHTML = m.length ? `<thead><tr><th>Mês</th><th class="num">Pedidos</th><th class="num">Faturamento</th><th class="num">Ticket</th><th class="num">Custos</th></tr></thead><tbody>${m.map(x => `<tr><td>${x.label}</td><td class="num">${N0(x.pedidos)}</td><td class="num">${BRL(x.faturamento)}</td><td class="num">${BRL(x.ticket)}</td><td class="num">${BRL(x.pedagio + x.montagem + x.custoAvarias)}</td></tr>`).join('')}</tbody>` : empty;
  },
  'vendas/categorias'() {
    const cats = by('categoria', 'faturamento'), tot = sum(cats, c => c.faturamento) || 1;
    $('cats').innerHTML = cats.map(c => `<div class="cat"><div class="name">${esc(c.chave)}</div><div class="kpi-v">${BRL(c.ticket)}</div><div class="kpi-s">${N0(c.pedidos)} pedidos · ${PCT(c.faturamento / tot)} do total</div><div class="bar-share"><i style="width:${(c.faturamento / tot * 100).toFixed(1)}%"></i></div></div>`).join('');
    rankChart('ch-cat', by('categoria', 'ticket'), 'ticket', 'Ticket médio', { fmt: BRL, short: BRLk });
    rankChart('ch-catfat', cats, 'faturamento', 'Faturamento', { fmt: BRL, short: BRLk });
  },
  'vendas/regioes'() {
    const regs = by('regiao', 'faturamento');
    rankChart('ch-reg', regs, 'faturamento', 'Faturamento', { fmt: BRL, short: BRLk });
    groupTable('t-reg', regs, 'Região', regs.length ? Core.stats(VIEW) : null);
  },
  'vendas/produtos'() {
    rankChart('ch-prodqtd', by('produto', 'qtd', 12), 'qtd', 'Itens');
    groupTable('t-prod', by('produto', 'faturamento'), 'Produto');
  },
  'mapa/'() { renderMap(); },
  'avarias/resumo'() {
    const s = Core.stats(VIEW), av = VIEW.filter(r => r.avaria), m = monthly();
    $('kpi-avarias').innerHTML =
      kpi('Pedidos com avaria', N0(s.avarias), 'bi-exclamation-triangle', { alert: s.avarias > 0, spark: m.map(x => x.avarias) }) +
      kpi('Taxa de avarias', PCT(s.taxaAvaria), 'bi-percent', { alert: s.taxaAvaria > .06, sub: s.taxaAvaria > .06 ? 'acima do limite de atenção (6%)' : 'dentro do limite de atenção (6%)', spark: m.map(x => x.taxaAvaria) }) +
      kpi('Custo total', BRL(s.custoAvarias), 'bi-cash-coin', { alert: s.custoAvarias > 0, spark: m.map(x => x.custoAvarias) }) +
      kpi('Custo médio por avaria', s.avarias ? BRL(s.custoAvarias / s.avarias) : '—', 'bi-receipt');
    const group = d => Core.report(av, d).sort((a, b) => b.avarias - a.avarias);
    rankChart('ch-av-tipo', group('tipoAvaria'), 'avarias', 'Ocorrências', { bad: true });
    rankChart('ch-av-reg', group('regiao'), 'avarias', 'Ocorrências', { bad: true });
  },
  'avarias/analise'() {
    const m = monthly(), av = VIEW.filter(r => r.avaria);
    chart('ch-av-mes', { type: 'line', bad: true, labels: m.map(x => x.label), data: m.map(x => Math.round(x.taxaAvaria * 1000) / 10), label: 'Taxa', fmt: v => N1(v) + '%', short: v => v + '%' });
    rankChart('ch-av-custo', Core.report(av, 'tipoAvaria').sort((a, b) => b.custoAvarias - a.custoAvarias), 'custoAvarias', 'Custo', { bad: true, fmt: BRL, short: BRLk });
    rankChart('ch-av-prod', Core.report(av, 'produto').sort((a, b) => b.avarias - a.avarias).slice(0, 8), 'avarias', 'Ocorrências', { bad: true });
  },
  'avarias/ocorrencias'() { dataTable(tables.av, VIEW.filter(r => r.avaria), [C.pedido, C.data, C.local, C.regiao, C.merc, C.avariaTipo, C.avariaCusto, C.cliente]); },
  'pedidos/'() {
    $('ped-n').textContent = `${N0(PED_VIEW.length)} registros · ${BRL(sum(PED_VIEW, r => r.receber))} a receber`;
    dataTable(tables.ped, PED_VIEW, [C.pedido, C.data, C.local, C.municipio, C.regiao, C.merc, C.categoria, C.qtd, C.valor, C.receber, C.km, C.avaria, C.cliente]);
  },
  'relatorios/'() {
    const ord = $('r-ord').value, name = $$('#r-dim button').find(b => b.dataset.v === state.dim).textContent;
    buildReport();
    const key = ord === 'chave' ? 'faturamento' : ord;
    const M = { faturamento: ['Faturamento', BRL, BRLk], pedidos: ['Pedidos', N0, N0], ticket: ['Ticket médio', BRL, BRLk], km: ['Km médio', N1, N0], avarias: ['Avarias', N0, N0] }[key];
    const top = REPORT.slice(0, 15);
    $('r-chart-t').textContent = `${M[0]} por ${name.toLowerCase()}` + (REPORT.length > 15 ? ' (15 primeiros)' : '');
    $('r-table-t').textContent = `Relatório por ${name.toLowerCase()}`;
    rankChart('ch-rel', top, key, M[0], { fmt: M[1], short: M[2], horizontal: state.dim !== 'mes' });
    groupTable('t-rel', REPORT, name, REPORT.length ? Core.stats(VIEW) : null);
  },
  'frota/premissas'() { gauges('gauges-frota', Core.kpis(VIEW, fleet(), refDate(), ALL)); },
  'frota/capacidade'() {
    const fl = fleet(), m = monthly(), cap = fl.veic * fl.capM3 * fl.viagens * fl.dias, used = sum(m, x => x.cubagem), total = cap * m.length;
    $('kpi-cap').innerHTML =
      kpi('Capacidade mensal', N0(cap) + ' m³', 'bi-truck', { sub: 'veículos × m³ × viagens × dias' }) +
      kpi('Cubagem média por mês', N1(m.length ? used / m.length : 0) + ' m³', 'bi-boxes') +
      kpi('Folga no período', N0(Math.max(0, total - used)) + ' m³', 'bi-arrows-expand') +
      kpi('Meses acima da capacidade', N0(m.filter(x => x.cubagem > cap).length), 'bi-exclamation-diamond', { alert: m.some(x => x.cubagem > cap) });
    chart('ch-cap', { labels: m.map(x => x.label), data: m.map(x => Math.round(x.cubagem * 10) / 10), label: 'Cubagem transportada', fmt: v => N1(v) + ' m³', short: N0, reference: { label: 'Capacidade', data: m.map(() => cap) } });
  },
  'dados/'() {
    const rows = [['Origem', SOURCE.file || 'Nenhum arquivo carregado'], ['Aba lida', SOURCE.sheet || '—'], ['Pedidos', N0(ALL.length)], ['Período', ALL.length ? `${fdate(ALL[0].data)} a ${fdate(ALL[ALL.length - 1].data)}` : '—'], ['Bairros', ALL.length ? N0(uniq(r => r.local).length) : '—'], ['Produtos', ALL.length ? N0(uniq(r => r.merc).length) : '—'], ['Avarias por pedido', !ALL.length ? '—' : temAvariaPorPedido ? 'Sim' : 'Não informadas']];
    $('facts').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
  }
};

function buildReport() {
  const ord = $('r-ord').value;
  REPORT = Core.report(VIEW, state.dim);
  /* meses ficam em ordem cronológica quando ordenados por nome */
  REPORT.sort((a, b) => ord === 'chave' ? a.chave.localeCompare(b.chave, 'pt-BR') : b[ord] - a[ord]);
}

/* ═════════ mapa ═════════ */
let map = null, layer = null, markers = {};
const RAMP = ['#F6CFC9', '#E89E94', '#D26D63', '#AC443F', '#74211F'];
const LIMITS = [.03, .06, .10, .15];
function renderMap() {
  if (typeof L === 'undefined') { $('map').innerHTML = '<div class="empty">O mapa precisa de internet para carregar.</div>'; return; }
  if (!map) {
    map = L.map('map').setView([-23.50, -46.58], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    L.marker([ORIGEM.lat, ORIGEM.lon], { icon: L.divIcon({ className: '', html: '<img src="assets/favicon.png" alt="" style="width:40px;height:40px;padding:3px;background:#0F0F0E;border:2px solid #EAD384;border-radius:50%">', iconSize: [40, 40], iconAnchor: [20, 20] }), zIndexOffset: 1000 })
      .addTo(map).bindPopup('<b>LogPlanejados</b><br>Rua Padre Celestino, 108 – Guarulhos');
  }
  map.invalidateSize();
  if (layer) layer.remove();
  layer = L.layerGroup().addTo(map); markers = {};

  const regs = ALL.length ? uniq(r => r.regiao) : [];
  $('legend-map').innerHTML = regs.map(r => `<button type="button" data-r="${esc(r)}" aria-pressed="${!state.hidden.has(r)}">${esc(r)}</button>`).join('');
  $$('#legend-map button').forEach(b => b.onclick = () => { const r = b.dataset.r; state.hidden.has(r) ? state.hidden.delete(r) : state.hidden.add(r); renderMap(); });

  const metric = state.mapMetric;
  const groups = Object.entries(Core.group(VIEW, r => r.local)).map(([n, a]) => ({ n, r0: a[0], s: Core.stats(a) })).filter(g => !state.hidden.has(g.r0.regiao));
  const sizeKey = metric === 'faturamento' ? 'faturamento' : 'pedidos';
  const mx = Math.max(1, ...groups.map(g => g.s[sizeKey]));
  const color = g => metric !== 'taxaAvaria' ? '#CE9649' : RAMP[LIMITS.filter(l => g.s.taxaAvaria > l).length];
  groups.slice().sort((a, b) => b.s[sizeKey] - a.s[sizeKey]).forEach(g => {
    if (g.r0.lat == null) return;
    markers[g.n] = L.circleMarker([g.r0.lat, g.r0.lon], { radius: 6 + 22 * Math.sqrt(g.s[sizeKey] / mx), color: '#0F0F0E', weight: 1.5, fillColor: color(g), fillOpacity: .82 }).addTo(layer)
      .bindPopup(`<b>${esc(g.n)}</b> (${esc(g.r0.municipio)})<br>${esc(g.r0.regiao)}<br>Pedidos: ${N0(g.s.pedidos)}<br>Faturamento: ${BRL(g.s.faturamento)}<br>Ticket médio: ${BRL(g.s.ticket)}<br>Avarias: ${N0(g.s.avarias)} (${PCT(g.s.taxaAvaria)})<br>Distância: ${g.r0.km == null ? '—' : N1(g.r0.km) + ' km'}`)
      .bindTooltip(esc(g.n));
  });
  $('map-key').innerHTML = metric === 'taxaAvaria'
    ? 'Cor = taxa de avarias: ' + ['até 3%', '3–6%', '6–10%', '10–15%', 'acima de 15%'].map((t, i) => `<i style="background:${RAMP[i]}"></i>${t}`).join(' ') + ' · tamanho = pedidos'
    : `<i style="background:#CE9649"></i> Tamanho do círculo = ${metric === 'faturamento' ? 'faturamento' : 'número de pedidos'} · o selo com a casa marca a origem das entregas`;

  const fmt = metric === 'faturamento' ? BRL : metric === 'taxaAvaria' ? PCT : N0;
  const ranked = groups.sort((a, b) => b.s[metric] - a.s[metric] || b.s.pedidos - a.s.pedidos);
  $('rank').innerHTML = ranked.length ? ranked.map((g, i) => `<li><button type="button" data-n="${esc(g.n)}"><b>${i + 1}</b><span>${esc(g.n)}<small>${esc(g.r0.regiao)}</small></span><b>${fmt(g.s[metric])}</b></button></li>`).join('') : '<li class="empty">Sem bairros no filtro.</li>';
  $$('#rank button').forEach(b => b.onclick = () => { const mk = markers[b.dataset.n]; if (mk) { map.flyTo(mk.getLatLng(), 13, { duration: .7 }); mk.openPopup(); } });
}
function fitMap() {
  const pts = Object.values(markers).map(m => m.getLatLng());
  if (map && pts.length) map.fitBounds(L.latLngBounds(pts.concat([[ORIGEM.lat, ORIGEM.lon]])), { padding: [30, 30] });
}

/* ═════════ navegação: páginas e abas ═════════ */
const pages = $$('.page').map(p => p.id.slice(2));
function render() {
  const tab = state.tabs[state.page] || '';
  const av = ALL.length && !temAvariaPorPedido;
  $('avarias-info').innerHTML = av ? `<div class="note"><i class="bi bi-info-circle"></i><div>A planilha carregada não tem a coluna <b>Avaria</b> por pedido, então não é possível detalhar tipo e custo.${avariasDeclaradas != null ? ` A aba <b>Parâmetros</b> declara <b>${N0(avariasDeclaradas)}</b> avaria(s) no período.` : ''} Use as colunas <b>Avaria</b>, <b>Tipo de Avaria</b> e <b>Custo da Avaria</b>.</div></div>` : '';
  const n = VIEW.filter(r => r.avaria).length; $('nav-avarias').hidden = !n; $('nav-avarias').textContent = n;
  if (typeof Chart === 'undefined') { $('alert').innerHTML = '<div class="note bad">Não foi possível carregar a biblioteca de gráficos. Verifique a internet e recarregue a página.</div>'; return; }
  R[state.page + '/' + tab]();
}
function route() {
  let [page, tab] = location.hash.slice(1).split('/');
  if (!pages.includes(page)) page = 'visao';
  const sec = $('p-' + page), tabs = $$('.tabs button', sec);
  if (tabs.length) {
    if (!tabs.some(b => b.dataset.pane === tab)) tab = state.tabs[page] || tabs[0].dataset.pane;
    tabs.forEach(b => b.setAttribute('aria-selected', b.dataset.pane === tab));
    $$('.pane', sec).forEach(p => p.classList.toggle('active', p.dataset.pane === tab));
    state.tabs[page] = tab;
  }
  const changed = state.page !== page; state.page = page;
  $$('.page').forEach(p => p.classList.toggle('active', p === sec));
  $$('#nav a').forEach(a => { const on = a.hash === '#' + page; a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $('page-title').textContent = sec.dataset.title; $('page-desc').textContent = sec.dataset.desc;
  document.title = sec.dataset.title + ' · LogPlanejados';
  closePanels(); render();
  if (changed) window.scrollTo({ top: 0, behavior: 'instant' });
  if (page === 'mapa' && map) setTimeout(() => { map.invalidateSize(); fitMap(); }, 60);
}
window.addEventListener('hashchange', route);
$$('.tabs button').forEach(b => b.onclick = () => location.hash = b.closest('.page').id.slice(2) + '/' + b.dataset.pane);

/* menu lateral retrátil */
const mobile = matchMedia('(max-width:900px)');
function setCollapsed(v) {
  document.body.classList.toggle('collapsed', v);
  const b = $('collapse'); b.setAttribute('aria-expanded', !v); b.querySelector('span').textContent = v ? 'Expandir menu' : 'Recolher menu';
  store.set('lp-side', v ? '1' : '0');
  /* gráficos e mapa se ajustam à nova largura */
  setTimeout(() => map && map.invalidateSize(), 300);
}
$('collapse').onclick = () => setCollapsed(!document.body.classList.contains('collapsed'));
function closePanels() {
  document.body.classList.remove('drawer-nav');
  $('drawer').classList.remove('open'); $('drawer').setAttribute('aria-hidden', 'true');
  $('scrim').className = '';
}
$('menu-btn').onclick = () => { closePanels(); document.body.classList.add('drawer-nav'); $('scrim').className = 'show'; };
$('btn-filters').onclick = () => { closePanels(); $('drawer').classList.add('open'); $('drawer').setAttribute('aria-hidden', 'false'); $('scrim').className = 'show over'; setTimeout(() => $('drawer-close').focus(), 300); };
$('drawer-close').onclick = $('scrim').onclick = closePanels;
$$('#nav a').forEach(a => a.addEventListener('click', closePanels));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closePanels();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); if (!mobile.matches) $('collapse').click(); }
});

/* tema e tela cheia */
const isLight = () => document.documentElement.getAttribute('data-theme') === 'light';
function themeIcon() { $('btn-theme').querySelector('i').className = isLight() ? 'bi bi-moon-stars' : 'bi bi-sun'; }
$('btn-theme').onclick = () => {
  const light = !isLight();
  light ? document.documentElement.setAttribute('data-theme', 'light') : document.documentElement.removeAttribute('data-theme');
  store.set('lp-theme', light ? 'light' : 'dark'); themeIcon(); render();
};
$('btn-full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
document.addEventListener('fullscreenchange', () => $('btn-full').querySelector('i').className = document.fullscreenElement ? 'bi bi-fullscreen-exit' : 'bi bi-arrows-fullscreen');

/* controles segmentados */
function segmented(id, key, after) {
  const paint = () => $$('#' + id + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === state[key]));
  $$('#' + id + ' button').forEach(b => { b.type = 'button'; b.onclick = () => { state[key] = b.dataset.v; paint(); render(); if (after) after(); }; });
  paint();
}
segmented('evo-metric', 'evo');
segmented('map-metric', 'mapMetric');
segmented('r-dim', 'dim');
$('map-fit').onclick = fitMap;
$('r-ord').onchange = render;

$('btn-apply').onclick = () => { apply(); closePanels(); };
$('btn-clear').onclick = () => { if (ALL.length) { initFilters(); state.hidden.clear(); } apply(); };
$('drawer').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) $('btn-apply').click(); });
const redoPed = () => { tables.ped.page = 0; applyPed(); render(); };
$('pf-apply').onclick = redoPed;
$('pf-clear').onclick = () => { initPedFilters(); redoPed(); };
$('p-search').oninput = redoPed;
$('pf-toggle').onclick = () => { const b = $('pf-box'); b.hidden = !b.hidden; $('pf-toggle').setAttribute('aria-expanded', !b.hidden); };
$$('.fl').forEach(i => i.addEventListener('change', render));
$('fl-reset').onclick = () => { $$('.fl').forEach(i => i.value = i.defaultValue); applyFleet(FLEET_SHEET); render(); };

/* ═════════ carga de dados ═════════ */
let FLEET_SHEET = null;
function applyFleet(f) {
  if (!f) return;
  [['veic', 'p-veic'], ['capM3', 'p-cap'], ['viagens', 'p-via'], ['dias', 'p-dias'], ['horas', 'p-hor'], ['parPlan', 'p-ppl'], ['parNaoPlan', 'p-pnp']].forEach(([k, id]) => { if (f[k] != null) $(id).value = f[k]; });
  if (f.ref) $('p-ref').value = iso(f.ref);
}
function setData(res, file) {
  ALL = res.rows; SOURCE = { file, sheet: res.sheet }; state.hidden.clear();
  $('status').textContent = `${N0(ALL.length)} pedidos · ${res.sheet}`;
  /* premissas da aba "Parâmetros", quando existirem, substituem os padrões */
  $$('.fl').forEach(i => i.value = i.defaultValue);
  FLEET_SHEET = res.fleet; applyFleet(res.fleet);
  temAvariaPorPedido = !!res.hdrHasAvaria;
  avariasDeclaradas = (res.fleet && res.fleet.avariasParam != null) ? res.fleet.avariasParam : null;
  let msg = '';
  if (res.warn.semKm) msg += `<div class="note"><i class="bi bi-info-circle"></i>${res.warn.semKm} linha(s) sem distância (km): o bairro não está no catálogo.</div>`;
  if (res.warn.semCat) msg += `<div class="note"><i class="bi bi-info-circle"></i>${res.warn.semCat} linha(s) com produto fora do catálogo (categoria "Outros").</div>`;
  $('alert').innerHTML = msg;
  initFilters(); initPedFilters(); apply();
}
const loadSample = () => setData(Core.parseSample(SAMPLE_ORDERS, CATALOG), 'Base de amostra incluída no painel');
function fail(text) { $('alert').innerHTML = `<div class="note bad"><i class="bi bi-x-octagon"></i>${esc(text)}</div>`; window.scrollTo(0, 0); }
function load(file) {
  if (typeof XLSX === 'undefined') return fail('Não foi possível carregar o leitor de planilhas. Verifique a internet.');
  const rd = new FileReader();
  rd.onload = e => {
    try {
      const res = Core.parse(XLSX, XLSX.read(e.target.result, { type: 'array', cellDates: true }), CATALOG);
      if (!res.rows.length) return fail('A planilha não tem pedidos com data e mercadoria preenchidas.');
      setData(res, file.name); location.hash = 'visao/resumo';
    } catch (err) { fail(err.message); }
  };
  rd.readAsArrayBuffer(file);
}
function clearAll() {
  ALL = []; SOURCE = { file: '', sheet: '' }; FLEET_SHEET = null; temAvariaPorPedido = true; avariasDeclaradas = null; state.hidden.clear();
  $('status').textContent = 'nenhum dado carregado';
  $('alert').innerHTML = '<div class="note"><i class="bi bi-info-circle"></i>Painel vazio. Carregue uma planilha ou volte aos dados de amostra na página Dados.</div>';
  initFilters(); initPedFilters(); apply();
}
$('file').addEventListener('change', e => { if (e.target.files[0]) load(e.target.files[0]); e.target.value = ''; });
$('btn-upload').onclick = () => $('file').click();
$('btn-sample').onclick = loadSample;
$('btn-clear-data').onclick = clearAll;
/* arrastar e soltar funciona em qualquer ponto da janela */
const hasFile = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
document.addEventListener('dragover', e => { if (hasFile(e)) { e.preventDefault(); $('drop').classList.add('over'); } });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').classList.remove('over'); });
document.addEventListener('drop', e => { if (!hasFile(e)) return; e.preventDefault(); $('drop').classList.remove('over'); if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0]); });

/* ═════════ exportações ═════════ */
function toXlsx(rows, sheet, name) { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), sheet); XLSX.writeFile(wb, name); }
const dimName = () => $$('#r-dim button').find(b => b.dataset.v === state.dim).textContent;
$('r-xlsx').onclick = () => {
  if (!REPORT.length) return;
  toXlsx(REPORT.map(r => ({ [dimName()]: r.chave, Pedidos: r.pedidos, 'Qtd itens': r.qtd, 'Faturamento (R$)': Math.round(r.faturamento * 100) / 100, 'Ticket médio (R$)': Math.round(r.ticket * 100) / 100, 'Km médio': Math.round(r.km * 10) / 10, Avarias: r.avarias })), 'Relatório', 'relatorio_logistico.xlsx');
};
$('r-csv').onclick = () => {
  if (!REPORT.length) return;
  const rows = [[dimName(), 'Pedidos', 'Qtd', 'Faturamento', 'Ticket', 'Km medio', 'Avarias']].concat(REPORT.map(r => [r.chave, r.pedidos, r.qtd, r.faturamento.toFixed(2), r.ticket.toFixed(2), r.km.toFixed(1), r.avarias]));
  /* células que começariam uma fórmula no Excel são neutralizadas */
  const cell = c => '"' + String(c).replace(/^[=+@]/, "'$&").replace(/"/g, '""') + '"';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(cell).join(';')).join('\n')], { type: 'text/csv' })); a.download = 'relatorio_logistico.csv'; a.click();
};
$('r-print').onclick = () => window.print();
$('p-xlsx').onclick = () => {
  if (!PED_VIEW.length) return;
  toXlsx(PED_VIEW.map(r => ({ 'Nº Pedido': r.pedido, Data: fdate(r.data), Bairro: r.local, Município: r.municipio, Região: r.regiao, Mercadoria: r.merc, Categoria: r.categoria, Qtd: r.qtd, 'Valor un.': r.valor, 'Valor a receber': r.receber, 'Distância (Km)': r.km, Avaria: r.avaria ? 'Sim' : 'Não', 'Tipo de Avaria': r.avariaTipo, 'Custo da Avaria': r.avariaCusto, Cliente: r.cliente, Contato: r.contato })), 'Pedidos filtrados', 'pedidos_filtrados.xlsx');
};
/* impressão sempre em fundo claro */
let wasDark = false;
window.addEventListener('beforeprint', () => { wasDark = !isLight(); if (wasDark) { document.documentElement.setAttribute('data-theme', 'light'); render(); } });
window.addEventListener('afterprint', () => { if (wasDark) { document.documentElement.removeAttribute('data-theme'); render(); } });

/* ═════════ início ═════════ */
if (typeof Chart !== 'undefined') Chart.defaults.font.family = "'Inter','Segoe UI',system-ui,sans-serif";
setCollapsed(store.get('lp-side') === '1');
themeIcon();
route();
loadSample();
