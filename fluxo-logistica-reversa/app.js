const $ = id => document.getElementById(String(id).replace(/^#/, ''));
const $$ = selector => [...document.querySelectorAll(selector)];
const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value || 0);
const moneyExact = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 2 }).format(value || 0);
const percent = value => `${(value || 0).toFixed(1).replace('.', ',')}%`;
const number = id => Math.max(0, Number($(id)?.value) || 0);

/* ===========================================================================
   FLUXO TÉCNICO (6 etapas) e triagem por condição
   =========================================================================== */
const FLOW = {
  trigger: { index: '01', kicker: 'Entrada do processo', title: 'Gatilho do retorno', description: 'O retorno começa quando uma ocorrência é registrada. A causa correta evita custo errado e direciona o tratamento desde o primeiro contato.', inputs: ['pedido, NF ou comprovante', 'motivo informado pelo cliente', 'fotos, vídeo ou evidência'], controls: ['classificar garantia, avaria, erro ou arrependimento', 'registrar data e canal de entrada', 'abrir ocorrência vinculada ao pedido'], outputs: ['motivo padronizado', 'ocorrência rastreável', 'prioridade inicial'], kpi: 'taxa de retorno por motivo', owner: 'atendimento + qualidade' },
  authorization: { index: '02', kicker: 'Regra de aceite', title: 'Autorização e RMA', description: 'A autorização define se o item deve retornar, quem paga o transporte e quais documentos acompanham a unidade. O RMA é a chave que conecta atendimento, estoque e laudo.', inputs: ['política de devolução', 'prazo de garantia', 'dados do pedido e série'], controls: ['validar elegibilidade', 'gerar RMA / código de retorno', 'orientar embalagem e identificação'], outputs: ['RMA emitido', 'SLA acordado', 'instrução de coleta'], kpi: 'tempo de emissão do RMA', owner: 'atendimento + fiscal' },
  collection: { index: '03', kicker: 'Movimentação física', title: 'Coleta e consolidação', description: 'O transporte reverso precisa respeitar a condição do produto, a urgência do cliente e a economia de consolidação. Rotas e hubs devem reduzir viagens vazias.', inputs: ['origem e janela de coleta', 'volume, peso e risco', 'modal e transportador'], controls: ['etiqueta e manifesto', 'prova de coleta', 'rastreamento e ocorrência'], outputs: ['volume recebido no hub', 'lead time de retorno', 'custo de frete conhecido'], kpi: 'custo por retorno coletado', owner: 'transportes + operador' },
  triage: { index: '04', kicker: 'Decisão de condição', title: 'Recebimento, quarentena e triagem', description: 'A triagem separa aparência de causa raiz. O item deve ser conferido, fotografado, testado quando necessário e classificado antes de retornar ao estoque.', inputs: ['RMA e etiqueta do volume', 'produto, acessórios e embalagem', 'laudo ou evidência de uso'], controls: ['conferir quantidade e série', 'segregar em quarentena', 'classificar condição A, B, C ou D'], outputs: ['laudo de triagem', 'ordem de serviço ou destino', 'responsável pelo parecer'], kpi: 'tempo de ciclo da triagem', owner: 'recebimento + qualidade' },
  destination: { index: '05', kicker: 'Recuperação de valor', title: 'Destino técnico e econômico', description: 'A melhor saída não é sempre revender. Compare custo incremental, valor recuperável, risco de reincidência, disponibilidade de peças e evidência ambiental.', inputs: ['condição e causa do retorno', 'custo de transporte e operação', 'valor de mercado recuperável'], controls: ['aprovar reparo ou recondicionamento', 'bloquear produto não conforme', 'homologar parceiro de reciclagem'], outputs: ['estoque liberado ou destruído', 'valor recuperado', 'certificado ou prova de destino'], kpi: 'taxa de recuperação de valor', owner: 'qualidade + operações' },
  closure: { index: '06', kicker: 'Fechamento do ciclo', title: 'Baixa, evidência e aprendizado', description: 'O caso só termina quando o sistema conhece o destino, o custo e a responsabilidade. A análise de causa deve retroalimentar produto, fornecedor e experiência do cliente.', inputs: ['laudo e ordem de serviço', 'comprovante de entrega ou destino', 'custos e créditos envolvidos'], controls: ['baixar RMA e atualizar estoque', 'anexar prova de destinação', 'abrir ação corretiva quando necessário'], outputs: ['caso encerrado', 'KPI atualizado', 'ação preventiva registrada'], kpi: 'retorno fechado com evidência', owner: 'controladoria + melhoria contínua' }
};

