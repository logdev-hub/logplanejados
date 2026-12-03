// Fase 3 · Laudo e destinação: inspecionar com instrumentos, decidir a causa, o destino e os documentos.
import * as THREE from 'three';
import { G, $ } from './game.js';
import { DEST, laudoPrat } from './model.js';
import { zv, ZONES, CLIENT_X } from './scene.js';

const TOOLS = ['Lupa', 'Régua de aço', 'Esquadro', 'Higrômetro'];
const ALL = { empen: false, lasc: false, furo: false, fita: false, transp: false, umid: false, mont: false };
export const CASES = [
  { id: 'estrutural', f: { empen: true, lasc: true } }, { id: 'acabamento', f: { furo: true, fita: true } }, { id: 'transporte', f: { transp: true } },
  { id: 'umidade', f: { umid: true } }, { id: 'montagem', f: { mont: true } }, { id: 'conforme', f: {} },
];
// posição na bancada: [coluna x, linha z]
const POINTS = [
  { k: 'empen', n: 'Planeza do painel', tool: 1, x: -.72, z: -.14, find: 'Empenamento' },
  { k: 'lasc', n: 'Canto e arestas', tool: 0, x: -.24, z: -.14, find: 'Lascamento' },
  { k: 'furo', n: 'Furação', tool: 2, x: .24, z: -.14, find: 'Furação fora de posição' },
  { k: 'fita', n: 'Fita de borda', tool: 0, x: .72, z: -.14, find: 'Fita descolada' },
  { k: 'transp', n: 'Embalagem de chegada', tool: 0, x: -.48, z: .2, find: 'Avaria de transporte' },
  { k: 'umid', n: 'Núcleo do MDF', tool: 3, x: 0, z: .2, find: 'Umidade' },
  { k: 'mont', n: 'Marcas de montagem', tool: 2, x: .48, z: .2, find: 'Montagem incorreta' },
];
const NAV = { x: [[0, 1, 2, 3], [4, 5, 6]] };
const VERDICT = { fab: 'Defeito de fabricação (procedente)', transp: 'Avaria de transporte', improc: 'Improcedente: uso ou instalação', sem: 'Sem defeito: produto conforme' };
const DOCS = { laudo: 'Laudo assinado com fotos', nfrep: 'NF da reposição', rnc: 'RNC ao fornecedor', os: 'Ordem de reparo', estorno: 'Comprovante de estorno', reenvio: 'Termo de reenvio ao cliente', nfforn: 'NF de devolução ao fornecedor', mtr: 'MTR (manifesto de resíduos)', cdf: 'CDF (certificado de destinação)' };
const NEED = { troca: ['laudo', 'nfrep', 'rnc'], reparo: ['laudo', 'os'], credito: ['laudo', 'estorno'], devolver: ['laudo', 'reenvio'], fornec: ['laudo', 'rnc', 'nfforn'], descarte: ['laudo', 'mtr', 'cdf'] };

