const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value || 0);
const moneyExact = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 2 }).format(value || 0);
const percent = value => `${(value || 0).toFixed(1).replace('.', ',')}%`;
const $ = id => document.getElementById(String(id).replace(/^#/, ''));
const $$ = selector => [...document.querySelectorAll(selector)];
let activePreset = 'mdf';
let activeView = 'product';

const fixedFields = ['fixed-rent', 'fixed-people', 'fixed-insurance', 'fixed-depreciation', 'fixed-other'];
const variableFields = ['variable-receiving', 'variable-picking', 'variable-handling', 'variable-packaging', 'variable-loss'];
const categoryShares = [['Cozinhas / módulos', 'share-kitchens'], ['Painéis / racks', 'share-panels'], ['Ferragens / suprimentos', 'share-supplies'], ['Produto acabado', 'share-finished']];
const rawShares = [['MDF / chapas', 'share-mdf'], ['Ferragens', 'share-hardware'], ['Fita / borda', 'share-edge'], ['Embalagem', 'share-packaging']];

const PRESETS = {
  mdf: {
    label: 'Cenário A · Chapas encalhadas', scenario: 'Cenário A · baixo giro', title: 'Chapas encalhadas', tool: 'POSIÇÃO-DIA + CAPITAL PARADO', short: 'Chapas encalhadas',
    situation: 'Um lote de 160 chapas de MDF 18 mm foi comprado com desconto por volume para atender a uma linha de produto que perdeu demanda. As chapas ocupam 40 posições de porta-paletes há 120 dias, com empilhamento irregular, avarias de umidade e quase nenhuma movimentação.',
    symptoms: ['120 dias de permanência contra giro-alvo de 30 dias', 'R$ 2.600 em perdas por umidade e quebra de cantos no ano', 'Cada chapa carrega ~R$ 137 de armazenagem, perto de metade do preço de compra'],
    question: 'Vale seguir armazenando o lote ou vender com desconto e liberar as posições para itens de maior giro?',
    options: [['A', 'Manter o lote e esperar a demanda voltar'], ['B', 'Liquidar o excedente com desconto de 15% para marcenarias parceiras'], ['C', 'Reaproveitar as chapas em linhas de produto atuais, com ajuste de projeto']],
    result: 'Quando o item fica muito tempo parado, o custo de espaço supera o ganho do desconto de compra.',
    values: { period: '1', driver: 24000, picks: 4200, product: 'Chapa MDF 18 mm · lote encalhado', positions: 40, days: 120, itemPicks: 6, qty: 160, volume: .48, fixed: [48000, 43200, 8400, 1200, 0], variable: [3200, 4800, 2200, 900, 2600], categories: [25, 25, 10, 40], raws: [70, 12, 10, 8] }
  },
  hardware: {
    label: 'Cenário B · Ferragens: picking e ruptura', scenario: 'Cenário B · picking', title: 'Ferragens: picking e ruptura', tool: 'PICKING + GIRO', short: 'Ferragens (picking)',
    situation: 'Dobradiças, corrediças e parafusos ocupam só 6 posições, mas representam 28% de todos os picks do armazém. O endereçamento mistura itens parecidos, o estoque de segurança está mal dimensionado e a linha de montagem para em média 2 vezes por semana por falta de uma ferragem.',
    symptoms: ['1.450 picks do item em um trimestre (28% do total do armazém)', 'Picking = 22% do pool, acima do limite de 18% do padrão', '2 paradas semanais de montagem por ruptura, fora do custo apurado'],
    question: 'Onde agir primeiro: reduzir o custo do pick, reorganizar o endereçamento ou reforçar o estoque de segurança?',
    options: [['A', 'Kits de ferragens por ordem de produção pré-separados'], ['B', 'Endereçar por curva de giro e separar itens parecidos'], ['C', 'Aumentar estoque de segurança e reduzir o ciclo de reposição']],
    result: 'Para itens pequenos e de alto giro, o custo de movimentação pesa mais que o espaço.',
    values: { period: '.25', driver: 6200, picks: 5200, product: 'Kit de ferragens (dobradiças e corrediças)', positions: 6, days: 18, itemPicks: 1450, qty: 3200, volume: .08, fixed: [48000, 43200, 8400, 1200, 0], variable: [2400, 9800, 3600, 1100, 1500], categories: [15, 10, 60, 15], raws: [15, 55, 20, 10] }
  },
  finished: {
    label: 'Cenário C · Pré-Black Friday', scenario: 'Cenário C · sazonalidade', title: 'Pré-Black Friday', tool: 'PERÍODO + OCUPAÇÃO', short: 'Pré-Black Friday',
    situation: 'No 4º trimestre, módulos de cozinha prontos antecipam a campanha de fim de ano. O armazém chega a 95% de ocupação, os corredores ficam estreitos, e a equipe avalia alugar um pulmão externo a R$ 3,10 por posição-dia enquanto as entregas não saem.',
    symptoms: ['Ocupação de 95%: qualquer pico obriga a empilhar acima do ideal', 'Permanência média de 70 dias até a entrega, contra 40 dias fora da safra', 'Taxa posição-dia sobe porque o pool é rateado por mais posições ocupadas'],
    question: 'Antecipar produção vale o custo de ocupar o armazém ou é melhor produzir sob demanda e contratar pulmão só nos picos?',
    options: [['A', 'Produzir sob demanda e aceitar prazo maior de entrega'], ['B', 'Alugar pulmão externo apenas nas 6 semanas de pico'], ['C', 'Antecipar a produção e ampliar a capacidade interna com racks']],
    result: 'Sazonalidade muda o custo do período: o mesmo armazém fica mais caro por unidade quando a permanência cresce.',
    values: { period: '.25', driver: 8200, picks: 1800, product: 'Módulo de cozinha pronto (safra Black Friday)', positions: 52, days: 70, itemPicks: 60, qty: 130, volume: 1.2, fixed: [48000, 43200, 8400, 1200, 0], variable: [2600, 2800, 3100, 1000, 1400], categories: [15, 10, 10, 65], raws: [10, 10, 5, 75] }
  },
  abc: {
    label: 'Cenário D · Endereçamento e deslocamento', scenario: 'Cenário D · curva ABC', title: 'Endereçamento e deslocamento', tool: 'CURVA ABC + ENDEREÇAMENTO', short: 'Endereçamento ABC',
    situation: 'Itens da curva A (20% dos SKUs, 80% dos picks) estão nos fundos do armazém, longe da expedição, porque o endereçamento é por ordem de chegada. Cada separador percorre em média 11 km por turno e o manuseio interno vira o maior custo variável do período.',
    symptoms: ['Picking + manuseio = 29% do pool no trimestre', '2.600 picks do item A em 6.800 do armazém (38%)', 'Tempo médio de separação por pedido 40% acima do padrão do setor'],
    question: 'Quanto se economiza ao reorganizar o endereçamento por curva ABC antes de investir em nova estrutura?',
    options: [['A', 'Reendereçar itens A para perto da expedição e C para o fundo'], ['B', 'Implantar separação por zonas com onda de picking'], ['C', 'Expandir o armazém para reduzir a densidade de ocupação']],
    result: 'Reduzir deslocamento corta o custo de picking sem mexer no aluguel ou na estrutura.',
    values: { period: '.25', driver: 7000, picks: 6800, product: 'Grupo A · ferragens e fitas de maior giro', positions: 10, days: 12, itemPicks: 2600, qty: 5200, volume: .15, fixed: [48000, 43200, 8400, 1200, 0], variable: [3000, 8000, 4800, 1200, 1000], categories: [20, 20, 45, 15], raws: [20, 35, 30, 15] }
  },
  limit: {
    label: 'Cenário E · Armazém no limite', scenario: 'Cenário E · posições externas', title: 'Armazém no limite', tool: 'CUSTO MARGINAL + CAPACIDADE', short: 'Armazém no limite',
    situation: 'O armazém opera acima da capacidade nominal e a empresa alugou 60 posições externas por R$ 85 por posição ao mês, lançadas em outro custo fixo. O frete de transferência e a perda de visibilidade não entram no contrato, e o gestor precisa decidir entre ampliar a estrutura própria ou manter o aluguel.',
    symptoms: ['31.000 posições-dia no ano, ~30% acima do cenário base de 24.000', 'R$ 61.200 por ano em 60 posições externas (R$ 2,83 por posição-dia, fora o frete de transferência)', 'Taxa posição-dia de R$ 5,57, a mais alta entre os cenários anuais'],
    question: 'O custo marginal das posições externas justifica construir capacidade própria ou renegociar o contrato?',
    options: [['A', 'Ampliar a estrutura própria com mezanino de racks'], ['B', 'Renegociar o aluguel externo por contrato anual'], ['C', 'Reduzir estoque parado para voltar à capacidade nominal']],
    result: 'Quando o armazém está no limite, cada posição extra tem custo marginal mais alto que a média.',
    values: { period: '1', driver: 31000, picks: 5600, product: 'Painéis de MDF cru em pulmão externo', positions: 30, days: 60, itemPicks: 40, qty: 300, volume: .6, fixed: [48000, 43200, 8400, 1200, 61200], variable: [4200, 5200, 3000, 1400, 2200], categories: [30, 30, 15, 25], raws: [55, 20, 15, 10] }
  }
};

function readNumber(id) { return Math.max(0, Number($(id).value) || 0); }
function sum(ids) { return ids.reduce((total, id) => total + readNumber(id), 0); }
function shares(ids) { const total = sum(ids); return { total, values: ids.map(id => total ? readNumber(id) / total : 0) }; }
function periodLabel() { return $('period-select').selectedOptions[0]?.textContent || 'Ano completo'; }
const RAW_FIELD_HINTS = {
  'share-edge': { example: '15% do driver.' },
  'share-packaging': { example: '10% do driver.' }
};
function ensureRawFields() {
  const container = document.querySelector('.share-fields');
  if (!container) return;
  [['share-edge', 'Fita / borda', 15], ['share-packaging', 'Embalagem', 10]].forEach(([id, labelText, value]) => {
    if ($(id)) return;
    const label = document.createElement('label');
    const textSpan = document.createElement('span');
    textSpan.className = 'field-label-text';
    textSpan.append(labelText);
    const hint = document.createElement('span');
    hint.className = 'hint';
    hint.innerHTML = `<button type="button" class="hint-icon">i</button><span class="hint-tip"><strong>O que entra aqui</strong>Percentual do pool atribuído a esta matéria-prima.<span class="hint-example"><b>Exemplo:</b> ${RAW_FIELD_HINTS[id].example}</span></span>`;
    textSpan.append(hint);
    const input = document.createElement('input');
    input.id = id; input.type = 'number'; input.value = value; input.min = '0'; input.step = '1';
    label.append(textSpan, input); container.append(label);
    input.addEventListener('input', renderResults);
  });
}
function data() {
  const fixedAnnual = sum(fixedFields);
  const variable = sum(variableFields);
  const picking = readNumber('variable-picking');
  const factor = Number($('period-select').value) || 1;
  const fixedForPeriod = fixedAnnual * factor;
  const nonPickingPool = fixedForPeriod + variable - picking;
  const positionDaysTotal = Math.max(1, readNumber('warehouse-position-days'));
  const totalPicks = Math.max(1, readNumber('warehouse-total-picks'));
  const itemPositionDays = readNumber('item-positions') * readNumber('item-days');
  const positionDayRate = nonPickingPool / positionDaysTotal;
  const itemSpaceCost = itemPositionDays * positionDayRate;
  const itemPickingCost = picking * (readNumber('item-picks') / totalPicks);
  const itemCost = itemSpaceCost + itemPickingCost;
  const pool = fixedForPeriod + variable;
  const category = shares(categoryShares.map(([, id]) => id));
  const raw = shares(rawShares.map(([, id]) => id));
  return { fixedAnnual, variable, picking, factor, fixedForPeriod, nonPickingPool, totalPicks, positionDaysTotal, itemPositionDays, positionDayRate, itemSpaceCost, itemPickingCost, itemCost, pool, category, raw, itemQty: Math.max(1, readNumber('item-qty')), annualized: factor ? pool / factor : pool, yield: Math.min(100, (readNumber('item-qty') / Math.max(1, readNumber('item-qty'))) * 100) };
}

function renderCase() {
  const preset = PRESETS[activePreset];
  $('case-panel').innerHTML = `<span class="chip chip-gold">${preset.tool}</span><h3>${preset.title}</h3><p>${preset.situation}</p><ul class="briefing-list">${preset.symptoms.map(item => `<li>${item}</li>`).join('')}</ul>`;
  $('decision-panel').innerHTML = `<h4>Pergunta de decisão</h4><p>${preset.question}</p><h4>Alternativas em análise</h4><div class="decision-options">${preset.options.map(([key, text]) => `<div><b>${key}</b>${text}</div>`).join('')}</div>`;
  $('active-scenario').textContent = preset.label; $('result-scenario').textContent = preset.scenario;
  $$('.scenario-card').forEach(card => card.classList.toggle('active', card.dataset.preset === activePreset));
}

function renderBreakdown(d) {
  let title = 'Custo por produto'; let rows = [];
  if (activeView === 'product') {
    title = 'Custo por produto'; rows = [['Espaço · posição-dia', d.itemSpaceCost, 'ocupação × taxa posição-dia', 'storage-space-fill'], ['Movimentação · picking', d.itemPickingCost, 'picks do item ÷ picks totais', 'storage-picking-fill'], ['Custo do item', d.itemCost, `${readNumber('item-qty')} unidades no estoque`, 'storage-pool-fill']];
  } else if (activeView === 'period') {
    title = 'Custo por período do ano'; rows = [[periodLabel(), d.pool, 'pool apurado no período', 'storage-pool-fill'], ['Média mensal equivalente', d.annualized / 12, 'projeção anual ÷ 12', 'storage-space-fill'], ['Equivalente anual', d.annualized, 'período anualizado', 'storage-picking-fill']];
  } else if (activeView === 'category') {
    title = 'Custo por categoria'; rows = categoryShares.map(([label, id], index) => [label, d.pool * d.category.values[index], `${percent(d.category.values[index] * 100)} do driver`, index % 2 ? 'storage-picking-fill' : 'storage-space-fill']);
  } else {
    title = 'Custo por matéria-prima'; rows = rawShares.map(([label, id], index) => [label, d.pool * d.raw.values[index], `${percent(d.raw.values[index] * 100)} do driver`, index % 2 ? 'storage-picking-fill' : 'storage-space-fill']);
  }
  $('breakdown-title').textContent = title; $('formula-period').textContent = periodLabel();
  const max = Math.max(...rows.map(row => row[1]), 1);
  $('breakdown-list').innerHTML = rows.map(([label, value, hint, fill]) => `<div class="breakdown-row"><span>${label}<small class="d-block text-secondary">${hint}</small></span><div class="breakdown-bar"><span class="${fill}" style="width:${Math.max(4, value / max * 100)}%"></span></div><strong>${money(value)}</strong></div>`).join('');
  renderBreakdownChart(rows);
}

const FILL_COLORS = { 'storage-space-fill': '#7a9c85', 'storage-picking-fill': '#bb9a68', 'storage-pool-fill': '#6d7e9c' };
let breakdownChartInstance = null;
function renderBreakdownChart(rows) {
  const canvas = $('breakdownChart');
  if (!canvas || typeof Chart === 'undefined') return;
  const labels = rows.map(row => row[0]);
  const values = rows.map(row => row[1]);
  const colors = rows.map(row => FILL_COLORS[row[3]] || '#6d7e9c');
  if (breakdownChartInstance) {
    breakdownChartInstance.data.labels = labels;
    breakdownChartInstance.data.datasets[0].data = values;
    breakdownChartInstance.data.datasets[0].backgroundColor = colors;
    breakdownChartInstance.update();
    return;
  }
  breakdownChartInstance = new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: { labels, datasets: [{ data: values, backgroundColor: colors, borderRadius: 4, maxBarThickness: 52 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => money(context.parsed.y) } } },
      scales: { y: { beginAtZero: true, ticks: { callback: value => money(value) }, grid: { color: '#e1e7df' } }, x: { grid: { display: false }, ticks: { font: { size: 11 } } } }
    }
  });
}

