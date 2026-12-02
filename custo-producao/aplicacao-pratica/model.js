// Motor de produção: BOM, plano de corte, tempos, sequenciamento e custos.
// Medidas dos módulos extraídas da maquete 3D (maquete-cozinha.obj); preços e tempos são premissas didáticas editáveis.

export const T = 18; // espessura do MDF (mm)

export const MODS = [
  { k: 'base_pia',   n: 'Base da pia',      s: 'Base · 2 portas',   kind: 'base',   W: 1100, H: 860,  D: 600, doors: 2, fin: 'NOG', pre: ['base_pia'],  c: [-0.75, .5, -1.17], col: '#c88b55' },
  { k: 'base_c',     n: 'Base direita',     s: 'Base · 3 portas',   kind: 'base',   W: 1000, H: 860,  D: 600, doors: 3, fin: 'NOG', pre: ['base_c_'],   c: [0.9, .5, -1.17],   col: '#efc493' },
  { k: 'base_esq',   n: 'Base esquerda',    s: 'Base · 3 portas',   kind: 'base',   W: 1500, H: 860,  D: 600, doors: 3, fin: 'NOG', pre: ['base_esq'],  c: [-1.37, .5, -.3],   col: '#bb9a68' },
  { k: 'ilha',       n: 'Ilha',             s: 'Ilha · 4 portas',   kind: 'ilha',   W: 1600, H: 860,  D: 700, doors: 4, fin: 'NOG', pre: ['ilha_corpo', 'ilha_porta', 'ilha_puxador'], c: [0.3, .5, .22], col: '#8ea190' },
  { k: 'aereo_a',    n: 'Aéreo A',          s: 'Aéreo · 2 portas',  kind: 'aereo',  W: 1100, H: 700,  D: 350, doors: 2, fin: 'CER', pre: ['aereo_a_'],  c: [-0.75, 1.8, -1.42], col: '#c97858' },
  { k: 'aereo_b',    n: 'Aéreo B',          s: 'Aéreo · 3 portas',  kind: 'aereo',  W: 1000, H: 700,  D: 350, doors: 3, fin: 'CER', pre: ['aereo_b_'],  c: [0.9, 1.8, -1.42],  col: '#7a9c85' },
  { k: 'aereo_esq',  n: 'Aéreo esquerdo',   s: 'Aéreo · 2 portas',  kind: 'aereo',  W: 900,  H: 700,  D: 350, doors: 2, fin: 'CER', pre: ['aereo_esq'], c: [-1.62, 1.8, -.3],  col: '#a94d4e' },
  { k: 'despensa',   n: 'Despensa',         s: 'Torre · 2 portas',  kind: 'torre',  W: 600,  H: 2100, D: 600, doors: 2, fin: 'CER', pre: ['despensa'],  c: [1.65, 1.05, -1.17], col: '#d9c19a' },
];
export const EXT_PRE = ['geladeira', 'fogao', 'forno', 'coifa', 'boca_fogao', 'pia_cuba', 'torneira', 'bancada', 'ilha_tampo', 'banqueta', 'janela'];
export const SHELL_PRE = ['piso', 'parede', 'azulejo', 'regua'];
export const modBy = k => MODS.find(m => m.k === k);

export const FIN = { NOG: { n: 'MDF 18 mm Nogueira', color: '#7a5236', sheet: 385 }, CER: { n: 'MDF 18 mm Cerejeira', color: '#b5703c', sheet: 428 }, BR: { n: 'MDF 3 mm Branco (fundos)', color: '#e9e6df', sheet: 78 } };
export const SHEET = { W: 2750, H: 1840 };

export const PRICE = {
  tapeBody: { NOG: 1.6, CER: 1.8 }, tapeDoor: { NOG: 3.4, CER: 3.7 }, // R$/m
  hinge: 7.2, handle: 19, foot: 4.1, bracket: 24, confirmat: .38, dowel: .14, shelfPin: .45, nail: .05, glueTape: .07,
};