function renderFlow(key) {
  const item = FLOW[key];
  $$('.flow-node').forEach(node => node.classList.toggle('active', node.dataset.step === key));
  $('flow-index').textContent = item.index; $('flow-kicker').textContent = item.kicker; $('flow-title').textContent = item.title; $('flow-description').textContent = item.description; $('flow-kpi').textContent = item.kpi; $('flow-owner').textContent = item.owner;
  [['flow-inputs', item.inputs], ['flow-controls', item.controls], ['flow-outputs', item.outputs]].forEach(([id, values]) => { $(id).innerHTML = values.map(value => `<li>${value}</li>`).join(''); });
}

const CONDITION_NOTES = {
  A: 'Condição A: priorize retorno ao estoque disponível após inspeção, embalagem e liberação de qualidade.',
  B: 'Condição B: abra ordem de serviço, registre peças e testes. O item só volta a estoque após aprovação funcional.',
  C: 'Condição C: desmonte sob controle, registre componentes aproveitados e bloqueie peças sem rastreabilidade.',
  D: 'Condição D: encaminhe a parceiro homologado, preserve a evidência de destinação e evite descarte sem prova.'
};

function renderCondition(key) {
  $$('.condition-card').forEach(card => card.classList.toggle('active', card.dataset.condition === key));
  $('condition-note').textContent = CONDITION_NOTES[key];
}

/* ===========================================================================
   CENÁRIOS — cada um carrega todos os campos e executa a simulação
   =========================================================================== */
const FIELD_IDS = { units: 'units', unitValue: 'unit-value', freight: 'freight', inspection: 'inspection', rework: 'rework', packaging: 'packaging', recoveryRate: 'recovery-rate', saleRate: 'sale-rate' };

