const $ = id => document.getElementById(String(id).replace(/^#/, ''));
const $$ = selector => [...document.querySelectorAll(selector)];
const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value || 0);

/* ===========================================================================
   Datas e durações (todos os eventos usam o formato "27 nov · 08:10")
   =========================================================================== */
const MONTHS_PT = { jan: 0, fev: 1, mar: 2, abr: 3, mai: 4, jun: 5, jul: 6, ago: 7, set: 8, out: 9, nov: 10, dez: 11 };
const MONTH_NAMES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function parseEventDate(value) {
  const [datePart, timePart] = String(value).split('·').map(part => part.trim());
  const [dayStr, monthAbbr] = datePart.split(' ');
  const [hourStr, minuteStr] = (timePart || '0:0').split(':');
  const month = MONTHS_PT[(monthAbbr || '').toLowerCase().slice(0, 3)] ?? 0;
  return new Date(2026, month, Number(dayStr) || 1, Number(hourStr) || 0, Number(minuteStr) || 0);
}
function toEventString(date) {
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]} · ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
function formatFullDate(dateStr) {
  const d = parseEventDate(dateStr);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/2026 · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function formatDuration(totalMinutes) {
  const minutes = Math.max(0, Math.round(Number(totalMinutes) || 0));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const rest = minutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours <= 0) return `${rest} min`;
  return rest ? `${hours}h ${rest}min` : `${hours}h`;
}
const timeOf = dateStr => (String(dateStr).split('·')[1] || '').trim();

/* ===========================================================================
   Casos curados. Evento = [título, detalhe, data, local, 'issue'?]
   Eventos após o índice atual são projeções.
   =========================================================================== */
