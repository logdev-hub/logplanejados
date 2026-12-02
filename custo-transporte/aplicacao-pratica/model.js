// Motor da entrega ao cliente final: pedido, picking, embalagem, carga, rota, entrega, montagem, custos e prazos.
// Valores, prazos e taxas são premissas didáticas editáveis; ajuste a contratos, legislação fiscal e transportadores reais.

export const ORDER = {
  id: 'PED-51207', cliente: 'Cliente final · sala de estar', valor: 9640, prodCostRack: 1450,
  lines: [
    { k: 'rack', n: 'Rack com painel de TV', q: 1, v: 3290 },
    { k: 'estante', n: 'Estante com armário baixo', q: 1, v: 4880 },
    { k: 'mesas', n: 'Mesa de centro e mesa lateral', q: 2, v: 1470 },
  ],
  vols: [
    { n: 'Rack · corpo e pernas', line: 'rack', s: [2.05, .55, .5], kg: 36, loc: 'A-03-2' },
    { n: 'Rack · portas e ferragens', line: 'rack', s: [1.1, .6, .12], kg: 14, loc: 'A-03-3' },
    { n: 'Rack · prateleira e quadros', line: 'rack', s: [1.3, .5, .2], kg: 9, loc: 'B-07-1' },
    { n: 'Estante · módulos', line: 'estante', s: [1.9, .55, .42], kg: 42, loc: 'C-11-2' },
    { n: 'Armário baixo', line: 'estante', s: [1.8, .78, .52], kg: 48, loc: 'C-12-1' },
    { n: 'Mesas (centro + lateral)', line: 'mesas', s: [1.1, .55, .62], kg: 20, loc: 'D-02-4' },
  ],
};

export const VEH = {
  fior: { n: 'Utilitário (Fiorino)', cap: 2.8, kg: 600, km: 1.9, h: 22 },
  van: { n: 'Van de carga', cap: 6, kg: 1200, km: 2.8, h: 30 },
  vuc: { n: 'VUC 3/4 com baú', cap: 14, kg: 2500, km: 3.9, h: 48 },
};

export const volume = () => ORDER.vols.reduce((t, v) => t + v.s[0] * v.s[1] * v.s[2], 0) * 1.2;
export const kgTotal = () => ORDER.vols.reduce((t, v) => t + v.kg, 0);

export const DEF = {
  km: 32, veh: 'van', helpers: 1, stops: 3, elev: true, andar: 3, montagem: true, sobMedida: false, speed: 32, interestadual: false, terceiro: false,
  rate: { ped: 30, pick: 24, pack: 24, dock: 26, drv: 26, hlp: 20, inst: 34 }, pAvaria: 2, pAusente: 6,
};

export function plan(o = {}) {
  const P = { ...DEF, ...o, rate: { ...DEF.rate, ...o.rate } }, veh = VEH[P.veh], nv = ORDER.vols.length, vol = volume(), kg = kgTotal();
  const fits = vol <= veh.cap * .8 && kg <= veh.kg;
  const slow = P.helpers < 2 ? 1.5 : 1, par = P.helpers > 1 ? 1.6 : 1;
  const t = {
    pedido: 30, picking: nv * 4 + 6, embal: nv * 7 + 10, carga: nv * 5 / par + 12, rota: P.km / P.speed * 60,
    chegada: 10, descarga: nv * 4 / par, levar: nv * 3 / par + (P.elev ? 4 : P.andar * 4 * nv * .4), inst: P.montagem ? 100 * slow : 0, aceite: 12,
  };
  t.visita = t.chegada + t.descarga + t.levar + t.inst + t.aceite;
  const hv = (t.visita + t.rota * 2) / 60, crew = P.rate.drv + P.helpers * P.rate.hlp, sf = 1 / P.stops;
  const c = {
    pedido: 14 + t.pedido / 60 * P.rate.ped,
    picking: t.picking / 60 * P.rate.pick,
    embal: t.embal / 60 * P.rate.pack + nv * 14 + 22,
    carga: t.carga / 60 * P.rate.dock * 2,
    docs: 12 + 4 + (P.interestadual ? 18 : 0) + (P.terceiro ? 35 : 0),
    seguro: ORDER.valor * .0035,
    veiculo: (P.km * 2 * veh.km + hv * veh.h) * sf,
    equipe: hv * crew * sf,
    montagem: P.montagem ? t.inst / 60 * 2 * P.rate.inst : 0,
    risco: P.pAvaria / 100 * (ORDER.prodCostRack + 180) + P.pAusente / 100 * 220,
  };
  const total = Object.values(c).reduce((a, b) => a + b, 0);
  const sla = { pedido: 1, sep: 1, exped: 1, transit: Math.max(1, Math.ceil(P.km / 400)), entrega: 1 }, prod = P.sobMedida ? 12 : 0;
  const days = Object.values(sla).reduce((a, b) => a + b, 0) + prod + (P.montagem ? 1 : 0);
  return { P, veh, t, c, total, kg, vol, fits, nv, sla, prod, days, freteDoPedido: c.veiculo + c.equipe, pct: total / ORDER.valor * 100 };
}

export const money = v => 'R$ ' + (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money0 = v => 'R$ ' + Math.round(v || 0).toLocaleString('pt-BR');
export const num = (v, d = 1) => (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
