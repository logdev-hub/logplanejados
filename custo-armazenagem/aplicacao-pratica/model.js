// Motor da movimentação interna: estoque de produto acabado → separação → conferência → expedição → carga → liberação.
// Tempos, taxas e custos são premissas didáticas editáveis.

export const ORDER = { id: 'PED-62031', op: 'OP-VAR-118', cliente: 'Varanda sob medida', valor: 12480, doca: 'Doca 1', rota: 'Rota Sul 03' };

// volumes sob medida (medidas em mm) com endereço no porta-paletes: rua-módulo-nível
export const VOLS = [
  { code: 'VAR-SOF-01', n: 'Banco-sofá · estrutura', s: [1.9, .45, .85], kg: 42, row: 'A', mod: 1, lvl: 0, mm: '1900 × 850 × 450', pre: ['sofa_base', 'sofa_pe', 'sofa_encosto', 'sofa_braco'] },
  { code: 'VAR-SOF-02', n: 'Banco-sofá · assentos e almofadas', s: [1.3, .5, .7], kg: 14, row: 'A', mod: 2, lvl: 2, mm: '1300 × 700 × 500', pre: ['sofa_assento', 'almofada_a', 'almofada_b', 'almofada_c', 'manta'] },
  { code: 'VAR-POL-A', n: 'Poltrona A', s: [.82, .7, .8], kg: 18, row: 'B', mod: 1, lvl: 1, mm: '780 × 780 × 970', pre: ['poltrona_a'] },
  { code: 'VAR-POL-B', n: 'Poltrona B', s: [.82, .7, .8], kg: 18, row: 'B', mod: 2, lvl: 1, mm: '780 × 780 × 970', pre: ['poltrona_b'] },
  { code: 'VAR-MES-01', n: 'Mesa de centro', s: [.95, .35, .95], kg: 16, row: 'B', mod: 3, lvl: 3, mm: '900 × 900 × 670', pre: ['mesa_tampo', 'mesa_pe'] },
  { code: 'VAR-EST-01', n: 'Estante de plantas', s: [1.35, .4, .45], kg: 12, row: 'C', mod: 2, lvl: 2, mm: '1300 × 400 × 1040', pre: ['estante_'] },
  { code: 'VAR-BAU-01', n: 'Baú de madeira', s: [.85, .45, .45], kg: 14, row: 'C', mod: 4, lvl: 0, mm: '800 × 400 × 430', pre: ['bau_'] },
  { code: 'VAR-RIP-01', n: 'Painéis ripados (2 un.)', s: [1.65, .25, .95], kg: 22, row: 'A', mod: 4, lvl: 3, mm: '900 × 1600 × 30 (cada)', pre: ['ripado_'] },
];
export const addr = v => `${v.row}-${String(v.mod).padStart(2, '0')}-${v.lvl}`;
export const equipFor = v => (v.lvl === 0 ? 'jack' : 'fork');
export const LOAD_ORDER = [0, 7, 4, 1, 5, 2, 3, 6]; // base primeiro, empilhados depois
export const volume = () => VOLS.reduce((t, v) => t + v.s[0] * v.s[1] * v.s[2], 0) * 1.15;
export const kgTotal = () => VOLS.reduce((t, v) => t + v.kg, 0);

export const VEH = { van: { n: 'Van de carga', cap: 6, kg: 1200, doca: 18 }, vuc: { n: 'VUC 3/4 com baú', cap: 14, kg: 2500, doca: 24 }, fior: { n: 'Utilitário (Fiorino)', cap: 2.8, kg: 600, doca: 14 } };

export const DEF = {
  veh: 'vuc', strategy: 'pedido', optimized: true, pickers: 1, dias: 6, errors: 0,
  rate: { sep: 24, emp: 28, conf: 28, emb: 22, exp: 26, lider: 40, mot: 26 },
  eq: { fork: 38, jack: 9, rf: 2, doca: 18 }, posDia: 1.8, indir: 12,
};
export const STRAT = { pedido: ['Por pedido', 1], onda: ['Em onda (vários pedidos)', .85], zona: ['Por zona', .92] };

