const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value || 0);
const moneyExact = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 2 }).format(value || 0);
const percent = value => `${(value || 0).toFixed(1).replace('.', ',')}%`;
const $ = id => document.getElementById(String(id).replace(/^#/, ''));
const $$ = selector => [...document.querySelectorAll(selector)];
let activePreset = 'urban'; let activeView = 'monthly'; let activeModal = 'vuc';

const fixedFields = ['fixed-vehicle', 'fixed-insurance', 'fixed-license', 'fixed-base', 'fixed-driver', 'fixed-other'];
const MODALS = {
  vuc: { label: 'VUC', fact: 'capacidade útil didática · 20 m³', capacity: 20 },
  van: { label: 'Van', fact: 'capacidade útil didática · 8 m³', capacity: 8 },
  truck: { label: 'Caminhão pequeno', fact: 'capacidade útil didática · 35 m³', capacity: 35 }
};

const PRESETS = {
  urban: {
    label: 'Cenário A · Janela urbana e baixa ocupação', title: 'Janela urbana e baixa ocupação', short: 'A · Janela urbana', modalKey: 'vuc', tool: 'VUC · ROTA URBANA',
    situation: 'Uma distribuidora de módulos de cozinha atende lojas do centro expandido de São Paulo. A prefeitura limita a circulação do VUC a uma janela de 6h às 10h e a rota concentra 14 paradas curtas, cada uma com ajudante e zona azul. O veículo sai com menos da metade da capacidade porque os pedidos pequenos não foram agrupados por região.',
    symptoms: ['Ocupação média de 48% de um baú de 20 m³', 'Carga/descarga e estacionamento somam R$ 135 por viagem, mais que combustível e manutenção juntos', 'Custo mensal de ~R$ 16,6 mil com 70% de custo fixo: o veículo custa caro mesmo parado'],
    question: 'Vale agrupar pedidos por região para subir a ocupação ou trocar o VUC por um veículo menor?',
    options: [['A', 'Consolidar pedidos por CEP e subir a ocupação para 70%'], ['B', 'Trocar por um veículo urbano menor e reduzir o fixo'], ['C', 'Negociar janela de entrega mais ampla com os lojistas']],
    result: 'Quando o fixo domina, o ganho está em ocupação e consolidação, não em negociar o preço do diesel.',
    values: { trips: 24, deliveries: 14, distance: 46, capacity: 20, utilization: 48, fixed: [5200, 1200, 300, 1800, 2600, 450], variable: [6.19, 5.2, .46, 0, 95, 40] }
  },
  regional: {
    label: 'Cenário B · Retorno vazio na rota regional', title: 'Retorno vazio na rota regional', short: 'B · Retorno vazio', modalKey: 'van', tool: 'VAN · ROTA REGIONAL',
    situation: 'Uma marcenaria de Jundiaí entrega kits de armários em cidades do interior, num raio de 70 km. A van sai cheia, descarrega seis clientes e volta praticamente vazia pelo mesmo caminho, pagando pedágio nos dois sentidos. Na média da viagem, a ocupação cai para 40%.',
    symptoms: ['140 km rodados por viagem para apenas 6 entregas', 'Combustível de ~R$ 88 e pedágio de R$ 38 por viagem; metade do trajeto roda sem carga', 'Custo por entrega de ~R$ 85, o maior entre os cenários de VUC e van'],
    question: 'Como aproveitar o retorno: coletar insumos do fornecedor, fechar rota circular ou cobrar frete por região?',
    options: [['A', 'Rota circular com coleta de insumos no retorno'], ['B', 'Zonear o frete e cobrar adicional acima de 50 km'], ['C', 'Terceirizar as cidades mais distantes']],
    result: 'A distância dobra o custo variável sem entregar mais: o retorno vazio é custo de rota, não de veículo.',
    values: { trips: 26, deliveries: 6, distance: 140, capacity: 8, utilization: 40, fixed: [3600, 700, 180, 1300, 2300, 0], variable: [6.19, 9.8, .30, 38, 30, 0] }
  },
  consolid: {
    label: 'Cenário C · Consolidar ou usar frete fracionado', title: 'Consolidar ou usar frete fracionado', short: 'C · Consolidação', modalKey: 'truck', tool: 'CAMINHÃO · PONTO DE EQUILÍBRIO',
    situation: 'A empresa despacha 12 cargas mensais de armários para uma rede de lojas. Uma transportadora oferece frete fracionado a R$ 85 por m³; o caminhão pequeno próprio tem fixo alto, mas leva 35 m³. Com 82% de ocupação o caminhão tem folga, mas abaixo de certo nível o fracionado passa a ser mais barato.',
    symptoms: ['Custo por m³ útil do caminhão próprio de ~R$ 63 contra R$ 85 do fracionado', 'Ponto de equilíbrio de ocupação próximo de 61%: abaixo disso o fracionado vence', 'Fixos de R$ 16,8 mil por mês, 77% do custo, independem do volume transportado'],
    question: 'Até quanto a ocupação pode cair antes de compensar contratar o frete fracionado?',
    options: [['A', 'Manter o caminhão próprio e garantir 65% de ocupação mínima'], ['B', 'Fracionar as cargas menores e manter o caminhão só nas cheias'], ['C', 'Vender o caminhão e terceirizar toda a operação']],
    result: 'O caminhão próprio ganha pelo volume: a decisão é um ponto de equilíbrio de ocupação, não uma preferência.',
    values: { trips: 12, deliveries: 18, distance: 120, capacity: 35, utilization: 82, fixed: [8400, 1800, 520, 2900, 3200, 0], variable: [6.19, 4.8, .68, 64, 120, 0] }
  },
  peak: {
    label: 'Cenário D · Pico sazonal no limite da frota', title: 'Pico sazonal no limite da frota', short: 'D · Pico sazonal', modalKey: 'vuc', tool: 'VUC · BLACK FRIDAY',
    situation: 'Na Black Friday os pedidos triplicam em três semanas. O único VUC roda 40 viagens no mês, com ajudantes contratados por diária e horas extras do motorista lançadas como custo fixo adicional. O baú sai com 88% de ocupação, mas a manutenção preventiva foi adiada para depois do pico.',
    symptoms: ['40 viagens no mês contra 24 no padrão (+67%)', 'R$ 3.200 de horas extras e diárias de ajudante, mais R$ 155 por viagem em carga e apoio', 'Custo mensal de ~R$ 24,6 mil contra cerca de R$ 15 mil no mês padrão; sem veículo reserva'],
    question: 'Para o próximo pico, vale alugar um segundo veículo ou terceirizar parte das rotas?',
    options: [['A', 'Alugar um VUC extra por 30 dias antes do pico'], ['B', 'Terceirizar as rotas mais longas para uma transportadora'], ['C', 'Estender a janela de entrega e limitar pedidos por dia']],
    result: 'A ocupação alta dilui o custo por entrega, mas o risco operacional cresce: uma quebra paralisa 100% das entregas.',
    values: { trips: 40, deliveries: 12, distance: 52, capacity: 20, utilization: 88, fixed: [5200, 1200, 300, 1800, 2600, 3200], variable: [6.19, 5.6, .50, 18, 110, 45] }
  },
  retry: {
    label: 'Cenário E · Entrega frustrada e reentrega', title: 'Entrega frustrada e reentrega', short: 'E · Reentrega', modalKey: 'vuc', tool: 'VUC · ÚLTIMA MILHA',
    situation: 'Em bairros residenciais, 12% das entregas falham porque o cliente não está em casa. Cada falha gera uma segunda tentativa no dia seguinte, ligação de reagendamento e quilometragem extra. O VUC roda 58 km por viagem e conclui só 8,8 das 10 entregas programadas.',
    symptoms: ['12% de entregas frustradas, cerca de 1,2 por viagem', 'R$ 85 por viagem em reagendamento, estacionamento e segunda tentativa', 'Custo por entrega concluída de ~R$ 83 contra ~R$ 63 se não houvesse falha'],
    question: 'O que reduz mais o custo: confirmar a entrega antes, ampliar a janela ou cobrar a segunda tentativa?',
    options: [['A', 'Confirmação por mensagem na véspera com horário agendado'], ['B', 'Cobrar taxa de reentrega por culpa do cliente'], ['C', 'Pontos de retirada (lockers) para pedidos sem confirmação']],
    result: 'Cada entrega frustrada carrega o custo da viagem inteira: reduzir falhas vale tanto quanto reduzir quilômetros.',
    values: { trips: 22, deliveries: 8.8, distance: 58, capacity: 20, utilization: 62, fixed: [5200, 1200, 300, 1800, 2500, 0], variable: [6.19, 6.2, .44, 0, 60, 85] }
  }
};

const CHART_COLORS = { fixed: '#6d7e9c', fuel: '#bb9a68', maint: '#7a9c85', trip: '#9b6d55', ink: '#101513', gold: '#c88b55', goldLight: '#efc493', muted: '#70786f', neutral: '#9bb0a0' };

function readNumber(id) { return Math.max(0, Number($(id).value) || 0); }
function sum(values) { return values.reduce((total, value) => total + value, 0); }
function formValues(overrides = {}) {
  return Object.assign({ fixed: fixedFields.map(readNumber), variable: [readNumber('variable-fuel-price'), readNumber('variable-efficiency'), readNumber('variable-maintenance'), readNumber('variable-toll'), readNumber('variable-loading'), readNumber('variable-other')], trips: readNumber('trips-month'), deliveries: readNumber('deliveries-trip'), distance: readNumber('distance-km'), capacity: readNumber('load-capacity'), utilization: readNumber('load-utilization') }, overrides);
}
function calcFromValues(v) {
  const fixed = sum(v.fixed); const fuel = v.distance / Math.max(.1, v.variable[1]) * v.variable[0]; const maintenance = v.distance * v.variable[2]; const variableTrip = fuel + maintenance + v.variable[3] + v.variable[4] + v.variable[5]; const trips = Math.max(1, v.trips); const deliveries = Math.max(1, v.deliveries) * trips; const monthly = fixed + variableTrip * trips; return { fixed, fuel, maintenance, variableTrip, trips, deliveries, monthly, trip: monthly / trips, delivery: monthly / deliveries, km: monthly / (Math.max(1, v.distance) * trips), capacityUsed: v.capacity * (v.utilization / 100), costM3: (monthly / trips) / Math.max(.1, v.capacity * v.utilization / 100), fixedShare: monthly ? fixed / monthly * 100 : 0 };
}
function currentData() { return calcFromValues(formValues()); }
function presetData(key) { const v = PRESETS[key].values; return calcFromValues({ fixed: v.fixed, variable: v.variable, trips: v.trips, deliveries: v.deliveries, distance: v.distance, capacity: v.capacity, utilization: v.utilization }); }

let dilutionChart, monthlyDoughnutChart, modalComparisonChart, scenarioChart, dashCompositionChart;

function renderDilutionChart() {
  if (typeof Chart === 'undefined') return;
  const canvas = $('dilutionChart'); if (!canvas) return;
  const current = Math.round(readNumber('deliveries-trip'));
  const labels = []; const values = []; const pointColors = []; const pointRadius = [];
  for (let deliveries = 1; deliveries <= 20; deliveries += 1) {
    const d = calcFromValues(formValues({ deliveries }));
    labels.push(String(deliveries));
    values.push(Number(d.delivery.toFixed(2)));
    const isCurrent = deliveries === current;
    pointColors.push(isCurrent ? CHART_COLORS.gold : CHART_COLORS.trip);
    pointRadius.push(isCurrent ? 7 : 2);
  }
  if ($('dilution-live')) $('dilution-live').textContent = `${readNumber('deliveries-trip')} entregas/viagem agora`;
  if (!dilutionChart) {
    dilutionChart = new Chart(canvas, { type: 'line', data: { labels, datasets: [{ label: 'Custo por entrega', data: values, borderColor: CHART_COLORS.trip, backgroundColor: 'rgba(155,109,85,.12)', fill: true, tension: .3, pointBackgroundColor: pointColors, pointRadius }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => moneyExact(context.parsed.y) } } }, scales: { x: { title: { display: true, text: 'Entregas por viagem' } }, y: { ticks: { callback: value => money(value) } } } } });
  } else {
    dilutionChart.data.labels = labels; dilutionChart.data.datasets[0].data = values; dilutionChart.data.datasets[0].pointBackgroundColor = pointColors; dilutionChart.data.datasets[0].pointRadius = pointRadius; dilutionChart.update();
  }
}