let periodChartInstance = null;
function renderPeriodChart() {
  const canvas = $('periodChart');
  if (!canvas || typeof Chart === 'undefined') return;
  const fixedAnnual = sum(fixedFields);
  const variable = sum(variableFields);
  const values = [1, .25, .083333].map(factor => fixedAnnual * factor + variable);
  const labels = ['Ano completo', 'Um trimestre', 'Um mês'];
  if (periodChartInstance) { periodChartInstance.data.datasets[0].data = values; periodChartInstance.update(); return; }
  periodChartInstance = new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: { labels, datasets: [{ data: values, backgroundColor: ['#6d7e9c', '#bb9a68', '#7a9c85'], borderRadius: 4, maxBarThickness: 60 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => money(context.parsed.y) } } },
      scales: { y: { beginAtZero: true, ticks: { callback: value => money(value) }, grid: { color: '#39453e1f' } }, x: { grid: { display: false } } }
    }
  });
}

function renderResolution(d) {
  const product = $('product-name').value || 'item analisado';
  const viewLabels = { product: 'por produto', period: 'por período', category: 'por categoria', raw: 'por matéria-prima' };
  $('resolution-view').textContent = viewLabels[activeView];
  const rows = [
    ['01', 'Proporcionalizar os custos fixos', `${money(d.fixedAnnual)} × ${(d.factor * 100).toFixed(1).replace('.', ',')}% do período = ${money(d.fixedForPeriod)}`, 'O aluguel, a equipe, o seguro e a estrutura anual entram apenas na fração do período selecionado.'],
    ['02', 'Formar o pool do período', `${money(d.fixedForPeriod)} + ${money(d.variable)} = ${money(d.pool)}`, 'O pool reúne os custos fixos proporcionais e os custos variáveis de recebimento, picking, manuseio, embalagem e perdas.'],
    ['03', 'Calcular a taxa de espaço', `${money(d.nonPickingPool)} ÷ ${d.positionDaysTotal.toLocaleString('pt-BR')} posição-dia = ${moneyExact(d.positionDayRate)} por posição-dia`, 'O custo de picking é separado para não distorcer o driver de ocupação.'],
    ['04', 'Apurar o custo de espaço do item', `${d.itemPositionDays.toLocaleString('pt-BR')} posição-dia × ${moneyExact(d.positionDayRate)} = ${money(d.itemSpaceCost)}`, `${product}: ${readNumber('item-positions')} posições × ${readNumber('item-days')} dias de permanência.`],
    ['05', 'Apurar movimentação e total', `${money(d.itemSpaceCost)} + ${money(d.itemPickingCost)} = ${money(d.itemCost)} · ${moneyExact(d.itemCost / d.itemQty)} por unidade`, `${readNumber('item-picks')} picks do item ÷ ${d.totalPicks.toLocaleString('pt-BR')} picks totais, somados ao custo de ocupação.`]
  ];
  $('resolution-steps').innerHTML = rows.map(([number, title, formula, note]) => `<div class="resolution-row"><span>${number}</span><div><h4>${title}</h4><strong>${formula}</strong><p>${note}</p></div></div>`).join('');
}