export function plan(o = {}) {
  const P = { ...DEF, ...o, rate: { ...DEF.rate, ...o.rate }, eq: { ...DEF.eq, ...o.eq } }, veh = VEH[P.veh], n = VOLS.length, vol = volume(), kg = kgTotal();
  const sf = STRAT[P.strategy][1] * (P.optimized ? 1 : 1.3);
  const picks = VOLS.map(v => (v.lvl === 0 ? 3.2 : 4 + v.lvl * .8) * sf);
  const dist = VOLS.reduce((t, v) => t + (v.lvl === 0 ? 38 : 46) + v.mod * 3, 0) * (P.optimized ? 1 : 1.45) * (P.strategy === 'onda' ? .85 : 1);
  const forkMin = VOLS.reduce((t, v, i) => t + (equipFor(v) === 'fork' ? picks[i] : 0), 0), jackMin = VOLS.reduce((t, v, i) => t + (equipFor(v) === 'jack' ? picks[i] : 0), 0);
  const pickMin = (forkMin + jackMin) / (P.pickers > 1 ? 1.65 : 1);
  const errMin = P.errors * 35;
  const r = P.rate, e = P.eq, A = (k, stage, name, min, lab, eqc, mat = 0, who = '', eqn = '') => ({ k, stage, n: name, min, lab, eqc, mat, cost: lab + eqc + mat, who, eqn });
  const acts = [
    A('wms', 2, 'Processar pedido no WMS', 12, 12 / 60 * r.lider, 12 / 60 * e.rf, 3, 'Líder de expedição', 'WMS e impressora'),
    A('pre', 3, 'Pré-uso de equipamentos e EPIs', 10, 10 / 60 * (r.emp + r.sep), 0, 0, 'Operador + separador', 'Checklist'),
    A('pick', 4, 'Separação no estoque', pickMin, (forkMin / 60 * r.emp + jackMin / 60 * r.sep) * (P.pickers > 1 ? 1.15 : 1), forkMin / 60 * e.fork + jackMin / 60 * e.jack + (forkMin + jackMin) / 60 * e.rf, 0, `${P.pickers} separador(es) + operador`, 'Empilhadeira, transpaleteira, coletor'),
    A('conf', 5, 'Conferência 100% pedido × físico', n * 3 + 6 + errMin, (n * 3 + 6 + errMin) / 60 * r.conf, (n * 3 + 6) / 60 * e.rf, P.errors * 28, 'Conferente', 'Coletor, trena, balança'),
    A('emb', 6, 'Embalagem, etiqueta e unitização', n * 4 + 8, (n * 4 + 8) / 60 * r.emb * 2, 0, n * 9 + 36, '2 embaladores', 'Filme, mantas, paletes, etiquetas'),
    A('mov', 7, 'Movimentação para expedição', 14, 14 / 60 * r.sep, 14 / 60 * e.jack, 0, 'Operador', 'Transpaleteira elétrica'),
    A('veic', 8, 'Chegada e inspeção do veículo', 18, 18 / 60 * (r.exp + r.mot), 18 / 60 * veh.doca, 0, 'Expedidor + motorista', 'Doca e checklist'),
    A('carga', 9, 'Carregamento e travamento', n * 3.5 + 10, (n * 3.5 + 10) / 60 * (r.exp + r.sep * 2), (n * 3.5 + 10) / 60 * (veh.doca + e.jack), 22, 'Expedidor + 2 carregadores', 'Doca, transpaleteira, cintas'),
    A('doc', 10, 'Documentos, lacre e liberação', 12, 12 / 60 * (r.exp + r.lider), 12 / 60 * e.rf, 14, 'Expedidor + líder', 'NF-e, lacre, portaria'),
  ];
  const direct = acts.reduce((t, a) => t + a.cost, 0);
  const storage = n * P.dias * P.posDia * 1.0;
  const indir = direct * P.indir / 100;
  const total = direct + storage + indir;
  const minutes = acts.reduce((t, a) => t + a.min, 0);
  const lab = acts.reduce((t, a) => t + a.lab, 0), eqc = acts.reduce((t, a) => t + a.eqc, 0), mat = acts.reduce((t, a) => t + a.mat, 0);
  const lph = n / (pickMin / 60), accuracy = Math.max(0, 100 - P.errors / n * 100);
  return { P, veh, n, vol, kg, fits: vol <= veh.cap * .85 && kg <= veh.kg, acts, picks, dist, pickMin, forkMin, jackMin, direct, storage, indir, total, minutes, lab, eqc, mat, lph, accuracy, pct: total / ORDER.valor * 100 };
}

export const money = v => 'R$ ' + (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money0 = v => 'R$ ' + Math.round(v || 0).toLocaleString('pt-BR');
export const num = (v, d = 1) => (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const hm = m => `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, '0')}`;
