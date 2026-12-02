/* ===========================================================================
   Core.js — núcleo de dados do painel LogPlanejados
   Responsável por: ler a planilha (ou os dados de amostra), normalizar
   colunas, aplicar filtros e calcular os indicadores (KPIs). Não toca no DOM.
   =========================================================================== */
var Core = (function () {
  var MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

  function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); }

  function num(v) {
    if (typeof v === 'number') return v;
    if (v == null || v === '') return null;
    var s = String(v).replace(/[^\d,.\-]/g, '');
    if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.');
    var n = parseFloat(s);
    return isNaN(n) ? null : n;
  }

  function toDate(v) {
    if (Object.prototype.toString.call(v) === '[object Date]') return new Date(v.getFullYear(), v.getMonth(), v.getDate(), 12);
    if (typeof v === 'number') { var d0 = new Date(Math.round((v - 25569) * 86400 * 1000)); return new Date(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate(), 12); }
    if (typeof v === 'string') {
      var m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (m) return new Date(+m[3], +m[2] - 1, +m[1], 12);
      var d = new Date(v);
      return isNaN(d) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
    }
    return null;
  }

  var ALIAS = {
    data: 'data', local: 'local', regiao: 'regiao', mercadoria: 'merc', qtd: 'qtd', peso: 'peso', cubagem: 'cub', cubagemreal: 'cubreal',
    valordopedido: 'valor', valorareceber: 'receber', pedagiogastos: 'pedagio', montagem: 'montagem', cliente: 'cliente', contato: 'contato',
    observacao: 'obs', distanciakm: 'km', municipio: 'municipio', categoria: 'categoria', latitude: 'lat', longitude: 'lon',
    pesototal: 'pesototal', mes: 'mes', npedido: 'pedido', origemdoregistro: 'origem',
    avaria: 'avariaFlag', tipodeavaria: 'avariaTipo', custodaavaria: 'avariaCusto'
  };

  function sheetRows(XLSX, ws) { return XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null }); }

  function findBase(XLSX, wb) {
    for (var i = 0; i < wb.SheetNames.length; i++) {
      var ws = wb.Sheets[wb.SheetNames[i]]; var a = sheetRows(XLSX, ws);
      for (var r = 0; r < Math.min(8, a.length); r++) {
        var hs = (a[r] || []).map(norm);
        if (hs.indexOf('data') > -1 && hs.indexOf('mercadoria') > -1) return { rows: a, hdr: r, name: wb.SheetNames[i] };
      }
    }
    return null;
  }

  /* Normaliza uma linha "achatada" (objeto simples, como as linhas de amostra
     ou um sheet_to_json com cabeçalho) para o registro interno de pedido. */
  function toRecord(o, locMap, prodMap, idxFallback) {
    var d = toDate(o.data);
    if (!d || !o.merc) return null;
    var q = num(o.qtd) || 0, v = num(o.valor) || 0;
    var loc = locMap[o.local] || {};
    var avariaFlag = /^s(im)?$/i.test(String(o.avariaFlag || '').trim());
    var rec = {
      data: d, local: o.local || '', regiao: o.regiao || loc.regiao || '—', merc: o.merc, qtd: q,
      peso: num(o.peso) || 0, cub: num(o.cub) || 0, valor: v,
      receber: (num(o.receber) != null && num(o.receber) > 0) ? num(o.receber) : q * v,
      pedagio: num(o.pedagio) || 0, montagem: num(o.montagem) || 0,
      cliente: o.cliente || '', contato: o.contato || '', obs: o.obs || '',
      km: (num(o.km) != null) ? num(o.km) : (loc.km != null ? loc.km : null),
      municipio: o.municipio || loc.municipio || '—',
      categoria: o.categoria || (prodMap[o.merc] && prodMap[o.merc].categoria) || 'Outros',
      lat: (num(o.lat) != null) ? num(o.lat) : (loc.lat != null ? loc.lat : null),
      lon: (num(o.lon) != null) ? num(o.lon) : (loc.lon != null ? loc.lon : null),
      pedido: o.pedido || ('L' + idxFallback), origem: o.origem || '',
      avaria: avariaFlag, avariaTipo: avariaFlag ? (o.avariaTipo || 'Não especificada') : '',
      avariaCusto: avariaFlag ? (num(o.avariaCusto) || 0) : 0
    };
    rec.cubreal = (num(o.cubreal) != null) ? num(o.cubreal) : rec.cub * q;
    rec.pesototal = (num(o.pesototal) != null) ? num(o.pesototal) : rec.peso * q;
    rec.mes = d.getMonth();
    return rec;
  }

  function buildMaps(XLSX, wb, fallback) {
    var locMap = {}, prodMap = {};
    (fallback.locais || []).forEach(function (l) { locMap[l.local] = l; });
    (fallback.produtos || []).forEach(function (p) { prodMap[p.nome] = p; });
    if (wb) {
      var wl = wb.Sheets['Locais e Distâncias'];
      if (wl) { var a = sheetRows(XLSX, wl); for (var i = 2; i < a.length; i++) { var x = a[i]; if (x && x[0]) locMap[x[0]] = { local: x[0], municipio: x[1], regiao: x[2], lat: num(x[3]), lon: num(x[4]), km: num(x[5]) }; } }
      var wp = wb.Sheets['Produtos'];
      if (wp) { var p = sheetRows(XLSX, wp); for (var j = 2; j < p.length; j++) { var y = p[j]; if (y && y[0]) prodMap[y[0]] = { nome: y[0], categoria: y[1] }; } }
    }
    return { locMap: locMap, prodMap: prodMap };
  }

  /* Lê a aba "Parâmetros" (premissas de frota + nº de avarias declaradas no
     período), quando existir, para o painel carregar TODOS os dados da
     planilha — não só os pedidos. Formato: coluna A = rótulo, coluna B = valor
     (igual ao gerado pela ferramenta de planilhas da LogPlanejados). */
  var PARAM_ALIAS = {
    frotaveiculosun: 'veic', frotacapacidadeporveiculom: 'capM3', viagensporveiculopordia: 'viagens',
    diasdeoperacaopormes: 'dias', horasprogramadaspormesfrota: 'horas',
    paradasplanejadashmes: 'parPlan', paradasnaoplanejadashmes: 'parNaoPlan',
    datadereferenciaentregasfeitas: 'ref', avariasregistradasnoperiodoun: 'avariasParam'
  };
  function parseParams(XLSX, wb) {
    var ws = wb && wb.Sheets['Parâmetros'];
    if (!ws) return null;
    var rows = sheetRows(XLSX, ws), out = {};
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i]; if (!r || r[0] == null) continue;
      var key = PARAM_ALIAS[norm(r[0])];
      if (!key) continue;
      out[key] = (key === 'ref') ? toDate(r[1]) : num(r[1]);
    }
    return Object.keys(out).length ? out : null;
  }

  function parse(XLSX, wb, fallback) {
    var b = findBase(XLSX, wb);
    if (!b) throw new Error('Não encontrei a aba de pedidos (colunas DATA e MERCADORIA).');
    var hdr = b.rows[b.hdr].map(function (h) { return ALIAS[norm(h)] || null; });
    var hdrHasAvaria = hdr.indexOf('avariaFlag') > -1;
    var maps = buildMaps(XLSX, wb, fallback);
    var out = [], warn = { semKm: 0, semCat: 0 };
    for (var r = b.hdr + 1; r < b.rows.length; r++) {
      var row = b.rows[r];
      if (!row || row.every(function (c) { return c == null || c === ''; })) continue;
      var o = {}; hdr.forEach(function (k, ix) { if (k) o[k] = row[ix]; });
      var rec = toRecord(o, maps.locMap, maps.prodMap, r - b.hdr);
      if (!rec) continue;
      if (rec.km == null) warn.semKm++;
      if (rec.categoria === 'Outros') warn.semCat++;
      out.push(rec);
    }
    out.sort(function (a, b) { return a.data - b.data; });
    return { rows: out, sheet: b.name, warn: warn, hdrHasAvaria: hdrHasAvaria, fleet: parseParams(XLSX, wb) };
  }

  /* Converte o array plano de pedidos de amostra (vindo de data.js) no mesmo
     formato de registro interno usado pelos dados de planilha. */
  function parseSample(sampleRows, fallback) {
    var maps = buildMaps(null, null, fallback);
    var map = {
      'Nº Pedido': 'pedido', 'Data': 'data', 'Local': 'local', 'Município': 'municipio', 'Região': 'regiao',
      'Mercadoria': 'merc', 'Categoria': 'categoria', 'Qtd': 'qtd', 'Valor do pedido': 'valor', 'Valor a receber': 'receber',
      'Peso (kg)': 'peso', 'Cubagem (m3)': 'cub', 'Pedágio/Gastos': 'pedagio', 'Montagem': 'montagem', 'Distância (Km)': 'km', 'Cliente': 'cliente', 'Contato': 'contato',
      'Avaria': 'avariaFlag', 'Tipo de Avaria': 'avariaTipo', 'Custo da Avaria': 'avariaCusto', 'Observação': 'obs'
    };
    var out = [];
    sampleRows.forEach(function (raw, i) {
      var o = {};
      Object.keys(raw).forEach(function (k) { var kk = map[k]; if (kk) o[kk] = raw[k]; });
      var rec = toRecord(o, maps.locMap, maps.prodMap, i + 1);
      if (rec) out.push(rec);
    });
    out.sort(function (a, b) { return a.data - b.data; });
    return { rows: out, sheet: 'Dados de amostra', warn: { semKm: 0, semCat: 0 }, hdrHasAvaria: true, fleet: null };
  }

  function inSel(sel, v) { return !sel || sel.length === 0 || sel.indexOf(v) > -1; }

  function filter(rows, f) {
    var t0 = f.from ? new Date(f.from + 'T00:00:00') : null, t1 = f.to ? new Date(f.to + 'T23:59:59') : null;
    return rows.filter(function (r) {
      if (t0 && r.data < t0) return false;
      if (t1 && r.data > t1) return false;
      if (!inSel(f.cats, r.categoria) || !inSel(f.prods, r.merc) || !inSel(f.regs, r.regiao) || !inSel(f.muns, r.municipio) || !inSel(f.locais, r.local)) return false;
      if (f.vmin != null && r.valor < f.vmin) return false;
      if (f.vmax != null && r.valor > f.vmax) return false;
      if (f.rmin != null && r.receber < f.rmin) return false;
      if (f.rmax != null && r.receber > f.rmax) return false;
      if (f.kmin != null && (r.km == null || r.km < f.kmin)) return false;
      if (f.kmax != null && (r.km == null || r.km > f.kmax)) return false;
      if (f.apenasAvarias && !r.avaria) return false;
      if (f.avariaFiltro === 'sim' && !r.avaria) return false;
      if (f.avariaFiltro === 'nao' && r.avaria) return false;
      return true;
    });
  }

  function sum(a, fn) { return a.reduce(function (s, x) { return s + fn(x); }, 0); }
  function group(rows, keyFn) { var m = {}; rows.forEach(function (r) { var k = keyFn(r); (m[k] = m[k] || []).push(r); }); return m; }

  function stats(rs) {
    var n = rs.length, fat = sum(rs, function (r) { return r.receber; });
    var kms = rs.filter(function (r) { return r.km != null; });
    var comAvaria = rs.filter(function (r) { return r.avaria; });
    return {
      pedidos: n, qtd: sum(rs, function (r) { return r.qtd; }), faturamento: fat, ticket: n ? fat / n : 0,
      km: kms.length ? sum(kms, function (r) { return r.km; }) / kms.length : 0, kmTotal: sum(kms, function (r) { return r.km; }),
      cubagem: sum(rs, function (r) { return r.cubreal; }), peso: sum(rs, function (r) { return r.pesototal; }),
      pedagio: sum(rs, function (r) { return r.pedagio; }), montagem: sum(rs, function (r) { return r.montagem; }),
      custoPedido: n ? (sum(rs, function (r) { return r.pedagio + r.montagem; })) / n : 0,
      avarias: comAvaria.length, taxaAvaria: n ? comAvaria.length / n : 0, custoAvarias: sum(rs, function (r) { return r.avariaCusto; })
    };
  }

  var DIMS = {
    regiao: function (r) { return r.regiao; }, municipio: function (r) { return r.municipio; }, bairro: function (r) { return r.local; },
    categoria: function (r) { return r.categoria; }, produto: function (r) { return r.merc; },
    mes: function (r) { return ('0' + (r.mes + 1)).slice(-2) + ' - ' + MESES[r.mes]; },
    tipoAvaria: function (r) { return r.avariaTipo || '—'; }
  };

  function report(rows, dim) { var g = group(rows, DIMS[dim]); return Object.keys(g).sort().map(function (k) { var s = stats(g[k]); s.chave = k; return s; }); }

  function kpis(rows, fleet, refDate, allRows) {
    var s = stats(rows);
    var meses = {}; rows.forEach(function (r) { meses[r.data.getFullYear() + '-' + r.mes] = 1; });
    var nm = Math.max(1, Object.keys(meses).length);
    var disp = Math.max(0, 1 - (fleet.parPlan + fleet.parNaoPlan) / fleet.horas);
    var cap = fleet.veic * fleet.capM3 * fleet.viagens * fleet.dias * nm;
    var util = cap ? Math.min(1, s.cubagem / cap) : 0;
    var byM = group(rows, function (r) { return r.data.getFullYear() * 12 + r.mes; });
    var keys = Object.keys(byM).map(Number).sort(function (a, b) { return a - b; });
    var variacao = null;
    if (keys.length >= 2) {
      var a = sum(byM[keys[keys.length - 1]], function (r) { return r.receber; }), b = sum(byM[keys[keys.length - 2]], function (r) { return r.receber; });
      variacao = b ? a / b - 1 : null;
    }
    return {
      pedidos: s.pedidos, faturamento: s.faturamento, faturamentoMensal: s.faturamento / nm, ticket: s.ticket, km: s.km, custoPedido: s.custoPedido,
      entregas: rows.filter(function (r) { return r.data <= refDate; }).length, disp: disp, util: util, efic: disp * util, variacao: variacao,
      meses: nm, cubagem: s.cubagem, peso: s.peso, kmTotal: s.kmTotal,
      avarias: s.avarias, taxaAvaria: s.taxaAvaria, custoAvarias: s.custoAvarias
    };
  }

  return { MESES: MESES, parse: parse, parseSample: parseSample, filter: filter, stats: stats, group: group, report: report, kpis: kpis, DIMS: DIMS, norm: norm };
})();
if (typeof module !== 'undefined') module.exports = Core;