const PRESETS = {
  damage: {
    label: 'Cenário A · Avaria no transporte', scenario: 'Cenário A · Devolução por avaria', title: 'Avaria no transporte', tool: 'PÓS-VENDA · AVARIA', short: 'A · Avaria',
    step: 'collection', condition: 'B',
    situation: 'Uma entrega de 85 painéis laminados para uma obra no interior chegou com cantos lascados e fita solta. O transportador alega embalagem insuficiente, o cliente recusou o recebimento e a mercadoria voltou ao hub em um único caminhão, com frete de retorno mais caro que o de ida.',
    symptoms: ['Avaria em 7,1% das entregas do trecho contra 2% de meta', 'Frete reverso de R$ 58/unidade, 87% acima do frete de ida (R$ 31)', '88% das peças são reaproveitáveis após reposição de borda e reembalagem'],
    question: 'Vale reparar e revender as peças, ou o custo de retorno justifica trocar a embalagem e renegociar a responsabilidade com o transportador?',
    options: [['A', 'Reparar no hub e revender como primeira linha'], ['B', 'Vender como outlet com desconto e economizar o reparo'], ['C', 'Cobrar a avaria do transportador e reforçar a embalagem de proteção']],
    result: 'O saldo é positivo, mas parte dele é consumida pelo frete reverso: o ganho maior está em evitar a avaria na origem.',
    values: { units: 85, unitValue: 640, freight: 58, inspection: 22, rework: 48, packaging: 35, recoveryRate: 88, saleRate: 92 }
  },
  warranty: {
    label: 'Cenário B · Garantia de corrediças', scenario: 'Cenário B · Garantia de ferragem', title: 'Garantia de corrediças', tool: 'PÓS-VENDA · GARANTIA', short: 'B · Garantia',
    step: 'triage', condition: 'B',
    situation: 'Um lote de corrediças telescópicas apresentou ruído e travamento em armários entregues nos últimos 90 dias. A assistência técnica abriu 400 RMAs; cada kit vale pouco, mas o volume exige triagem rápida para decidir entre lubrificar e reinstalar, trocar o trilho ou descartar.',
    symptoms: ['Taxa de reclamação de 3,4% do volume vendido no trimestre', 'Custo de triagem + reparo (R$ 20) equivale a 24% do valor do kit (R$ 85)', '91% dos kits retornados são recuperáveis, mas só 78% do valor se realiza na revenda'],
    question: 'Em itens de baixo valor, compensa reparar cada unidade ou é melhor trocar por novo e descartar com destinação controlada?',
    options: [['A', 'Reparar todos os kits recuperáveis e revender em canal de assistência'], ['B', 'Trocar por kit novo e destinar o retornado à reciclagem'], ['C', 'Triagem por amostragem e reparo só dos lotes de menor defeito']],
    result: 'A margem é apertada: o saldo existe, mas depende de manter triagem e reparo abaixo de um quarto do valor do kit.',
    values: { units: 400, unitValue: 85, freight: 9, inspection: 6, rework: 14, packaging: 3, recoveryRate: 91, saleRate: 78 }
  },
  regret: {
    label: 'Cenário C · Arrependimento sob medida', scenario: 'Cenário C · Arrependimento em 7 dias', title: 'Arrependimento sob medida', tool: 'E-COMMERCE · 7 DIAS', short: 'C · Arrependimento',
    step: 'authorization', condition: 'C',
    situation: 'No mês, 18 móveis planejados vendidos online foram devolvidos dentro do prazo legal de 7 dias. Como cada peça foi cortada sob medida para o ambiente do cliente, quase nada serve a outro comprador, e a retirada exige dois ajudantes e veículo maior.',
    symptoms: ['Só 25% das unidades voltam ao estoque; o resto vira peças ou sucata', 'Retirada + desmontagem custam R$ 590 por móvel, 25% do valor de venda', 'Revenda em outlet realiza apenas 45% do preço original'],
    question: 'Como proteger o caixa de uma devolução cuja recuperação é estruturalmente baixa?',
    options: [['A', 'Exigir projeto aprovado e assinatura digital antes de cortar'], ['B', 'Aplicar taxa de retirada e política de produtos sob medida'], ['C', 'Reaproveitar ferragens e chapas inteiras e reciclar o restante']],
    result: 'O saldo é negativo: o problema é o desenho do processo de venda, não só a logística de retorno.',
    values: { units: 18, unitValue: 2400, freight: 210, inspection: 60, rework: 380, packaging: 140, recoveryRate: 25, saleRate: 45 }
  },
  recall: {
    label: 'Cenário D · Recall de fornecedor', scenario: 'Cenário D · Lote com defeito de fornecedor', title: 'Recall de fornecedor', tool: 'QUALIDADE · RECALL', short: 'D · Recall',
    step: 'destination', condition: 'C',
    situation: 'O fornecedor comunicou um lote de 1.500 dobradiças com têmpera fora de especificação, já instaladas em móveis em campo e em estoque. A fábrica decidiu recolher e inspecionar 100% das peças, trocar as aprovadas em teste e cobrar crédito do fornecedor, que aceita compensar apenas 70% do valor.',
    symptoms: ['Inspeção 100% custa R$ 4,20 por peça, quase 10% do valor de R$ 42', 'Apenas 62% das dobradiças passam no teste de carga', 'Crédito do fornecedor cobre 70% do valor; o restante é perda da operação'],
    question: 'O que reduz mais o prejuízo: ampliar a inspeção, renegociar o crédito ou substituir o fornecedor?',
    options: [['A', 'Negociar crédito de 100% mais custos de recolhimento'], ['B', 'Segmentar o lote por série e inspecionar só as séries suspeitas'], ['C', 'Substituir o fornecedor e homologar um segundo']],
    result: 'Mesmo com recuperação física de 62%, o saldo fica negativo: a negociação do crédito pesa mais que a eficiência da triagem.',
    values: { units: 1500, unitValue: 42, freight: 6.5, inspection: 4.2, rework: 9, packaging: 1.8, recoveryRate: 62, saleRate: 70 }
  },
  recycle: {
    label: 'Cenário E · Sobras e embalagens', scenario: 'Cenário E · Pós-consumo e reciclagem', title: 'Sobras e embalagens', tool: 'PÓS-CONSUMO · RECICLAGEM', short: 'E · Reciclagem',
    step: 'closure', condition: 'D',
    situation: 'A fábrica e os clientes geram sobras de MDF, aparas de fita e embalagens de papelão e plástico. Em vez de descarte, 2.200 volumes por mês seguem em coleta consolidada para um recicladeiro homologado, que paga por quilo de material limpo e emite certificado de destinação.',
    symptoms: ['Coleta consolidada custa R$ 4,80 por volume, 2,4x menor que coletas avulsas', 'Triagem, prensagem e big bag somam R$ 2,60 por volume', '85% do material é aceito e vendido a 60% do valor de referência'],
    question: 'A reciclagem se paga sozinha ou apenas evita multa e risco ambiental?',
    options: [['A', 'Ampliar a segregação na origem para elevar o percentual aceito'], ['B', 'Consolidar a coleta com outras unidades e reduzir o frete'], ['C', 'Buscar contrato com comprador que pague mais por material limpo']],
    result: 'O saldo é pequeno, mas positivo, e o certificado de destinação protege a empresa de risco legal.',
    values: { units: 2200, unitValue: 18, freight: 4.8, inspection: 1.2, rework: 0.8, packaging: 0.6, recoveryRate: 85, saleRate: 60 }
  }
};
let activePreset = 'damage';