// ───────── peças de cada módulo (mm) ─────────
export function partsOf(m) {
  const { W, H, D, doors, kind } = m, P = [];
  const add = (id, n, q, a, b, mat, tapeLen, role, tapeKind = 'body') => P.push({ id, n, q, a, b, mat, role, tapeLen, tapeKind, mod: m.k, fin: m.fin });
  const inner = W - 2 * T, div = kind !== 'torre' && W >= 1000, secs = div ? 2 : 1;
  add('LAT', 'Lateral', 2, H, D, m.fin, H, 'lat');
  if (kind === 'aereo' || kind === 'torre') { add('TOP', 'Topo', 1, inner, D, m.fin, inner, 'top'); add('BAS', 'Base', 1, inner, D, m.fin, inner, 'bas'); }
  else { add('BAS', 'Base', 1, inner, D, m.fin, inner, 'bas'); add('TRV', 'Travessa', 2, inner, 100, m.fin, inner, 'trv'); }
  if (div) add('DIV', 'Divisória', 1, H - 2 * T, D - 20, m.fin, H - 2 * T, 'div');
  const shelves = kind === 'torre' ? 4 : 1, sw = div ? (W - 3 * T) / 2 - 2 : inner - 2;
  add('PRA', 'Prateleira', shelves * secs, Math.round(sw), D - 30, m.fin, Math.round(sw), 'pra');
  P.push({ id: 'FUN', n: 'Fundo 3 mm', q: 1, a: W - 6, b: H - 6, mat: 'BR', role: 'fun', tapeLen: 0, tapeKind: 'none', mod: m.k, fin: 'BR' });
  const dw = Math.round(W / doors - 3), dh = H - 4;
  add('POR', 'Porta', doors, dh, dw, m.fin, 2 * (dh + dw), 'por', 'door');
  return P;
}
export function hardwareOf(m) {
  const { W, H, doors, kind } = m, div = kind !== 'torre' && W >= 1000, shelves = (kind === 'torre' ? 4 : 1) * (div ? 2 : 1);
  const hinge = doors * (H >= 2000 ? 5 : H > 1000 ? 3 : 2);
  const foot = kind === 'base' || kind === 'ilha' || kind === 'torre' ? (W > 1000 ? 6 : 4) : 0;
  const bracket = kind === 'aereo' ? 2 : 0;
  const confirmat = 12 + (div ? 4 : 0) + (kind === 'torre' ? 4 : 0), dowel = 16 + (div ? 8 : 0), shelfPin = shelves * 4, nail = 24;
  return { hinge, handle: doors, foot, bracket, confirmat, dowel, shelfPin, nail };
}
export const HW_LABEL = { hinge: ['Dobradiça 35 mm c/ amortecedor', 'un'], handle: ['Puxador', 'un'], foot: ['Pé regulável', 'un'], bracket: ['Suporte de fixação (par)', 'un'], confirmat: ['Parafuso confirmat', 'un'], dowel: ['Cavilha de madeira', 'un'], shelfPin: ['Suporte de prateleira', 'un'], nail: ['Prego do fundo', 'un'] };

// ───────── plano de corte (empacotamento em prateleiras) ─────────
export function nest(rects, { kerf = 4, trim = 10, rotate = true } = {}) {
  const UW = SHEET.W - 2 * trim, UH = SHEET.H - 2 * trim, sheets = [];
  const list = rects.map(r => ({ ...r })).sort((a, b) => Math.max(b.a, b.b) - Math.max(a.a, a.b) || b.b - a.b);
  const newSheet = () => { const s = { rows: [], items: [], used: 0 }; sheets.push(s); return s; };
  for (const r of list) {
    let placed = false;
    const orients = rotate ? [[r.a, r.b, false], [r.b, r.a, true]] : [[r.a, r.b, false]];
    for (const s of sheets) {
      for (const [w, h, rot] of orients) {
        if (w > UW || h > UH) continue;
        const row = s.rows.find(o => h <= o.h && o.x + w <= UW);
        if (row) { s.items.push({ ...r, x: row.x, y: row.y, w, h, rot }); row.x += w + kerf; placed = true; break; }
      }
      if (placed) break;
      const usedH = s.rows.length ? s.rows[s.rows.length - 1].y + s.rows[s.rows.length - 1].h + kerf : 0;
      for (const [w, h, rot] of orients) {
        if (w > UW || usedH + h > UH) continue;
        const row = { y: usedH, h, x: w + kerf }; s.rows.push(row); s.items.push({ ...r, x: 0, y: usedH, w, h, rot }); placed = true; break;
      }
      if (placed) break;
    }
    if (!placed) { const s = newSheet(); const [w, h, rot] = orients.find(([w, h]) => w <= UW && h <= UH) || orients[0]; s.rows.push({ y: 0, h, x: w + kerf }); s.items.push({ ...r, x: 0, y: 0, w, h, rot }); }
  }
  const sheetArea = SHEET.W * SHEET.H;
  for (const s of sheets) s.used = s.items.reduce((t, i) => t + i.w * i.h, 0);
  const used = sheets.reduce((t, s) => t + s.used, 0);
  return { sheets, util: sheets.length ? used / (sheets.length * sheetArea) : 0, usedM2: used / 1e6, sheetM2: sheets.length * sheetArea / 1e6 };
}