const TRACKINGS = {
  'DEMO-001': {
    code: 'DEMO-001', order: 'LP-1042', recipient: 'Cliente demonstrativo', origin: 'Fábrica LOG · Sorocaba, SP', destination: 'Cliente · Campinas, SP', modal: 'VUC', packages: 4, promised: '27 nov · 17:30', initial: 3,
    label: 'Entrega regional no prazo', tag: 'em trânsito', note: 'A carga está dentro do fluxo previsto para a entrega.',
    situation: 'Módulos de cozinha expedidos de Sorocaba seguem para Campinas em VUC. O fluxo está dentro do planejado e serve de referência (baseline) para comparar os demais casos.',
    symptoms: ['Todas as etapas cumpridas dentro do tempo de referência', 'Promessa de entrega às 17:30, sem projeção de atraso', 'Nenhuma exceção registrada até agora'],
    question: 'O que acompanhar daqui até a entrega para manter o prazo prometido?',
    options: [['A', 'Monitorar a chegada ao centro regional e a saída para a última milha'], ['B', 'Avisar o cliente da janela de 16h às 18h'], ['C', 'Reservar um veículo de apoio para o horário de pico']],
    events: [
      ['Pedido confirmado', 'Pedido recebido e validado no sistema.', '27 nov · 08:10', 'Sorocaba, SP'], ['Separação concluída', 'Volumes conferidos e identificados para expedição.', '27 nov · 09:25', 'Sorocaba, SP'], ['Expedido', 'Carga carregada e liberada para a rota regional.', '27 nov · 11:05', 'Sorocaba, SP'], ['Carga em trânsito', 'O veículo segue para o centro de distribuição regional.', '27 nov · 13:40', 'Jundiaí, SP'], ['Em rota de entrega', 'A carga saiu para as entregas do dia.', '27 nov · 16:10', 'Campinas, SP'], ['Entregue', 'Entrega registrada no destino.', '27 nov · 17:30', 'Campinas, SP']
    ]
  },
  'LOG-2026-017': {
    code: 'LOG-2026-017', order: 'LOG-2026-017', recipient: 'Obra demonstrativa', origin: 'Centro LOG · Guarulhos, SP', destination: 'Obra · São Paulo, SP', modal: 'Van', packages: 2, promised: '27 nov · 15:20', initial: 4,
    label: 'Última milha urbana', tag: 'em rota', note: 'O veículo já iniciou a última milha da rota.',
    situation: 'Uma van com armários modulares está na última milha em São Paulo. A obra recebe material entre 14h e 16h e tem um único ponto de descarga, então qualquer parada longa antes dela ameaça a janela.',
    symptoms: ['Motorista iniciou as paradas às 13:35', 'Tempo médio por parada na região: 45 min', 'Janela da obra: 14:00–16:00, descarga única'],
    question: 'Como proteger a janela da obra nas últimas paradas da rota?',
    options: [['A', 'Reordenar a rota para entregar a obra primeiro'], ['B', 'Avisar o encarregado da obra com 30 min de antecedência'], ['C', 'Manter a sequência original e aceitar o risco']],
    events: [
      ['Pedido confirmado', 'Pedido conferido e aceito para transporte.', '27 nov · 07:45', 'Guarulhos, SP'], ['Separação concluída', 'Volumes separados e etiquetados.', '27 nov · 08:20', 'Guarulhos, SP'], ['Expedido', 'Carga liberada para a rota urbana.', '27 nov · 09:10', 'Guarulhos, SP'], ['Carga em trânsito', 'Deslocamento para a base de distribuição.', '27 nov · 10:15', 'São Paulo, SP'], ['Em rota de entrega', 'Motorista iniciou as paradas previstas.', '27 nov · 13:35', 'São Paulo, SP'], ['Entregue', 'Entrega registrada no destino.', '27 nov · 15:20', 'São Paulo, SP']
    ]
  },
  'LPN-2026-042': {
    code: 'LPN-2026-042', order: 'LPN-2026-042', recipient: 'Showroom demonstrativo', origin: 'Fábrica LOG · Itu, SP', destination: 'Showroom · Jundiaí, SP', modal: 'Caminhão pequeno', packages: 8, promised: '27 nov · 12:00', initial: 5,
    label: 'Carga consolidada entregue', tag: 'entregue', note: 'Fluxo concluído: o histórico permanece disponível para consulta.',
    situation: 'Oito volumes consolidados saem de Itu à tarde, pernoitam em trânsito e chegam ao showroom na manhã seguinte. O caso mostra um fluxo concluído antes do prazo e o histórico completo para conferência.',
    symptoms: ['8 volumes em um único caminhão (consolidação)', 'Pernoite planejado de 14h entre a saída e a última milha', 'Entrega registrada 20 min antes da promessa'],
    question: 'A consolidação com pernoite compensou frente a duas viagens menores?',
    options: [['A', 'Sim: um veículo, um motorista e menos pedágios'], ['B', 'Depende do custo do pernoite e do risco de avaria'], ['C', 'Separar em duas viagens para entregar no mesmo dia']],
    events: [
      ['Pedido confirmado', 'Pedido recebido para carga consolidada.', '26 nov · 15:10', 'Itu, SP'], ['Separação concluída', 'Volumes conferidos no lote de expedição.', '26 nov · 16:20', 'Itu, SP'], ['Expedido', 'Carga carregada no caminhão de pequeno porte.', '26 nov · 18:00', 'Itu, SP'], ['Carga em trânsito', 'Rota regional iniciada; pernoite programado em Itupeva.', '26 nov · 20:10', 'Itupeva, SP'], ['Em rota de entrega', 'Veículo posicionado para a última entrega.', '27 nov · 10:45', 'Jundiaí, SP'], ['Entregue', 'Recebimento confirmado no destino.', '27 nov · 11:40', 'Jundiaí, SP']
    ]
  },
  'ATRASO-RODOVIA': {
    code: 'ATRASO-RODOVIA', order: 'LP-2210', recipient: 'Construtora Horizonte', origin: 'Fábrica LOG · Itu, SP', destination: 'Obra · Curitiba, PR', modal: 'Caminhão pequeno', packages: 12, promised: '28 nov · 14:00', initial: 4,
    label: 'Carga retida na rodovia', tag: 'atrasado', note: 'Carga parada por bloqueio na rodovia; entrega projetada após a janela prometida.',
    situation: 'Doze volumes de cozinhas para uma obra em Curitiba ficaram parados na BR-116 após um acidente com tombamento. O motorista esgotou a jornada e precisou fazer o descanso obrigatório, o que empurra a chegada para depois da janela de recebimento da obra.',
    symptoms: ['Atraso projetado de 2h20 sobre a promessa das 14:00', 'Equipe de montagem do cliente agendada às 15:00 (3 profissionais, ~R$ 720/h parados)', 'Multa contratual de 0,5% do pedido por hora de atraso (~R$ 192/h)'],
    question: 'Notificar e replanejar a montagem, antecipar um veículo de apoio no trecho final ou absorver a multa?',
    options: [['A', 'Avisar o cliente agora e reagendar a equipe de montagem'], ['B', 'Despachar uma van de apoio de Curitiba para parte da carga'], ['C', 'Manter a rota e absorver a multa contratual']],
    events: [
      ['Pedido confirmado', 'Pedido de 12 volumes aceito para a obra de Curitiba.', '26 nov · 14:10', 'Itu, SP'], ['Separação concluída', 'Volumes conferidos e etiquetados para a viagem de longa distância.', '26 nov · 17:30', 'Itu, SP'], ['Expedido', 'Caminhão carregado e liberado para a BR-116.', '27 nov · 06:00', 'Itu, SP'], ['Carga em trânsito', 'Viagem dentro do previsto até o trecho da Serra.', '27 nov · 11:20', 'Registro, SP'],
      ['Carga retida', 'Bloqueio na BR-116 por acidente com tombamento; veículo parado aguardando liberação da pista.', '27 nov · 19:40', 'Juquitiba, SP', 'issue'],
      ['Descanso obrigatório', 'Jornada do motorista esgotada durante a retenção; parada de descanso antes de retomar.', '28 nov · 02:15', 'Registro, SP'], ['Em rota de entrega', 'Retomada da viagem com chegada projetada a Curitiba.', '28 nov · 11:30', 'Curitiba, PR'], ['Entregue', 'Entrega projetada na obra (fora da janela prometida).', '28 nov · 16:20', 'Curitiba, PR']
    ]
  },
  'AVARIA-014': {
    code: 'AVARIA-014', order: 'LP-2231', recipient: 'Residencial Vila Bela', origin: 'Fábrica LOG · Sorocaba, SP', destination: 'Cliente · Ribeirão Preto, SP', modal: 'Van', packages: 6, promised: '27 nov · 16:00', initial: 4,
    label: 'Avaria detectada em rota', tag: 'avaria', note: 'Dois volumes avariados; entrega parcial e reposição em logística reversa.',
    situation: 'Na conferência feita no cross-dock em Araras, dois dos seis volumes chegaram com as laterais amassadas. Os quatro íntegros seguem para o cliente, enquanto os outros dois voltam à fábrica e uma reposição precisa ser produzida e reenviada.',
    symptoms: ['2 de 6 volumes avariados (33% do pedido)', 'Custo de reposição + frete reverso estimado em R$ 1.480', 'Entrega completa projetada com 23h de atraso'],
    question: 'Quem absorve o custo — transportadora, embalagem ou fábrica — e como evitar a reincidência?',
    options: [['A', 'Acionar o seguro de carga e abrir sinistro com a transportadora'], ['B', 'Reforçar a embalagem com cantoneiras e padronizar o carregamento'], ['C', 'Substituir só os volumes avariados e dar desconto ao cliente']],
    events: [
      ['Pedido confirmado', 'Pedido de 6 volumes validado.', '26 nov · 09:00', 'Sorocaba, SP'], ['Separação concluída', 'Volumes conferidos e embalados.', '26 nov · 11:40', 'Sorocaba, SP'], ['Expedido', 'Van carregada e liberada para a rota.', '26 nov · 15:30', 'Sorocaba, SP'], ['Carga em trânsito', 'Veículo em deslocamento para o cross-dock.', '26 nov · 19:10', 'Campinas, SP'],
      ['Avaria detectada', 'Conferência em rota identificou 2 volumes com laterais amassadas; ocorrência aberta.', '27 nov · 08:20', 'Araras, SP', 'issue'],
      ['Entrega parcial', 'Quatro volumes íntegros entregues; dois retornam à fábrica (logística reversa).', '27 nov · 16:40', 'Ribeirão Preto, SP'], ['Entregue', 'Reposição dos dois volumes projetada para entrega.', '28 nov · 15:00', 'Ribeirão Preto, SP']
    ]
  },
  'AUSENTE-077': {
    code: 'AUSENTE-077', order: 'LP-2250', recipient: 'Apartamento Moema', origin: 'Centro LOG · Guarulhos, SP', destination: 'Cliente · Moema, São Paulo', modal: 'VUC', packages: 3, promised: '27 nov · 15:00', initial: 4,
    label: 'Entrega frustrada', tag: 'ausente', note: 'Primeira tentativa frustrada; segunda tentativa reagendada.',
    situation: 'A entrega estava prometida para a janela das 13h às 15h, mas o morador não estava e a portaria não autorizou o recebimento. A carga voltou ao centro de distribuição e uma segunda tentativa foi reagendada para a manhã seguinte.',
    symptoms: ['1ª tentativa frustrada às 14:25, dentro da janela do cliente (13:00–15:00)', 'Custo de reentrega ≈ R$ 187 (rota extra + hora do motorista)', 'Entregas frustradas na rota: 9% (meta: 3%)'],
    question: 'Como reduzir a reincidência: confirmar a janela antes da saída, cobrar a reentrega ou oferecer ponto de retirada?',
    options: [['A', 'Confirmar a janela por mensagem na véspera e na saída'], ['B', 'Cobrar taxa de reentrega após a primeira tentativa frustrada'], ['C', 'Oferecer ponto de retirada no bairro']],
    events: [
      ['Pedido confirmado', 'Pedido aceito com janela de entrega das 13h às 15h.', '27 nov · 07:30', 'Guarulhos, SP'], ['Separação concluída', 'Três volumes conferidos para a rota urbana.', '27 nov · 08:40', 'Guarulhos, SP'], ['Expedido', 'VUC carregado e liberado para a zona sul.', '27 nov · 09:30', 'Guarulhos, SP'], ['Em rota de entrega', 'Motorista em direção ao endereço, dentro da janela.', '27 nov · 12:50', 'São Paulo, SP'],
      ['Tentativa frustrada', 'Cliente ausente e portaria sem autorização para receber; 1ª tentativa registrada.', '27 nov · 14:25', 'Moema, São Paulo', 'issue'],
      ['Retorno ao centro', 'Carga devolvida ao centro de distribuição para nova tentativa.', '27 nov · 18:10', 'Guarulhos, SP'], ['Em rota (2ª tentativa)', 'Segunda tentativa reagendada com o cliente.', '28 nov · 10:30', 'Moema, São Paulo'], ['Entregue', 'Entrega projetada na segunda tentativa.', '28 nov · 11:20', 'Moema, São Paulo']
    ]
  }
};
const CURATED_ORDER = ['DEMO-001', 'LOG-2026-017', 'LPN-2026-042', 'ATRASO-RODOVIA', 'AVARIA-014', 'AUSENTE-077'];