/* ===========================================================================
   MODELO ECONÔMICO (inalterado): custo reverso, recuperação e saldo
   =========================================================================== */
function compute(v) {
  const units = Math.max(1, v.units || 0); const unitValue = v.unitValue || 0;
  const recoveryRate = Math.min(100, v.recoveryRate || 0); const saleRate = Math.min(100, v.saleRate || 0);
  const costPerUnit = (v.freight || 0) + (v.inspection || 0) + (v.rework || 0) + (v.packaging || 0);
  const gross = units * unitValue; const reverseCost = units * costPerUnit; const recoveredUnits = units * recoveryRate / 100; const recovered = recoveredUnits * unitValue * saleRate / 100; const net = recovered - reverseCost;
  return { units, unitValue, recoveryRate, saleRate, costPerUnit, gross, reverseCost, recoveredUnits, recovered, net, recoveryLoss: units - recoveredUnits, roi: reverseCost > 0 ? recovered / reverseCost : 0, parts: { freight: units * (v.freight || 0), inspection: units * (v.inspection || 0), rework: units * (v.rework || 0), packaging: units * (v.packaging || 0) } };
}

function readScenario() {
  return compute({ units: number('units'), unitValue: number('unit-value'), freight: number('freight'), inspection: number('inspection'), rework: number('rework'), packaging: number('packaging'), recoveryRate: number('recovery-rate'), saleRate: number('sale-rate') });
}

/* ===========================================================================
   GRÁFICOS DO CENÁRIO E DA SIMULAÇÃO
   =========================================================================== */
let waterfallChart = null;
let funnelChart = null;
let costMixChart = null;

function buildWaterfallSeries(d) {
  const lossNonRecoverable = d.recoveryLoss * d.unitValue;
  const afterNonRecoveryLoss = Math.max(0, d.gross - lossNonRecoverable);
  const lossDiscount = Math.max(0, afterNonRecoveryLoss - d.recovered);
  const netBase = Math.min(0, d.net);
  const netValue = Math.abs(d.net);
  return {
    labels: [['Valor', 'bruto'], ['Perda não', 'recuperada'], ['Desconto na', 'revenda'], ['Valor', 'recuperado'], ['Custo', 'reverso'], ['Saldo', 'econômico']],
    base: [0, afterNonRecoveryLoss, d.recovered, 0, d.net, netBase],
    delta: [d.gross, lossNonRecoverable, lossDiscount, d.recovered, d.reverseCost, netValue],
    colors: ['#c88b55', '#a94d4e', '#c9736f', '#6d7e9c', '#a94d4e', d.net >= 0 ? '#7a9c85' : '#a94d4e']
  };
}