export const DEF = {
  kerf: 4, rotate: true, trim: 10,
  rate: { cut: 28, edge: 26, cnc: 34, asm: 30, qa: 32, aux: 20, eng: 55 },       // R$/h por pessoa
  mach: { saw: 38, edge: 32, cnc: 46, bench: 6 },                                // R$/h por máquina
  crew: { saw: 2, edge: 2, cnc: 1, asm: 1, qa: 1, pack: 2 },                    // pessoas por operação
  overhead: 14.5,   // R$/h de MO direta (aluguel, energia geral, administração)
  scrap: 1.5, rework: 4, margin: 22, tax: 14, asm: 2, order: 'proj',
};

// ───────── plano completo ─────────
export function buildPlan(o = {}) {
  const P = { ...DEF, ...o, rate: { ...DEF.rate, ...o.rate }, mach: { ...DEF.mach, ...o.mach }, crew: { ...DEF.crew, ...o.crew } };
  const parts = MODS.flatMap(partsOf);
  const byMat = { NOG: [], CER: [], BR: [] };
  parts.forEach(p => { for (let i = 0; i < p.q; i++) byMat[p.mat].push({ ...p, idx: i }); });
  const nests = {}; let matCost = 0, sheetsTotal = 0, lossCost = 0;
  for (const k of Object.keys(byMat)) {
    nests[k] = nest(byMat[k], { kerf: P.kerf, trim: P.trim, rotate: k === 'BR' ? true : P.rotate });
    const cost = nests[k].sheets.length * FIN[k].sheet; matCost += cost; sheetsTotal += nests[k].sheets.length; lossCost += cost * (1 - nests[k].util);
  }
  const mods = MODS.map(m => {
    const pp = parts.filter(p => p.mod === m.k), hw = hardwareOf(m);
    const pieces = pp.reduce((t, p) => t + p.q, 0), area = pp.reduce((t, p) => t + p.q * p.a * p.b, 0) / 1e6;
    const tapeBody = pp.filter(p => p.tapeKind === 'body').reduce((t, p) => t + p.q * p.tapeLen, 0) / 1000 * 1.05;
    const tapeDoor = pp.filter(p => p.tapeKind === 'door').reduce((t, p) => t + p.q * p.tapeLen, 0) / 1000 * 1.05;
    const edged = pp.filter(p => p.tapeKind !== 'none').reduce((t, p) => t + p.q, 0);
    const drilled = pp.filter(p => ['lat', 'div', 'pra', 'por', 'bas', 'top'].includes(p.role)).reduce((t, p) => t + p.q, 0);
    const div = m.kind !== 'torre' && m.W >= 1000, sh = (m.kind === 'torre' ? 4 : 1) * (div ? 2 : 1);
    const hwCost = hw.hinge * PRICE.hinge + hw.handle * PRICE.handle + hw.foot * PRICE.foot + hw.bracket * PRICE.bracket + hw.confirmat * PRICE.confirmat + hw.dowel * PRICE.dowel + hw.shelfPin * PRICE.shelfPin + hw.nail * PRICE.nail;
    const tapeCost = tapeBody * PRICE.tapeBody[m.fin] + tapeDoor * PRICE.tapeDoor[m.fin] + (tapeBody + tapeDoor) * PRICE.glueTape;
    const insumos = 6 + 4 * m.doors, pack = 14 + area * 5.5;
    return { m, parts: pp, hw, pieces, area, tapeBody, tapeDoor, edged, drilled, hwCost, tapeCost, insumos, pack, shelves: sh, div };
  });
  const totPieces = mods.reduce((t, x) => t + x.pieces, 0), totTape = mods.reduce((t, x) => t + x.tapeBody + x.tapeDoor, 0), totEdged = mods.reduce((t, x) => t + x.edged, 0), totDrilled = mods.reduce((t, x) => t + x.drilled, 0);
  const sawTotal = 20 + sheetsTotal * 12 + totPieces * .7, edgeTotal = 25 + totTape * .4 + totEdged * .25, cncTotal = 20 + totDrilled * .8;
  for (const x of mods) {
    const m = x.m;
    x.t = {
      saw: sawTotal * x.pieces / totPieces, edge: edgeTotal * (x.tapeBody + x.tapeDoor + 1) / (totTape + 8),
      cnc: cncTotal * x.drilled / totDrilled,
      asm: 40 + .03 * m.W + 14 * m.doors + 6 * x.shelves + (x.div ? 10 : 0) + (m.kind === 'torre' ? 25 : 0),
      qa: 12 + 4 * m.doors, pack: 10 + .012 * m.W,
    };
    const t = x.t, r = P.rate, mc = P.mach, c = P.crew;
    x.cost = {
      mdf: 0, // distribuído abaixo por área
      tape: x.tapeCost, hw: x.hwCost, ins: x.insumos + x.pack,
      lab: (t.saw / 60) * (r.cut + r.aux * (c.saw - 1)) + (t.edge / 60) * (r.edge + r.aux * (c.edge - 1)) + (t.cnc / 60) * r.cnc * c.cnc + (t.asm / 60) * r.asm + (t.pack / 60) * r.aux * c.pack,
      mach: (t.saw / 60) * mc.saw + (t.edge / 60) * mc.edge + (t.cnc / 60) * mc.cnc + (t.asm / 60) * mc.bench,
      qa: (t.qa / 60) * r.qa,
    };
  }
  const sheetShare = {}; // custo de chapa rateado por área de peça
  const totArea = {}; parts.forEach(p => totArea[p.mat] = (totArea[p.mat] || 0) + p.q * p.a * p.b / 1e6);
  for (const x of mods) { x.cost.mdf = 0; x.cost.sheetLoss = 0; for (const k of Object.keys(nests)) { const a = x.parts.filter(p => p.mat === k).reduce((t, p) => t + p.q * p.a * p.b / 1e6, 0), sc = nests[k].sheets.length * FIN[k].sheet; const share = totArea[k] ? a / totArea[k] : 0; x.cost.mdf += sc * share * nests[k].util; x.cost.sheetLoss += sc * share * (1 - nests[k].util); } }
  const eng = 3.5 * P.rate.eng + 1.5 * P.rate.eng; // projeto, BOM, PCP e nesting
  const iqc = 1.5 * P.rate.qa + (3 * .25) * P.rate.qa + 90; // recebimento + 1ª peça + calibração
  const sum = f => mods.reduce((t, x) => t + f(x), 0);
  const C = {
    mdf: sum(x => x.cost.mdf), loss: sum(x => x.cost.sheetLoss), tape: sum(x => x.cost.tape), hw: sum(x => x.cost.hw), ins: sum(x => x.cost.ins),
    lab: sum(x => x.cost.lab) + eng, mach: sum(x => x.cost.mach), qa: sum(x => x.cost.qa) + iqc,
  };
  const laborH = (C.lab - eng) / 24 + 5, ind = (sum(x => x.t.saw + x.t.edge + x.t.cnc + x.t.asm + x.t.pack) / 60) * P.overhead;
  C.ind = ind;
  const matBase = C.mdf + C.loss + C.tape + C.hw + C.ins, convBase = C.lab + C.mach;
  C.scrap = matBase * P.scrap / 100; C.rework = convBase * P.rework / 100;
  C.total = Object.entries(C).filter(([k]) => k !== 'total').reduce((t, [, v]) => t + v, 0);
  const priceDen = Math.max(.1, 1 - (P.margin + P.tax) / 100);
  C.price = C.total / priceDen; C.profit = C.price * P.margin / 100; C.taxv = C.price * P.tax / 100;
  for (const x of mods) {
    const tot = x.cost.mdf + x.cost.sheetLoss + x.cost.tape + x.cost.hw + x.cost.ins + x.cost.lab + x.cost.mach + x.cost.qa;
    x.total = tot * (1 + (P.scrap * .6 + P.rework * .4) / 100) + (C.ind) * (x.t.saw + x.t.edge + x.t.cnc + x.t.asm + x.t.pack) / sum(y => y.t.saw + y.t.edge + y.t.cnc + y.t.asm + y.t.pack);
  }
  const share = mods.reduce((t, x) => t + x.total, 0);
  mods.forEach(x => { x.total *= (C.total - eng - iqc) / share; x.total += (eng + iqc) / mods.length; });
  return { P, parts, nests, mods, C, sheetsTotal, totPieces, totTape, sched: schedule(mods, P) };
}