function drawLens(p, tool, has, marked, photo) {
  const c = $('#lens-c'), g = c.getContext('2d'), W = c.width, H = c.height;
  g.fillStyle = '#18211c'; g.fillRect(0, 0, W, H);
  const wood = () => { g.fillStyle = '#9a6238'; g.fillRect(20, 40, W - 40, H - 100); g.strokeStyle = '#7d4d2b'; g.lineWidth = 2; for (let y = 52; y < H - 64; y += 13) { g.beginPath(); g.moveTo(20, y); g.bezierCurveTo(130, y - 7, 240, y + 8, W - 20, y - 2); g.stroke(); } };
  const right = tool === p.tool;
  if (p.k === 'transp') { g.fillStyle = '#b98f5b'; g.fillRect(40, 36, W - 80, H - 92); g.strokeStyle = '#8a6a44'; g.lineWidth = 3; g.strokeRect(40, 36, W - 80, H - 92); if (has) { g.fillStyle = '#18211c'; g.beginPath(); g.moveTo(W - 40, 36); g.lineTo(W - 150, 36); g.lineTo(W - 112, 82); g.lineTo(W - 128, 98); g.lineTo(W - 70, 126); g.lineTo(W - 40, 112); g.fill(); g.strokeStyle = '#d9c19a'; g.stroke(); g.fillStyle = '#6f4a2e'; g.fillRect(W - 108, 76, 52, 18); } }
  else if (p.k === 'empen') { const b = has ? 30 : 4; g.fillStyle = '#9a6238'; g.beginPath(); g.moveTo(20, 120); g.quadraticCurveTo(W / 2, 120 + b * 2, W - 20, 120); g.lineTo(W - 20, 154); g.quadraticCurveTo(W / 2, 154 + b * 2, 20, 154); g.fill(); if (right) { g.fillStyle = '#c9ced2'; g.fillRect(14, 104, W - 28, 15); g.fillStyle = '#101513'; for (let x = 22; x < W - 20; x += 12) g.fillRect(x, 104, 1.5, x % 60 === 22 ? 10 : 6); } }
  else {
    wood();
    if (p.k === 'lasc' && has) { g.fillStyle = '#18211c'; g.beginPath(); g.moveTo(W - 20, 40); g.lineTo(W - 96, 40); g.lineTo(W - 78, 66); g.lineTo(W - 50, 62); g.lineTo(W - 44, 90); g.lineTo(W - 20, 96); g.fill(); g.strokeStyle = '#e0c79c'; g.lineWidth = 4; g.stroke(); }
    if (p.k === 'furo') { const off = has ? 17 : 0; for (const [i, x] of [90, 160, 230, 300].entries()) { const y = 108 + (i === 2 ? off : 0) - (i === 3 ? off * .7 : 0); g.fillStyle = '#101513'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); } if (right) { g.strokeStyle = '#efc493'; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(40, 108); g.lineTo(W - 40, 108); g.stroke(); g.setLineDash([]); } }
    if (p.k === 'fita') { g.fillStyle = '#c89467'; g.fillRect(20, H - 76, has ? 170 : W - 40, 16); if (has) { g.strokeStyle = '#c89467'; g.lineWidth = 14; g.beginPath(); g.moveTo(188, H - 68); g.quadraticCurveTo(260, H - 62, W - 60, H - 30); g.stroke(); } }
    if (p.k === 'umid') { if (has) { const r = g.createRadialGradient(150, 110, 10, 150, 110, 110); r.addColorStop(0, '#2b241ccc'); r.addColorStop(1, '#2b241c00'); g.fillStyle = r; g.fillRect(20, 40, W - 40, H - 100); g.fillStyle = '#55684f'; for (let i = 0; i < 40; i++) g.fillRect(100 + (i * 37) % 110, 80 + (i * 23) % 70, 4, 4); } if (right) { g.fillStyle = '#101513'; g.fillRect(W - 140, 62, 100, 100); g.fillStyle = '#7ad6a0'; g.font = '700 28px "DM Sans",sans-serif'; g.textAlign = 'center'; g.fillText(has ? '23%' : '9%', W - 90, 120); g.textAlign = 'left'; } }
    if (p.k === 'mont') { for (const x of [100, 260]) { g.fillStyle = '#c9ced2'; g.beginPath(); g.arc(x, 110, 12, 0, 7); g.fill(); g.strokeStyle = '#101513'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 7, 110); g.lineTo(x + 7, 110); g.stroke(); if (has) { g.strokeStyle = '#e8d7b0'; g.lineWidth = 2; for (let a = 0; a < 7; a++) { g.beginPath(); g.moveTo(x, 110); g.lineTo(x + Math.cos(a * 1.1) * (34 + a * 3), 110 + Math.sin(a * 1.1) * (26 + a * 2)); g.stroke(); } } } if (right) { g.strokeStyle = '#efc493'; g.lineWidth = 7; g.beginPath(); g.moveTo(40, 52); g.lineTo(40, 172); g.lineTo(190, 172); g.stroke(); } }
  }
  const read = {
    empen: has ? 'Flecha: 5,4 mm/m · limite 3 mm/m' : 'Flecha: 1,1 mm/m · limite 3 mm/m',
    lasc: has ? 'Lâmina arrancada no canto, núcleo exposto' : 'Cantos íntegros, acabamento contínuo',
    furo: has ? 'Desvio de 4 mm no gabarito · tolerância 1 mm' : 'Desvio de 0,3 mm · tolerância 1 mm',
    fita: has ? 'Fita solta em 30 cm, sem marca de impacto' : 'Fita aderida em todo o perímetro',
    transp: has ? 'Caixa perfurada e amassada, dano no mesmo ponto da peça' : 'Embalagem íntegra, sem impacto',
    umid: has ? 'Umidade 23% e mofo · normal até 12%' : 'Umidade 9% · normal até 12%',
    mont: has ? 'Parafusos espanados e furo extra: peça forçada' : 'Parafusos nos furos de fábrica, sem esforço',
  }[p.k];
  $('#lens-t').textContent = p.n;
  $('#lens-r').innerHTML = right ? read : `Leitura indisponível. Use: <b>${TOOLS[p.tool]}</b>`;
  $('#lens-s').innerHTML = `${marked ? '<span class="tag bad">achado marcado</span>' : '<span class="tag">sem marcação</span>'} ${photo ? '<span class="tag good">foto</span>' : ''}`;
}