function renderMonthlyDoughnutChart(d) {
  if (typeof Chart === 'undefined') return;
  const canvas = $('monthlyDoughnutChart'); if (!canvas) return;
  const otherVariable = Math.max(0, (d.variableTrip - d.fuel - d.maintenance) * d.trips);
  const labels = ['Custos fixos', 'Combustível', 'Manutenção', 'Carga, pedágio e outros'];
  const values = [d.fixed, d.fuel * d.trips, d.maintenance * d.trips, otherVariable];
  const colors = [CHART_COLORS.fixed, CHART_COLORS.fuel, CHART_COLORS.maint, CHART_COLORS.trip];
  if (!monthlyDoughnutChart) {
    monthlyDoughnutChart = new Chart(canvas, { type: 'doughnut', data: { labels, datasets: [{ data: values, backgroundColor: colors, borderWidth: 0 }] }, options: { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => `${context.label}: ${money(context.parsed)}` } } } } });
  } else { monthlyDoughnutChart.data.datasets[0].data = values; monthlyDoughnutChart.update(); }
  if ($('doughnut-legend')) $('doughnut-legend').innerHTML = labels.map((label, index) => `<span><i class="legend-dot" style="background:${colors[index]}"></i>${label}</span>`).join('');
}

function renderScenarioChart() {
  if (typeof Chart === 'undefined') return;
  const canvas = $('scenarioChart'); if (!canvas) return;
  const keys = Object.keys(PRESETS);
  const values = keys.map(key => Number(presetData(key).delivery.toFixed(2)));
  const colors = keys.map(key => key === activePreset ? CHART_COLORS.gold : CHART_COLORS.neutral);
  const labels = keys.map(key => PRESETS[key].short);
  if (!scenarioChart) {
    scenarioChart = new Chart(canvas, { type: 'bar', data: { labels, datasets: [{ data: values, backgroundColor: colors, borderRadius: 4, maxBarThickness: 36 }] }, options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => moneyExact(context.parsed.x) } } }, scales: { x: { ticks: { callback: value => money(value) }, grid: { color: '#d9e1d8' } }, y: { grid: { display: false } } } } });
  } else { scenarioChart.data.datasets[0].data = values; scenarioChart.data.datasets[0].backgroundColor = colors; scenarioChart.update(); }
}

