const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value || 0);
const moneyExact = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value || 0);
const percent = value => `${(value || 0).toFixed(1).replace('.', ',')}%`;
const compactMoney = value => Math.abs(value) >= 1000 ? `R$ ${(value / 1000).toLocaleString('pt-BR')} mil` : `R$ ${value}`;
const ratioFmt = value => (value || 0).toFixed(2).replace('.', ',');
const $ = id => document.getElementById(String(id).replace(/^#/, ''));
const $$ = selector => [...document.querySelectorAll(selector)];
const escapeHtml = text => String(text).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/* ===========================================================================
   1) CENÁRIOS — cada um carrega custos do COQ + Pareto + Ishikawa + CEP
   =========================================================================== */
const categoryFields = {
  prevention: ['prevention-training', 'prevention-standard', 'prevention-fmea', 'prevention-other'],
  appraisal: ['appraisal-incoming', 'appraisal-process', 'appraisal-final', 'appraisal-other'],
  internal: ['internal-scrap', 'internal-rework', 'internal-stop', 'internal-other'],
  external: ['external-return', 'external-warranty', 'external-complaint', 'external-other']
};
const CAT_LABELS = { prevention: 'Prevenção', appraisal: 'Avaliação', internal: 'Falha interna', external: 'Falha externa' };
const CAT_COLORS = { prevention: '#7a9c85', appraisal: '#bb9a68', internal: '#c97858', external: '#a94d4e' };

const PRESETS = {
  doors: {
    label: 'Cenário A · Portas desalinhadas', scenario: 'Cenário A · Pareto', title: 'Portas desalinhadas na montagem', short: 'A · Portas', tool: 'PARETO + 5 PORQUÊS', star: 'sub-pareto', starLabel: 'Pareto',
    situation: 'Em um lote de cozinhas, as portas dos armários saíam desalinhadas depois da montagem final. A inspeção só flagrava o problema no fim, quando a correção exigia desmontar, reajustar dobradiças e muitas vezes refazer a furação.',
    symptoms: ['62 de 100 reclamações internas citam o mesmo defeito: porta desalinhada', 'Falhas internas + externas somam R$ 22.300, 66% do COQ de R$ 33.600', 'A inspeção final custa R$ 4.200, mas só detecta o erro depois da montagem'],
    question: 'Onde agir primeiro para reduzir o maior grupo de falhas sem aumentar a inspeção final?',
    options: [['A', 'Padronizar gabarito de furação e conferir a primeira peça'], ['B', 'Reforçar a inspeção final com mais um conferente'], ['C', 'Trocar o fornecedor de dobradiças']],
    result: 'O Pareto mostra que três defeitos concentram mais de 80% das ocorrências: atacar o desalinhamento libera a maior parte da perda.',
    values: { production: 120000, units: 1200, good: 1120, 'prevention-training': 1800, 'prevention-standard': 1200, 'prevention-fmea': 800, 'prevention-other': 0, 'appraisal-incoming': 2500, 'appraisal-process': 0, 'appraisal-final': 4200, 'appraisal-other': 800, 'internal-scrap': 7200, 'internal-rework': 5400, 'internal-stop': 2800, 'internal-other': 0, 'external-return': 3600, 'external-warranty': 2400, 'external-complaint': 900, 'external-other': 0 },
    pareto: { subject: 'Reclamações internas de montagem no lote de cozinhas (100 ocorrências registradas).', rows: [['Porta desalinhada', 62], ['Furação fora de esquadro', 14], ['Arranhão no acabamento', 9], ['Etiqueta trocada', 7], ['Ferragem faltante', 5], ['Outros', 3]] },
    ishikawa: { effect: 'Portas desalinhadas na montagem', causes: { metodo: ['Sem conferência da primeira peça após a furação', 'Sequência de regulagem de dobradiça varia por montador'], maquina: ['Gabarito de furação com folga nos pinos'], medicao: ['Sem escantilhão para verificar esquadro antes da montagem'], material: ['Dobradiças com furo de fixação fora do padrão'], maoDeObra: ['Montadores novos sem treinamento de regulagem'], meioAmbiente: ['Peças armazenadas na vertical empenam com a umidade'] } },
    cep: { characteristic: 'Distância entre furos de dobradiça (mm)', n: 5, rows: [[34.94, 34.98, 34.92, 34.97, 34.91], [34.93, 35.03, 35.08, 34.99, 34.96], [35.07, 34.95, 34.97, 34.96, 35], [35.01, 35.07, 34.93, 35.06, 34.99], [35.01, 34.93, 35.02, 35.03, 35.04], [35.07, 35, 35.03, 35.07, 35.05], [34.97, 34.92, 35.03, 35.15, 35], [34.95, 35.04, 34.96, 35.04, 35], [34.96, 35.05, 34.94, 34.99, 34.99], [35.02, 34.94, 35.07, 35, 34.94], [34.99, 34.89, 35.04, 35.02, 35.01], [34.96, 35.05, 34.98, 35, 34.95]] }
  },
  edge: {
    label: 'Cenário B · Fita de borda descolando', scenario: 'Cenário B · Ishikawa', title: 'Fita de borda descolando após a montagem', short: 'B · Fita de borda', tool: 'ISHIKAWA + 5W2H', star: 'sub-ishikawa', starLabel: 'Ishikawa',
    situation: 'Móveis entregues há duas semanas começaram a apresentar fita de borda soltando nas pontas. A fábrica retrabalha peças em estoque e atende chamados de garantia, mas cada área aponta uma causa diferente e nenhuma foi validada.',
    symptoms: ['Retrabalho de fita é a maior linha de falha interna: R$ 8.200 no período', 'Garantia e devolução já custam R$ 9.800 após a entrega', 'Falhas = 70% do COQ de R$ 35.700, com prevenção de apenas R$ 3.400'],
    question: 'Qual das hipóteses dos 6M deve ser testada primeiro para sustentar a ação corretiva?',
    options: [['A', 'Controlar temperatura da cola e pressão da coladeira'], ['B', 'Trocar o lote de fita e exigir certificado do fornecedor'], ['C', 'Ambientar as chapas antes da colagem']],
    result: 'O Ishikawa organiza as hipóteses; o 5W2H transforma a causa validada em ação com responsável e prazo.',
    values: { production: 135000, units: 1300, good: 1204, 'prevention-training': 1600, 'prevention-standard': 1100, 'prevention-fmea': 700, 'prevention-other': 0, 'appraisal-incoming': 2200, 'appraisal-process': 900, 'appraisal-final': 3600, 'appraisal-other': 600, 'internal-scrap': 3800, 'internal-rework': 8200, 'internal-stop': 2600, 'internal-other': 600, 'external-return': 2900, 'external-warranty': 5400, 'external-complaint': 1200, 'external-other': 300 },
    pareto: { subject: 'Ocorrências de retrabalho de borda registradas nas últimas 4 semanas (95 peças).', rows: [['Fita descolando nas pontas', 38], ['Excesso de cola na junta', 21], ['Fita desalinhada na quina', 14], ['Cor da fita divergente', 10], ['Arranhão na borda', 7], ['Outros', 5]] },
    ishikawa: { effect: 'Fita de borda soltando após a montagem', causes: { metodo: ['Tempo de prensagem varia entre turnos', 'Sem registro de parâmetros por lote de produção'], maquina: ['Aquecedor da coladeira sem regulagem confiável', 'Rolo de pressão desgastado'], medicao: ['Temperatura da cola nunca medida com termômetro'], material: ['Cola EVA com validade vencida', 'Fita com verso contaminado por pó'], maoDeObra: ['Treinamento incompleto sobre tempo de prensagem'], meioAmbiente: ['Galpão frio pela manhã reduz a aderência'] } },
    cep: { characteristic: 'Temperatura da cola na coladeira (°C)', n: 4, rows: [[193.2, 193.3, 195.6, 194.4], [197.3, 192.3, 195.6, 195.2], [193.5, 197.6, 192.9, 195.8], [193.8, 195, 193.2, 194.3], [194.2, 196.9, 197.2, 196.4], [191.5, 193.5, 195.2, 192.2], [193.3, 196.6, 191.6, 197.3], [193.5, 193.3, 193.7, 198.1], [194.5, 195.1, 190.7, 194.6], [193.3, 196.6, 196.4, 198.5]] }
  },
  drift: {
    label: 'Cenário C · Deriva na furação', scenario: 'Cenário C · CEP em tendência', title: 'Deriva dimensional na furação', short: 'C · Furação', tool: 'CEP · CARTA X̄-R', star: 'sub-cep', starLabel: 'CEP',
    situation: 'A furação de 8 mm passou a medir um pouco mais a cada lote porque a broca está desgastando. Nenhum ponto saiu do limite de controle ainda, mas a média vem subindo há sete lotes seguidos e a montagem já sente a folga nos pinos.',
    symptoms: ['Média do diâmetro acima da linha central em 7 lotes consecutivos, sem nenhum ponto fora do limite', 'Falhas custam só R$ 4.700 (19% do COQ de R$ 24.900): o problema ainda é evitável', 'Prevenção + avaliação somam R$ 20.200, o dobro do que se perde'],
    question: 'Vale trocar a broca e ajustar o dispositivo agora, antes de qualquer peça não conforme?',
    options: [['A', 'Trocar a broca e criar frequência de troca por m furado'], ['B', 'Esperar um ponto sair do limite para agir'], ['C', 'Aumentar a amostragem sem mudar o processo']],
    result: 'A regra de tendência sinaliza a causa especial antes do limite de controle: agir agora evita retrabalho e devolução.',
    values: { production: 160000, units: 1500, good: 1478, 'prevention-training': 2400, 'prevention-standard': 2600, 'prevention-fmea': 2600, 'prevention-other': 1600, 'appraisal-incoming': 2600, 'appraisal-process': 3600, 'appraisal-final': 3200, 'appraisal-other': 1600, 'internal-scrap': 2100, 'internal-rework': 1200, 'internal-stop': 500, 'internal-other': 0, 'external-return': 500, 'external-warranty': 300, 'external-complaint': 100, 'external-other': 0 },
    pareto: { subject: 'Não conformidades de furação nos últimos 12 lotes (71 ocorrências).', rows: [['Diâmetro acima da tolerância', 29], ['Furo fora de posição', 22], ['Furo sem profundidade', 9], ['Lasca na saída do furo', 7], ['Outros', 4]] },
    ishikawa: { effect: 'Diâmetro do furo crescendo lote a lote', causes: { metodo: ['Sem frequência definida para troca de broca'], maquina: ['Broca com desgaste progressivo na aresta de corte', 'Folga no mandril da furadeira múltipla'], medicao: ['Paquímetro sem calibração há 8 meses'], material: ['MDF de lote mais denso acelera o desgaste'], maoDeObra: ['Operador não registra a carta de controle'], meioAmbiente: ['Aquecimento da máquina ao longo do turno'] } },
    cep: { characteristic: 'Diâmetro do furo nominal de 8 mm (mm)', n: 5, rows: [[7.955, 7.98, 7.94, 7.97, 7.935], [7.946, 8.006, 8.041, 7.982, 7.964], [8.032, 7.961, 7.974, 7.967, 7.99], [7.995, 8.034, 7.951, 8.027, 7.986], [7.999, 7.95, 8.003, 8.006, 8.011], [8.038, 7.995, 8.012, 8.034, 8.024], [7.982, 7.953, 8.017, 8.086, 7.999], [7.973, 8.028, 7.978, 8.026, 8.002], [7.981, 8.038, 7.97, 8.001, 8.003], [8.022, 7.975, 8.053, 8.01, 7.972], [8.01, 7.95, 8.038, 8.024, 8.021], [7.992, 8.049, 8.007, 8.017, 7.99]] }
  },
  damage: {
    label: 'Cenário D · Avaria e devolução', scenario: 'Cenário D · CEP fora de controle', title: 'Avaria no transporte e devolução de cliente', short: 'D · Avaria', tool: 'PARETO + CEP', star: 'sub-pareto', starLabel: 'Pareto',
    situation: 'Clientes recusam entregas com cantos amassados e volumes faltando. O frete reverso e a reposição pesam mais que qualquer outro custo, e a altura dos volumes paletizados saiu de controle em um lote, comprometendo a estabilidade na carga.',
    symptoms: ['Falha externa = R$ 21.000, 64% do COQ total de R$ 32.900', 'Avaria na entrega responde por 43 de 100 motivos de devolução', 'Um lote de paletização rompeu o limite superior da carta X̄ (altura +12 mm)'],
    question: 'O maior retorno vem de proteger melhor o volume, estabilizar a paletização ou rever a transportadora?',
    options: [['A', 'Padronizar cantoneiras e altura máxima de pilha'], ['B', 'Auditar a transportadora e o manuseio na descarga'], ['C', 'Absorver as devoluções como custo do negócio']],
    result: 'Com 64% do COQ após a entrega, cada R$ 1 investido em embalagem e paletização evita vários R$ de frete reverso e reposição.',
    values: { production: 150000, units: 1400, good: 1330, 'prevention-training': 1000, 'prevention-standard': 800, 'prevention-fmea': 500, 'prevention-other': 0, 'appraisal-incoming': 1800, 'appraisal-process': 600, 'appraisal-final': 2400, 'appraisal-other': 300, 'internal-scrap': 2200, 'internal-rework': 1400, 'internal-stop': 900, 'internal-other': 0, 'external-return': 9800, 'external-warranty': 6200, 'external-complaint': 3100, 'external-other': 1900 },
    pareto: { subject: 'Motivos de devolução registrados pelo pós-venda no trimestre (100 ocorrências).', rows: [['Avaria na entrega (canto amassado)', 43], ['Volume faltante', 20], ['Entrega recusada por atraso', 14], ['Peça errada enviada', 9], ['Montagem insatisfatória', 10], ['Outros', 4]] },
    ishikawa: { effect: 'Avaria e devolução de móveis no transporte', causes: { metodo: ['Altura de pilha no pallet sem limite padronizado'], maquina: ['Máquina de strech com tensão irregular'], medicao: ['Sem checklist de conferência de volumes no carregamento'], material: ['Cantoneira de papelão fina para móveis pesados'], maoDeObra: ['Ajudantes de descarga sem orientação de manuseio'], meioAmbiente: ['Estradas de terra e chuva na rota rural'] } },
    cep: { characteristic: 'Altura do volume paletizado (mm)', n: 5, rows: [[1204, 1203, 1192, 1200, 1200], [1198, 1202, 1198, 1199, 1197], [1198, 1202, 1197, 1199, 1197], [1201, 1203, 1198, 1201, 1203], [1206, 1196, 1202, 1203, 1202], [1201, 1194, 1202, 1196, 1200], [1213, 1211, 1212, 1214, 1218], [1200, 1201, 1202, 1202, 1203], [1197, 1198, 1200, 1200, 1200], [1198, 1193, 1197, 1199, 1200]] }
  },
  supplier: {
    label: 'Cenário E · Chapas fora de especificação', scenario: 'Cenário E · Recebimento', title: 'Recebimento de chapas fora de especificação', short: 'E · Recebimento', tool: 'ISHIKAWA + CEP', star: 'sub-cep', starLabel: 'CEP',
    situation: 'O fornecedor de MDF passou a entregar chapas com espessura abaixo dos 18 mm nominais. A fábrica intensificou a inspeção de recebimento, parou a linha várias vezes para segregar lotes e já descartou chapas que não fecham no gabarito das ferragens.',
    symptoms: ['Avaliação consome R$ 15.100 (39% do COQ), puxada pela inspeção de recebimento de R$ 7.800', 'Paradas para segregar lotes custam R$ 4.800 e o refugo R$ 6.400', 'A carta X̄ de espessura saiu do limite inferior no último lote recebido'],
    question: 'É melhor inspecionar 100% no recebimento, exigir controle estatístico do fornecedor ou trocar de fornecedor?',
    options: [['A', 'Exigir carta CEP e certificado de espessura por lote'], ['B', 'Inspecionar 100% no recebimento por 3 meses'], ['C', 'Homologar um segundo fornecedor']],
    result: 'O CEP no recebimento mostra que a espessura está derivando; a evidência sustenta a negociação e reduz a inspeção 100%.',
    values: { production: 180000, units: 1600, good: 1500, 'prevention-training': 2000, 'prevention-standard': 1800, 'prevention-fmea': 1200, 'prevention-other': 500, 'appraisal-incoming': 7800, 'appraisal-process': 2400, 'appraisal-final': 3000, 'appraisal-other': 1900, 'internal-scrap': 6400, 'internal-rework': 3100, 'internal-stop': 4800, 'internal-other': 700, 'external-return': 1800, 'external-warranty': 1100, 'external-complaint': 600, 'external-other': 0 },
    pareto: { subject: 'Não conformidades de recebimento de chapas no trimestre (100 ocorrências).', rows: [['Espessura fora da tolerância', 36], ['Empenamento da chapa', 24], ['Inchaço de borda por umidade', 15], ['Laminado riscado', 12], ['Dimensão divergente da NF', 8], ['Outros', 5]] },
    ishikawa: { effect: 'Chapas de MDF fora da espessura especificada', causes: { metodo: ['Amostragem de recebimento por lote inteiro, sem plano estatístico'], maquina: ['Prensa do fornecedor com calibração variável'], medicao: ['Micrômetro sem padrão de referência no recebimento', 'Medição em um só ponto da chapa'], material: ['Fibra de menor densidade em lotes recentes'], maoDeObra: ['Conferente sem critério claro de aceitação'], meioAmbiente: ['Chapas descarregadas a céu aberto absorvem umidade'] } },
    cep: { characteristic: 'Espessura da chapa de MDF (mm)', n: 5, rows: [[18.1, 18.02, 18.05, 18.02, 18.01], [18.04, 18.01, 18.04, 18.08, 18.07], [18.05, 18.08, 18.05, 18.05, 18.03], [18.1, 18.04, 18.03, 18.1, 18.07], [18.01, 18.07, 18.06, 18.04, 18.01], [18.06, 18.03, 18.01, 18.05, 18.02], [18.01, 18, 18.1, 18, 18.03], [18.07, 18.04, 18.03, 18.06, 18.07], [17.99, 17.99, 18, 18.02, 18.08], [18.02, 18.02, 17.95, 18.06, 18.01], [18, 18.02, 17.98, 17.93, 18.02], [17.94, 17.92, 17.95, 17.99, 17.99]] }
  }
};
let activePreset = 'doors';

function readNumber(id) { const el = $(id); return el ? Math.max(0, Number(el.value) || 0) : 0; }
function computeFromValues(values) {
  const groups = Object.fromEntries(Object.entries(categoryFields).map(([cat, fields]) => [cat, fields.reduce((sum, id) => sum + (values[id] || 0), 0)]));
  return summarize(groups, values.production || 0, values.good || 1);
}
function summarize(groups, base, goodUnits) {
  const total = Object.values(groups).reduce((sum, value) => sum + value, 0);
  const failures = groups.internal + groups.external;
  const good = Math.max(1, goodUnits);
  return { groups, total, failures, base, good, percentProduction: base ? (total / base) * 100 : 0, failureShare: total ? (failures / total) * 100 : 0, perGoodUnit: total / good, index: (groups.prevention + groups.appraisal) / Math.max(1, failures) };
}
function currentData() {
  const groups = Object.fromEntries(Object.entries(categoryFields).map(([cat, fields]) => [cat, fields.reduce((sum, id) => sum + readNumber(id), 0)]));
  return summarize(groups, readNumber('production-base'), readNumber('good-units'));
}

if (typeof Chart !== 'undefined') {
  Chart.defaults.font.family = "'DM Sans', system-ui, sans-serif";
  Chart.defaults.color = '#5b655d';
}

/* ---------- Briefing, KPIs e simulação ---------- */
function renderCase() {
  const preset = PRESETS[activePreset];
  $('case-panel').innerHTML = `<span class="chip chip-gold">${preset.tool}</span><h3>${preset.title}</h3><p>${preset.situation}</p><ul class="briefing-list">${preset.symptoms.map(item => `<li>${item}</li>`).join('')}</ul>`;
  $('decision-panel').innerHTML = `<h4>Pergunta de decisão</h4><p>${preset.question}</p><h4>Alternativas em análise</h4><div class="decision-options">${preset.options.map(([key, text]) => `<div><b>${key}</b>${text}</div>`).join('')}</div><h4 style="margin-top:.9rem">Leitura esperada</h4><p style="margin:0">${preset.result}</p>`;
  $('result-scenario').textContent = preset.scenario;
  $('active-scenario').textContent = preset.label;
  $('tools-star').textContent = `Ferramenta-chave: ${preset.starLabel}`;
  $$('.scenario-card').forEach(card => card.classList.toggle('active', card.dataset.preset === activePreset));
  $$('.tools-subbar .app-tab').forEach(tab => tab.classList.toggle('preset-linked', tab.dataset.tabTarget === preset.star));
}

let compositionChartInstance = null;
let ovScenarioChartInstance = null;
function renderCharts(d) {
  if (typeof Chart === 'undefined') return;
  const values = Object.keys(categoryFields).map(cat => d.groups[cat]);
  if ($('compositionChart')) {
    if (compositionChartInstance) { compositionChartInstance.data.datasets[0].data = values; compositionChartInstance.update(); }
    else compositionChartInstance = new Chart($('compositionChart'), { type: 'doughnut', data: { labels: Object.values(CAT_LABELS), datasets: [{ data: values, backgroundColor: Object.values(CAT_COLORS), borderColor: '#fffdf8', borderWidth: 2 }] }, options: { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 9, font: { size: 11 } } }, tooltip: { callbacks: { label: context => `${context.label}: ${money(context.parsed)}` } } } } });
  }
  if ($('ovScenarioChart')) {
    const keys = Object.keys(PRESETS);
    const rows = keys.map(key => computeFromValues(PRESETS[key].values));
    const data = { labels: keys.map(key => PRESETS[key].short), datasets: Object.keys(categoryFields).map(cat => ({ label: CAT_LABELS[cat], data: rows.map(row => row.groups[cat]), backgroundColor: CAT_COLORS[cat], borderWidth: 0 })) };
    if (ovScenarioChartInstance) { ovScenarioChartInstance.data = data; ovScenarioChartInstance.update(); }
    else ovScenarioChartInstance = new Chart($('ovScenarioChart'), { type: 'bar', data, options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { callback: value => compactMoney(value) }, grid: { color: '#e3ded3' } } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 9, font: { size: 11 } } }, tooltip: { callbacks: { label: context => `${context.dataset.label}: ${money(context.parsed.y)}` } } } } });
    highlightActiveScenario();
  }
}
function highlightActiveScenario() {
  if (!ovScenarioChartInstance) return;
  const keys = Object.keys(PRESETS);
  const index = keys.indexOf(activePreset);
  ovScenarioChartInstance.data.datasets.forEach((dataset, di) => {
    dataset.backgroundColor = keys.map((_, i) => i === index ? CAT_COLORS[Object.keys(categoryFields)[di]] : `${CAT_COLORS[Object.keys(categoryFields)[di]]}66`);
  });
  ovScenarioChartInstance.update();
}