function renderCharts(d) {
  if (typeof Chart === 'undefined') return;
  const wfCanvas = $('waterfall-chart');
  if (wfCanvas) {
    const w = buildWaterfallSeries(d);
    if (!waterfallChart) {
      waterfallChart = new Chart(wfCanvas, {
        type: 'bar',
        data: { labels: w.labels, datasets: [
          { label: 'base', data: w.base, backgroundColor: 'transparent', stack: 'wf', borderWidth: 0 },
          { label: 'valor', data: w.delta, backgroundColor: w.colors, stack: 'wf', borderRadius: 3, borderSkipped: false }
        ] },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { filter: item => item.dataset.label === 'valor', callbacks: { label: ctx => moneyExact(ctx.raw) } } },
          scales: {
            x: { stacked: true, grid: { display: false }, ticks: { color: '#5c6a60', font: { size: 10.5 } } },
            y: { stacked: true, grid: { color: '#e3e9e2' }, ticks: { color: '#5c6a60', font: { size: 10.5 }, callback: value => money(value) } }
          }
        }
      });
    } else {
      waterfallChart.data.labels = w.labels;
      waterfallChart.data.datasets[0].data = w.base;
      waterfallChart.data.datasets[1].data = w.delta;
      waterfallChart.data.datasets[1].backgroundColor = w.colors;
      waterfallChart.update();
    }
  }

  const fnCanvas = $('funnel-chart');
  if (fnCanvas) {
    const labels = ['Retornadas', 'Recuperáveis', 'Revendidas'];
    const values = [d.units, d.recoveredUnits, d.recoveredUnits * d.saleRate / 100];
    const colors = ['#c88b55', '#8ea190', '#6d7e9c'];
    if (!funnelChart) {
      funnelChart = new Chart(fnCanvas, {
        type: 'bar',
        data: { labels, datasets: [{ data: values, backgroundColor: colors, borderRadius: 3, barThickness: 28 }] },
        options: {
          indexAxis: 'y', responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => `${ctx.raw.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} unidades` } } },
          scales: {
            x: { grid: { color: '#e3e9e2' }, ticks: { color: '#5c6a60', font: { size: 10.5 } } },
            y: { grid: { display: false }, ticks: { color: '#45564a', font: { size: 11, weight: '600' } } }
          }
        }
      });
    } else {
      funnelChart.data.datasets[0].data = values;
      funnelChart.update();
    }
  }

  const mixCanvas = $('cost-mix-chart');
  if (mixCanvas) {
    const unit = [number('freight'), number('inspection'), number('rework'), number('packaging')];
    if (!costMixChart) {
      costMixChart = new Chart(mixCanvas, {
        type: 'doughnut',
        data: { labels: ['Frete', 'Triagem', 'Reparo', 'Embalagem'], datasets: [{ data: unit, backgroundColor: ['#c88b55', '#6d7e9c', '#7a9c85', '#a94d4e'], borderWidth: 2, borderColor: '#fffdf8' }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '60%', plugins: { legend: { position: 'right', labels: { boxWidth: 10, font: { size: 11 } } }, tooltip: { callbacks: { label: ctx => `${ctx.label}: ${moneyExact(ctx.raw)} / un.` } } } }
      });
    } else {
      costMixChart.data.datasets[0].data = unit;
      costMixChart.update();
    }
  }
}

/* ===========================================================================
   SIMULAÇÃO, RESOLUÇÃO E CARTÕES DO CENÁRIO
   =========================================================================== */
