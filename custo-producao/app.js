const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value || 0);
const percent = value => `${(value || 0).toFixed(1).replace('.', ',')}%`;
const $ = id => document.getElementById(String(id).replace(/^#/, ''));
const $$ = selector => [...document.querySelectorAll(selector)];

const categoryFields = {
  materials: ['material-mdf', 'material-hardware', 'material-edge', 'material-packaging', 'material-other'],
  labor: ['labor-design', 'labor-cut', 'labor-assembly', 'labor-other'],
  machine: ['machine-cutting', 'machine-energy', 'machine-maintenance', 'machine-other'],
  indirect: ['indirect-factory', 'indirect-quality', 'indirect-handling', 'indirect-other']
};

const PRESETS = {
  panel: {
    label: 'Cenário A · Orçamento que não fecha', scenario: 'Cenário A · Painel ripado', title: 'Orçamento que não fecha', tool: 'BOM + ORDEM DE PRODUÇÃO', short: 'Painel ripado',
    situation: 'Uma marcenaria vendeu um painel ripado sob medida por R$ 1.150 usando só o custo da chapa e da mão de obra de montagem. Ao fechar a ordem de produção, o time percebeu que corte, energia, inspeção e movimentação não estavam no orçamento.',
    symptoms: ['Margem real de ~13% contra 25% prometida na proposta', 'Ninguém sabe quanto custou a hora de CNC nem o rateio da fábrica', 'A perda de chapa é "estimada de cabeça" e nunca conferida'],
    question: 'Qual preço mínimo cobre o custo completo e preserva a margem alvo de 25% sobre a venda?',
    options: [['A', 'Manter R$ 1.150 e aceitar a margem menor'], ['B', 'Reprecificar com custo completo da BOM + OP'], ['C', 'Reduzir material trocando a chapa e arriscar o acabamento']],
    result: 'O primeiro passo é conhecer o custo mínimo da peça antes de discutir preço e desconto.',
    values: { product: 'Painel ripado sob medida', batch: 1, good: 1, loss: 4, margin: 25, 'material-mdf': 420, 'material-hardware': 40, 'material-edge': 38, 'material-packaging': 28, 'material-other': 0, 'labor-design': 40, 'labor-cut': 55, 'labor-assembly': 120, 'labor-other': 0, 'machine-cutting': 40, 'machine-energy': 25, 'machine-maintenance': 0, 'machine-other': 0, 'indirect-factory': 80, 'indirect-quality': 20, 'indirect-handling': 15, 'indirect-other': 0 }
  },
  cabinet: {
    label: 'Cenário B · Setup que pesa no lote', scenario: 'Cenário B · Rateio de lote', title: 'Setup que pesa no lote', tool: 'BOM + RATEIO DE LOTE', short: 'Armário aéreo',
    situation: 'A fábrica produz três armários aéreos por ordem. Cada troca de fresa, calibração da CNC e preparação do plano de corte consome cerca de 1h30 antes da primeira peça sair, e esse tempo é rateado por apenas 3 unidades.',
    symptoms: ['Setup + projeto = 18% do custo, mais que a fita e a embalagem juntas', 'O mesmo móvel em lote de 6 custaria menos por unidade, mas o pedido é fracionado', 'O comercial vende "por unidade" sem saber que o lote mínimo importa'],
    question: 'Vale unificar pedidos em lotes maiores ou cobrar um adicional de pedido pequeno?',
    options: [['A', 'Unificar pedidos semanais em lotes de 6 unidades'], ['B', 'Cobrar taxa de setup em pedidos abaixo de 5 unidades'], ['C', 'Investir em gabarito para reduzir o setup da CNC']],
    result: 'A produção em lote dilui preparação e estrutura, mas ainda exige acompanhar perdas e rendimento.',
    values: { product: 'Armário aéreo modular · lote de 3', batch: 3, good: 3, loss: 3.5, margin: 28, 'material-mdf': 1180, 'material-hardware': 270, 'material-edge': 120, 'material-packaging': 90, 'material-other': 0, 'labor-design': 180, 'labor-cut': 220, 'labor-assembly': 460, 'labor-other': 0, 'machine-cutting': 180, 'machine-energy': 95, 'machine-maintenance': 160, 'machine-other': 0, 'indirect-factory': 220, 'indirect-quality': 65, 'indirect-handling': 70, 'indirect-other': 0 }
  },
  kitchen: {
    label: 'Cenário C · Cozinha com perda e retrabalho', scenario: 'Cenário C · Perda + margem', title: 'Cozinha com perda e retrabalho', tool: 'BOM + PERDA + MARGEM', short: 'Cozinha compacta',
    situation: 'Uma cozinha de 8 módulos teve plano de corte feito à mão, sobra de chapa acima do normal e fita de borda descolando em parte das peças. A obra tem prazo, então o retrabalho ocorreu em horas extras de montagem.',
    symptoms: ['Perda de material de 7% contra 4% do padrão', 'Retrabalho de fita e hora extra aparecem como "outras" mão de obra', 'O preço fechado não considerava perda acima de 4%'],
    question: 'Quanto vale investir em plano de corte otimizado e controle da fita antes do próximo projeto?',
    options: [['A', 'Contratar software de otimização de corte'], ['B', 'Padronizar temperatura e pressão da coladeira'], ['C', 'Repassar a perda ao cliente no orçamento']],
    result: 'Em produtos mais complexos, uma pequena variação de perda ou margem muda bastante o preço sugerido.',
    values: { product: 'Cozinha compacta · conjunto de 8 módulos', batch: 8, good: 8, loss: 7, margin: 30, 'material-mdf': 2900, 'material-hardware': 780, 'material-edge': 350, 'material-packaging': 260, 'material-other': 120, 'labor-design': 420, 'labor-cut': 620, 'labor-assembly': 1450, 'labor-other': 380, 'machine-cutting': 510, 'machine-energy': 260, 'machine-maintenance': 90, 'machine-other': 120, 'indirect-factory': 520, 'indirect-quality': 140, 'indirect-handling': 180, 'indirect-other': 90 }
  },
  series: {
    label: 'Cenário D · Série com gargalo na CNC', scenario: 'Cenário D · Gargalo e rendimento', title: 'Série com gargalo na CNC', tool: 'GARGALO + RENDIMENTO', short: 'Série de 24 portas',
    situation: 'Um pedido recorrente de 24 portas de armário depende de uma única CNC. A fila de máquina obrigou hora extra, o plano de corte gerou 9% de sobra e 3 portas saíram do lote por empenamento e furação fora de esquadro.',
    symptoms: ['Rendimento de 87,5% (21 boas de 24 produzidas)', 'Hora extra de CNC e troca de fresas elevam o custo de máquina', 'O preço de série foi fechado com a perda padrão de 4%'],
    question: 'Qual ação protege mais a margem: reduzir a perda, subir o rendimento ou ampliar a capacidade da CNC?',
    options: [['A', 'Revisar plano de corte e reduzir a perda para 5%'], ['B', 'Inspeção na primeira peça para elevar o rendimento'], ['C', 'Terceirizar parte do corte para aliviar o gargalo']],
    result: 'Em série, rendimento e perda pesam mais que o preço da chapa: cada unidade rejeitada carrega todo o custo do lote.',
    values: { product: 'Série de 24 portas de armário', batch: 24, good: 21, loss: 9, margin: 22, 'material-mdf': 2100, 'material-hardware': 480, 'material-edge': 310, 'material-packaging': 190, 'material-other': 60, 'labor-design': 160, 'labor-cut': 540, 'labor-assembly': 980, 'labor-other': 220, 'machine-cutting': 640, 'machine-energy': 180, 'machine-maintenance': 210, 'machine-other': 90, 'indirect-factory': 700, 'indirect-quality': 260, 'indirect-handling': 150, 'indirect-other': 120 }
  }
};

let activePreset = 'panel';
const CHART_COLORS = { materials: '#7a9c85', labor: '#bb9a68', machine: '#6d7e9c', indirect: '#9b6d55', loss: '#c97858', gold: '#c88b55', ink: '#101513', muted: '#70786f', neutral: '#9bb0a0' };
let compositionChart = null;
let scenarioChart = null;
let sensitivityChart = null;

function computeFromPreset(values) {
  const materials = ['material-mdf', 'material-hardware', 'material-edge', 'material-packaging', 'material-other'].reduce((sum, key) => sum + (values[key] || 0), 0);
  const labor = ['labor-design', 'labor-cut', 'labor-assembly', 'labor-other'].reduce((sum, key) => sum + (values[key] || 0), 0);
  const machine = ['machine-cutting', 'machine-energy', 'machine-maintenance', 'machine-other'].reduce((sum, key) => sum + (values[key] || 0), 0);
  const indirect = ['indirect-factory', 'indirect-quality', 'indirect-handling', 'indirect-other'].reduce((sum, key) => sum + (values[key] || 0), 0);
  const lossBase = (values['material-mdf'] || 0) + (values['material-edge'] || 0);
  const loss = lossBase * ((values.loss || 0) / 100);
  const total = materials + labor + machine + indirect + loss;
  const good = Math.max(1, values.good || 1);
  return { materials, labor, machine, indirect, loss, total, unitCost: total / good };
}

function renderCompositionChart(d) {
  const canvas = $('composition-chart');
  if (!canvas || typeof Chart === 'undefined') return;
  const values = [d.groups.materials, d.groups.labor, d.groups.machine, d.groups.indirect, d.loss];
  if (!compositionChart) {
    compositionChart = new Chart(canvas, {
      type: 'doughnut',
      data: { labels: ['Materiais', 'Mão de obra', 'Máquinas', 'Indiretos', 'Perdas'], datasets: [{ data: values, backgroundColor: [CHART_COLORS.materials, CHART_COLORS.labor, CHART_COLORS.machine, CHART_COLORS.indirect, CHART_COLORS.loss], borderColor: '#fffdf8', borderWidth: 2 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom', labels: { color: CHART_COLORS.ink, font: { family: 'DM Sans', size: 11 }, boxWidth: 10, padding: 10 } }, tooltip: { callbacks: { label: context => `${context.label}: ${money(context.parsed)}` } } } }
    });
  } else {
    compositionChart.data.datasets[0].data = values;
    compositionChart.update();
  }
}

function renderScenarioChart() {
  const canvas = $('scenario-chart');
  if (!canvas || typeof Chart === 'undefined') return;
  const keys = Object.keys(PRESETS);
  const labels = keys.map(key => PRESETS[key].short);
  const unitCosts = keys.map(key => computeFromPreset(PRESETS[key].values).unitCost);
  const colors = keys.map(key => key === activePreset ? CHART_COLORS.gold : CHART_COLORS.neutral);
  if (!scenarioChart) {
    scenarioChart = new Chart(canvas, {
      type: 'bar',
      data: { labels, datasets: [{ data: unitCosts, backgroundColor: colors, borderRadius: 4, maxBarThickness: 46 }] },
      options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => money(context.parsed.x) } } }, scales: { x: { ticks: { color: CHART_COLORS.muted, callback: value => money(value) }, grid: { color: '#d9e1d8' } }, y: { ticks: { color: CHART_COLORS.ink, font: { weight: '600' } }, grid: { display: false } } } }
    });
  } else {
    scenarioChart.data.datasets[0].data = unitCosts;
    scenarioChart.data.datasets[0].backgroundColor = colors;
    scenarioChart.update();
  }
}

function renderSensitivityChart(d) {
  const canvas = $('sensitivity-chart');
  if (!canvas || typeof Chart === 'undefined') return;
  const base = d.groups.materials + d.groups.labor + d.groups.machine + d.groups.indirect;
  const lossBase = d.lossBase;
  const good = d.good;
  const rates = Array.from({ length: 16 }, (_, index) => index);
  const unitCosts = rates.map(rate => (base + lossBase * (rate / 100)) / good);
  const currentRate = Math.min(15, Math.max(0, Math.round(d.lossRate)));
  if (!sensitivityChart) {
    sensitivityChart = new Chart(canvas, {
      type: 'line',
      data: { labels: rates.map(rate => `${rate}%`), datasets: [
        { label: 'Custo por unidade', data: unitCosts, borderColor: CHART_COLORS.machine, backgroundColor: `${CHART_COLORS.machine}22`, borderWidth: 2, pointRadius: 0, tension: .25, fill: true },
        { label: 'Taxa configurada', data: rates.map(rate => rate === currentRate ? unitCosts[rate] : null), borderColor: CHART_COLORS.gold, backgroundColor: CHART_COLORS.gold, pointRadius: 6, pointHoverRadius: 7, showLine: false }
      ] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => money(context.parsed.y) } } }, scales: { x: { title: { display: true, text: 'perda de material (%)', color: CHART_COLORS.muted }, ticks: { color: CHART_COLORS.muted }, grid: { color: '#e4dfd3' } }, y: { ticks: { color: CHART_COLORS.muted, callback: value => money(value) }, grid: { color: '#e4dfd3' } } } }
    });
  } else {
    sensitivityChart.data.labels = rates.map(rate => `${rate}%`);
    sensitivityChart.data.datasets[0].data = unitCosts;
    sensitivityChart.data.datasets[1].data = rates.map(rate => rate === currentRate ? unitCosts[rate] : null);
    sensitivityChart.update();
  }
}