function renderResults() {
  const d = currentData();
  Object.entries(d.groups).forEach(([cat, total]) => { $(`${cat}-total`).textContent = money(total); });
  $('metric-total').textContent = money(d.total);
  $('metric-failure').textContent = money(d.failures);
  $('metric-failure-share').textContent = `${percent(d.failureShare)} do custo da qualidade`;
  $('metric-percent').textContent = percent(d.percentProduction);
  $('metric-unit').textContent = moneyExact(d.perGoodUnit);
  $('formula-total').textContent = money(d.total);
  $('ov-total').textContent = money(d.total);
  $('ov-percent').textContent = percent(d.percentProduction);
  $('ov-base').textContent = `sobre produção de ${money(d.base)}`;
  $('ov-failure').textContent = money(d.failures);
  $('ov-failure-share').textContent = `${percent(d.failureShare)} do COQ`;
  $('ov-unit').textContent = moneyExact(d.perGoodUnit);
  $('ov-good').textContent = `${readNumber('good-units')} unidades boas de ${readNumber('units-produced')}`;
  $('ov-index').textContent = ratioFmt(d.index);
  const rows = [['Prevenção', 'prevention', 'Investimento para evitar'], ['Avaliação', 'appraisal', 'Detecção e controle'], ['Falha interna', 'internal', 'Perda na fábrica'], ['Falha externa', 'external', 'Perda após a entrega']];
  $('breakdown-list').innerHTML = rows.map(([label, key, hint]) => `<div class="breakdown-row"><span>${label}<small class="d-block text-secondary">${hint}</small></span><div class="breakdown-bar"><span class="${key}-fill" style="width:${d.total ? (d.groups[key] / d.total) * 100 : 0}%"></span></div><strong>${money(d.groups[key])}</strong></div>`).join('');
  const insight = d.failureShare >= 55
    ? { title: 'A maior oportunidade está nas falhas.', text: 'O cenário paga mais para corrigir problemas do que para preveni-los. Use o Pareto para atacar a causa que concentra o maior custo.', action: 'Priorize a causa de maior impacto financeiro.' }
    : d.failureShare >= 30
      ? { title: 'O processo está em uma zona de atenção.', text: 'Prevenção e avaliação já aparecem, mas as falhas ainda pesam. Comprove com o CEP se o controle reduz a reincidência.', action: 'Compare o próximo lote e acompanhe a tendência.' }
      : { title: 'O controle está protegendo a margem.', text: 'Prevenção e avaliação são a maior parte do COQ e as falhas estão contidas. A disciplina agora é manter o indicador visível.', action: 'Mantenha o controle e revise os custos periodicamente.' };
  $('insight-title').textContent = insight.title;
  $('insight-text').textContent = insight.text;
  $('insight-action').textContent = insight.action;
  renderCharts(d);
  renderResolution(d);
  renderDashboard();
}