function renderSimulator() {
  const d = readScenario(); const positive = d.net >= 0;
  $('gross-value').textContent = money(d.gross); $('reverse-cost').textContent = money(d.reverseCost); $('recovered-value').textContent = money(d.recovered); $('net-value').textContent = money(d.net); $('recovery-percent').textContent = `${d.recoveryRate.toFixed(0)}% recuperável`; $('recovery-fill').style.width = `${d.recoveryRate}%`;
  $('result-badge').textContent = positive ? 'positivo' : 'revisar destino'; $('result-badge').classList.toggle('negative', !positive);
  let title = 'Recuperar com laudo e evidência'; let text = 'O saldo é positivo e o custo reverso está dentro do valor recuperável. Garanta laudo, teste funcional, atualização do estoque e prova de destino.';
  if (!positive && d.recoveryRate < 50) { title = 'Recalcular rota ou reciclar'; text = 'O custo reverso supera o valor recuperado. Consolide coletas, reduza o custo unitário ou encaminhe o material para peças e reciclagem.'; }
  else if (!positive) { title = 'Negociar custo do retorno'; text = 'Há recuperação física, mas o saldo econômico está negativo. Avalie frete, triagem, embalagem, crédito do fornecedor e valor de revenda antes de aprovar o reparo.'; }
  else if (d.saleRate < 55) { title = 'Priorizar peças ou outlet'; text = 'A taxa de revenda está baixa. Compare o valor do produto recondicionado com o aproveitamento de componentes e a venda em canal alternativo.'; }
  $('result-title').textContent = title; $('decision-title').textContent = title; $('decision-text').textContent = text; $('net-caption').textContent = positive ? 'recuperado − custo reverso' : 'saldo abaixo de zero';

  $('ov-gross').textContent = money(d.gross); $('ov-units').textContent = `${d.units.toLocaleString('pt-BR')} un. × ${money(d.unitValue)}`;
  $('ov-cost').textContent = money(d.reverseCost); $('ov-cost-unit').textContent = `${moneyExact(d.costPerUnit)} por unidade`;
  $('ov-recovered').textContent = money(d.recovered); $('ov-recovered-note').textContent = `${d.recoveryRate.toFixed(0)}% recuperável · ${d.saleRate.toFixed(0)}% de revenda`;
  $('ov-net').textContent = money(d.net); $('ov-net-note').textContent = title;
  $('ov-roi').textContent = `${d.roi.toFixed(1).replace('.', ',')}x`;
  document.querySelector('#ov-net').closest('.kpi').classList.toggle('kpi-alert', !positive);
  document.querySelector('#ov-net').closest('.kpi').classList.toggle('kpi-accent', positive);

  renderResolution(d);
  renderCharts(d);
  renderDashboard();
}

function renderResolution(d) {
  const rows = [
    ['01', 'Identificar o lote', `${d.units.toLocaleString('pt-BR')} unidades × ${money(d.unitValue)} = ${money(d.gross)} de valor bruto`, 'Comece pelo volume, valor unitário, motivo e chave RMA. Sem identificação não há rastreabilidade do retorno.'],
    ['02', 'Apurar o custo reverso', `${moneyExact(d.costPerUnit)} por unidade × ${d.units.toLocaleString('pt-BR')} = ${money(d.reverseCost)}`, `Frete ${moneyExact(number('freight'))} + triagem ${moneyExact(number('inspection'))} + reparo ${moneyExact(number('rework'))} + embalagem ${moneyExact(number('packaging'))}.`],
    ['03', 'Separar recuperável e não recuperável', `${d.recoveredUnits.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} recuperáveis · ${d.recoveryLoss.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} para outro destino`, `A taxa recuperável configurada é de ${d.recoveryRate.toFixed(0)}%. O restante não deve voltar ao estoque sem decisão técnica.`],
    ['04', 'Calcular valor recuperado', `${d.recoveredUnits.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} × ${money(d.unitValue)} × ${d.saleRate.toFixed(0)}% = ${money(d.recovered)}`, `A revenda considera o valor unitário e o percentual de preço realizável no canal escolhido.`],
    ['05', 'Decidir o destino', `${money(d.recovered)} − ${money(d.reverseCost)} = ${money(d.net)} de saldo`, d.net >= 0 ? 'Saldo positivo: aprovar recondicionamento, testar, liberar e atualizar o estoque com evidência.' : 'Saldo negativo: consolidar, renegociar a operação ou priorizar peças, outlet e reciclagem com prova de destinação.']
  ];
  $('resolution-steps').innerHTML = rows.map(([index, title, formula, note]) => `<div class="resolution-row"><span>${index}</span><div><h3>${title}</h3><strong>${formula}</strong><p>${note}</p></div></div>`).join('');
}