/* ===========================================================================
   Códigos fora dos casos curados: registro sintético, determinístico
   (o mesmo código sempre gera o mesmo cenário, incluindo risco de SLA).
   =========================================================================== */
function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) { hash = (hash * 31 + str.charCodeAt(i)) >>> 0; }
  return hash;
}
const GENERATED_ROUTES = [
  ['Fábrica LOG · Sorocaba, SP', 'Cliente · Campinas, SP'],
  ['Centro LOG · Guarulhos, SP', 'Obra · São Paulo, SP'],
  ['Fábrica LOG · Itu, SP', 'Showroom · Jundiaí, SP'],
  ['Fábrica LOG · Curitiba, PR', 'Cliente · Londrina, PR'],
  ['Centro LOG · Betim, MG', 'Cliente · Belo Horizonte, MG'],
  ['Fábrica LOG · Caxias do Sul, RS', 'Cliente · Porto Alegre, RS']
];
const GENERATED_MODALS = ['VUC', 'Van', 'Caminhão de pequeno porte'];
const GENERATED_PACKAGES = [1, 2, 3, 4, 5, 6, 8, 10];
const GENERATED_STAGES = [
  ['Pedido confirmado', 'Pedido recebido e validado no sistema.'],
  ['Separação concluída', 'Volumes conferidos e identificados para expedição.'],
  ['Expedido', 'Carga carregada e liberada para a rota.'],
  ['Carga em trânsito', 'O veículo segue para o centro de distribuição regional.'],
  ['Em rota de entrega', 'A carga saiu para as entregas do dia.'],
  ['Entregue', 'Entrega registrada no destino.']
];
const generatedCache = {};