function renderResults() {
  const d = data();
  $('fixed-total').textContent = money(d.fixedAnnual); $('variable-total').textContent = money(d.variable); $('item-driver-total').textContent = d.itemPositionDays.toLocaleString('pt-BR'); $('share-total').textContent = `${Math.round(d.category.total)}%`;
  $('metric-pool').textContent = money(d.pool); $('metric-item').textContent = money(d.itemCost); $('metric-item-unit').textContent = `${moneyExact(d.itemCost / d.itemQty)} por unidade`; $('metric-rate').textContent = moneyExact(d.positionDayRate); $('metric-annual').textContent = money(d.annualized);
  $('ov-pool').textContent = money(d.pool); $('ov-pool-sub').textContent = `${money(d.fixedForPeriod)} fixos + ${money(d.variable)} variáveis`;
  $('ov-item').textContent = money(d.itemCost); $('ov-item-name').textContent = $('product-name').value || 'item analisado';
  $('ov-unit').textContent = moneyExact(d.itemCost / d.itemQty); $('ov-qty').textContent = `${d.itemQty.toLocaleString('pt-BR')} unidades · ${readNumber('item-days')} dias`;
  $('ov-rate').textContent = moneyExact(d.positionDayRate); $('ov-annual').textContent = money(d.annualized);
  $('ov-space-share').textContent = `${percent(d.itemCost ? d.itemSpaceCost / d.itemCost * 100 : 0)} do custo do item é espaço`;
  renderBreakdown(d);
  const movementShare = d.pool ? d.picking / d.pool * 100 : 0;
  let insight;
  if (movementShare >= 18) insight = { title: 'A movimentação pesa na conta.', text: 'Picking, separação e manuseio representam uma parcela relevante do pool. Observe giro, endereçamento e tamanho dos lotes.', action: 'Compare custo por pick e por unidade.' };
  else if (readNumber('item-days') >= 60) insight = { title: 'A permanência é o principal alerta.', text: 'O item fica muito tempo ocupando posições. Reduzir dias armazenado pode liberar espaço sem mexer no aluguel.', action: 'Compare permanência e giro por categoria.' };
  else insight = { title: 'O driver de espaço está bem definido.', text: 'A leitura por posição-dia ajuda a explicar o custo do item. Mantenha o driver total e os custos do período documentados.', action: 'Salve este cenário como referência.' };
  $('insight-title').textContent = insight.title; $('insight-text').textContent = insight.text; $('insight-action').textContent = insight.action; $('formula-text').textContent = `Pool = ${money(d.fixedForPeriod)} de fixos no período + ${money(d.variable)} de variáveis; item = espaço + picking`;
  renderResolution(d);
  renderPeriodChart();
  renderOverviewCharts(d);
  renderDashboard();
}

