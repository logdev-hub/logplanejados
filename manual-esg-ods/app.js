const $ = id => document.getElementById(String(id).replace(/^#/, ''));
const $$ = selector => [...document.querySelectorAll(selector)];
const fmt = (value, digits = 2) => Number(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

const ODS = {
  8: { number: '08', kicker: 'Pessoas e operações', title: 'Trabalho decente e crescimento econômico', description: 'Na LOGPLANEJADOS, este ODS entra no desenho de postos seguros, na capacitação para qualidade e na responsabilidade de parceiros que participam da produção e da entrega.', commitment: 'Nenhuma meta operacional deve ser cumprida às custas da segurança das pessoas.', example: 'Treinar operadores em ergonomia, qualidade, transporte seguro e investigação de incidentes.', indicator: 'horas de treinamento · acidentes registráveis · cobertura de fornecedores avaliados', priority: 'alta', owner: 'gestão + RH + operações' },
  9: { number: '09', kicker: 'Processo e infraestrutura', title: 'Indústria, inovação e infraestrutura', description: 'A sustentabilidade ganha escala quando o processo reduz retrabalho, desperdício e deslocamento, usando dados para produzir melhor e entregar com mais confiabilidade.', commitment: 'Inovar para consumir menos recursos e gerar mais qualidade por unidade produzida.', example: 'Mapear perdas de corte, implantar manutenção preventiva e digitalizar rastreamento de pedidos e retornos.', indicator: 'refugo por unidade · OEE · entregas no prazo · processos digitalizados', priority: 'alta', owner: 'engenharia + operações + TI' },
  12: { number: '12', kicker: 'Materiais e resíduos', title: 'Consumo e produção responsáveis', description: 'O foco é reduzir perda na origem, escolher materiais com critério, prolongar a vida útil dos produtos e controlar o destino de resíduos e devoluções.', commitment: 'Usar materiais de forma eficiente e evitar que o fim da vida útil vire um ponto cego.', example: 'Segregar madeira, papelão, plástico e metais; medir reaproveitamento e estruturar logística reversa.', indicator: 'kg de resíduo por unidade · taxa de reciclagem · % de retornos com destino comprovado', priority: 'muito alta', owner: 'produção + qualidade + logística' },
  13: { number: '13', kicker: 'Energia e emissões', title: 'Ação contra a mudança global do clima', description: 'Energia de produção, armazenagem e transporte gera uma oportunidade de eficiência e resiliência. Comece medindo fonte, consumo e intensidade.', commitment: 'Reduzir a intensidade energética e conhecer as emissões relevantes da cadeia.', example: 'Acompanhar kWh por unidade, planejar rotas, reduzir ociosidade e avaliar fontes de energia.', indicator: 'kWh por unidade · combustível por entrega · emissões estimadas por rota', priority: 'alta', owner: 'operações + transportes + finanças' },
  16: { number: '16', kicker: 'Ética e controles', title: 'Paz, justiça e instituições eficazes', description: 'Decisões confiáveis precisam de critérios claros, registros, canal de relato e tratamento consistente de desvios, conflitos e fornecedores.', commitment: 'Construir uma operação íntegra, explicável e protegida contra retaliação.', example: 'Manter matriz de riscos, segregação de aprovações, canal de ética e investigação documentada.', indicator: 'relatos tratados · ações no prazo · fornecedores com cláusula de integridade', priority: 'alta', owner: 'direção + controladoria + jurídico' },
  17: { number: '17', kicker: 'Cadeia e colaboração', title: 'Parcerias e meios de implementação', description: 'A empresa só controla parte do impacto. Transportadores, fornecedores, recicladores e clientes precisam participar de padrões, dados e planos de melhoria.', commitment: 'Cooperar com a cadeia para que o resultado não termine na porta da empresa.', example: 'Homologar parceiros, compartilhar requisitos e medir cobertura de avaliações e ações corretivas.', indicator: 'fornecedores avaliados · parceiros homologados · planos de ação encerrados', priority: 'alta', owner: 'compras + operações + relacionamento' }
};

const TOPICS = {
  energy: ['Energia e emissões', 'Mede o impacto das máquinas, iluminação, armazém e transportes. Comece pelo consumo mensal e pela fonte de energia.', 'prioridade alta', 'kWh por unidade produzida'],
  materials: ['Materiais e origem', 'Chapas, madeira, ferragens e embalagens concentram decisões de compra, desperdício, durabilidade e rastreabilidade.', 'prioridade muito alta', '% de compras com critério ESG'],
  safety: ['Saúde e segurança', 'O trabalho em produção, armazenagem e transporte exige avaliação de risco, treinamento, ergonomia e investigação de incidentes.', 'núcleo de gestão', 'incidentes + ações no prazo'],
  ethics: ['Ética e integridade', 'Políticas só protegem a empresa quando são conhecidas, acessíveis e aplicadas com registro e não retaliação.', 'núcleo de gestão', '% de relatos tratados'],
  waste: ['Resíduos e circularidade', 'Meça a perda na origem, a segregação e o destino de madeira, papelão, plásticos, metais e produtos retornados.', 'prioridade muito alta', 'taxa de desvio de aterro'],
  suppliers: ['Fornecedores responsáveis', 'Compras influenciam material, mão de obra, prazo, origem e risco. Avalie a cadeia proporcionalmente ao impacto.', 'prioridade alta', '% de fornecedores avaliados'],
  customer: ['Cliente e produto', 'Qualidade, durabilidade, instrução de uso e reparabilidade reduzem devoluções e ampliam o ciclo de vida do produto.', 'prioridade média', 'retorno por causa + satisfação']
};

const ROADMAP = {
  1: ['01', 'Fundação', 'Entender e medir', 'Nomeie o responsável, mapeie processos, selecione temas materiais e construa a linha de base mínima para decisões.', ['inventário de dados e fontes', 'matriz de materialidade inicial', 'painel com linha de base'], 'coordenação ESG + líderes de processo', '33%'],
  2: ['02', 'Execução', 'Agir e controlar', 'Converta prioridades em metas, procedimentos e ações com orçamento, prazo, responsável e critério de aceite.', ['políticas e procedimentos publicados', 'metas anuais por tema', 'treinamento dos responsáveis'], 'líderes de processo + direção', '66%'],
  3: ['03', 'Evidência', 'Provar e melhorar', 'Revise os resultados, valide evidências, trate desvios e comunique o que foi alcançado e o que ainda precisa evoluir.', ['revisão de indicadores', 'auditoria ou verificação interna', 'plano de melhoria contínua'], 'comitê ESG + controladoria', '100%']
};

const POLICY_IDS = ['policyOne', 'policyTwo', 'policyThree', 'policyFour'];
const POLICY_NAMES = ['01 · Materiais, compras e fornecedores', '02 · Energia, água, resíduos e emissões', '03 · Pessoas, saúde e respeito', '04 · Ética, dados e prestação de contas'];

/* ---------------------------------------------------------------------------
   Perfis de empresa: cada um carrega TODOS os indicadores e destaca ODS,
   tema material, política e fase do plano mais relevantes.
--------------------------------------------------------------------------- */
const PROFILES = {
  resid: {
    num: 'A', label: 'Perfil A · Marcenaria sem controle de resíduos', short: 'A · Resíduos', tool: 'RESÍDUOS · ODS 12',
    title: 'Marcenaria sem controle de resíduos',
    situation: 'Uma marcenaria de 140 peças por mês joga retalhos de MDF, serragem, papelão e embalagens na mesma caçamba. O descarte é cobrado por viagem de caminhão e ninguém sabe o que é reaproveitável, o que contém pó de MDF e o que poderia ser vendido.',
    symptoms: ['15 kg de resíduo por unidade produzida, com só 10% reciclado', 'Apenas 2 dos 14 fornecedores foram avaliados em algum critério', 'Sem registro de retornos: 3 casos fechados no mês, sem destino comprovado'],
    question: 'Por onde começar para reduzir o descarte sem paralisar a produção?',
    options: [['A', 'Segregar na origem e firmar contrato de coleta de retalhos de MDF'], ['B', 'Revisar plano de corte para gerar menos sobra de chapa'], ['C', 'Medir por 30 dias antes de decidir qualquer investimento']],
    result: 'O ganho mais rápido está em medir e segregar: sem separar, nenhum resíduo ganha destino comprovado.',
    ods: 12, topic: 'waste', policy: 1, phase: 1,
    values: { production: 140, energy: 5200, water: 40, waste: 2100, recycled: 210, training: 8, suppliers: 2, 'suppliers-total': 14, reverse: 3 }
  },
  energia: {
    num: 'B', label: 'Perfil B · Fábrica com energia elevada', short: 'B · Energia', tool: 'ENERGIA · ODS 13',
    title: 'Fábrica com energia elevada',
    situation: 'Uma fábrica média trabalha com turno extra para atender picos de pedido. Compressores, coletor de pó e CNC ficam ligados entre lotes e o galpão é climatizado o dia todo. A conta de energia subiu mais que a produção.',
    symptoms: ['107 kWh por unidade, bem acima da referência ilustrativa de 90', 'Água em 0,42 m³ por unidade, com vazamentos não medidos', 'Cobertura de fornecedores em 80%, mas treinamento de apenas 0,13 h por unidade'],
    question: 'Qual ação reduz mais o kWh por unidade sem comprometer prazo de entrega?',
    options: [['A', 'Programar desligamento de compressor e exaustor entre lotes'], ['B', 'Concentrar o turno extra em lotes maiores e menos trocas'], ['C', 'Instalar medição por setor para achar o maior consumidor']],
    result: 'Em energia, o desperdício está na ociosidade entre lotes; medir por setor mostra onde agir primeiro.',
    ods: 13, topic: 'energy', policy: 1, phase: 2,
    values: { production: 900, energy: 96000, water: 380, waste: 5400, recycled: 3200, training: 120, suppliers: 48, 'suppliers-total': 60, reverse: 40 }
  },
  cadeia: {
    num: 'C', label: 'Perfil C · Recicla, mas a cadeia é cega', short: 'C · Cadeia', tool: 'FORNECEDORES · ODS 17',
    title: 'Recicla bem, mas a cadeia é cega',
    situation: 'A operação reciclou 86% dos resíduos e fecha bem os retornos, mas compra chapas e ferragens de dezenas de fornecedores sem qualquer critério ESG. Um cliente corporativo pediu comprovação de origem e a empresa não tem o que apresentar.',
    symptoms: ['Só 6 de 52 fornecedores avaliados: 12% de cobertura', 'Reciclagem de 86% e 55 retornos fechados mostram que o chão de fábrica funciona', 'Contrato do cliente corporativo em risco por falta de evidência de origem'],
    question: 'Como cobrir a cadeia de forma proporcional ao risco, sem avaliar os 52 fornecedores de uma vez?',
    options: [['A', 'Priorizar os fornecedores de chapas e ferragens por volume de compra'], ['B', 'Incluir critério ESG e cláusula de integridade no cadastro novo'], ['C', 'Exigir declaração de origem em todos e só depois auditar']],
    result: 'O risco está fora da porta da fábrica: avalie primeiro quem concentra volume e risco socioambiental.',
    ods: 17, topic: 'suppliers', policy: 0, phase: 2,
    values: { production: 480, energy: 24000, water: 190, waste: 2400, recycled: 2060, training: 150, suppliers: 6, 'suppliers-total': 52, reverse: 55 }
  },
  bench: {
    num: 'D', label: 'Perfil D · Benchmark com logística reversa', short: 'D · Benchmark', tool: 'REVERSA · ODS 12',
    title: 'Benchmark com logística reversa estruturada',
    situation: 'A empresa mantém um fluxo de retorno com triagem, reparo, doação e reciclagem, e cada caso fecha com evidência de destino. O treinamento é contínuo e os fornecedores são reavaliados anualmente. O desafio agora é manter o padrão ao crescer.',
    symptoms: ['92% de desvio de resíduos e 96 retornos fechados com evidência', 'Treinamento de 0,70 h por unidade, o mais alto entre os perfis', 'Energia de 35 kWh por unidade: eficiência já acima da referência'],
    question: 'O que fazer para manter o padrão quando o volume dobrar, sem perder a rastreabilidade?',
    options: [['A', 'Digitalizar o registro de retornos e destinos finais'], ['B', 'Definir metas anuais por tema e revisão trimestral'], ['C', 'Auditar internamente antes de comunicar os resultados']],
    result: 'Quem já está bem precisa transformar prática em sistema: meta, dono, evidência e revisão periódica.',
    ods: 12, topic: 'customer', policy: 3, phase: 3,
    values: { production: 600, energy: 21000, water: 120, waste: 1500, recycled: 1380, training: 420, suppliers: 40, 'suppliers-total': 42, reverse: 96 }
  },
  custodia: {
    num: 'E', label: 'Perfil E · Sob medida com cadeia de custódia', short: 'E · Custódia', tool: 'MATERIAIS · ODS 16',
    title: 'Sob medida com madeira certificada',
    situation: 'Um ateliê de móveis sob medida atende 60 projetos por mês, com madeira certificada e documentação de origem por obra. O volume é baixo, o resíduo por projeto é alto e o retorno de pós-venda é raro, mas o cliente exige rastreabilidade.',
    symptoms: ['11 de 12 fornecedores avaliados, com certificados arquivados por projeto', '15 kg de resíduo por projeto, embora 80% tenha destino', 'Apenas 8 casos reversos fechados: pouca experiência de pós-venda'],
    question: 'Como manter a cadeia de custódia confiável sem burocratizar cada projeto pequeno?',
    options: [['A', 'Padronizar um dossiê de origem por projeto, com modelo único'], ['B', 'Reduzir sobras com plano de corte por projeto'], ['C', 'Criar canal de pós-venda para registrar retornos desde o início']],
    result: 'Rastreabilidade vale como diferencial comercial: padronize o dossiê para que ela não vire custo por projeto.',
    ods: 16, topic: 'materials', policy: 0, phase: 3,
    values: { production: 60, energy: 3600, water: 30, waste: 900, recycled: 720, training: 64, suppliers: 11, 'suppliers-total': 12, reverse: 8 }
  }
};
let activeProfile = 'resid';

function renderODS(key) {
  const item = ODS[key]; $$('.ods-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.ods === String(key)));
  $('ods-number').textContent = item.number; $('ods-kicker').textContent = item.kicker; $('ods-title').textContent = item.title; $('ods-description').textContent = item.description; $('ods-commitment').textContent = item.commitment; $('ods-example').textContent = item.example; $('ods-indicator').textContent = item.indicator; $('ods-priority').textContent = item.priority; $('ods-owner').textContent = item.owner;
}

function renderTopic(key) {
  const item = TOPICS[key]; $$('.matrix-point').forEach(point => point.classList.toggle('active', point.dataset.topic === key)); $('topic-title').textContent = item[0]; $('topic-text').textContent = item[1]; $('topic-priority').textContent = item[2]; $('topic-metric').textContent = item[3];
}

function renderRoadmap(phase) {
  const item = ROADMAP[phase]; $$('.road-step').forEach(step => step.classList.toggle('active', step.dataset.phase === String(phase)));
  $('road-number').textContent = item[0]; $('road-kicker').textContent = item[1]; $('road-title').textContent = item[2]; $('road-description').textContent = item[3]; $('deliverable-one').textContent = item[4][0]; $('deliverable-two').textContent = item[4][1]; $('deliverable-three').textContent = item[4][2]; $('road-owner').textContent = item[5]; $('road-progress').style.width = item[6];
}

/* ---------------------------- Indicadores ---------------------------- */
const INPUT_IDS = ['production', 'energy', 'water', 'waste', 'recycled', 'training', 'suppliers', 'suppliers-total', 'reverse'];

function dataFrom(v) {
  const production = Math.max(1, Number(v.production) || 1);
  const energy = Math.max(0, Number(v.energy) || 0);
  const water = Math.max(0, Number(v.water) || 0);
  const waste = Math.max(0, Number(v.waste) || 0);
  const recycled = Math.min(waste, Math.max(0, Number(v.recycled) || 0));
  const training = Math.max(0, Number(v.training) || 0);
  const suppliers = Math.max(0, Number(v.suppliers) || 0);
  const suppliersTotal = Math.max(1, Number(v['suppliers-total']) || 1);
  const reverse = Math.max(0, Number(v.reverse) || 0);
  return { production, energy, water, waste, recycled, training, suppliers, suppliersTotal, reverse, energyUnit: energy / production, waterUnit: water / production, recyclingRate: waste ? recycled / waste * 100 : 0, supplierCoverage: Math.min(100, suppliers / suppliersTotal * 100), trainingUnit: training / production, wasteUnit: waste / production };
}

function metricData() {
  const v = {}; INPUT_IDS.forEach(id => { v[id] = $(id).value; });
  return dataFrom(v);
}

const ESG_CHART_LABELS = ['Energia / unidade', 'Água / unidade', 'Resíduos reciclados', 'Cobertura de fornecedores', 'Treinamento / unidade', 'Fechamento reverso'];
const ESG_SHORT_LABELS = ['Energia', 'Água', 'Reciclagem', 'Fornecedores', 'Treinamento', 'Reverso'];
const ESG_CHART_COLORS = ['#7a9c85', '#6d7e9c', '#c88b55', '#a94d4e', '#7a9c85', '#6d7e9c'];
let esgRadarChart = null;
let esgBarChart = null;
let profileChart = null;

function normalizedIndicators(d) {
  return [
    Math.min(100, d.energyUnit / 90 * 100),
    Math.min(100, d.waterUnit / .95 * 100),
    Math.min(100, d.recyclingRate),
    Math.min(100, d.supplierCoverage),
    Math.min(100, d.trainingUnit / .8 * 100),
    Math.min(100, d.reverse / 80 * 100)
  ];
}

/* Quanto maior, melhor: energia e água são invertidas (menor consumo = melhor). */
function goodness(d) {
  const n = normalizedIndicators(d);
  return [100 - n[0], 100 - n[1], n[2], n[3], n[4], n[5]];
}
const scoreOf = d => goodness(d).reduce((a, b) => a + b, 0) / 6;

const INSIGHTS = [
  { title: 'A energia por unidade é o ponto fraco.', text: 'O consumo por unidade está acima da referência. Meça por setor, desligue equipamentos ociosos entre lotes e concentre turnos extras em lotes maiores.', action: 'Instale medição por setor e fixe uma meta de kWh por unidade.' },
  { title: 'O consumo de água merece atenção.', text: 'A intensidade de água está alta. Procure vazamentos, reuso em lavagem e acabamento e medição por processo.', action: 'Faça um mapa de pontos de consumo de água.' },
  { title: 'Os resíduos não têm destino comprovado.', text: 'Pouco do que a operação descarta é reciclado. Segregue na origem, contrate coleta e registre o destino final.', action: 'Comece segregando madeira, papelão e metais.' },
  { title: 'A cadeia de fornecedores está descoberta.', text: 'Poucos fornecedores ativos foram avaliados. Priorize por volume e risco, inclua critério ESG no cadastro e peça evidências.', action: 'Avalie primeiro os fornecedores de maior volume.' },
  { title: 'Falta investimento em pessoas.', text: 'As horas de treinamento por unidade são baixas. Qualidade, segurança e ESG dependem de gente capacitada.', action: 'Defina um plano anual de capacitação por função.' },
  { title: 'A logística reversa fecha poucos casos.', text: 'Poucos retornos terminam com evidência de destino final. Estruture triagem, reparo, doação ou reciclagem com registro.', action: 'Defina o fluxo de retorno e o responsável por caso.' }
];

function renderEsgCharts(d) {
  if (typeof Chart === 'undefined' || !$('esg-radar-chart') || !$('esg-bar-chart')) return;
  const values = normalizedIndicators(d);
  const reference = ESG_CHART_LABELS.map(() => 70);
  const gridColor = '#cdd7cc';
  const tickColor = '#4a584d';
  const legendLabels = { color: tickColor, font: { size: 11 }, boxWidth: 10 };

  if (!esgRadarChart) {
    esgRadarChart = new Chart($('esg-radar-chart').getContext('2d'), {
      type: 'radar',
      data: { labels: ESG_SHORT_LABELS, datasets: [
        { label: 'Indicadores atuais', data: values, borderColor: '#c88b55', backgroundColor: 'rgba(200,139,85,.25)', pointBackgroundColor: '#8b6138', borderWidth: 2 },
        { label: 'Referência ilustrativa (70)', data: reference, borderColor: '#6d7e9c', borderDash: [5, 4], backgroundColor: 'rgba(109,126,156,.08)', pointRadius: 0, borderWidth: 1.5 }
      ] },
      options: { responsive: true, maintainAspectRatio: false,
        scales: { r: { min: 0, max: 100, ticks: { stepSize: 20, color: tickColor, backdropColor: 'transparent' }, grid: { color: gridColor }, angleLines: { color: gridColor }, pointLabels: { color: '#2d382f', font: { size: 11 } } } },
        plugins: { legend: { position: 'bottom', labels: legendLabels } } }
    });
  } else { esgRadarChart.data.datasets[0].data = values; esgRadarChart.update(); }

  if (!esgBarChart) {
    esgBarChart = new Chart($('esg-bar-chart').getContext('2d'), {
      type: 'bar',
      data: { labels: ESG_SHORT_LABELS, datasets: [
        { label: 'Indicador atual (normalizado)', data: values, backgroundColor: ESG_CHART_COLORS, borderRadius: 4 },
        { label: 'Referência ilustrativa (70)', type: 'line', data: reference, borderColor: '#a94d4e', borderDash: [6, 4], borderWidth: 2, pointRadius: 0, fill: false }
      ] },
      options: { responsive: true, maintainAspectRatio: false,
        scales: { x: { ticks: { color: tickColor, font: { size: 11 } }, grid: { display: false } }, y: { min: 0, max: 100, ticks: { color: tickColor }, grid: { color: gridColor } } },
        plugins: { legend: { position: 'bottom', labels: legendLabels } } }
    });
  } else { esgBarChart.data.datasets[0].data = values; esgBarChart.update(); }
}

function renderProfileChart() {
  if (typeof Chart === 'undefined' || !$('profile-chart')) return;
  const keys = Object.keys(PROFILES);
  const scores = keys.map(key => Number(scoreOf(dataFrom(PROFILES[key].values)).toFixed(1)));
  const colors = keys.map(key => key === activeProfile ? '#c88b55' : '#9bb0a0');
  const data = { labels: keys.map(key => PROFILES[key].short), datasets: [{ data: scores, backgroundColor: colors, borderRadius: 4, maxBarThickness: 38 }] };
  if (profileChart) { profileChart.data = data; profileChart.update(); return; }
  profileChart = new Chart($('profile-chart'), {
    type: 'bar', data,
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => `Índice ${fmt(context.parsed.x, 1)}` } } }, scales: { x: { min: 0, max: 100, ticks: { color: '#4a584d' }, grid: { color: '#cdd7cc' } }, y: { ticks: { color: '#2d382f', font: { size: 11 } }, grid: { display: false } } } }
  });
}