/* ===========================================================================
   DASHBOARD — filtros reais sobre cenário e indicador
   =========================================================================== */
const DASH_METRIC_LABELS = { monthly: 'Custo mensal', trip: 'Custo por viagem', km: 'Custo por km', delivery: 'Custo por entrega' };
let dashScenarioFilter = 'all';
let dashMetricFilter = 'monthly';

function rowFromData(key, label, sub, d) {
  return { key, label, sub, monthly: d.monthly, trip: d.trip, km: d.km, delivery: d.delivery, fixed: d.fixed, fuel: d.fuel * d.trips, maintenance: d.maintenance * d.trips, otherVar: Math.max(0, (d.variableTrip - d.fuel - d.maintenance) * d.trips), fixedShare: d.fixedShare };
}
function dashboardRows() {
  const rows = Object.keys(PRESETS).map(key => rowFromData(key, PRESETS[key].short, PRESETS[key].label, presetData(key)));
  rows.push(rowFromData('current', 'Atual (simulador)', `${MODALS[activeModal].label} · valores em edição`, currentData()));
  return rows;
}

function renderDashboard() {
  const canvasComparison = $('modalComparisonChart');
  const canvasComposition = $('dashCompositionChart');
  const allRows = dashboardRows();
  const rows = dashScenarioFilter === 'all' ? allRows : allRows.filter(row => row.key === dashScenarioFilter);
  const metric = dashMetricFilter;
  const metricValues = rows.map(row => row[metric]);
  const fmt = metric === 'km' || metric === 'delivery' ? moneyExact : money;

  if ($('dash-comparison-title')) $('dash-comparison-title').textContent = DASH_METRIC_LABELS[metric];
  if (rows.length) {
    const avg = metricValues.reduce((a, b) => a + b, 0) / metricValues.length;
    const maxRow = rows[metricValues.indexOf(Math.max(...metricValues))];
    const minRow = rows[metricValues.indexOf(Math.min(...metricValues))];
    const range = minRow[metric] > 0 ? ((maxRow[metric] - minRow[metric]) / minRow[metric]) * 100 : 0;
    $('dash-kpi-avg').textContent = fmt(avg);
    $('dash-kpi-avg-sub').textContent = `${rows.length} cenário(s) no filtro atual`;
    $('dash-kpi-max').textContent = fmt(maxRow[metric]);
    $('dash-kpi-max-sub').textContent = maxRow.label;
    $('dash-kpi-min').textContent = fmt(minRow[metric]);
    $('dash-kpi-min-sub').textContent = minRow.label;
    $('dash-kpi-range').textContent = percent(range);
  }

  $('comparison-body').innerHTML = rows.map(row => {
    const read = row.fixedShare >= 65 ? 'diluir fixos' : row.fuel / Math.max(1, row.monthly) >= .25 ? 'otimizar rota' : 'consolidar carga';
    return `<tr class="${row.key === 'current' ? 'is-current-row' : ''}"><td><strong>${row.label}</strong><small class="d-block text-secondary">${row.sub}</small></td><td>${money(row.monthly)}</td><td>${money(row.trip)}</td><td>${moneyExact(row.delivery)}</td><td>${moneyExact(row.km)}</td><td><span class="comparison-note">${read}</span></td></tr>`;
  }).join('');

  if (typeof Chart === 'undefined') return;

  if (canvasComparison) {
    const data = { labels: rows.map(row => row.label), datasets: [{ data: metricValues, backgroundColor: rows.map(row => row.key === 'current' ? CHART_COLORS.gold : CHART_COLORS.fixed), borderRadius: 4, maxBarThickness: 54 }] };
    if (modalComparisonChart) { modalComparisonChart.data = data; modalComparisonChart.update(); }
    else modalComparisonChart = new Chart(canvasComparison, { type: 'bar', data, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => fmt(context.parsed.y) } } }, scales: { x: { grid: { display: false } }, y: { ticks: { callback: value => money(value) } } } } });
    modalComparisonChart.options.plugins.tooltip.callbacks.label = context => fmt(context.parsed.y);
  }

  if (canvasComposition) {
    const data = {
      labels: rows.map(row => row.label),
      datasets: [
        { label: 'Fixos', data: rows.map(row => row.fixed), backgroundColor: CHART_COLORS.fixed },
        { label: 'Combustível', data: rows.map(row => row.fuel), backgroundColor: CHART_COLORS.fuel },
        { label: 'Manutenção', data: rows.map(row => row.maintenance), backgroundColor: CHART_COLORS.maint },
        { label: 'Outras variáveis', data: rows.map(row => row.otherVar), backgroundColor: CHART_COLORS.trip }
      ]
    };
    if (dashCompositionChart) { dashCompositionChart.data = data; dashCompositionChart.update(); }
    else dashCompositionChart = new Chart(canvasComposition, { type: 'bar', data, options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { callback: value => money(value) } } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 9, font: { size: 10 } } }, tooltip: { callbacks: { label: context => `${context.dataset.label}: ${money(context.parsed.y)}` } } } } });
  }
}