function generateTracking(code) {
  if (generatedCache[code]) return generatedCache[code];
  const hash = hashCode(code);
  const [origin, destination] = GENERATED_ROUTES[hash % GENERATED_ROUTES.length];
  const modal = GENERATED_MODALS[Math.floor(hash / 7) % GENERATED_MODALS.length];
  const packages = GENERATED_PACKAGES[Math.floor(hash / 11) % GENERATED_PACKAGES.length];
  const stageIndex = 1 + (Math.floor(hash / 13) % (GENERATED_STAGES.length - 1));
  const day = 26 + (hash % 2);
  const originLoc = (origin.split('·')[1] || origin).trim();
  const destLoc = (destination.split('·')[1] || destination).trim();
  const locations = [originLoc, originLoc, originLoc, destLoc, destLoc, destLoc];
  let hour = 7 + (hash % 4);
  let minute = (hash % 6) * 10;
  const events = GENERATED_STAGES.map(([title, detail], index) => {
    if (index > 0) {
      hour += 1 + (Math.floor(hash / (index + 2)) % 2);
      minute = (minute + (Math.floor(hash / (index + 3)) % 5) * 7) % 60;
    }
    return [title, detail, `${day} nov · ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`, locations[index]];
  });
  const finalDate = parseEventDate(events[events.length - 1][2]);
  const bucket = Math.floor(hash / 17) % 5;
  let slackMin = 0;
  if (bucket === 0) slackMin = -(95 + (hash % 90));
  else if (bucket === 1) slackMin = -(20 + (hash % 35));
  const promised = toEventString(new Date(finalDate.getTime() + slackMin * 60000));
  if (bucket <= 1) {
    events[3][1] = 'Parada não programada no trecho: fila de balança e fiscalização atrasou a carga.';
    events[3][4] = 'issue';
  }
  const delivered = stageIndex === events.length - 1;
  const record = {
    code, order: code, recipient: 'Cliente demonstrativo', origin, destination, modal, packages, promised,
    initial: stageIndex, events, generated: true, label: `Código ${code}`, tag: 'simulado',
    note: delivered ? 'Fluxo concluído: o histórico permanece disponível para consulta.' : 'Rastreamento simulado gerado para este código.'
  };
  generatedCache[code] = record;
  return record;
}