function renderResolution(d) {
  const section = $('resolution-section');
  if (!section) return;
  const val = id => money(readNumber(id));
  section.innerHTML = `<div class="row g-4 align-items-end mb-4"><div class="col-lg-7"><div class="eyebrow">Cenário atual</div><h2>Como o COQ foi apurado.</h2><p class="resolution-lead">A sequência usa os valores atuais do simulador. Edite um custo ou troque o cenário e a resolução é recalculada.</p></div><div class="col-lg-5"><div class="resolution-final"><span>Custo total da qualidade</span><strong>${money(d.total)}</strong><small>${percent(d.percentProduction)} da base de produção de ${money(d.base)}</small></div></div></div><div class="resolution-grid"><article class="resolution-step"><span class="resolution-step-number">01</span><h3>Defina a base</h3><p>Produção: <strong>${money(d.base)}</strong>. Produzidas: <strong>${readNumber('units-produced')}</strong>. Boas: <strong>${readNumber('good-units')}</strong>.</p><div class="resolution-formula">base = ${money(d.base)}</div></article><article class="resolution-step"><span class="resolution-step-number">02</span><h3>Some prevenção</h3><p>Treinamento + padrão + FMEA + outros.</p><div class="resolution-formula">${val('prevention-training')} + ${val('prevention-standard')} + ${val('prevention-fmea')} + ${val('prevention-other')} = <strong>${money(d.groups.prevention)}</strong></div></article><article class="resolution-step"><span class="resolution-step-number">03</span><h3>Some avaliação</h3><p>Recebimento + processo + final + calibração.</p><div class="resolution-formula">${val('appraisal-incoming')} + ${val('appraisal-process')} + ${val('appraisal-final')} + ${val('appraisal-other')} = <strong>${money(d.groups.appraisal)}</strong></div></article><article class="resolution-step"><span class="resolution-step-number">04</span><h3>Apure as falhas</h3><p>Falha interna + falha externa.</p><div class="resolution-formula">${money(d.groups.internal)} + ${money(d.groups.external)} = <strong>${money(d.failures)}</strong></div></article><article class="resolution-step"><span class="resolution-step-number">05</span><h3>Calcule o COQ</h3><p>Prevenção + avaliação + falhas.</p><div class="resolution-formula">${money(d.groups.prevention)} + ${money(d.groups.appraisal)} + ${money(d.groups.internal)} + ${money(d.groups.external)} = <strong>${money(d.total)}</strong></div></article><article class="resolution-step"><span class="resolution-step-number">06</span><h3>Interprete</h3><p>${d.failureShare >= 55 ? 'As falhas concentram a maior parcela: priorize a causa de maior custo.' : 'Prevenção e avaliação têm peso relevante; acompanhe a reincidência.'}</p><div class="resolution-formula">falhas ÷ COQ = <strong>${percent(d.failureShare)}</strong><br>(prev.+aval.) ÷ falhas = <strong>${ratioFmt(d.index)}</strong></div></article></div>`;
}