$('dash-scenario')?.addEventListener('change', event => { dashScenarioFilter = event.target.value; renderDashboard(); });
$('dash-metric')?.addEventListener('change', event => { dashMetricFilter = event.target.value; renderDashboard(); });

/* ===========================================================================
   CENÁRIO — briefing, decisão e cartões
   =========================================================================== */
function renderCase() {
  const p = PRESETS[activePreset];
  $('active-scenario').textContent = p.label;
  $('result-scenario').textContent = p.label;
  $('modal-select').value = activeModal;
  $('modal-fact').textContent = MODALS[activeModal].fact;
  $('case-panel').innerHTML = `<span class="chip chip-gold">${p.tool}</span><h3>${p.title}</h3><p>${p.situation}</p><ul class="briefing-list">${p.symptoms.map(item => `<li>${item}</li>`).join('')}</ul>`;
  $('decision-panel').innerHTML = `<h4>Pergunta de decisão</h4><p>${p.question}</p><h4>Alternativas em análise</h4><div class="decision-options">${p.options.map(([key, text]) => `<div><b>${key}</b>${text}</div>`).join('')}</div>`;
  $$('.scenario-card').forEach(card => card.classList.toggle('active', card.dataset.preset === activePreset));
}

function renderBreakdown(d) { const rows = activeView === 'monthly' ? [['Custos fixos', d.fixed, 'estrutura mensal', 'transport-fixed-fill'], ['Combustível', d.fuel * d.trips, 'consumo × viagens', 'transport-fuel-fill'], ['Manutenção', d.maintenance * d.trips, 'R$/km × distância', 'transport-maint-fill'], ['Pedágio + carga + outros', (d.variableTrip - d.fuel - d.maintenance) * d.trips, 'variáveis restantes', 'transport-trip-fill']] : activeView === 'trip' ? [['Fixo rateado', d.fixed / d.trips, 'fixos ÷ viagens', 'transport-fixed-fill'], ['Variáveis da rota', d.variableTrip, 'combustível + manutenção + viagem', 'transport-trip-fill'], ['Custo por viagem', d.trip, 'total mensal ÷ viagens', 'transport-fuel-fill']] : activeView === 'km' ? [['Fixo por km', d.fixed / (d.trips * Math.max(1, readNumber('distance-km'))), 'fixos ÷ km mensais', 'transport-fixed-fill'], ['Variável por km', d.variableTrip / Math.max(1, readNumber('distance-km')), 'variáveis ÷ km da rota', 'transport-maint-fill'], ['Custo total por km', d.km, 'mensal ÷ km mensais', 'transport-fuel-fill']] : [['Custo por viagem', d.trip, 'total ÷ viagens', 'transport-trip-fill'], ['Custo por entrega', d.delivery, 'total ÷ entregas', 'transport-fuel-fill'], ['Custo por m³ útil', d.costM3, 'viagem ÷ volume ocupado', 'transport-maint-fill']]; $('breakdown-title').textContent = activeView === 'monthly' ? 'Composição mensal' : activeView === 'trip' ? 'Composição por viagem' : activeView === 'km' ? 'Composição por km' : 'Composição por entrega'; const max = Math.max(...rows.map(row => row[1]), 1); $('breakdown-list').innerHTML = rows.map(([label, value, hint, fill]) => `<div class="breakdown-row"><span>${label}<small class="d-block text-secondary">${hint}</small></span><div class="breakdown-bar"><span class="${fill}" style="width:${Math.max(5, value / max * 100)}%"></span></div><strong>${moneyExact(value)}</strong></div>`).join(''); }