let ovSplitChart = null;
let ovScenarioChart = null;
function renderOverviewCharts(d) {
  if (typeof Chart === 'undefined') return;
  const splitCanvas = $('ovSplitChart');
  if (splitCanvas) {
    const values = [d.itemSpaceCost, d.itemPickingCost];
    if (ovSplitChart) { ovSplitChart.data.datasets[0].data = values; ovSplitChart.update(); }
    else ovSplitChart = new Chart(splitCanvas, { type: 'doughnut', data: { labels: ['Espaço · posição-dia', 'Movimentação · picking'], datasets: [{ data: values, backgroundColor: ['#7a9c85', '#bb9a68'], borderColor: '#fffdf8', borderWidth: 2 }] }, options: { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } }, tooltip: { callbacks: { label: context => `${context.label}: ${money(context.parsed)}` } } } } });
  }
  const scenarioCanvas = $('ovScenarioChart');
  if (scenarioCanvas) {
    const keys = Object.keys(PRESETS);
    const labels = keys.map(key => PRESETS[key].short);
    const costs = keys.map(key => computeFromValues(PRESETS[key].values).itemCost);
    const colors = keys.map(key => key === activePreset ? '#c88b55' : '#9bb0a0');
    if (ovScenarioChart) { ovScenarioChart.data.datasets[0].data = costs; ovScenarioChart.data.datasets[0].backgroundColor = colors; ovScenarioChart.update(); }
    else ovScenarioChart = new Chart(scenarioCanvas, { type: 'bar', data: { labels, datasets: [{ data: costs, backgroundColor: colors, borderRadius: 4, maxBarThickness: 40 }] }, options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => money(context.parsed.x) } } }, scales: { x: { ticks: { maxTicksLimit: 5, maxRotation: 0, callback: value => `R$ ${value / 1000} mil` }, grid: { color: '#d9e1d8' } }, y: { grid: { display: false } } } } });
  }
}