export async function phase3() {
  const W = G.world, I = G.input, A = G.audio, run = G.run;
  const forced = new URLSearchParams(location.search).get('caso');
  const pool = CASES.filter(c => c.id !== G.lastCase), kase = CASES.find(c => c.id === forced) || pool[Math.floor(Math.random() * pool.length)]; G.lastCase = kase.id;
  const truth = { ...ALL, ...kase.f, ...(run.damaged ? { transp: true } : {}) };
  const real = laudoPrat(truth), proc = real.proc;

  const root = new THREE.Group(); W.scene.add(root);
  const [tx, tz] = ZONES.triagem.p, base = new THREE.Vector3(tx, .86, tz - .4);
  const hidden = []; const hide = o => { if (o) { o.visible = false; hidden.push(o); } };
  const cleanup = () => { W.scene.remove(root); hidden.forEach(o => o.visible = true); $('#lens').classList.remove('show'); G.prompt(''); G.belt(null); W.truck.visible = false; W.setZoneActive(null); };
  try {
    W.truck.visible = false; W.setZoneActive('triagem'); W.zfig.triagem.forEach(hide); W.zone.triagem.children.forEach(o => { if (o.isSprite || o.position.y > 1.2) hide(o); });
    if (!W.vols.length) W.buildVolumes('prat');
    W.vols.forEach((v, i) => { v.visible = true; W.scene.attach(v); const s = v.userData.size; v.children[1].visible = true; v.children[2].visible = run.labels[i]; v.position.set(tx - 3.6 + (i % 2) * .2, s[1] / 2 + .05, tz - .9 + i * .55); v.rotation.set(0, 0, 0); });
    // peça na bancada e defeitos visíveis
    const add = (m, x, y, z) => { m.position.set(base.x + x, base.y + y, base.z + z); root.add(m); return m; };
    add(W.box(1.9, .05, .74, 0x9a6238, { edge: true, rough: .55 }), 0, 0, 0);
    if (truth.empen) { const m = add(W.box(.44, .06, .24, 0xa86d40), -.72, .045, -.14); m.rotation.z = .13; }
    if (truth.lasc) add(W.box(.13, .015, .1, 0xe0c79c), -.2, .033, -.2).rotation.y = .5;
    for (const [i, x] of [.14, .24, .34].entries()) add(W.cyl(.018, .012, 0x101513), x, .03, -.14 + (truth.furo && i === 2 ? .06 : 0));
    const strip = add(W.box(.38, .012, .025, 0xd9a673), .72, .032, -.02); if (truth.fita) { strip.rotation.set(-.5, .35, 0); strip.position.y += .045; }
    add(W.box(.3, .1, .22, 0xb98f5b, { edge: true }), -.48, .08, .2); if (truth.transp) add(W.box(.12, .11, .09, 0x241c14), -.38, .1, .27).rotation.set(.3, .5, .4);
    if (truth.umid) { const s = new THREE.Mesh(new THREE.CircleGeometry(.12, 24), new THREE.MeshStandardMaterial({ color: 0x2b241c, transparent: true, opacity: .8 })); s.rotation.x = -Math.PI / 2; add(s, 0, .028, .2); }
    add(W.cyl(.025, .02, 0xc9ced2, { metal: .8 }), .48, .035, .2); if (truth.mont) for (const a of [0, 1.1, 2.3]) add(W.box(.14, .004, .008, 0xe8d7b0), .48, .028, .2).rotation.y = a;
    const marks = POINTS.map(p => { const r = new THREE.Mesh(new THREE.TorusGeometry(.14, .008, 8, 40), new THREE.MeshBasicMaterial({ color: 0x8ea190, transparent: true, opacity: .55 })); r.rotation.x = Math.PI / 2; return add(r, p.x, .05, p.z); });
    const cursor = add(new THREE.Mesh(new THREE.TorusGeometry(.17, .018, 10, 44), new THREE.MeshBasicMaterial({ color: 0xefc493, depthTest: false })), 0, .07, 0); cursor.rotation.x = Math.PI / 2; cursor.renderOrder = 12;

    await G.fade(() => { W.tweens = W.tweens.filter(t => t.key !== 'cam'); W.camera.position.set(tx + .6, 2.85, tz + 2.15); W.controls.target.set(tx + .58, .72, tz - .32); });
    $('#lens').classList.add('show');
    G.legend([['dpad', 'Mover a lupa'], [['L', 'R'], 'Instrumento'], ['B', 'Marcar achado'], ['Y', 'Fotografar'], ['X', 'Emitir laudo'], ['select', 'Dica'], ['start', 'Pausa']]);
    G.objective('Fase 3 · Laudo', 'Inspecione a peça em quarentena', 'Escolha o instrumento certo para cada ponto, marque o que for defeito, fotografe e emita o laudo com X.');
    let cur = 0, tool = 0; const marked = new Set(), seen = new Set(), shot = new Set(); let dirty = true;
    for (;;) {
      await G.until(() => {
        const row = cur < 4 ? 0 : 1; let col = row ? cur - 4 : cur;
        if (I.pressed('left')) { col--; dirty = true; } if (I.pressed('right')) { col++; dirty = true; }
        const len = NAV.x[row].length; cur = NAV.x[row][(col + len) % len];
        if (I.pressed('up') || I.pressed('down')) { cur = cur < 4 ? 4 + Math.min(2, cur) : cur - 4; dirty = true; }
        if (I.pressed('L')) { tool = (tool + 3) % 4; dirty = true; } if (I.pressed('R')) { tool = (tool + 1) % 4; dirty = true; }
        const p = POINTS[cur];
        if (tool === p.tool && !seen.has(p.k)) { seen.add(p.k); dirty = true; }
        if (I.pressed('B')) { if (tool !== p.tool) { G.toast(`Sem leitura não há achado. Use <b>${TOOLS[p.tool]}</b> (${G.key('L')} ${G.key('R')}).`, 'info'); A.sfx('error'); } else { marked.has(p.k) ? marked.delete(p.k) : marked.add(p.k); A.sfx('ok'); dirty = true; } }
        if (I.pressed('Y')) { shot.add(p.k); A.sfx('photo'); const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); dirty = true; }
        if (I.pressed('select') || I.idleSeconds() > 12) { const n = POINTS.find(q => !seen.has(q.k)); G.toast(n ? `Dica: ainda falta ler <b>${n.n}</b> com <b>${TOOLS[n.tool]}</b>.` : `Dica: compare cada leitura com o limite e emita o laudo com ${G.key('X')}.`, 'info'); I.lastActivity = performance.now(); }
        cursor.position.set(base.x + p.x, base.y + .075 + Math.sin(performance.now() / 200) * .012, base.z + p.z);
        marks.forEach((m, i) => { const k = POINTS[i].k; m.material.color.set(marked.has(k) ? 0xd84a3a : seen.has(k) ? 0x7a9c85 : 0x8ea190); m.material.opacity = marked.has(k) || seen.has(k) ? 1 : .45; });
        if (dirty) {
          dirty = false; if (I.edge.size) A.sfx('move'); drawLens(p, tool, truth[p.k], marked.has(p.k), shot.has(p.k)); G.belt(TOOLS, tool);
          G.checklist([[seen.size === 7, `Pontos lidos (${seen.size}/7)`], [marked.size > 0, `Achados marcados: ${marked.size}`], [shot.size > 0, `Evidências fotografadas: ${shot.size}`], [false, 'Emitir o laudo (X)']]);
        }
        if (I.pressed('X')) return true;
      });
      const list = POINTS.filter(p => marked.has(p.k)).map(p => `<li>${p.find}${shot.has(p.k) ? ' · com foto' : ' · <b>sem foto</b>'}</li>`).join('') || '<li>Nenhum achado marcado</li>';
      const go = await G.menu({ kicker: 'Revisão do laudo', title: 'Fechar a inspeção?', html: `<ul class="list-g">${list}</ul><p>${seen.size < 7 ? `Ainda há <b>${7 - seen.size} ponto(s) sem leitura</b>.` : 'Todos os pontos foram lidos.'}</p>`, cancel: true, options: [{ label: 'Fechar e decidir', value: 1, primary: true }, { label: 'Voltar à bancada', value: 0 }] });
      if (go === 1) break; dirty = true;
    }
    $('#lens').classList.remove('show'); G.belt(null);

    /* penalidades da inspeção */
    const actual = POINTS.filter(p => truth[p.k]);
    const missed = actual.filter(p => !marked.has(p.k)), false_ = POINTS.filter(p => !truth[p.k] && marked.has(p.k));
    if (seen.size < 7) G.penalty('dec', (7 - seen.size) * 10, 'Laudo exige inspeção completa: leia os sete pontos antes de decidir.', true);
    if (missed.length) G.penalty('dec', missed.length * 30, `Achado não marcado: ${missed.map(p => p.find.toLowerCase()).join(', ')}.`, true);
    if (false_.length) G.penalty('dec', false_.length * 30, `Marcado sem haver defeito: ${false_.map(p => p.find.toLowerCase()).join(', ')}. Compare a leitura com o limite.`, true);
    const noPhoto = [...marked].filter(k => !shot.has(k)).length;
    if (noPhoto) G.penalty('ras', Math.min(60, noPhoto * 25), 'Achado sem foto é laudo contestável. Fotografe cada evidência.', true);

    /* laudo e plateia */
    await G.info('Plateia', 'O que vocês decidiriam?', `<p>Achados marcados: <b>${POINTS.filter(p => marked.has(p.k)).map(p => p.find).join(', ') || 'nenhum'}</b>.${run.damaged ? ' O recebimento registrou embalagem rasgada.' : ''}</p><p class="big">Mão aberta: <b>fabricação</b> · Punho: <b>transporte</b><br>Polegar: <b>uso/instalação</b> · Braços cruzados: <b>sem defeito</b></p>`, 'Plateia votou');
    const verdict = await G.menu({ kicker: 'Laudo técnico', title: 'Qual é a causa?', cols: 2, options: Object.entries(VERDICT).map(([value, label]) => ({ value, label })) });
    if (verdict !== proc) G.penalty('dec', 150, `O laudo correto era “${VERDICT[proc]}”. ${real.why}`);
    else G.toast(`Laudo coerente. ${real.why}`, 'good', 6);
    if (verdict === 'transp' && run.photos.size < 2) G.penalty('dec', 50, 'Laudo contestado: sem foto “antes” da coleta, não dá para provar que o dano ocorreu no transporte.');
    A.sfx('sign');

    /* destino */
    const dest = await G.menu({ kicker: `Laudo: ${VERDICT[verdict]}`, title: 'Qual destino dar às estantes?', cols: 2, options: ['troca', 'reparo', 'credito', 'devolver', 'fornec', 'descarte'].map(k => ({ value: k, label: `${DEST[k].icon} ${DEST[k].n}` })) });
    if (!real.opts.includes(dest)) G.penalty('dec', 130, `“${DEST[dest].n}” não é compatível com o laudo correto. O indicado era “${DEST[real.dest].n}”.`);
    else if (dest !== real.dest) G.penalty('dec', 40, `Destino possível, mas o mais indicado era “${DEST[real.dest].n}”.`);
    else G.toast('Destino indicado pelo laudo.', 'good');
    if (dest === 'descarte') G.penalty('pra', 80, 'Descarte é a última opção: perde material que poderia ser reparado ou recuperado.', !real.opts.includes(dest));
    run.dest = dest; run.proc = proc; run.verdict = verdict;

    /* documentos */
    const docs = await G.menu({ kicker: DEST[dest].n, title: 'Quais documentos fecham este caso?', multi: true, confirm: 'Arquivar documentos', cols: 2, options: Object.entries(DOCS).map(([value, label]) => ({ value, label })) });
    const need = NEED[dest], lack = need.filter(d => !docs.includes(d)), extra = docs.filter(d => !need.includes(d));
    if (lack.length || extra.length) G.penalty('ras', Math.min(80, lack.length * 25 + extra.length * 10), `Para “${DEST[dest].n}”: ${need.map(d => DOCS[d]).join(', ')}.`);
    else { G.toast('Documentação completa.', 'good'); A.sfx('sign'); }

    /* cena final */
    G.objective('Fase 3 · Destinação', DEST[dest].n, 'Os volumes seguem para o destino escolhido.');
    G.checklist([[true, 'Inspeção concluída'], [verdict === proc ? true : 'miss', 'Laudo emitido'], [real.opts.includes(dest) ? true : 'miss', 'Destino definido'], [lack.length ? 'miss' : true, 'Documentos arquivados']]);
    G.legend([['B', 'Avançar a cena'], ['start', 'Pausa']]);
    await G.fade(() => { root.visible = false; W.zfig.triagem.forEach(o => o.visible = true); const z = zv(DEST[dest].zone); W.camera.position.set(...z.pos); W.controls.target.set(...z.tgt); });
    W.setZoneActive(DEST[dest].zone);
    const skip = sec => { let t = 0; return G.until(dt => ((t += dt) >= sec || I.pressed('B') ? true : undefined)); };
    W.moveVolumes(DEST[dest].zone, 1.6); await skip(3);
    if (['troca', 'reparo', 'devolver'].includes(dest)) {
      G.prompt(`Caminhão levando ${dest === 'troca' ? 'o produto novo' : dest === 'reparo' ? 'o produto reparado' : 'o item com o laudo'} ao cliente`);
      W.truck.visible = true; W.setTruckU(0, false); W.truck.updateMatrixWorld(true); W.moveVolumes('truck', 1.2); await skip(2.2);
      W.flyTo([19, 40, 27], [19, 0, 4], 1.4); W.driveTruck(1, false, 4.5); await skip(4.8);
      W.tweens = W.tweens.filter(t => t.key !== 'drive'); W.setTruckU(1, false); W.flyTo([10, 8.5, 16], [1.5, .8, 5], 1.2); W.moveVolumes('room', 1.4); await skip(3.2); A.sfx('sign');
    } else await skip(1.5);
  } finally { cleanup(); }
}