function exportCsv() {
  const d = currentData();
  const rows = [['item', 'categoria', 'valor'], ['Base de produção', 'base', readNumber('production-base')], ['Unidades produzidas', 'base', readNumber('units-produced')], ['Unidades boas', 'base', readNumber('good-units')], ...Object.entries(categoryFields).flatMap(([cat, fields]) => fields.map(id => [id, cat, readNumber(id)])), ['Custo total da qualidade', 'resultado', d.total], ['Falhas e perdas', 'resultado', d.failures], ['Percentual sobre produção', 'resultado', d.percentProduction.toFixed(2)], ['Custo por unidade boa', 'resultado', d.perGoodUnit.toFixed(2)]];
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(';')).join('\n');
  const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'apuracao-custo-da-qualidade.csv'; link.click(); URL.revokeObjectURL(link.href);
}

/* ===========================================================================
   2) PARETO — tabela editável, ordenação e regra 80/20 reais
   =========================================================================== */
let paretoRows = [];
let paretoChartInstance = null;

function renderParetoTable() {
  $('pareto-rows').innerHTML = paretoRows.map((row, index) => `<tr>
    <td><input type="text" data-field="label" data-index="${index}" value="${escapeHtml(row.label)}" aria-label="Tipo de defeito"></td>
    <td class="col-count"><input type="number" min="0" step="1" data-field="count" data-index="${index}" value="${row.count}" aria-label="Ocorrências"></td>
    <td class="col-remove">${paretoRows.length > 1 ? `<button type="button" class="row-remove" data-remove="${index}" aria-label="Remover linha">×</button>` : ''}</td>
  </tr>`).join('');
}
function paretoComputed() {
  const isOthers = row => String(row.label).trim().toLowerCase() === 'outros';
  const sorted = paretoRows.map(row => ({ ...row, count: Math.max(0, Number(row.count) || 0) })).sort((a, b) => (isOthers(a) - isOthers(b)) || (b.count - a.count));
  const total = sorted.reduce((sum, row) => sum + row.count, 0);
  let running = 0;
  const rows = sorted.map(row => { running += row.count; return { ...row, cumulative: total ? Number(((running / total) * 100).toFixed(1)) : 0 }; });
  const found = rows.findIndex(row => row.cumulative >= 80);
  return { rows, total, vitalCount: found >= 0 ? found + 1 : rows.length };
}
function renderParetoChart() {
  const { rows, total, vitalCount } = paretoComputed();
  const vital = rows.slice(0, vitalCount);
  const vitalOcc = vital.reduce((sum, row) => sum + row.count, 0);
  $('pareto-insight').innerHTML = total
    ? `<strong>Leitura 80/20</strong>${vitalCount} de ${rows.length} causas (${vital.map(row => escapeHtml(row.label)).join(', ')}) concentram ${vitalOcc} ocorrências — ${percent((vitalOcc / total) * 100)} do total. Priorize essas causas antes das demais.`
    : '<strong>Leitura 80/20</strong>Cadastre pelo menos uma ocorrência para calcular o Pareto.';
  if (typeof Chart === 'undefined') return;
  const data = { labels: rows.map(row => row.label), datasets: [
    { type: 'bar', label: 'Ocorrências', data: rows.map(row => row.count), backgroundColor: rows.map((_, i) => i < vitalCount ? '#c97858' : '#d9c3b4'), borderRadius: 4, order: 2, yAxisID: 'y' },
    { type: 'line', label: '% acumulado', data: rows.map(row => row.cumulative), borderColor: '#c88b55', backgroundColor: '#c88b55', pointBackgroundColor: '#c88b55', tension: .3, order: 1, yAxisID: 'y1' }
  ] };
  if (paretoChartInstance) { paretoChartInstance.data = data; paretoChartInstance.update(); return; }
  paretoChartInstance = new Chart($('paretoChart'), { data, options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, scales: { y: { beginAtZero: true, grid: { color: '#e3ded3' }, title: { display: true, text: 'ocorrências' } }, y1: { position: 'right', min: 0, max: 100, grid: { drawOnChartArea: false }, ticks: { callback: value => `${value}%` } }, x: { grid: { display: false }, ticks: { maxRotation: 40, minRotation: 0, font: { size: 10 } } } }, plugins: { legend: { display: false } } } });
}
function renderPareto() { renderParetoTable(); renderParetoChart(); }