function applyPreset(name) {
  activePreset = name; const v = PRESETS[name].values;
  $('period-select').value = v.period; $('warehouse-position-days').value = v.driver; $('warehouse-total-picks').value = v.picks; $('product-name').value = v.product; $('item-positions').value = v.positions; $('item-days').value = v.days; $('item-picks').value = v.itemPicks; $('item-qty').value = v.qty; $('item-volume').value = v.volume;
  fixedFields.forEach((id, index) => $(id).value = v.fixed[index]); variableFields.forEach((id, index) => $(id).value = v.variable[index]); categoryShares.forEach(([, id], index) => $(id).value = v.categories[index]); rawShares.forEach(([, id], index) => $(id).value = v.raws[index]); renderCase(); renderResults();
}

function exportCsv() {
  const d = data(); const rows = [['item', 'categoria', 'valor'], ['Item analisado', 'base', $('product-name').value], ['Período', 'base', periodLabel()], ['Pool do período', 'resultado', d.pool], ['Custo do item', 'resultado', d.itemCost], ['Custo por unidade', 'resultado', d.itemCost / d.itemQty], ['Taxa posição-dia', 'resultado', d.positionDayRate], ['Equivalente anual', 'resultado', d.annualized], ...fixedFields.map(id => [id, 'fixo anual', readNumber(id)]), ...variableFields.map(id => [id, 'variável do período', readNumber(id)]), ...categoryShares.map(([label, id]) => [label, 'categoria', readNumber(id)]), ...rawShares.map(([label, id]) => [label, 'matéria-prima', readNumber(id)])];
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(';')).join('\n'); const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'custo-armazenagem.csv'; link.click(); URL.revokeObjectURL(link.href);
}