function readNumber(id) { return Math.max(0, Number($(id).value) || 0); }
function groupTotals() { return Object.fromEntries(Object.entries(categoryFields).map(([category, fields]) => [category, fields.reduce((sum, id) => sum + readNumber(id), 0)])); }
function currentData() {
  const groups = groupTotals();
  const batch = Math.max(1, readNumber('batch-qty'));
  const good = Math.max(1, readNumber('good-qty'));
  const lossRate = Math.min(100, readNumber('loss-rate'));
  const marginRate = Math.min(90, readNumber('margin-rate'));
  const lossBase = readNumber('material-mdf') + readNumber('material-edge');
  const loss = lossBase * (lossRate / 100);
  const directAndIndirect = Object.values(groups).reduce((sum, value) => sum + value, 0);
  const total = directAndIndirect + loss;
  const unitCost = total / good;
  const price = unitCost / Math.max(.1, 1 - (marginRate / 100));
  return { groups, batch, good, lossRate, marginRate, lossBase, loss, total, unitCost, price, yield: Math.min(100, (good / batch) * 100), costPerProduced: total / batch };
}

function renderCase() {
  const preset = PRESETS[activePreset];
  $('case-panel').innerHTML = `<span class="chip chip-gold">${preset.tool}</span><h3>${preset.title}</h3><p>${preset.situation}</p><ul class="briefing-list">${preset.symptoms.map(item => `<li>${item}</li>`).join('')}</ul>`;
  $('decision-panel').innerHTML = `<h4>Pergunta de decisão</h4><p>${preset.question}</p><h4>Alternativas em análise</h4><div class="decision-options">${preset.options.map(([key, text]) => `<div><b>${key}</b>${text}</div>`).join('')}</div>`;
  $('active-scenario').textContent = preset.label;
  $('result-scenario').textContent = preset.scenario;
  $$('.scenario-card').forEach(card => card.classList.toggle('active', card.dataset.preset === activePreset));
  renderScenarioChart();
}