function renderOverview(d) {
  const distance = readNumber('distance-km'); const util = readNumber('load-utilization'); const cap = readNumber('load-capacity');
  $('ov-monthly').textContent = money(d.monthly);
  $('ov-monthly-sub').textContent = `${d.trips} viagens × ${readNumber('deliveries-trip')} entregas`;
  $('ov-trip').textContent = money(d.trip);
  $('ov-trip-sub').textContent = `fixo rateado ${money(d.fixed / d.trips)} + variável ${money(d.variableTrip)}`;
  $('ov-delivery').textContent = moneyExact(d.delivery);
  $('ov-delivery-sub').textContent = `${Math.round(d.deliveries)} entregas no mês · ${percent(d.fixedShare)} fixo`;
  $('ov-km').textContent = moneyExact(d.km);
  $('ov-km-sub').textContent = `${Math.round(distance * d.trips).toLocaleString('pt-BR')} km rodados no mês`;
  $('ov-m3').textContent = moneyExact(d.costM3);
  $('ov-m3-sub').textContent = `ocupação de ${util}% de ${cap} m³ (${(cap * util / 100).toFixed(1).replace('.', ',')} m³ úteis)`;
}

function renderResults() {
  const d = currentData();
  $('fixed-total').textContent = money(d.fixed); $('variable-total').textContent = money(d.variableTrip);
  $('metric-monthly').textContent = money(d.monthly); $('metric-trip').textContent = money(d.trip); $('metric-trip-detail').textContent = `${d.trips} viagens no período`;
  $('metric-delivery').textContent = moneyExact(d.delivery); $('metric-delivery-detail').textContent = `${readNumber('deliveries-trip')} entregas por viagem`;
  $('metric-km').textContent = moneyExact(d.km); $('metric-fixed-share').textContent = `${percent(d.fixedShare)} do custo é fixo`;
  $('formula-modal').textContent = MODALS[activeModal].label;
  renderBreakdown(d);
  let insight;
  if (d.fixedShare >= 58) insight = { title: 'O custo fixo merece ocupação.', text: 'Quando os fixos pesam, aumentar entregas por viagem ou a ocupação dilui o custo por entrega sem trocar o veículo.', action: 'Teste consolidação e ocupação.' };
  else if (d.fuel / d.monthly >= .25) insight = { title: 'Combustível é o principal alerta.', text: 'Distância, rendimento e preço por litro estão puxando a conta. Compare rotas e reduza deslocamentos vazios.', action: 'Compare custo por km e por rota.' };
  else if (readNumber('deliveries-trip') >= 8) insight = { title: 'A consolidação está ajudando.', text: 'Muitas entregas por viagem diluem fixos e variáveis. Preserve a ocupação sem comprometer o prazo.', action: 'Acompanhe entrega por viagem.' };
  else insight = { title: 'A operação está equilibrada.', text: 'Nenhum componente isolado domina o custo. Documente o período e acompanhe as variações da rota.', action: 'Salve este cenário como referência.' };
  $('insight-title').textContent = insight.title; $('insight-text').textContent = insight.text; $('insight-action').textContent = insight.action;
  $('formula-text').textContent = `Mensal = ${money(d.fixed)} de fixos + ${money(d.variableTrip)} por viagem × ${d.trips} viagens`;
  renderOverview(d);
  renderDilutionChart(); renderMonthlyDoughnutChart(d); renderScenarioChart();
  renderResolution(d);
  renderDashboard();
}