$('pareto-rows').addEventListener('input', event => {
  const field = event.target.dataset.field; const index = Number(event.target.dataset.index);
  if (field === undefined || Number.isNaN(index)) return;
  paretoRows[index][field] = field === 'count' ? Number(event.target.value) : event.target.value;
  renderParetoChart();
});
$('pareto-rows').addEventListener('click', event => {
  const index = event.target.dataset.remove;
  if (index === undefined) return;
  paretoRows.splice(Number(index), 1);
  renderPareto();
});
$('pareto-add').addEventListener('click', () => { paretoRows.push({ label: 'Novo defeito', count: 0 }); renderPareto(); });

/* ===========================================================================
   3) ISHIKAWA — efeito e causas editáveis nas 6 categorias (6M)
   =========================================================================== */
const ISHIKAWA_CATEGORIES = [
  { key: 'metodo', label: 'Método', icon: '⚙', example: 'Sequência de prensagem variável entre turnos.' },
  { key: 'maquina', label: 'Máquina', icon: '◷', example: 'Aquecedor sem regulagem de temperatura.' },
  { key: 'medicao', label: 'Medição', icon: '⌕', example: 'Sem padrão de verificação da temperatura da cola.' },
  { key: 'material', label: 'Material', icon: '▦', example: 'Fita de borda fora do padrão de aderência.' },
  { key: 'maoDeObra', label: 'Mão de obra', icon: '✎', example: 'Treinamento incompleto sobre tempo de prensagem.' },
  { key: 'meioAmbiente', label: 'Meio ambiente', icon: '⌂', example: 'Temperatura ambiente instável no galpão.' }
];
let ishikawaCauses = {};