function renderMetrics() {
  const d = metricData();
  $('metric-energy').textContent = fmt(d.energyUnit, 1); $('metric-water').textContent = fmt(d.waterUnit, 2); $('metric-waste').textContent = `${fmt(d.recyclingRate, 1)}%`; $('metric-suppliers').textContent = `${fmt(d.supplierCoverage, 0)}%`; $('metric-training').textContent = fmt(d.trainingUnit, 2); $('metric-reverse').textContent = d.reverse.toLocaleString('pt-BR');
  $('bar-energy').style.width = `${Math.min(100, d.energyUnit / 90 * 100)}%`; $('bar-water').style.width = `${Math.min(100, d.waterUnit / .95 * 100)}%`; $('bar-waste').style.width = `${Math.min(100, d.recyclingRate)}%`; $('bar-suppliers').style.width = `${Math.min(100, d.supplierCoverage)}%`; $('bar-training').style.width = `${Math.min(100, d.trainingUnit / .8 * 100)}%`; $('bar-reverse').style.width = `${Math.min(100, d.reverse / 80 * 100)}%`;

  const good = goodness(d);
  const weakIndex = good.indexOf(Math.min(...good));
  const score = scoreOf(d);
  $('ov-score').textContent = fmt(score, 0);
  $('ov-score-sub').textContent = score >= 70 ? 'acima da referência ilustrativa de 70' : 'abaixo da referência ilustrativa de 70';
  $('ov-energy').textContent = fmt(d.energyUnit, 1);
  $('ov-waste').textContent = `${fmt(d.recyclingRate, 0)}%`;
  $('ov-waste-sub').textContent = `${fmt(d.wasteUnit, 1)} kg de resíduo por unidade`;
  $('ov-chain').textContent = `${fmt(d.supplierCoverage, 0)}%`;
  $('ov-chain-sub').textContent = `${d.suppliers} de ${d.suppliersTotal} fornecedores avaliados`;
  $('ov-weak').textContent = ESG_CHART_LABELS[weakIndex].replace(' / unidade', '');
  $('ov-weak-sub').textContent = `pontuação ${fmt(good[weakIndex], 0)} de 100`;
  const insight = INSIGHTS[weakIndex];
  $('insight-title').textContent = insight.title; $('insight-text').textContent = insight.text; $('insight-action').textContent = insight.action;
  renderEsgCharts(d);
  renderProfileChart();
}