function applyPreset(name) {
  activePreset = name; const p = PRESETS[name]; const v = p.values; activeModal = p.modalKey;
  $('trips-month').value = v.trips; $('deliveries-trip').value = v.deliveries; $('distance-km').value = v.distance; $('load-capacity').value = v.capacity; $('load-utilization').value = v.utilization;
  fixedFields.forEach((id, index) => { $(id).value = v.fixed[index]; });
  $('variable-fuel-price').value = v.variable[0]; $('variable-efficiency').value = v.variable[1]; $('variable-maintenance').value = v.variable[2]; $('variable-toll').value = v.variable[3]; $('variable-loading').value = v.variable[4]; $('variable-other').value = v.variable[5];
  renderCase(); renderResults();
}

function exportCsv() { const d = currentData(); const rows = [['item','categoria','valor'],['Cenário','base',PRESETS[activePreset].label],['Modal','base',MODALS[activeModal].label],['Viagens por mês','base',d.trips],['Entregas por viagem','base',readNumber('deliveries-trip')],['Distância por viagem (km)','base',readNumber('distance-km')],['Custo fixo mensal','resultado',d.fixed],['Custo variável por viagem','resultado',d.variableTrip],['Custo mensal','resultado',d.monthly],['Custo por viagem','resultado',d.trip],['Custo por entrega','resultado',d.delivery],['Custo por km','resultado',d.km],...fixedFields.map(id=>[id,'fixo mensal',readNumber(id)]),['combustível','variável por viagem',readNumber('variable-fuel-price')],['rendimento','variável por viagem',readNumber('variable-efficiency')],['manutenção por km','variável por viagem',readNumber('variable-maintenance')],['pedágio','variável por viagem',readNumber('variable-toll')],['carga e descarga','variável por viagem',readNumber('variable-loading')],['outro variável','variável por viagem',readNumber('variable-other')]]; const csv=rows.map(row=>row.map(value=>`"${String(value).replaceAll('"','""')}"`).join(';')).join('\n'); const blob=new Blob([`﻿${csv}`],{type:'text/csv;charset=utf-8'}); const link=document.createElement('a'); link.href=URL.createObjectURL(blob); link.download='custo-transporte.csv'; link.click(); URL.revokeObjectURL(link.href); }