function renderCase() {
  const p = PRESETS[activePreset];
  $('case-panel').innerHTML = `<span class="chip chip-gold">${p.tool}</span><h3>${p.title}</h3><p>${p.situation}</p><ul class="briefing-list">${p.symptoms.map(item => `<li>${item}</li>`).join('')}</ul>`;
  $('decision-panel').innerHTML = `<h4>Pergunta de decisão</h4><p>${p.question}</p><h4>Alternativas em análise</h4><div class="decision-options">${p.options.map(([key, text]) => `<div><b>${key}</b>${text}</div>`).join('')}</div>`;
  $('active-scenario').textContent = p.label;
  $('result-scenario').textContent = p.scenario;
  $$('.scenario-card').forEach(card => card.classList.toggle('active', card.dataset.preset === activePreset));
  $('flow-critical').textContent = `Etapa crítica: ${FLOW[p.step].title}`;
  renderFlow(p.step); renderCondition(p.condition);
}

function applyPreset(name) {
  activePreset = name;
  Object.entries(FIELD_IDS).forEach(([key, id]) => { $(id).value = PRESETS[name].values[key]; });
  renderCase();
  renderSimulator();
}

function exportCsv() {
  const d = readScenario(); const rows = [['campo', 'valor'], ['cenário', PRESETS[activePreset].label], ['unidades retornadas', d.units], ['valor unitário', d.unitValue], ['frete reverso por unidade', number('freight')], ['triagem por unidade', number('inspection')], ['reparo por unidade', number('rework')], ['embalagem por unidade', number('packaging')], ['taxa recuperável', `${d.recoveryRate}%`], ['valor de revenda', `${d.saleRate}%`], ['valor bruto', d.gross], ['custo reverso total', d.reverseCost], ['valor recuperado', d.recovered], ['saldo econômico', d.net]];
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(';')).join('\n'); const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'fluxo-logistica-reversa.csv'; link.click(); URL.revokeObjectURL(link.href);
}

/* ===========================================================================
   DASHBOARD — filtros de cenário, indicador e componente de custo
   =========================================================================== */
const METRICS = {
  net: { label: 'Saldo econômico', fmt: money },
  reverseCost: { label: 'Custo reverso total', fmt: money },
  recovered: { label: 'Valor recuperado', fmt: money },
  costPerUnit: { label: 'Custo reverso por unidade', fmt: moneyExact },
  roi: { label: 'Retorno sobre o custo', fmt: value => `${value.toFixed(1).replace('.', ',')}x` }
};
const SCENARIO_LABELS = { damage: 'A · Avaria', warranty: 'B · Garantia', regret: 'C · Arrependimento', recall: 'D · Recall', recycle: 'E · Reciclagem', current: 'Atual (simulação)' };
const PART_LABELS = { freight: 'Frete', inspection: 'Triagem', rework: 'Reparo', packaging: 'Embalagem' };
const PART_COLORS = { freight: '#c88b55', inspection: '#6d7e9c', rework: '#7a9c85', packaging: '#a94d4e' };
let dashScenarioFilter = 'all';
let dashMetricFilter = 'net';
let dashCategoryFilters = { freight: true, inspection: true, rework: true, packaging: true };
let dashComparisonChart = null;
let dashCompositionChart = null;

function dashboardRows() {
  const rows = Object.entries(PRESETS).map(([key, preset]) => ({ key, label: SCENARIO_LABELS[key], ...compute(preset.values) }));
  rows.push({ key: 'current', label: SCENARIO_LABELS.current, ...readScenario() });
  return rows;
}