function renderFocus() {
  const p = PROFILES[activeProfile];
  const ods = ODS[p.ods];
  $('focus-row').innerHTML = `<div class="focus-card"><span>ODS em foco</span><strong>${ods.number} · ${ods.title}</strong><button type="button" class="focus-link" data-focus-tab="panel-ods">Ver ODS e materialidade →</button></div>
    <div class="focus-card"><span>Tema material</span><strong>${TOPICS[p.topic][0]}</strong><small>${TOPICS[p.topic][3]}</small></div>
    <div class="focus-card"><span>Política recomendada</span><strong>${POLICY_NAMES[p.policy]}</strong><button type="button" class="focus-link" data-focus-tab="panel-politicas">Ver políticas e plano →</button></div>
    <div class="focus-card"><span>Fase do plano</span><strong>${ROADMAP[p.phase][0]} · ${ROADMAP[p.phase][2]}</strong><small>${ROADMAP[p.phase][5]}</small></div>`;
}

function highlightFocus() {
  const p = PROFILES[activeProfile];
  $$('.ods-tab').forEach(tab => tab.classList.toggle('focus-mark', tab.dataset.ods === String(p.ods)));
  $$('.matrix-point').forEach(point => point.classList.toggle('focus-mark', point.dataset.topic === p.topic));
  POLICY_IDS.forEach((id, index) => {
    const panel = $(id);
    const button = document.querySelector(`[data-bs-target="#${id}"]`);
    if (button) button.classList.toggle('focus-mark', index === p.policy);
    if (index === p.policy && panel && !panel.classList.contains('show') && typeof bootstrap !== 'undefined') bootstrap.Collapse.getOrCreateInstance(panel, { toggle: false }).show();
  });
}