function getRecord(code) { return TRACKINGS[code] || generateTracking(code); }

/* ===========================================================================
   SLA: promessa × entrega real (ou projetada)
   =========================================================================== */
function slaFor(record, idx) {
  const last = record.events[record.events.length - 1];
  const final = parseEventDate(last[2]);
  const promised = parseEventDate(record.promised);
  const delay = Math.round((final - promised) / 60000);
  const delivered = idx === record.events.length - 1;
  const state = delay <= 0 ? 'ok' : delay <= 60 ? 'risk' : 'late';
  return { delay, state, delivered, final, promised };
}
function slaLabel(sla) {
  if (sla.state === 'ok') return sla.delivered ? 'Entregue no prazo' : 'No prazo';
  if (sla.state === 'risk') return sla.delivered ? 'Entregue com atraso leve' : 'Em risco';
  return sla.delivered ? 'Entregue com atraso' : 'Atrasado';
}
const SLA_CHIP = { ok: 'chip-green', risk: 'chip-gold', late: 'chip-red' };
const SLA_KPI = { ok: 'kpi-good', risk: 'kpi-accent', late: 'kpi-alert' };
const isIssueShown = (event, index) => event[4] === 'issue' && index <= eventIndex;

/* ===========================================================================
   Estado e gráficos
   =========================================================================== */
let activeCode = 'DEMO-001';
let eventIndex = TRACKINGS[activeCode].initial;
const CHART_COLORS = { done: '#7a9c85', pending: '#ccd5cb', issue: '#c97858', ink: '#101513', muted: '#70786f', track: '#e4eade' };
const STAGE_REFERENCE_MIN = [90, 120, 180, 240, 150, 180, 180];
let durationChart = null;
let cycleChart = null;

function computeDurations(t) {
  return t.events.slice(1).map((event, index) => {
    const previous = t.events[index];
    const minutes = Math.max(0, (parseEventDate(event[2]) - parseEventDate(previous[2])) / 60000);
    const reference = STAGE_REFERENCE_MIN[index] ?? 180;
    const completed = (index + 1) <= eventIndex;
    return { label: `${previous[0]} → ${event[0]}`, from: previous[0], to: event[0], minutes, reference, completed, exceeded: minutes > reference * 1.5, issue: event[4] === 'issue' && completed };
  });
}