// ───────── sequenciamento com recursos finitos (minutos de trabalho) ─────────
export const ORDERS = {
  proj: { n: 'Ordem do projeto', f: (a, b) => MODS.indexOf(a.m) - MODS.indexOf(b.m) },
  spt: { n: 'Menor tempo primeiro (SPT)', f: (a, b) => (a.t.asm + a.t.qa) - (b.t.asm + b.t.qa) },
  lpt: { n: 'Maior tempo primeiro (LPT)', f: (a, b) => (b.t.asm + b.t.qa) - (a.t.asm + a.t.qa) },
  aer: { n: 'Aéreos e torre primeiro', f: (a, b) => ({ aereo: 0, torre: 1, base: 2, ilha: 3 }[a.m.kind] - { aereo: 0, torre: 1, base: 2, ilha: 3 }[b.m.kind]) },
};
export function schedule(mods, P) {
  const list = [...mods].sort(ORDERS[P.order]?.f || ORDERS.proj.f);
  const ops = []; const prev = { saw: P.setupSaw ?? 0, edge: 0, cnc: 0 };
  const free = { saw: 0, edge: 0, cnc: 0, qa: 0, pack: 0 }; const asm = Array(P.asm).fill(0);
  const setup = { saw: 20, edge: 25, cnc: 20 };
  const resName = { saw: 'Seccionadora', edge: 'Coladeira de bordas', cnc: 'CNC furadeira', qa: 'Inspeção final', pack: 'Embalagem' };
  list.forEach((x, i) => {
    let ready = 0;
    for (const r of ['saw', 'edge', 'cnc']) {
      const st = Math.max(ready, free[r]) + (i === 0 ? setup[r] : 0), en = st + x.t[r];
      ops.push({ mod: x.m.k, res: r, lane: resName[r], s: st - (i === 0 ? setup[r] : 0), setup: i === 0 ? setup[r] : 0, e: en }); free[r] = en; ready = en;
    }
    let j = 0; for (let k = 1; k < asm.length; k++) if (asm[k] < asm[j]) j = k;
    const st = Math.max(ready, asm[j]), en = st + x.t.asm; asm[j] = en; ops.push({ mod: x.m.k, res: 'asm', lane: 'Montador ' + (j + 1), s: st, e: en, w: j }); ready = en;
    const qs = Math.max(ready, free.qa), qe = qs + x.t.qa; free.qa = qe; ops.push({ mod: x.m.k, res: 'qa', lane: 'Inspeção final', s: qs, e: qe });
    const ps = Math.max(qe, free.pack), pe = ps + x.t.pack; free.pack = pe; ops.push({ mod: x.m.k, res: 'pack', lane: 'Embalagem', s: ps, e: pe }); x.done = pe;
  });
  const make = Math.max(...ops.map(o => o.e));
  const lanes = ['Seccionadora', 'Coladeira de bordas', 'CNC furadeira', ...Array.from({ length: P.asm }, (_, i) => 'Montador ' + (i + 1)), 'Inspeção final', 'Embalagem'];
  const busy = {}; lanes.forEach(l => busy[l] = ops.filter(o => o.lane === l).reduce((t, o) => t + (o.e - o.s), 0));
  return { ops, make, lanes, util: Object.fromEntries(lanes.map(l => [l, busy[l] / make])), order: list.map(x => x.m.k), done: Object.fromEntries(list.map(x => [x.m.k, x.done])), days: make / 480 };
}
export function clock(min) {
  const d = Math.floor(min / 480) + 1, t = min % 480, mm = t < 240 ? 8 * 60 + t : 13 * 60 + (t - 240);
  return `Dia ${d} · ${String(Math.floor(mm / 60)).padStart(2, '0')}:${String(Math.round(mm % 60)).padStart(2, '0')}`;
}
export const money = v => 'R$ ' + (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money0 = v => 'R$ ' + Math.round(v || 0).toLocaleString('pt-BR');
export const num = (v, d = 1) => (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
