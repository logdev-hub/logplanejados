// Motor da logística reversa: casos, veículos, tempos, custos, laudo e destinação.
// Valores, prazos e taxas são premissas didáticas editáveis; ajuste a contratos, legislação e parceiros homologados.

export const SC = {
  mesa: {
    key: 'mesa', n: 'Substituir a mesa', short: 'Mesa · pós-consumo', tag: 'Pós-consumo', ped: 'PED-48213',
    item: 'Mesa de escritório com gaveteiro', price: 1480, prodCost: 610, kg: 52, prefix: ['mesa', 'gaveteiro', 'gaveta'],
    onTop: ['monitor', 'teclado', 'mouse', 'luminaria', 'papeis', 'caneca'], focus: ['mesa', 'gaveteiro', 'gaveta', 'monitor', 'teclado', 'mouse', 'luminaria', 'papeis', 'caneca'],
    vols: [{ n: 'Tampo', s: [1.7, .12, .86], kg: 26 }, { n: 'Gaveteiro', s: [.5, .8, .66], kg: 12 }, { n: 'Estrutura (pernas e travessa)', s: [1.15, .3, .82], kg: 14 }],
    disassemble: 25, c: [.35, .5, .45],
    comp: [['MDF / MDP', .78, '#b5703c', .18], ['Aço pintado', .14, '#9aa0a4', .9], ['Plástico e ferragens', .05, '#6f9fb3', .35], ['Resíduo não reciclável', .03, '#555b57', -.45]],
    motivos: [['sub', 'Substituição: móvel pós-consumo'], ['doa', 'Quero doar (móvel em bom estado)'], ['desc', 'Descarte ambiental correto']],
  },
  prat: {
    key: 'prat', n: 'Devolver as prateleiras com defeito', short: 'Prateleiras · defeito', tag: 'Pós-venda / garantia', ped: 'PED-48377',
    item: '2 estantes (prateleiras) 900 × 2100 mm', price: 1780, prodCost: 540, kg: 76, prefix: ['estante_a', 'estante_b'],
    onTop: ['livro', 'vaso'], focus: ['estante_a', 'estante_b', 'livro', 'vaso'],
    vols: [{ n: 'Estante A · laterais e fundo', s: [2.2, .22, .42], kg: 19 }, { n: 'Estante A · prateleiras', s: [.96, .3, .42], kg: 19 }, { n: 'Estante B · laterais e fundo', s: [2.2, .22, .42], kg: 19 }, { n: 'Estante B · prateleiras', s: [.96, .3, .42], kg: 19 }],
    disassemble: 40, c: [0, 1.0, -1.6],
    comp: [['MDF 18 mm', .9, '#b5703c', .18], ['Fundo HDF', .05, '#d9c19a', .12], ['Ferragens metálicas', .04, '#9aa0a4', .9], ['Resíduo não reciclável', .01, '#555b57', -.45]],
    motivos: [['def', 'Defeito de fabricação'], ['dano', 'Chegou danificada (transporte)'], ['arr', 'Arrependimento / não gostei']],
  },
};

export const VEH = {
  fior: { n: 'Utilitário (Fiorino)', cap: 2.8, kg: 600, km: 1.9, h: 22 },
  van: { n: 'Van de carga', cap: 6, kg: 1200, km: 2.8, h: 30 },
  vuc: { n: 'VUC 3/4 com baú', cap: 14, kg: 2500, km: 3.9, h: 48 },
};

export const DEST = {
  troca: { n: 'Troca (reposição)', zone: 'troca', col: '#7a9c85', icon: '⇄' },
  reparo: { n: 'Reparo e devolução ao cliente', zone: 'reparo', col: '#bb9a68', icon: '🛠' },
  credito: { n: 'Crédito / estorno ao cliente', zone: 'fornec', col: '#6f9fb3', icon: '＄' },
  devolver: { n: 'Devolução ao cliente (improcedente)', zone: 'troca', col: '#8ea190', icon: '↩' },
  fornec: { n: 'Devolução ao fornecedor (RNC)', zone: 'fornec', col: '#c97858', icon: '⎘' },
  doacao: { n: 'Doação', zone: 'doacao', col: '#efc493', icon: '♡' },
  recicla: { n: 'Reciclagem por fração', zone: 'recicla', col: '#c88b55', icon: '♻' },
  descarte: { n: 'Descarte ambientalmente adequado', zone: 'recicla', col: '#a94d4e', icon: '⚠' },
};

// ───────── laudo ─────────
export function laudoMesa(l) {
  const bad = l.umid || l.infest;
  let cond = 'A', why = 'Móvel completo, íntegro e limpo.';
  if (bad) { cond = 'D'; why = 'Contaminação (umidade severa, mofo ou infestação) impede doação e reciclagem comum.'; }
  else if (!l.tampo && !l.estrut) { cond = 'C'; why = 'Sem condição de uso: segue para reciclagem por fração.'; }
  else if (!l.tampo || !l.estrut || !l.compl) { cond = 'B'; why = 'Uso possível após reparo leve ou reposição de ferragens.'; }
  const dest = cond === 'A' ? 'doacao' : cond === 'B' ? 'doacao' : cond === 'C' ? 'recicla' : 'descarte';
  return { cond, why, dest, opts: cond === 'A' ? ['doacao', 'recicla'] : cond === 'B' ? ['doacao', 'recicla'] : cond === 'C' ? ['recicla', 'descarte'] : ['descarte'], proc: null };
}
export function laudoPrat(l) {
  const fab = l.empen || l.lasc || l.furo || l.fita, cliente = l.umid || l.mont, struct = l.empen || l.lasc;
  if (!fab && !l.transp && !cliente) return { cond: 'A', proc: 'sem', why: 'Nenhum defeito constatado: produto conforme.', dest: 'devolver', opts: ['devolver', 'credito'] };
  if (cliente) return { cond: 'C', proc: 'improc', why: 'Causa atribuída ao uso/instalação (umidade ou montagem incorreta): garantia não se aplica.', dest: 'devolver', opts: ['devolver', 'reparo', 'descarte'] };
  if (l.transp && !fab) return { cond: 'B', proc: 'transp', why: 'Avaria de transporte: acionar transportadora/seguro e repor o produto.', dest: 'troca', opts: ['troca', 'credito', 'reparo'] };
  return { cond: struct ? 'C' : 'B', proc: 'fab', why: struct ? 'Defeito estrutural de fabricação (empenamento/lascamento): troca é a solução mais segura.' : 'Defeito de acabamento/furação: reparo viável ou troca.', dest: struct ? 'troca' : 'reparo', opts: struct ? ['troca', 'credito', 'fornec'] : ['reparo', 'troca', 'credito'] };
}