function renderCase() {
  const p = PROFILES[activeProfile];
  $('case-panel').innerHTML = `<span class="chip chip-gold">${p.tool}</span><h3>${p.title}</h3><p>${p.situation}</p><ul class="briefing-list">${p.symptoms.map(item => `<li>${item}</li>`).join('')}</ul>`;
  $('decision-panel').innerHTML = `<h4>Pergunta de decisão</h4><p>${p.question}</p><h4>Alternativas em análise</h4><div class="decision-options">${p.options.map(([key, text]) => `<div><b>${key}</b>${text}</div>`).join('')}</div><h4 style="margin-top:.9rem">Leitura</h4><p class="mb-0">${p.result}</p>`;
  $('active-scenario').textContent = p.label;
  $('result-scenario').textContent = p.label.split(' · ')[0];
  $$('.scenario-card').forEach(card => card.classList.toggle('active', card.dataset.preset === activeProfile));
}

function applyProfile(key) {
  activeProfile = key;
  const p = PROFILES[key];
  INPUT_IDS.forEach(id => { $(id).value = p.values[id]; });
  renderCase();
  renderODS(p.ods);
  renderTopic(p.topic);
  renderRoadmap(p.phase);
  renderFocus();
  highlightFocus();
  renderMetrics();
}

function exportMetrics() {
  const d = metricData();
  const rows = [['indicador', 'valor'], ['perfil', PROFILES[activeProfile].label], ['unidades produzidas', d.production], ['energia por unidade', d.energyUnit], ['água por unidade', d.waterUnit], ['taxa de reciclagem', `${d.recyclingRate.toFixed(1)}%`], ['fornecedores avaliados', d.suppliers], ['fornecedores ativos', d.suppliersTotal], ['cobertura da cadeia', `${d.supplierCoverage.toFixed(1)}%`], ['horas de treinamento por unidade', d.trainingUnit], ['retornos fechados', d.reverse], ['índice ESG ilustrativo', scoreOf(d).toFixed(1)]];
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(';')).join('\n');
  const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'indicadores-esg-ods.csv'; link.click(); URL.revokeObjectURL(link.href);
}

$$('.scenario-card').forEach(card => card.addEventListener('click', () => applyProfile(card.dataset.preset)));
$$('.ods-tab').forEach(tab => tab.addEventListener('click', () => renderODS(tab.dataset.ods)));
$$('.matrix-point').forEach(point => point.addEventListener('click', () => renderTopic(point.dataset.topic)));
$$('#metrics-form input').forEach(input => input.addEventListener('input', renderMetrics));
$$('.road-step').forEach(step => step.addEventListener('click', () => renderRoadmap(step.dataset.phase)));
$('reset-metrics').addEventListener('click', () => applyProfile(activeProfile));
$('export-metrics').addEventListener('click', exportMetrics);
document.addEventListener('click', event => {
  const link = event.target.closest('[data-focus-tab]');
  if (!link) return;
  const tab = document.querySelector(`.app-tab[data-tab-target="${link.dataset.focusTab}"]`);
  if (tab) tab.click();
});

applyProfile('resid');

document.addEventListener('appshell:tabchange', () => {
  esgRadarChart?.resize(); esgBarChart?.resize(); profileChart?.resize();
});