function renderResults() {
  const data = currentData();
  Object.entries(data.groups).forEach(([category, total]) => { $(`${category}-total`).textContent = money(total); });
  $('metric-total').textContent = money(data.total);
  $('metric-unit').textContent = money(data.unitCost);
  $('metric-price').textContent = money(data.price);
  $('metric-loss').textContent = money(data.loss);
  $('metric-yield').textContent = `rendimento de ${percent(data.yield)}`;
  $('metric-loss-share').textContent = `${percent(data.total ? data.loss / data.total * 100 : 0)} do custo total`;
  $('formula-total').textContent = money(data.total);
  $('ov-total').textContent = money(data.total);
  $('ov-unit').textContent = money(data.unitCost);
  $('ov-yield').textContent = `rendimento de ${percent(data.yield)} (${data.good} de ${data.batch})`;
  $('ov-price').textContent = money(data.price);
  $('ov-margin').textContent = `margem de ${percent(data.marginRate)} sobre a venda`;
  $('ov-loss').textContent = money(data.loss);
  $('ov-loss-share').textContent = `${percent(data.total ? data.loss / data.total * 100 : 0)} do custo · taxa ${percent(data.lossRate)}`;
  const driverEntries = [...Object.entries(data.groups), ['loss', data.loss]].sort((a, b) => b[1] - a[1]);
  const driverNames = { materials: 'Materiais', labor: 'Mão de obra', machine: 'Máquinas', indirect: 'Indiretos', loss: 'Perdas' };
  $('ov-driver').textContent = driverNames[driverEntries[0][0]];
  $('ov-driver-share').textContent = `${percent(data.total ? driverEntries[0][1] / data.total * 100 : 0)} do custo total`;
  $('yield-warning').textContent = data.good > data.batch ? 'Unidades boas não podem superar o lote.' : '';
  const rows = [
    ['Materiais / BOM', 'materials', 'chapas, ferragens e embalagem'],
    ['Mão de obra', 'labor', 'horas diretamente aplicadas'],
    ['Máquinas', 'machine', 'processamento e setup'],
    ['Indiretos', 'indirect', 'estrutura, qualidade e movimentação'],
    ['Perdas', 'loss', 'sobre MDF e fita de borda']
  ];
  $('breakdown-list').innerHTML = rows.map(([label, key, hint]) => { const value = key === 'loss' ? data.loss : data.groups[key]; return `<div class="breakdown-row"><span>${label}<small class="d-block text-secondary">${hint}</small></span><div class="breakdown-bar"><span class="production-${key}-fill" style="width:${data.total ? value / data.total * 100 : 0}%"></span></div><strong>${money(value)}</strong></div>`; }).join('');
  const leaders = Object.entries(data.groups).sort((a, b) => b[1] - a[1]);
  const leaderLabels = { materials: 'materiais', labor: 'mão de obra', machine: 'máquinas', indirect: 'custos indiretos' };
  const leader = leaders[0];
  let insight;
  if (data.lossRate >= 8) insight = { title: 'A perda merece uma ação própria.', text: 'A taxa configurada está alta para uma simulação de produção. Separe recorte, avaria, erro de medição e retrabalho para entender a origem.', action: 'Revise o rendimento e a base da perda.' };
  else if (leader && leader[0] === 'materials') insight = { title: 'O material é o principal direcionador.', text: 'A BOM concentra a maior parcela do custo. Negociação, aproveitamento de chapa e revisão de ferragens tendem a gerar impacto rápido.', action: 'Confirme a BOM e o aproveitamento.' };
  else if (leader && leader[0] === 'labor') insight = { title: 'A mão de obra lidera o custo.', text: 'Observe as horas de projeto, montagem e acabamento. Padronização e lote podem reduzir variação sem sacrificar qualidade.', action: 'Compare horas previstas e realizadas.' };
  else insight = { title: 'O lote está equilibrado.', text: 'Nenhum grupo domina isoladamente. O próximo passo é manter os drivers documentados e testar cenários de quantidade, perda e margem.', action: 'Salve este cenário como referência.' };
  $('insight-title').textContent = insight.title; $('insight-text').textContent = insight.text; $('insight-action').textContent = insight.action;
  $('formula-text').textContent = `Custo do lote = materiais + mão de obra + máquinas + indiretos + perdas (${percent(data.lossRate)})`;
  renderCompositionChart(data);
  renderSensitivityChart(data);
}