$$('.scenario-card').forEach(card => card.addEventListener('click', () => applyPreset(card.dataset.preset)));
$$('.view-tab').forEach(tab => tab.addEventListener('click', () => { activeView = tab.dataset.view; $$('.view-tab').forEach(item => item.classList.toggle('active', item === tab)); renderResults(); }));
$$('#storage-form input, #storage-form select').forEach(input => input.addEventListener('input', renderResults));
$$('#storage-form select').forEach(input => input.addEventListener('change', renderResults));
$('#reset-preset').addEventListener('click', () => applyPreset(activePreset)); $('#export-csv').addEventListener('click', exportCsv); $('#print-report').addEventListener('click', () => window.print());
ensureRawFields();

/* ===========================================================================
   DASHBOARD — filtros reais sobre cenário, indicador e dimensão de composição
   =========================================================================== */
const DASH_SCENARIO_LABELS = { mdf: 'A · Chapas encalhadas', hardware: 'B · Ferragens: picking', finished: 'C · Pré-Black Friday', abc: 'D · Endereçamento ABC', limit: 'E · Armazém no limite', current: 'Atual (simulador)' };
const DASH_METRIC_LABELS = { itemCost: 'Custo do item', unitCost: 'Custo por unidade', positionDayRate: 'Taxa posição-dia', annualized: 'Equivalente anual' };
const DASH_COMPOSITION_TITLES = { product: 'Espaço × picking', category: 'Cozinhas, painéis, ferragens, acabado', raw: 'MDF, ferragens, fita, embalagem' };
let dashScenarioFilter = 'all';
let dashMetricFilter = 'itemCost';
let dashDimensionFilter = 'product';
let dashComparisonChart = null;
let dashCompositionChart = null;