// ───────── plano (tempo, recursos e custo) ─────────
export const DEF = { km: 18, veh: 'van', helpers: 1, elev: true, andar: 2, stops: 3, rate: { drv: 26, hlp: 20, rec: 28, tri: 32, prep: 24 }, dest: null, speed: 28, supMargin: .6 };
export function volume(sc) { return sc.vols.reduce((t, v) => t + v.s[0] * v.s[1] * v.s[2], 0) * 1.15; }
export function plan(scKey, o = {}) {
  const sc = SC[scKey], P = { ...DEF, ...o, rate: { ...DEF.rate, ...o.rate } }, veh = VEH[P.veh], nv = sc.vols.length, vol = volume(sc);
  const fits = vol <= veh.cap * .8 && sc.kg <= veh.kg;
  const slow = P.helpers < 2 ? 1.5 : 1;
  const t = {
    chegada: 12, conf: 8, acesso: P.elev ? 4 : Math.max(0, P.andar) * 5 * nv * .6,
    desm: sc.disassemble * slow, emb: nv * 6 * slow, carga: nv * 5 / (P.helpers > 1 ? 1.6 : 1), termo: 6,
  };
  t.visita = Object.values(t).reduce((a, b) => a + b, 0);
  t.drive = P.km / P.speed * 60; t.desc = nv * 4 / (P.helpers > 1 ? 1.6 : 1); t.rec = 25; t.tri = scKey === 'mesa' ? 30 : 45;
  const crew = P.rate.drv + P.helpers * P.rate.hlp, stopsF = 1 / P.stops;
  const hv = (t.visita + t.drive * 2) / 60;
  const c = {
    veiculo: (P.km * 2 * veh.km + hv * veh.h) * stopsF,
    equipe: hv * crew * stopsF,
    plataforma: 4.5,
    protecao: nv * 9 + 12,
    recepcao: (t.desc + t.rec) / 60 * P.rate.rec,
    triagem: t.tri / 60 * P.rate.tri,
  };
  const kg = sc.kg;
  // destinação
  const d = P.dest || (scKey === 'mesa' ? 'doacao' : 'troca'); let dest = 0, rec = 0, det = [];
  if (d === 'troca') { dest = sc.prodCost * 2 + 190; rec = 0; det.push(['Produto de reposição (custo de fábrica)', sc.prodCost * 2], ['Frete de reposição', 190]); const cr = sc.prodCost * 2 * P.supMargin; rec = cr; det.push(['Crédito do fornecedor (RNC) ', -cr]); }
  else if (d === 'reparo') { dest = 160 * 2 + 70; det.push(['Reparo (peças + mão de obra)', 320], ['Frete de devolução', 70]); }
  else if (d === 'credito') { dest = sc.price; det.push(['Estorno ao cliente', sc.price]); rec = sc.prodCost * 2 * P.supMargin; det.push(['Crédito do fornecedor (RNC)', -rec]); }
  else if (d === 'devolver') { dest = 90; det.push(['Frete de retorno ao cliente', 90]); }
  else if (d === 'fornec') { dest = 60; rec = sc.prodCost * 2 * P.supMargin; det.push(['Logística ao fornecedor', 60], ['Crédito do fornecedor (RNC)', -rec]); }
  else if (d === 'doacao') { dest = 60; det.push(['Logística de entrega à instituição', 60]); }
  else if (d === 'recicla') { rec = sc.comp.reduce((a, [, f, , v]) => a + kg * f * Math.max(0, v), 0); const cost = sc.comp.reduce((a, [, f, , v]) => a + kg * f * Math.max(0, -v), 0) + 45; dest = cost; det.push(['Transporte, MTR e CDF', 45], ['Resíduo não reciclável', cost - 45], ['Venda das frações recicláveis', -rec]); }
  else if (d === 'descarte') { dest = kg * .45 + 45; det.push(['Disposição final + MTR/CDF', dest]); }
  const base = Object.values(c).reduce((a, b) => a + b, 0), total = base + dest, net = total - (['recicla'].includes(d) ? rec : 0) - (['troca', 'credito', 'fornec'].includes(d) ? rec : 0) * 0;
  const sla = { aprov: 1, agenda: 3, coleta: 1, receb: 2, laudo: 3, destino: d === 'troca' ? 7 : d === 'recicla' || d === 'descarte' ? 10 : 5 };
  const days = Object.values(sla).reduce((a, b) => a + b, 0);
  return { P, sc, veh, t, c, base, dest, det, d, rec, total, kg, vol, fits, nv, days, sla, cost: total };
}

export const money = v => 'R$ ' + (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money0 = v => 'R$ ' + Math.round(v || 0).toLocaleString('pt-BR');
export const num = (v, d = 1) => (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