function applyPreset(name) {
  activePreset = name;
  const values = PRESETS[name].values;
  Object.entries(values).forEach(([key, value]) => { const id = key === 'product' ? 'product-name' : key === 'batch' ? 'batch-qty' : key === 'good' ? 'good-qty' : key === 'loss' ? 'loss-rate' : key === 'margin' ? 'margin-rate' : key; if ($(id)) $(id).value = value; });
  renderCase(); renderResults();
}

function exportCsv() {
  const data = currentData();
  const rows = [['item', 'categoria', 'valor'], ['Produto', 'base', $('product-name').value], ['Unidades no lote', 'base', data.batch], ['Unidades boas', 'base', data.good], ['Perda de material (%)', 'configuração', data.lossRate], ['Margem sobre venda (%)', 'configuração', data.marginRate], ...Object.entries(categoryFields).flatMap(([category, fields]) => fields.map(id => [id, category, readNumber(id)])), ['Perdas calculadas', 'resultado', data.loss], ['Custo total do lote', 'resultado', data.total], ['Custo por unidade boa', 'resultado', data.unitCost], ['Preço sugerido', 'resultado', data.price]];
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(';')).join('\n');
  const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'custo-producao-movel.csv'; link.click(); URL.revokeObjectURL(link.href);
}

$$('.scenario-card').forEach(card => card.addEventListener('click', () => applyPreset(card.dataset.preset)));
$$('#production-form input').forEach(input => input.addEventListener('input', renderResults));
$('#reset-preset').addEventListener('click', () => applyPreset(activePreset));
$('#export-csv').addEventListener('click', exportCsv);
$('#print-report').addEventListener('click', () => window.print());
renderCase(); renderResults();
function renderResolution() {
  const d = currentData();
  const section = $('resolution-section');
  const base = d.total - d.loss;
  const materialLossBase = d.lossBase;
  section.innerHTML = `<div class="container py-lg-4"><div class="row g-5 align-items-end mb-4"><div class="col-lg-7"><div class="eyebrow">Resolução passo a passo</div><h2>Como o custo do móvel foi formado.</h2><p class="resolution-lead">A sequência abaixo usa os valores atuais. Edite o lote, a perda ou qualquer componente e acompanhe a nova resolução.</p></div><div class="col-lg-5"><div class="resolution-final"><span>Custo por unidade boa</span><strong>${money(d.unitCost)}</strong><small>lote de ${money(d.total)} ÷ ${d.good} unidade(s) boa(s)</small></div></div></div><div class="resolution-grid"><article class="resolution-step"><span class="resolution-step-number">01</span><h3>Some os materiais</h3><p>MDF + ferragens + borda + embalagem + outros materiais.</p><div class="resolution-formula">${money(d.groups.materials)} = BOM do lote</div></article><article class="resolution-step"><span class="resolution-step-number">02</span><h3>Some a mão de obra</h3><p>Projeto + corte/acabamento + montagem + outras horas.</p><div class="resolution-formula">${money(d.groups.labor)} = horas diretas</div></article><article class="resolution-step"><span class="resolution-step-number">03</span><h3>Inclua máquinas e indiretos</h3><p>Máquinas + custos indiretos completam a base antes da perda.</p><div class="resolution-formula">${money(d.groups.machine)} + ${money(d.groups.indirect)} = ${money(d.groups.machine + d.groups.indirect)}</div></article><article class="resolution-step"><span class="resolution-step-number">04</span><h3>Forme o custo base</h3><p>Materiais + mão de obra + máquinas + indiretos.</p><div class="resolution-formula">${money(d.groups.materials)} + ${money(d.groups.labor)} + ${money(d.groups.machine)} + ${money(d.groups.indirect)} = <strong>${money(base)}</strong></div></article><article class="resolution-step"><span class="resolution-step-number">05</span><h3>Aplique a perda</h3><p>A taxa incide sobre MDF/chapas e fita de borda.</p><div class="resolution-formula">(${money(materialLossBase)} × ${percent(d.lossRate)}) = <strong>${money(d.loss)}</strong></div></article><article class="resolution-step"><span class="resolution-step-number">06</span><h3>Calcule custo e preço</h3><p>Custo do lote + perda; depois custo unitário e margem sobre venda.</p><div class="resolution-formula">${money(base)} + ${money(d.loss)} = <strong>${money(d.total)}</strong><br>${money(d.total)} ÷ ${d.good} = ${money(d.unitCost)} · preço: <strong>${money(d.price)}</strong></div></article></div></div>`;
}