function renderIshikawa() {
  $('ishikawa-board').innerHTML = ISHIKAWA_CATEGORIES.map(cat => `
    <div class="ishikawa-card">
      <div class="ishikawa-card-head"><span class="cat-icon">${cat.icon}</span><h4>${cat.label}<span class="hint"><button type="button" class="hint-icon" aria-label="Ajuda sobre ${cat.label}">i</button><span class="hint-tip"><strong>O que entra aqui</strong>Causas relacionadas a ${cat.label.toLowerCase()} que podem explicar o efeito.<span class="hint-example"><b>Exemplo:</b> ${cat.example}</span></span></span></h4></div>
      <ul class="ishikawa-causes">${ishikawaCauses[cat.key].map((cause, index) => `<li><span>${escapeHtml(cause)}</span><button type="button" data-remove-cause="${cat.key}:${index}" aria-label="Remover causa">×</button></li>`).join('') || '<li style="opacity:.6">Nenhuma causa cadastrada ainda.</li>'}</ul>
      <div class="ishikawa-add"><input type="text" placeholder="Nova causa em ${cat.label.toLowerCase()}" data-add-cause="${cat.key}"><button type="button" class="btn-chip" data-add-cause-btn="${cat.key}">+ causa</button></div>
    </div>`).join('');
}
function addCause(key, input) {
  const value = (input.value || '').trim();
  if (value) { ishikawaCauses[key].push(value); renderIshikawa(); }
}
$('ishikawa-board').addEventListener('click', event => {
  const icon = event.target.closest('.hint-icon');
  if (icon) { event.stopPropagation(); icon.parentElement.classList.toggle('is-open'); return; }
  const removeKey = event.target.dataset.removeCause;
  if (removeKey) { const [cat, idx] = removeKey.split(':'); ishikawaCauses[cat].splice(Number(idx), 1); renderIshikawa(); return; }
  const addKey = event.target.dataset.addCauseBtn;
  if (addKey) addCause(addKey, $('ishikawa-board').querySelector(`input[data-add-cause="${addKey}"]`));
});
$('ishikawa-board').addEventListener('keydown', event => {
  const addKey = event.target.dataset.addCause;
  if (event.key !== 'Enter' || !addKey) return;
  event.preventDefault();
  addCause(addKey, event.target);
});
document.addEventListener('click', () => $$('.ishikawa-board .hint.is-open').forEach(hint => hint.classList.remove('is-open')));

/* ===========================================================================
   4) CEP — carta X̄-R real: limites calculados, ponto fora e tendência
   =========================================================================== */
const SPC_CONSTANTS = {
  2: { A2: 1.880, D3: 0, D4: 3.267 }, 3: { A2: 1.023, D3: 0, D4: 2.574 }, 4: { A2: 0.729, D3: 0, D4: 2.282 },
  5: { A2: 0.577, D3: 0, D4: 2.114 }, 6: { A2: 0.483, D3: 0, D4: 2.004 }, 8: { A2: 0.373, D3: 0.136, D4: 1.864 }, 10: { A2: 0.308, D3: 0.223, D4: 1.777 }
};
let cepSampleSize = 5;
let cepSubgroups = [];
let cepMeanChartInstance = null;
let cepRangeChartInstance = null;