function renderResolution(d) {
  const section = $('resolution-section'); if (!section) return;
  d = d || currentData();
  const distance = readNumber('distance-km'); const efficiency = readNumber('variable-efficiency'); const fuelPrice = readNumber('variable-fuel-price'); const trips = d.trips; const deliveries = d.deliveries;
  section.innerHTML = `<div class="row g-4 align-items-end mb-4"><div class="col-lg-7"><div class="eyebrow">${PRESETS[activePreset].label}</div><p class="resolution-lead">A sequência abaixo usa o modal e os valores atuais do simulador. Troque distância, viagens ou custos e refaça a leitura.</p></div><div class="col-lg-5"><div class="resolution-final"><span>Custo por entrega</span><strong>${moneyExact(d.delivery)}</strong><small>${money(d.monthly)} no mês ÷ ${Math.round(deliveries)} entregas</small></div></div></div><div class="resolution-grid"><article class="resolution-step"><span class="resolution-step-number">01</span><h3>Some os custos fixos</h3><p>Veículo + seguro + licenciamento + base + motorista + outros.</p><div class="resolution-formula">${fixedFields.map(id => money(readNumber(id))).join(' + ')} = <strong>${money(d.fixed)}</strong></div></article><article class="resolution-step"><span class="resolution-step-number">02</span><h3>Calcule combustível</h3><p>Distância da viagem ÷ rendimento × preço do litro.</p><div class="resolution-formula">${distance} km ÷ ${efficiency} km/L × ${moneyExact(fuelPrice)} = <strong>${moneyExact(d.fuel)}</strong></div></article><article class="resolution-step"><span class="resolution-step-number">03</span><h3>Calcule manutenção</h3><p>Distância da rota × custo de manutenção por km.</p><div class="resolution-formula">${distance} km × ${moneyExact(readNumber('variable-maintenance'))}/km = <strong>${moneyExact(d.maintenance)}</strong></div></article><article class="resolution-step"><span class="resolution-step-number">04</span><h3>Forme a variável da viagem</h3><p>Combustível + manutenção + pedágio + carga/descarga + outros.</p><div class="resolution-formula">${moneyExact(d.fuel)} + ${moneyExact(d.maintenance)} + ${moneyExact(readNumber('variable-toll'))} + ${moneyExact(readNumber('variable-loading'))} + ${moneyExact(readNumber('variable-other'))} = <strong>${moneyExact(d.variableTrip)}</strong></div></article><article class="resolution-step"><span class="resolution-step-number">05</span><h3>Calcule o mês</h3><p>Fixos + variável por viagem × número de viagens.</p><div class="resolution-formula">${money(d.fixed)} + (${moneyExact(d.variableTrip)} × ${trips}) = <strong>${money(d.monthly)}</strong></div></article><article class="resolution-step"><span class="resolution-step-number">06</span><h3>Rateie a operação</h3><p>Divida o mensal por viagens, entregas e quilômetros da rota.</p><div class="resolution-formula">viagem: ${money(d.trip)} · entrega: ${moneyExact(d.delivery)} · km: <strong>${moneyExact(d.km)}</strong></div></article></div>`;
}