function renderCharts(t) {
  if (typeof Chart === 'undefined') return;
  const durations = computeDurations(t);
  const durationCanvas = $('duration-chart');
  if (durationCanvas) {
    const colors = durations.map(item => item.issue || (item.completed && item.exceeded) ? CHART_COLORS.issue : item.completed ? CHART_COLORS.done : CHART_COLORS.pending);
    const data = { labels: durations.map(item => [item.from, '→ ' + item.to]), datasets: [{ data: durations.map(item => Math.round(item.minutes)), backgroundColor: colors, borderRadius: 4, maxBarThickness: 26 }] };
    if (durationChart) { durationChart.data = data; durationChart.update(); }
    else durationChart = new Chart(durationCanvas, { type: 'bar', data, options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => formatDuration(context.raw) } } }, scales: { x: { ticks: { callback: value => formatDuration(value), color: CHART_COLORS.muted }, grid: { color: '#e3e9e2' } }, y: { ticks: { color: CHART_COLORS.ink, font: { size: 11 } }, grid: { display: false } } } } });
  }
  const cycleCanvas = $('cycle-chart');
  if (cycleCanvas) {
    const progress = (eventIndex / Math.max(1, t.events.length - 1)) * 100;
    const data = { labels: ['Concluído', 'Restante'], datasets: [{ data: [progress, 100 - progress], backgroundColor: [CHART_COLORS.done, CHART_COLORS.track], borderWidth: 0 }] };
    if (cycleChart) { cycleChart.data = data; cycleChart.update(); }
    else cycleChart = new Chart(cycleCanvas, { type: 'doughnut', data, options: { responsive: true, maintainAspectRatio: false, cutout: '72%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: context => `${context.label}: ${context.raw.toFixed(0)}%` } } } } });
    $('cycle-percent').textContent = `${Math.round(progress)}%`;
  }
}

/* ===========================================================================
   Renderização
   =========================================================================== */
function renderBriefing(t, sla) {
  const symptoms = t.symptoms || [
    `Etapa ${eventIndex + 1} de ${t.events.length}: ${t.events[eventIndex][0]}`,
    `Rota ${t.origin.split('·').pop().trim()} → ${t.destination.split('·').pop().trim()} em ${t.modal}`,
    sla.delay > 0 ? `Entrega projetada com ${formatDuration(sla.delay)} de atraso sobre a promessa` : 'Entrega projetada dentro da promessa'
  ];
  const situation = t.situation || 'Este código não está entre os casos curados. O sistema gerou um rastreamento simulado e determinístico: o mesmo código sempre produz a mesma rota, o mesmo modal e a mesma situação de prazo.';
  const question = t.question || (sla.state === 'ok' ? 'Há algo a fazer além de acompanhar até a entrega?' : 'Vale avisar o cliente e acionar a transportadora antes que o atraso se confirme?');
  const options = t.options || [['A', 'Acompanhar o próximo evento e atualizar o cliente'], ['B', 'Contatar a transportadora para confirmar a previsão'], ['C', 'Preparar um plano B de entrega']];
  $('case-panel').innerHTML = `<span class="chip chip-gold">${t.generated ? 'RASTREAMENTO SIMULADO' : (t.tag || 'caso').toUpperCase()}</span><h3>${t.label || t.code}</h3><p>${situation}</p><ul class="briefing-list">${symptoms.map(item => `<li>${item}</li>`).join('')}</ul>`;
  $('decision-panel').innerHTML = `<h4>Pergunta de decisão</h4><p>${question}</p><h4>Alternativas em análise</h4><div class="decision-options">${options.map(([key, text]) => `<div><b>${key}</b>${text}</div>`).join('')}</div>`;
}

function renderTracking() {
  const t = getRecord(activeCode);
  const last = t.events.length - 1;
  const event = t.events[eventIndex];
  const delivered = eventIndex === last;
  const progress = (eventIndex / last) * 100;
  const sla = slaFor(t, eventIndex);
  const issueNow = isIssueShown(event, eventIndex);

  $('result-heading').textContent = `Pedido ${t.code}`;
  $('result-sub').textContent = `${t.origin} → ${t.destination}`;
  const pill = $('status-pill');
  pill.className = `tracking-status ${delivered ? 'status-delivered' : issueNow ? 'status-late' : eventIndex >= last - 1 ? 'status-route' : 'status-transit'}`;
  $('current-status').textContent = event[0];
  const chip = $('sla-chip');
  chip.className = `chip ${SLA_CHIP[sla.state]}`;
  chip.textContent = slaLabel(sla);

  $('current-event-title').textContent = event[0];
  $('current-event-detail').textContent = event[1];
  $('current-event-date').textContent = event[2];
  $('current-event-location').textContent = event[3];
  $('origin').textContent = t.origin;
  $('destination').textContent = t.destination;
  $('progress-bar').style.width = `${progress}%`;
  $('progress-caption').textContent = `Etapa ${eventIndex + 1} de ${t.events.length} · ${Math.round(progress)}% do ciclo`;

  const issueEvent = t.events.find((item, index) => isIssueShown(item, index));
  const banner = $('issue-banner');
  banner.hidden = !issueEvent;
  if (issueEvent) { $('issue-title').textContent = `Exceção: ${issueEvent[0]}`; $('issue-detail').textContent = `${issueEvent[1]} (${issueEvent[2]} · ${issueEvent[3]})`; }

  $('kpi-stage').textContent = event[0];
  $('kpi-stage-sub').textContent = `etapa ${eventIndex + 1} de ${t.events.length}`;
  $('kpi-eta').textContent = timeOf(t.promised);
  $('kpi-eta-sub').textContent = `${delivered ? 'entregue' : 'projetado'} às ${timeOf(t.events[last][2])} · ${t.promised.split('·')[0].trim()}`;
  const kpiSla = $('kpi-sla-card');
  kpiSla.className = `kpi ${SLA_KPI[sla.state]}`;
  $('kpi-sla').textContent = sla.delay > 0 ? `+${formatDuration(sla.delay)}` : sla.delay === 0 ? 'No horário' : `−${formatDuration(-sla.delay)}`;
  $('kpi-sla-sub').textContent = sla.delay > 0 ? 'de atraso sobre a promessa' : sla.delay === 0 ? 'exatamente na promessa' : 'de folga sobre a promessa';
  $('kpi-vol').textContent = `${t.packages} volume${t.packages > 1 ? 's' : ''}`;
  $('kpi-vol-sub').textContent = t.modal;

  $('order-number').textContent = t.order;
  $('recipient').textContent = t.recipient;
  $('shipment-modal').textContent = t.modal;
  $('last-update').textContent = formatFullDate(event[2]);
  $('shipment-note').textContent = delivered ? 'Fluxo concluído: o histórico permanece disponível para consulta.' : t.note;
  $('next-event').disabled = delivered;
  $('next-event').textContent = delivered ? 'Entrega concluída' : 'Simular próximo evento';

  $('tracking-timeline').innerHTML = t.events.map((item, index) => {
    const state = index < eventIndex ? 'done' : index === eventIndex ? 'current' : 'pending';
    const issue = isIssueShown(item, index) ? ' issue' : '';
    const gap = index > 0 ? Math.max(0, (parseEventDate(item[2]) - parseEventDate(t.events[index - 1][2])) / 60000) : 0;
    const marker = issue ? '!' : index < eventIndex ? '✓' : index === eventIndex ? '•' : '';
    return `<article class="timeline-event ${state}${issue}"><span class="timeline-marker">${marker}</span><div><div class="timeline-event-top"><strong>${item[0]}</strong><time>${state === 'pending' ? 'previsto · ' : ''}${item[2]}</time></div><p>${item[1]}</p><small>${item[3]}${index > 0 ? ` · +${formatDuration(gap)} desde a etapa anterior` : ''}</small></div></article>`;
  }).join('');

  const durations = computeDurations(t);
  const total = (parseEventDate(t.events[last][2]) - parseEventDate(t.events[0][2])) / 60000;
  const excMin = durations.filter(item => item.completed && (item.exceeded || item.issue)).reduce((sum, item) => sum + Math.max(0, item.minutes - item.reference), 0);
  $('an-lead').textContent = formatDuration(total);
  $('an-lead-sub').textContent = delivered ? 'do pedido à entrega' : 'do pedido à entrega projetada';
  $('an-exc').textContent = formatDuration(excMin);
  $('an-promise').textContent = sla.delay > 0 ? `+${formatDuration(sla.delay)}` : 'no prazo';
  $('an-promise-sub').textContent = `promessa ${t.promised}`;
  $('sla-rows').innerHTML = durations.map(item => {
    const diff = item.minutes - item.reference;
    const cls = !item.completed ? 'chip' : (item.exceeded || item.issue) ? 'chip chip-red' : 'chip chip-green';
    const text = !item.completed ? 'projetado' : item.issue ? 'exceção' : item.exceeded ? 'acima da referência' : 'dentro da referência';
    return `<tr><td>${item.from} → ${item.to}</td><td>${formatDuration(item.minutes)}</td><td>${formatDuration(item.reference)}</td><td>${diff > 0 ? '+' : '−'}${formatDuration(Math.abs(diff))}</td><td><span class="${cls}">${text}</span></td></tr>`;
  }).join('');

  renderBriefing(t, sla);
  renderCharts(t);
}

function renderScenarioCards() {
  $('scenario-strip').innerHTML = CURATED_ORDER.map((code, index) => {
    const t = TRACKINGS[code];
    return `<button type="button" class="scenario-card${code === activeCode ? ' active' : ''}" data-preset="${code}"><div class="sc-top"><span class="sc-num">${String.fromCharCode(65 + index)}</span><span class="chip">${t.tag}</span></div><strong>${t.label}</strong><small>${t.code} · ${t.modal} · ${t.packages} vol.</small></button>`;
  }).join('');
}
function markActiveCard() {
  $$('.scenario-card').forEach(card => card.classList.toggle('active', card.dataset.preset === activeCode));
  const select = $('scenario-quick');
  if (select) select.value = TRACKINGS[activeCode] ? activeCode : '';
}

function goToConsulta() {
  const tab = document.querySelector('.app-tab[data-tab-target="panel-consulta"]');
  if (tab && tab.getAttribute('aria-selected') !== 'true') tab.click();
}

function loadTracking(code, opts = {}) {
  const normalized = String(code).trim().toUpperCase();
  if (!/^[A-Z0-9-]{3,20}$/.test(normalized)) {
    $('tracking-feedback').textContent = 'Código inválido. Use de 3 a 20 letras, números ou hífen — ex.: DEMO-001.';
    $('tracking-feedback').className = 'tracking-feedback error';
    return;
  }
  const isCurated = Boolean(TRACKINGS[normalized]);
  activeCode = normalized;
  eventIndex = getRecord(activeCode).initial;
  $('tracking-code').value = activeCode;
  $('tracking-feedback').textContent = isCurated
    ? 'Consulta carregada. Eventos e dados são demonstrativos.'
    : 'Código fora dos casos curados: um rastreamento simulado foi gerado para ele (sempre o mesmo resultado para este código).';
  $('tracking-feedback').className = 'tracking-feedback';
  renderTracking();
  markActiveCard();
  if (!opts.silent) goToConsulta();
}
function nextEvent() { if (eventIndex < getRecord(activeCode).events.length - 1) { eventIndex += 1; renderTracking(); $('tracking-feedback').textContent = 'Próximo evento simulado com sucesso.'; } }
function resetEvent() { eventIndex = getRecord(activeCode).initial; renderTracking(); $('tracking-feedback').textContent = 'Cenário reiniciado no último evento registrado.'; }
function copyCode() { navigator.clipboard?.writeText(activeCode).then(() => $('tracking-feedback').textContent = `Código ${activeCode} copiado.`).catch(() => $('tracking-feedback').textContent = `Código atual: ${activeCode}`); }
function exportHistory() {
  const t = getRecord(activeCode);
  const rows = [['codigo', 'evento', 'data', 'local', 'detalhe', 'excecao'], ...t.events.slice(0, eventIndex + 1).map(item => [t.code, item[0], item[2], item[3], item[1], item[4] === 'issue' ? 'sim' : 'não'])];
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(';')).join('\n');
  const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `historico-${t.code}.csv`; link.click(); URL.revokeObjectURL(link.href);
}

$('tracking-form').addEventListener('submit', event => { event.preventDefault(); loadTracking($('tracking-code').value); });
$('scenario-strip').addEventListener('click', event => { const card = event.target.closest('.scenario-card'); if (card) loadTracking(card.dataset.preset); });
$('next-event').addEventListener('click', nextEvent);
$('reset-event').addEventListener('click', resetEvent);
$('copy-code').addEventListener('click', copyCode);
$('export-history').addEventListener('click', exportHistory);
document.addEventListener('appshell:tabchange', () => { durationChart?.resize(); cycleChart?.resize(); });

renderScenarioCards();
const initialCode = (new URLSearchParams(window.location.search).get('codigo') || '').trim().toUpperCase();
loadTracking(/^[A-Z0-9-]{3,20}$/.test(initialCode) ? initialCode : 'DEMO-001', { silent: true });