function computeFromValues(v) {
  const variable = v.variable.reduce((a, b) => a + b, 0);
  const picking = v.variable[1] || 0;
  const factor = Number(v.period) || 1;
  const fixedForPeriod = v.fixed.reduce((a, b) => a + b, 0) * factor;
  const nonPickingPool = fixedForPeriod + variable - picking;
  const positionDaysTotal = Math.max(1, v.driver);
  const totalPicks = Math.max(1, v.picks);
  const itemPositionDays = v.positions * v.days;
  const positionDayRate = nonPickingPool / positionDaysTotal;
  const itemSpaceCost = itemPositionDays * positionDayRate;
  const itemPickingCost = picking * (v.itemPicks / totalPicks);
  const itemCost = itemSpaceCost + itemPickingCost;
  const pool = fixedForPeriod + variable;
  const itemQty = Math.max(1, v.qty);
  const annualized = factor ? pool / factor : pool;
  const categoryTotal = v.categories.reduce((a, b) => a + b, 0) || 1;
  const rawTotal = v.raws.reduce((a, b) => a + b, 0) || 1;
  return { itemCost, unitCost: itemCost / itemQty, positionDayRate, annualized, pool, itemSpaceCost, itemPickingCost, itemQty, categoryShares: v.categories.map(value => value / categoryTotal), rawShares: v.raws.map(value => value / rawTotal) };
}

function periodFactorLabel(period) {
  const factor = Number(period);
  if (factor >= 1) return 'Ano completo';
  if (factor >= 0.2) return 'Trimestre';
  return 'Mês';
}
function dashboardRows() {
  const scenarioRows = Object.entries(PRESETS).map(([key, preset]) => {
    const computed = computeFromValues(preset.values);
    return { key, label: DASH_SCENARIO_LABELS[key], product: preset.values.product, period: periodFactorLabel(preset.values.period), ...computed };
  });
  const d = data();
  const categoryTotal = d.category.total || 1;
  const rawTotal = d.raw.total || 1;
  scenarioRows.push({ key: 'current', label: DASH_SCENARIO_LABELS.current, product: $('product-name').value || 'Cenário atual', period: periodLabel(), itemCost: d.itemCost, unitCost: d.itemCost / d.itemQty, positionDayRate: d.positionDayRate, annualized: d.annualized, pool: d.pool, itemSpaceCost: d.itemSpaceCost, itemPickingCost: d.itemPickingCost, categoryShares: d.category.values, rawShares: d.raw.values });
  return scenarioRows;
}