function cepDecimals() { return Math.max(...cepSubgroups.flat().map(v => (String(v).split('.')[1] || '').length), 2); }
function renderCepTableHead() {
  $('cep-table').querySelector('thead').innerHTML = `<tr><th>Lote</th>${Array.from({ length: cepSampleSize }, (_, i) => `<th class="col-count">m${i + 1}</th>`).join('')}<th class="col-stat">X̄</th><th class="col-stat">R</th><th class="col-remove"></th></tr>`;
}
function renderCepRows() {
  const dec = Math.min(cepDecimals() + 1, 4);
  $('cep-rows').innerHTML = cepSubgroups.map((row, r) => {
    const mean = row.reduce((a, b) => a + b, 0) / row.length;
    const range = Math.max(...row) - Math.min(...row);
    return `<tr><td>Lote ${r + 1}</td>${row.map((value, c) => `<td><input type="number" step="any" data-row="${r}" data-col="${c}" value="${value}"></td>`).join('')}<td><input readonly value="${mean.toFixed(dec)}"></td><td><input readonly value="${range.toFixed(dec)}"></td><td>${cepSubgroups.length > 2 ? `<button type="button" class="row-remove" data-remove-cep="${r}" aria-label="Remover lote">×</button>` : ''}</td></tr>`;
  }).join('');
}
function cepStats() {
  const means = cepSubgroups.map(row => row.reduce((a, b) => a + b, 0) / row.length);
  const ranges = cepSubgroups.map(row => Math.max(...row) - Math.min(...row));
  const grandMean = means.reduce((a, b) => a + b, 0) / means.length;
  const rBar = ranges.reduce((a, b) => a + b, 0) / ranges.length;
  const c = SPC_CONSTANTS[cepSampleSize] || SPC_CONSTANTS[5];
  const uclX = grandMean + c.A2 * rBar, lclX = grandMean - c.A2 * rBar, uclR = c.D4 * rBar, lclR = c.D3 * rBar;
  let runFlag = null, runLen = 1, runSide = null;
  means.forEach((m, i) => {
    const side = m >= grandMean;
    runLen = (i > 0 && side === runSide) ? runLen + 1 : 1;
    runSide = side;
    if (runLen >= 7) runFlag = { side: side ? 'acima' : 'abaixo', length: runLen };
  });
  return { means, ranges, grandMean, rBar, uclX, lclX, uclR, lclR, outX: means.map(m => m > uclX || m < lclX), outR: ranges.map(r => r > uclR || r < lclR), runFlag };
}
function cepInterpret(s) {
  const outLots = s.outX.map((o, i) => o ? i + 1 : 0).filter(Boolean);
  const outRLots = s.outR.map((o, i) => o ? i + 1 : 0).filter(Boolean);
  if (outLots.length || outRLots.length) return { level: 'alert', text: `Processo fora de controle: ${outLots.length ? `média fora do limite no(s) lote(s) ${outLots.join(', ')}` : ''}${outLots.length && outRLots.length ? '; ' : ''}${outRLots.length ? `amplitude fora do limite no(s) lote(s) ${outRLots.join(', ')}` : ''}. Pare e investigue a causa especial antes do próximo lote.` };
  if (s.runFlag) return { level: 'warn', text: `Sinal de tendência: a média ficou ${s.runFlag.side} da linha central em ${s.runFlag.length} lotes consecutivos — há causa especial agindo mesmo sem romper o limite. Ajuste o processo agora.` };
  return { level: 'ok', text: 'Processo sob controle estatístico: pontos dentro dos limites e sem tendência relevante nos últimos lotes.' };
}
function flat(value, length) { return Array(length).fill(value); }
function lineChart(canvas, instance, data, beginAtZero) {
  if (instance) { instance.data = data; instance.update(); return instance; }
  return new Chart(canvas, { type: 'line', data, options: { responsive: true, maintainAspectRatio: false, scales: { x: { grid: { display: false } }, y: { grid: { color: '#e3ded3' }, beginAtZero } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 9, font: { size: 10 } } } } } });
}
function renderCepCharts() {
  const s = cepStats();
  const labels = cepSubgroups.map((_, i) => `Lote ${i + 1}`);
  const interp = cepInterpret(s);
  const signal = $('cep-signal');
  signal.textContent = interp.level === 'ok' ? 'Processo sob controle' : interp.level === 'warn' ? 'Tendência detectada' : 'Fora de controle';
  signal.className = `cep-signal ${interp.level}`;
  const dec = Math.min(cepDecimals() + 1, 4);
  $('cep-insight').innerHTML = `<strong>Leitura automática</strong>${interp.text}<br><small>LC X̄ = ${s.grandMean.toFixed(dec)} · LSC X̄ = ${s.uclX.toFixed(dec)} · LIC X̄ = ${s.lclX.toFixed(dec)} · R̄ = ${s.rBar.toFixed(dec)} · LSC R = ${s.uclR.toFixed(dec)}</small>`;
  if (typeof Chart === 'undefined') return;
  const pointColors = (values, flags, base) => values.map((_, i) => flags[i] ? '#a94d4e' : base);
  cepMeanChartInstance = lineChart($('cepMeanChart'), cepMeanChartInstance, { labels, datasets: [
    { label: 'X̄ (média do lote)', data: s.means, borderColor: '#6d7e9c', pointBackgroundColor: pointColors(s.means, s.outX, '#6d7e9c'), pointRadius: 4, tension: .15 },
    { label: 'LSC', data: flat(s.uclX, labels.length), borderColor: '#a94d4e', borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5 },
    { label: 'LC', data: flat(s.grandMean, labels.length), borderColor: '#8ea190', borderDash: [2, 3], pointRadius: 0, borderWidth: 1.5 },
    { label: 'LIC', data: flat(s.lclX, labels.length), borderColor: '#a94d4e', borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5 }
  ] }, false);
  cepRangeChartInstance = lineChart($('cepRangeChart'), cepRangeChartInstance, { labels, datasets: [
    { label: 'R (amplitude do lote)', data: s.ranges, borderColor: '#bb9a68', pointBackgroundColor: pointColors(s.ranges, s.outR, '#bb9a68'), pointRadius: 4, tension: .15 },
    { label: 'LSC', data: flat(s.uclR, labels.length), borderColor: '#a94d4e', borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5 },
    { label: 'LC', data: flat(s.rBar, labels.length), borderColor: '#8ea190', borderDash: [2, 3], pointRadius: 0, borderWidth: 1.5 },
    { label: 'LIC', data: flat(s.lclR, labels.length), borderColor: '#a94d4e', borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5 }
  ] }, true);
}
function renderCep() { renderCepTableHead(); renderCepRows(); renderCepCharts(); }
function adjustSubgroupSize(newSize) {
  cepSampleSize = newSize;
  cepSubgroups = cepSubgroups.map(row => {
    if (row.length >= newSize) return row.slice(0, newSize);
    const mean = row.reduce((a, b) => a + b, 0) / row.length;
    return [...row, ...Array(newSize - row.length).fill(Number(mean.toFixed(3)))];
  });
  $('cep-sample-size').value = String(newSize);
  renderCep();
}
$('cep-sample-size').addEventListener('change', event => adjustSubgroupSize(Number(event.target.value)));
$('cep-rows').addEventListener('input', event => {
  const row = event.target.dataset.row, col = event.target.dataset.col;
  if (row === undefined || col === undefined) return;
  cepSubgroups[Number(row)][Number(col)] = Number(event.target.value) || 0;
  const tr = event.target.closest('tr');
  const values = cepSubgroups[Number(row)];
  const dec = Math.min(cepDecimals() + 1, 4);
  const stats = tr.querySelectorAll('input[readonly]');
  stats[0].value = (values.reduce((a, b) => a + b, 0) / values.length).toFixed(dec);
  stats[1].value = (Math.max(...values) - Math.min(...values)).toFixed(dec);
  renderCepCharts();
});
$('cep-rows').addEventListener('click', event => {
  const index = event.target.dataset.removeCep;
  if (index === undefined) return;
  cepSubgroups.splice(Number(index), 1);
  renderCep();
});
$('cep-add-row').addEventListener('click', () => { cepSubgroups.push([...cepSubgroups[cepSubgroups.length - 1]]); renderCep(); });
$('cep-remove-row').addEventListener('click', () => { if (cepSubgroups.length > 2) { cepSubgroups.pop(); renderCep(); } });