const originalRenderResults = renderResults;
renderResults = () => { originalRenderResults(); renderResolution(); renderDashboard(); };

renderResolution();
$$('#production-form input').forEach(input => input.addEventListener('input', renderResolution));

/* ===========================================================================
   DASHBOARD — filtros reais sobre cenário, indicador e categorias de custo
   =========================================================================== */
const METRIC_LABELS = {
  unitCost: 'Custo por unidade boa',
  total: 'Custo total do lote',
  price: 'Preço sugerido',
  costPerProduced: 'Custo por unidade produzida'
};
const SCENARIO_LABELS = { panel: 'A · Orçamento que não fecha', cabinet: 'B · Setup no lote', kitchen: 'C · Cozinha com perda', series: 'D · Série com gargalo', current: 'Atual (simulador)' };
let dashScenarioFilter = 'all';
let dashMetricFilter = 'unitCost';
let dashCategoryFilters = { materials: true, labor: true, machine: true, indirect: true, loss: true };
let dashComparisonChart = null;
let dashCompositionChart = null;

function dashboardRows() {
  const scenarioRows = Object.entries(PRESETS).map(([key, preset]) => {
    const computed = computeFromPreset(preset.values);
    return { key, label: SCENARIO_LABELS[key], product: preset.values.product, batch: preset.values.batch, good: preset.values.good, groups: { materials: computed.materials, labor: computed.labor, machine: computed.machine, indirect: computed.indirect, loss: computed.loss }, total: computed.total, unitCost: computed.unitCost, price: computed.unitCost / Math.max(.1, 1 - ((preset.values.margin || 0) / 100)), costPerProduced: computed.total / Math.max(1, preset.values.batch || 1) };
  });
  const current = currentData();
  scenarioRows.push({ key: 'current', label: SCENARIO_LABELS.current, product: $('product-name').value || 'Cenário atual', batch: current.batch, good: current.good, groups: current.groups, loss: current.loss, total: current.total, unitCost: current.unitCost, price: current.price, costPerProduced: current.costPerProduced });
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

  if ($('dash-comparison-title')) $('dash-comparison-title').textContent = METRIC_LABELS[metric];
  if (rows.length) {
    const avg = metricValues.reduce((a, b) => a + b, 0) / metricValues.length;
    const maxRow = rows[metricValues.indexOf(Math.max(...metricValues))];
    const minRow = rows[metricValues.indexOf(Math.min(...metricValues))];
    const range = minRow[metric] > 0 ? ((maxRow[metric] - minRow[metric]) / minRow[metric]) * 100 : 0;
    if ($('dash-kpi-avg')) $('dash-kpi-avg').textContent = money(avg);
    if ($('dash-kpi-avg-sub')) $('dash-kpi-avg-sub').textContent = `${rows.length} cenário(s) no filtro atual`;
    if ($('dash-kpi-max')) $('dash-kpi-max').textContent = money(maxRow[metric]);
    if ($('dash-kpi-max-sub')) $('dash-kpi-max-sub').textContent = maxRow.label;
    if ($('dash-kpi-min')) $('dash-kpi-min').textContent = money(minRow[metric]);
    if ($('dash-kpi-min-sub')) $('dash-kpi-min-sub').textContent = minRow.label;
    if ($('dash-kpi-range')) $('dash-kpi-range').textContent = percent(range);
  }

  if ($('dash-rows')) {
    $('dash-rows').innerHTML = rows.map(row => `<tr class="${row.key === 'current' ? 'is-current-row' : ''}"><td>${row.label}</td><td>${row.product}</td><td>${row.batch}</td><td>${row.good}</td><td>${money(row.total)}</td><td>${money(row.unitCost)}</td><td>${money(row.price)}</td><td>${percent(Math.min(100, (row.good / Math.max(1, row.batch)) * 100))}</td></tr>`).join('');
  }

  if (typeof Chart === 'undefined') return;

  if (canvasComparison) {
    const data = { labels: rows.map(row => row.label), datasets: [{ data: metricValues, backgroundColor: rows.map(row => row.key === 'current' ? CHART_COLORS.gold : CHART_COLORS.neutral), borderRadius: 4, maxBarThickness: 46 }] };
    if (dashComparisonChart) { dashComparisonChart.data = data; dashComparisonChart.update(); }
    else dashComparisonChart = new Chart(canvasComparison, { type: 'bar', data, options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => money(context.parsed.x) } } }, scales: { x: { ticks: { callback: value => money(value) }, grid: { color: '#d9e1d8' } }, y: { grid: { display: false } } } } });
  }

  if (canvasComposition) {
    const activeCats = Object.entries(dashCategoryFilters).filter(([, on]) => on).map(([key]) => key);
    const catLabels = { materials: 'Materiais', labor: 'Mão de obra', machine: 'Máquinas', indirect: 'Indiretos', loss: 'Perdas' };
    const datasets = activeCats.map(cat => ({ label: catLabels[cat], data: rows.map(row => row.groups[cat] || 0), backgroundColor: CHART_COLORS[cat] }));
    const data = { labels: rows.map(row => row.label), datasets };
    if (dashCompositionChart) { dashCompositionChart.data = data; dashCompositionChart.update(); }
    else dashCompositionChart = new Chart(canvasComposition, { type: 'bar', data, options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { callback: value => money(value) }, grid: { color: '#d9e1d8' } } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 9, font: { size: 10 } } }, tooltip: { callbacks: { label: context => `${context.dataset.label}: ${money(context.parsed.x)}` } } } } });
  }
}

$('dash-scenario')?.addEventListener('change', event => { dashScenarioFilter = event.target.value; renderDashboard(); });
$('dash-metric')?.addEventListener('change', event => { dashMetricFilter = event.target.value; renderDashboard(); });
$$('.dash-category-filters input[data-cat]').forEach(input => input.addEventListener('change', event => { dashCategoryFilters[event.target.dataset.cat] = event.target.checked; renderDashboard(); }));

document.addEventListener('appshell:tabchange', event => {
  if (event.detail.id === 'panel-dashboard') { renderDashboard(); dashComparisonChart?.resize(); dashCompositionChart?.resize(); }
  if (event.detail.id === 'panel-cenario') { compositionChart?.resize(); sensitivityChart?.resize(); scenarioChart?.resize(); }
});

renderDashboard();