$$('.scenario-card').forEach(card => card.addEventListener('click', () => applyPreset(card.dataset.preset)));
$('modal-select').addEventListener('change', event => {
  activeModal = event.target.value;
  $('load-capacity').value = MODALS[activeModal].capacity;
  $('modal-fact').textContent = MODALS[activeModal].fact;
  renderResults();
});
$$('.view-tab').forEach(tab => tab.addEventListener('click', () => { activeView = tab.dataset.view; $$('.view-tab').forEach(item => item.classList.toggle('active', item === tab)); renderResults(); }));
$$('#transport-form input').forEach(input => input.addEventListener('input', renderResults));
$('#reset-preset').addEventListener('click', () => applyPreset(activePreset)); $('#export-csv').addEventListener('click', exportCsv); $('#print-report').addEventListener('click', () => window.print());

document.addEventListener('appshell:tabchange', event => {
  if (event.detail.id === 'panel-dashboard') { renderDashboard(); modalComparisonChart?.resize(); dashCompositionChart?.resize(); }
  if (event.detail.id === 'panel-cenario') { monthlyDoughnutChart?.resize(); dilutionChart?.resize(); scenarioChart?.resize(); }
});

const urlPreset = new URLSearchParams(window.location.search).get('cenario');
applyPreset(PRESETS[urlPreset] ? urlPreset : activePreset);