function loadTools(preset) {
  paretoRows = preset.pareto.rows.map(([label, count]) => ({ label, count }));
  $('pareto-subject').textContent = preset.pareto.subject;
  ishikawaCauses = Object.fromEntries(ISHIKAWA_CATEGORIES.map(cat => [cat.key, [...(preset.ishikawa.causes[cat.key] || [])]]));
  $('ishikawa-effect-input').value = preset.ishikawa.effect;
  cepSampleSize = preset.cep.n;
  cepSubgroups = preset.cep.rows.map(row => [...row]);
  $('cep-sample-size').value = String(cepSampleSize);
  $('cep-subject').textContent = `Característica crítica: ${preset.cep.characteristic} · ${cepSubgroups.length} lotes de n = ${cepSampleSize}. Limites calculados a partir das suas amostras.`;
  renderPareto();
  renderIshikawa();
  renderCep();
}

/* ===========================================================================
   5) DASHBOARD — filtros de cenário, indicador e categorias
   =========================================================================== */
const METRICS = {
  total: { label: 'Custo total da qualidade', get: r => r.total, fmt: money },
  percent: { label: '% sobre a produção', get: r => r.percentProduction, fmt: percent },
  failures: { label: 'Falhas e perdas', get: r => r.failures, fmt: money },
  perGood: { label: 'Custo por unidade boa', get: r => r.perGoodUnit, fmt: moneyExact },
  index: { label: 'Índice prevenção × falha', get: r => r.index, fmt: ratioFmt }
};
let dashScenarioFilter = 'all';
let dashMetricFilter = 'total';
let dashCats = { prevention: true, appraisal: true, internal: true, external: true };
let dashComparisonChart = null;
let dashCompositionChart = null;

function dashboardRows() {
  const rows = Object.entries(PRESETS).map(([key, preset]) => ({ key, label: preset.short, tool: preset.starLabel, ...computeFromValues(preset.values) }));
  rows.push({ key: 'current', label: 'Atual (simulador)', tool: '—', ...currentData() });
  return rows;
}
function renderDashboard() {
  if (!$('dash-rows')) return;
  const all = dashboardRows();
  const rows = dashScenarioFilter === 'all' ? all : all.filter(row => row.key === dashScenarioFilter);
  const metric = METRICS[dashMetricFilter];
  const values = rows.map(metric.get);
  $('dash-comparison-title').textContent = metric.label;
  const max = Math.max(...values), min = Math.min(...values);
  $('dash-kpi-avg').textContent = metric.fmt(values.reduce((a, b) => a + b, 0) / values.length);
  $('dash-kpi-avg-sub').textContent = `${rows.length} cenário(s) no filtro atual`;
  $('dash-kpi-max').textContent = metric.fmt(max);
  $('dash-kpi-max-sub').textContent = rows[values.indexOf(max)].label;
  $('dash-kpi-min').textContent = metric.fmt(min);
  $('dash-kpi-min-sub').textContent = rows[values.indexOf(min)].label;
  $('dash-kpi-range').textContent = min > 0 ? percent(((max - min) / min) * 100) : '—';
  $('dash-rows').innerHTML = rows.map(row => `<tr class="${row.key === 'current' ? 'is-current-row' : ''}"><td>${row.label}</td><td>${row.tool}</td><td>${money(row.total)}</td><td>${percent(row.percentProduction)}</td><td>${money(row.failures)}</td><td>${moneyExact(row.perGoodUnit)}</td><td>${ratioFmt(row.index)}</td></tr>`).join('');
  if (typeof Chart === 'undefined') return;
  const cmp = { labels: rows.map(row => row.label), datasets: [{ data: values, backgroundColor: rows.map(row => row.key === 'current' ? '#c88b55' : '#9bb0a0'), borderRadius: 4, maxBarThickness: 40 }] };
  if (dashComparisonChart) { dashComparisonChart.data = cmp; dashComparisonChart.update(); }
  else dashComparisonChart = new Chart($('dashComparisonChart'), { type: 'bar', data: cmp, options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => metric.fmt(context.parsed.x) } } }, scales: { x: { ticks: { maxRotation: 0, callback: value => dashMetricFilter === 'index' || dashMetricFilter === 'percent' ? value : compactMoney(value) }, grid: { color: '#d9e1d8' } }, y: { grid: { display: false } } } } });
  dashComparisonChart.options.plugins.tooltip.callbacks.label = context => metric.fmt(context.parsed.x);
  dashComparisonChart.options.scales.x.ticks.callback = value => dashMetricFilter === 'index' || dashMetricFilter === 'percent' ? value : compactMoney(value);
  dashComparisonChart.update();
  const cats = Object.keys(dashCats).filter(cat => dashCats[cat]);
  const comp = { labels: rows.map(row => row.label), datasets: cats.map(cat => ({ label: CAT_LABELS[cat], data: rows.map(row => row.groups[cat]), backgroundColor: CAT_COLORS[cat] })) };
  if (dashCompositionChart) { dashCompositionChart.data = comp; dashCompositionChart.update(); }
  else dashCompositionChart = new Chart($('dashCompositionChart'), { type: 'bar', data: comp, options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { callback: value => compactMoney(value) }, grid: { color: '#d9e1d8' } } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 9, font: { size: 10 } } }, tooltip: { callbacks: { label: context => `${context.dataset.label}: ${money(context.parsed.y)}` } } } } });
}
$('dash-scenario').addEventListener('change', event => { dashScenarioFilter = event.target.value; renderDashboard(); });
$('dash-metric').addEventListener('change', event => { dashMetricFilter = event.target.value; renderDashboard(); });
$$('.dash-category-filters input[data-cat]').forEach(input => input.addEventListener('change', event => { dashCats[event.target.dataset.cat] = event.target.checked; renderDashboard(); }));

/* ===========================================================================
   6) Carregar cenário e inicialização
   =========================================================================== */
function applyPreset(name) {
  activePreset = name;
  const preset = PRESETS[name];
  Object.entries(preset.values).forEach(([key, value]) => {
    const id = key === 'production' ? 'production-base' : key === 'units' ? 'units-produced' : key === 'good' ? 'good-units' : key;
    if ($(id)) $(id).value = value;
  });
  renderCase();
  loadTools(preset);
  renderResults();
  const starTab = document.querySelector(`.tools-subbar .app-tab[data-tab-target="${preset.star}"]`);
  if (starTab && starTab.getAttribute('aria-selected') !== 'true') starTab.click();
}

$$('.scenario-card').forEach(card => card.addEventListener('click', () => applyPreset(card.dataset.preset)));
$$('#coq-form input').forEach(input => input.addEventListener('input', renderResults));
$('reset-preset').addEventListener('click', () => applyPreset(activePreset));
$('export-csv').addEventListener('click', exportCsv);
$('print-report').addEventListener('click', () => window.print());

document.addEventListener('appshell:tabchange', () => {
  [compositionChartInstance, ovScenarioChartInstance, paretoChartInstance, cepMeanChartInstance, cepRangeChartInstance, dashComparisonChart, dashCompositionChart].forEach(chart => chart && chart.resize());
});

applyPreset('doors');