function renderDashboard() {
  if (!$('dash-rows')) return;
  const all = dashboardRows();
  const rows = dashScenarioFilter === 'all' ? all : all.filter(row => row.key === dashScenarioFilter);
  const metric = METRICS[dashMetricFilter];
  const values = rows.map(row => row[dashMetricFilter]);
  $('dash-comparison-title').textContent = metric.label;
  if (rows.length) {
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const maxRow = rows[values.indexOf(Math.max(...values))]; const minRow = rows[values.indexOf(Math.min(...values))];
    $('dash-kpi-avg').textContent = metric.fmt(avg); $('dash-kpi-avg-sub').textContent = `${rows.length} cenário(s) no filtro atual`;
    $('dash-kpi-max').textContent = metric.fmt(maxRow[dashMetricFilter]); $('dash-kpi-max-sub').textContent = maxRow.label;
    $('dash-kpi-min').textContent = metric.fmt(minRow[dashMetricFilter]); $('dash-kpi-min-sub').textContent = minRow.label;
    $('dash-kpi-range').textContent = metric.fmt(maxRow[dashMetricFilter] - minRow[dashMetricFilter]);
  }
  $('dash-rows').innerHTML = rows.map(row => `<tr class="${row.key === 'current' ? 'is-current-row' : ''}"><td>${row.label}</td><td>${row.units.toLocaleString('pt-BR')}</td><td>${money(row.gross)}</td><td>${money(row.reverseCost)}</td><td>${money(row.recovered)}</td><td>${money(row.net)}</td><td>${row.roi.toFixed(1).replace('.', ',')}x</td></tr>`).join('');

  if (typeof Chart === 'undefined') return;
  const cmpCanvas = $('dashComparisonChart');
  if (cmpCanvas) {
    const data = { labels: rows.map(row => row.label), datasets: [{ data: values, backgroundColor: rows.map((row, i) => row.key === 'current' ? '#c88b55' : (values[i] < 0 ? '#a94d4e' : '#9bb0a0')), borderRadius: 4, maxBarThickness: 40 }] };
    if (dashComparisonChart) { dashComparisonChart.data = data; dashComparisonChart.update(); }
    else dashComparisonChart = new Chart(cmpCanvas, { type: 'bar', data, options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => METRICS[dashMetricFilter].fmt(ctx.parsed.x) } } }, scales: { x: { ticks: { callback: value => METRICS[dashMetricFilter].fmt(value) }, grid: { color: '#d9e1d8' } }, y: { grid: { display: false } } } } });
  }
  const compCanvas = $('dashCompositionChart');
  if (compCanvas) {
    const cats = Object.keys(dashCategoryFilters).filter(key => dashCategoryFilters[key]);
    const data = { labels: rows.map(row => row.label), datasets: cats.map(cat => ({ label: PART_LABELS[cat], data: rows.map(row => row.parts[cat]), backgroundColor: PART_COLORS[cat] })) };
    if (dashCompositionChart) { dashCompositionChart.data = data; dashCompositionChart.update(); }
    else dashCompositionChart = new Chart(compCanvas, { type: 'bar', data, options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { callback: value => money(value) }, grid: { color: '#d9e1d8' } } }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 9, font: { size: 10 } } }, tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${money(ctx.parsed.y)}` } } } } });
  }
}

/* ===========================================================================
   EVENTOS E INICIALIZAÇÃO
   =========================================================================== */
$$('.flow-node').forEach(node => node.addEventListener('click', () => renderFlow(node.dataset.step)));
$$('.condition-card').forEach(card => card.addEventListener('click', () => renderCondition(card.dataset.condition)));
$$('.scenario-card').forEach(card => card.addEventListener('click', () => applyPreset(card.dataset.preset)));
$$('#reverse-form input').forEach(input => input.addEventListener('input', renderSimulator));
$('#reset-preset').addEventListener('click', () => applyPreset(activePreset));
$('#export-reverse').addEventListener('click', exportCsv);
$('dash-scenario').addEventListener('change', event => { dashScenarioFilter = event.target.value; renderDashboard(); });
$('dash-metric').addEventListener('change', event => { dashMetricFilter = event.target.value; renderDashboard(); });
$$('.dash-category-filters input[data-cat]').forEach(input => input.addEventListener('change', event => { dashCategoryFilters[event.target.dataset.cat] = event.target.checked; renderDashboard(); }));

if (typeof Chart !== 'undefined') { Chart.defaults.font.family = "'DM Sans', system-ui, sans-serif"; Chart.defaults.color = '#5b655d'; }
applyPreset('damage');

document.addEventListener('appshell:tabchange', event => {
  if (event.detail.id === 'panel-cenario') { waterfallChart?.resize(); funnelChart?.resize(); }
  if (event.detail.id === 'panel-simulacao') { costMixChart?.resize(); }
  if (event.detail.id === 'panel-dashboard') { dashComparisonChart?.resize(); dashCompositionChart?.resize(); }
});