function renderDashboard() {
  const canvasComparison = $('dashComparisonChart');
  const canvasComposition = $('dashCompositionChart');
  if (!canvasComparison && !canvasComposition && !$('dash-rows')) return;

  const allRows = dashboardRows();
  const rows = dashScenarioFilter === 'all' ? allRows : allRows.filter(row => row.key === dashScenarioFilter);
  const metric = dashMetricFilter;
  const metricValues = rows.map(row => row[metric]);

  if ($('dash-comparison-title')) $('dash-comparison-title').textContent = DASH_METRIC_LABELS[metric];
  if ($('dash-composition-title')) $('dash-composition-title').textContent = DASH_COMPOSITION_TITLES[dashDimensionFilter];

  if (rows.length) {
    const avg = metricValues.reduce((a, b) => a + b, 0) / metricValues.length;
    const maxRow = rows[metricValues.indexOf(Math.max(...metricValues))];
    const minRow = rows[metricValues.indexOf(Math.min(...metricValues))];
    const range = minRow[metric] > 0 ? ((maxRow[metric] - minRow[metric]) / minRow[metric]) * 100 : 0;
    const fmt = metric === 'positionDayRate' ? moneyExact : money;
    if ($('dash-kpi-avg')) $('dash-kpi-avg').textContent = fmt(avg);
    if ($('dash-kpi-avg-sub')) $('dash-kpi-avg-sub').textContent = `${rows.length} cenário(s) no filtro atual`;
    if ($('dash-kpi-max')) $('dash-kpi-max').textContent = fmt(maxRow[metric]);
    if ($('dash-kpi-max-sub')) $('dash-kpi-max-sub').textContent = maxRow.label;
    if ($('dash-kpi-min')) $('dash-kpi-min').textContent = fmt(minRow[metric]);
    if ($('dash-kpi-min-sub')) $('dash-kpi-min-sub').textContent = minRow.label;
    if ($('dash-kpi-range')) $('dash-kpi-range').textContent = percent(range);
  }

  if ($('dash-rows')) {
    $('dash-rows').innerHTML = rows.map(row => `<tr class="${row.key === 'current' ? 'is-current-row' : ''}"><td>${row.label}</td><td>${row.product}</td><td>${row.period}</td><td>${money(row.itemCost)}</td><td>${moneyExact(row.unitCost)}</td><td>${moneyExact(row.positionDayRate)}</td><td>${money(row.annualized)}</td></tr>`).join('');
  }

  if (typeof Chart === 'undefined') return;

  if (canvasComparison) {
    const data2 = { labels: rows.map(row => row.label), datasets: [{ data: metricValues, backgroundColor: rows.map(row => row.key === 'current' ? '#c88b55' : '#9bb0a0'), borderRadius: 4, maxBarThickness: 46 }] };
    if (dashComparisonChart) { dashComparisonChart.data = data2; dashComparisonChart.update(); }
    else dashComparisonChart = new Chart(canvasComparison, { type: 'bar', data: data2, options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => money(context.parsed.x) } } }, scales: { x: { ticks: { callback: value => money(value) }, grid: { color: '#d9e1d8' } }, y: { grid: { display: false } } } } });
  }

  if (canvasComposition) {
    let datasets;
    if (dashDimensionFilter === 'product') {
      datasets = [
        { label: 'Espaço', data: rows.map(row => row.itemSpaceCost), backgroundColor: '#7a9c85' },
        { label: 'Picking', data: rows.map(row => row.itemPickingCost), backgroundColor: '#bb9a68' }
      ];
    } else if (dashDimensionFilter === 'category') {
      const labels = ['Cozinhas / módulos', 'Painéis / racks', 'Ferragens / suprimentos', 'Produto acabado'];
      const colors = ['#7a9c85', '#bb9a68', '#6d7e9c', '#9b6d55'];
      datasets = labels.map((label, i) => ({ label, data: rows.map(row => row.pool * (row.categoryShares[i] || 0)), backgroundColor: colors[i] }));
    } else {
      const labels = ['MDF / chapas', 'Ferragens', 'Fita / borda', 'Embalagem'];
      const colors = ['#7a9c85', '#bb9a68', '#6d7e9c', '#9b6d55'];
      datasets = labels.map((label, i) => ({ label, data: rows.map(row => row.pool * (row.rawShares[i] || 0)), backgroundColor: colors[i] }));
    }
    const data2 = { labels: rows.map(row => row.label), datasets };
    if (dashCompositionChart) { dashCompositionChart.data = data2; dashCompositionChart.update(); }
    else dashCompositionChart = new Chart(canvasComposition, { type: 'bar', data: data2, options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { callback: value => money(value) }, grid: { color: '#d9e1d8' } } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 9, font: { size: 10 } } }, tooltip: { callbacks: { label: context => `${context.dataset.label}: ${money(context.parsed.x)}` } } } } });
  }
}

$('dash-scenario')?.addEventListener('change', event => { dashScenarioFilter = event.target.value; renderDashboard(); });
$('dash-metric')?.addEventListener('change', event => { dashMetricFilter = event.target.value; renderDashboard(); });
$('dash-dimension')?.addEventListener('change', event => { dashDimensionFilter = event.target.value; renderDashboard(); });

document.addEventListener('appshell:tabchange', event => {
  if (event.detail.id === 'panel-dashboard') { renderDashboard(); dashComparisonChart?.resize(); dashCompositionChart?.resize(); }
  if (event.detail.id === 'panel-simulacao') { breakdownChartInstance?.resize(); }
  if (event.detail.id === 'panel-cenario') { periodChartInstance?.resize(); ovSplitChart?.resize(); ovScenarioChart?.resize(); }
});

applyPreset(activePreset);
