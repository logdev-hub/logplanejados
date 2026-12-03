// Fase 1 · Coleta no cliente: conferir RMA, fotografar, EPI, esvaziar, desmontar, embalar e colher o termo.
import * as THREE from 'three';
import { G, $ } from './game.js';

const TOOLS = ['Parafusadeira', 'Cantoneira', 'Manta', 'Stretch', 'Etiqueta RMA'];
const PACK = ['Cantoneira', 'Manta', 'Stretch', 'Etiqueta RMA'];
export const ROOM_SLOT = i => new THREE.Vector3(-.7, 0, 2.35 + i * .66);

export async function phase1() {
  const W = G.world, I = G.input, A = G.audio, run = G.run;
  const st = { rma: false, epi: null, emptied: [false, false], removed: [new Set(), new Set()], pack: [0, 0, 0, 0], vol: [false, false, false, false], tool: 0, done: false };

  /* cenário */
  W.truck.visible = false; W.helperF.visible = false; W.drvOut.visible = false; W.showPin(false); W.resetItem(); W.setFocus([]); W.buildVolumes('prat'); W.setZoneActive(null);
  const root = new THREE.Group(); W.scene.add(root);
  const meshes = prefix => W.roomMeshes.filter(r => r.name.startsWith(prefix));
  const shelf = ['estante_a', 'estante_b'].map(p => { const b = new THREE.Box3(); meshes(p).forEach(r => b.expandByObject(r.mesh)); return { prefix: p, box: b, c: b.getCenter(new THREE.Vector3()) }; });
  // livros e vaso pertencem à estante mais próxima
  const extras = [[], []];
  W.roomMeshes.filter(r => /^(livro|vaso)/.test(r.name)).forEach(r => { const c = new THREE.Box3().setFromObject(r.mesh).getCenter(new THREE.Vector3()); extras[c.distanceTo(shelf[0].c) <= c.distanceTo(shelf[1].c) ? 0 : 1].push(r); });
  const front = k => new THREE.Vector3(THREE.MathUtils.clamp(shelf[k].c.x, -1.5, 1.5), 0, THREE.MathUtils.clamp(shelf[k].box.max.z + .45, -1.5, 3));
  // se a estante encosta na parede lateral, a posição de trabalho fica ao lado dela
  const workPos = [0, 1].map(k => { const s = shelf[k].box.getSize(new THREE.Vector3()); if (s.z > s.x) { const p = new THREE.Vector3(shelf[k].box.max.x + .45, 0, shelf[k].c.z); p.x = Math.min(p.x, 1.5); return p; } return front(k); });

  const player = W.figure(0xc88b55); player.scale.setScalar(.82); root.add(player); player.position.set(.9, 0, .9);
  const helper = W.figure(0x7a9c85); helper.scale.setScalar(.82); root.add(helper); helper.position.set(1.7, 0, 2.2);
  const hb = W.badge('Ajudante', '#7a9c85', .17); hb.position.y = 1.75; helper.add(hb);
  const client = W.figure(0x6f9fb3, 0x8a6a4a); client.scale.setScalar(.82); root.add(client); client.position.set(1.8, 0, 3.7); client.rotation.y = -2.4;
  const cb = W.badge('Cliente', '#6f9fb3', .17); cb.position.y = 1.75; client.add(cb);
  const epiBox = W.box(.5, .3, .4, 0xe0b341, { edge: true }); epiBox.position.set(1.8, .15, .1); root.add(epiBox);
  const eb = W.badge('EPI', '#efc493', .17); eb.position.set(1.8, .75, .1); root.add(eb);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.26, .34, 36), new THREE.MeshBasicMaterial({ color: 0xefc493, transparent: true, opacity: .9, side: THREE.DoubleSide, depthTest: false })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 15; root.add(ring);

  const cleanup = () => { W.scene.remove(root); W.setFocus([]); };
  const allRemoved = k => st.removed[k].size === 3;
  const allVols = () => st.vol.every(Boolean);
  const volReady = () => allVols() && st.pack.every(p => p >= 3);

  function showVolume(i) {
    const v = W.vols[i], s = v.userData.size; st.vol[i] = true;
    const target = ROOM_SLOT(i); target.y = s[1] / 2 + .03; v.visible = true;
    v.children[1].visible = false; v.children[2].visible = false; v.children[0].material.color.set(0x8a5a36);
    v.position.set(target.x, 1.4, target.z); W.anim(.7, k => { v.position.y = THREE.MathUtils.lerp(1.4, target.y, k * k); }, 0, () => A.sfx('thud'));
  }
  function applyPack(i, step) {
    const v = W.vols[i], [w, h, d] = v.userData.size;
    if (step === 0) { for (const x of [-1, 1]) for (const z of [-1, 1]) { const c = W.box(.1, h + .06, .06, 0xe8d7a8); c.position.set(x * (w / 2 - .04), 0, z * (d / 2)); v.add(c); } A.sfx('thud'); }
    if (step === 1) { v.children[0].material.color.set(0x58799a); A.sfx('wrap'); }
    if (step === 2) { v.children[0].material.color.set(0xb98f5b); v.children[1].visible = true; A.sfx('tape'); }
    if (step === 3) { v.children[2].visible = true; A.sfx('sign'); }
  }
  function drop(part, k) {
    const list = meshes(`estante_${k ? 'b' : 'a'}_${part}`);
    list.forEach((r, n) => { const p0 = r.mesh.position.clone(); W.anim(.55, t => { r.mesh.position.set(p0.x, p0.y + Math.sin(t * Math.PI) * .35, p0.z + t * .9); }, n * .08, () => { r.mesh.visible = false; }); });
  }

  function stations() {
    const L = [];
    for (const k of [0, 1]) {
      if (allRemoved(k)) continue;
      const n = 'AB'[k], photo = !run.photos.has('ab'[k]);
      let label, fn;
      if (!st.emptied[k]) { label = `Esvaziar estante ${n}`; fn = () => empty(k); }
      else { label = `Desmontar estante ${n}`; fn = () => dismantle(k); }
      L.push({ id: 'e' + k, p: workPos[k], label, fn, y: photo && !st.removed[k].size ? () => shoot(k) : null });
    }
    if (st.epi === null) L.push({ id: 'epi', p: new THREE.Vector3(1.5, 0, .1), label: 'Vestir o EPI', fn: epi });
    st.vol.forEach((v, i) => { if (v && st.pack[i] < 4) L.push({ id: 'v' + i, p: new THREE.Vector3(.75, 0, ROOM_SLOT(i).z), label: st.tool && TOOLS[st.tool] ? `Aplicar ${TOOLS[st.tool]} no volume ${i + 1}` : `Embalar volume ${i + 1}`, fn: () => pack(i) }); });
    if (volReady()) L.push({ id: 'termo', p: new THREE.Vector3(1.55, 0, 3.45), label: 'Colher a assinatura do termo', fn: termo });
    return L;
  }

  async function clipboard() {
    if (!st.rma) {
      const v = await G.menu({ kicker: 'Prancheta · pedido PED-48377', title: 'Qual RMA autoriza esta coleta?', html: '<p>Cliente pede devolução de <b>2 estantes 900 × 2100 mm</b>, motivo: defeito de fabricação. Confira pedido, item e quantidade.</p>', cancel: true,
        options: [{ label: 'RMA-2026-0475', sub: 'PED-48337 · 2 estantes 900 × 2100', value: 1 }, { label: 'RMA-2026-0457', sub: 'PED-48377 · 2 estantes 900 × 2100', value: 0 }, { label: 'RMA-2026-0547', sub: 'PED-48377 · 1 estante 900 × 2100', value: 2 }] });
      if (v === null) return;
      if (v === 0) { st.rma = true; A.sfx('sign'); G.toast('RMA conferido: pedido, item e quantidade batem.', 'good'); }
      else G.penalty('ras', 30, 'O RMA precisa bater com pedido, item e quantidade. Leia os três campos.');
      return;
    }
    await G.info('Prancheta', 'Checklist da coleta', `<ul class="list-g"><li>RMA-2026-0457 · PED-48377 · 4 volumes · 76 kg</li><li>Fotos “antes” das duas estantes (${run.photos.size}/2)</li><li>EPI vestido: ${st.epi === null ? 'pendente' : 'sim'}</li><li>Desmontagem: prateleiras primeiro; peça longa com ajudante</li><li>Embalagem: ${PACK.join(' → ')}</li><li>Termo de coleta assinado pelo cliente</li></ul>`, 'Voltar', '');
  }
  function shoot(k) {
    run.photos.add('ab'[k]); A.sfx('photo'); const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    G.toast(`Foto “antes” da estante ${'AB'[k]} vinculada ao RMA (${run.photos.size}/2).`, 'good');
  }
  async function epi() {
    const v = await G.menu({ kicker: 'Segurança', title: 'O que vestir para desmontar e carregar?', multi: true, confirm: 'Vestir', cols: 2, cancel: true,
      options: [['luva', 'Luvas'], ['chin', 'Chinelo'], ['calc', 'Calçado de segurança'], ['fone', 'Fone com música'], ['ocul', 'Óculos de proteção'], ['anel', 'Anéis e pulseiras']].map(([value, label]) => ({ value, label })) });
    if (v === null) return;
    const miss = ['luva', 'calc', 'ocul'].filter(x => !v.includes(x)).length, wrong = v.filter(x => ['chin', 'fone', 'anel'].includes(x)).length;
    st.epi = v; if (miss + wrong) G.penalty('seg', Math.min(60, (miss + wrong) * 20), 'O EPI desta coleta é luvas, calçado de segurança e óculos; sem adornos, chinelo ou fone.'); else { G.toast('EPI completo.', 'good'); A.sfx('ok'); }
    epiBox.material.color.set(0x7a9c85);
  }
  async function empty(k) {
    A.sfx('thud'); st.emptied[k] = true;
    extras[k].forEach((r, n) => { const p = r.mesh.position.clone(); W.anim(.5, t => { r.mesh.position.y = p.y + t * .6; }, n * .03, () => { r.mesh.visible = false; }); });
    G.toast(`Estante ${'AB'[k]} esvaziada: objetos do cliente separados.`, 'good');
    await G.wait(.6);
  }
  async function dismantle(k) {
    if (st.epi === null) { G.penalty('seg', 40, 'Começou a desmontar sem EPI. Vista a proteção antes de usar ferramenta.'); st.epi = []; }
    if (st.tool !== 0) { G.toast(`Para desmontar, selecione a <b>Parafusadeira</b> com ${G.key('L')} ${G.key('R')}.`, 'bad'); A.sfx('error'); return; }
    const names = { prateleira: 'Prateleiras', fundo: 'Painel do fundo', lateral: 'Laterais' };
    const part = await G.menu({ kicker: `Estante ${'AB'[k]} · ordem de desmontagem`, title: 'O que soltar agora?', cancel: true, options: Object.entries(names).filter(([p]) => !st.removed[k].has(p)).map(([value, label]) => ({ value, label })) });
    if (part === null) return;
    if (part !== 'prateleira' && !st.removed[k].has('prateleira')) {
      G.penalty('seg', 35, 'Prateleiras primeiro, estrutura por último. Com elas no lugar, a estrutura cede e a peça cai.'); G.penalty('cus', 20, 'Peça que cai vira avaria e retrabalho.', true); A.sfx('crash');
      const base = player.position.clone(); W.anim(.4, t => { player.position.x = base.x + Math.sin(t * 40) * .05 * (1 - t); }); return;
    }
    if (part !== 'prateleira') {
      const how = await G.menu({ kicker: 'Peça longa · 2,10 m', title: 'Como movimentar esta peça?', options: [{ label: 'Levantar sozinho', sub: 'mais rápido', value: 'solo' }, { label: 'Chamar o ajudante', sub: 'duas pessoas, apoio nas duas pontas', value: 'duo' }] });
      if (how === 'solo') G.penalty('seg', 25, 'Peça longa se move em duas pessoas: risco de lesão e de quebrar a peça.');
      else { run.helperUsed = true; const h0 = helper.position.clone(), h1 = workPos[k].clone().add(new THREE.Vector3(.35, 0, .45)); W.anim(.7, t => helper.position.lerpVectors(h0, h1, t)); await G.wait(.7); }
    }
    A.sfx('drill'); await G.wait(.55); st.removed[k].add(part); drop(part, k);
    if (part === 'prateleira') showVolume(k * 2 + 1);
    if (st.removed[k].has('fundo') && st.removed[k].has('lateral')) showVolume(k * 2);
    await G.wait(.7);
  }
  async function pack(i) {
    const need = st.pack[i], tool = TOOLS[st.tool];
    if (tool !== PACK[need]) {
      const msg = `Ordem de proteção: ${PACK.join(' → ')}. Agora é a vez de <b>${PACK[need]}</b>.`;
      if (st.tool === 0) { G.toast(msg + ` Troque com ${G.key('L')} ${G.key('R')}.`, 'info'); return; }
      G.penalty('cus', 10, msg); return;
    }
    applyPack(i, need); st.pack[i]++;
    if (st.pack[i] < 4) st.tool = st.tool < 4 ? st.tool + 1 : st.tool; else st.tool = 1;
    await G.wait(.25);
  }
  async function termo() {
    const lab = st.pack.filter(p => p === 4).length;
    const v = await G.menu({ kicker: 'Termo de coleta', title: 'Pedir a assinatura do cliente?', html: `<p>A partir da assinatura a empresa assume a guarda do item.</p><ul class="list-g"><li>Fotos “antes”: <b>${run.photos.size}/2</b></li><li>Volumes etiquetados: <b>${lab}/4</b></li><li>RMA conferido: <b>${st.rma ? 'sim' : 'não'}</b></li></ul>`, cancel: true,
      options: [{ label: 'Colher assinatura', value: 1, primary: true }, { label: 'Voltar e revisar', value: 0 }] });
    if (v !== 1) return;
    if (!st.rma) G.penalty('ras', 40, 'Coletar sem conferir o RMA quebra a rastreabilidade desde a origem.');
    if (run.photos.size < 2) G.penalty('ras', (2 - run.photos.size) * 25, 'Sem foto “antes” não há como provar em que estado o item saiu do cliente.');
    run.labels = st.pack.map(p => p === 4); if (lab < 4) G.penalty('ras', (4 - lab) * 15, 'Todo volume precisa de etiqueta RMA. Sem ela, ele chega ao CD sem identidade.');
    A.sfx('sign'); st.done = true; await G.wait(.9);
  }

  W.camera.position.set(4.4, 3.6, 5.6); W.controls.target.set(0, .7, .6);
  G.legend([['dpad', 'Andar'], ['B', 'Pegar / aplicar'], ['Y', 'Fotografar'], [['L', 'R'], 'Ferramenta'], ['X', 'Prancheta'], ['select', 'Dica'], ['start', 'Pausa']]);
  let lastObj = '';
  const setObj = () => {
    const o = !st.rma ? ['Confira o pedido e o RMA', `Aperte X (tecla ${'E'}) para abrir a prancheta.`]
      : st.epi === null ? ['Fotografe e proteja-se', 'Fotografe as duas estantes com Y e vista o EPI na caixa amarela.']
        : !allVols() ? ['Esvazie e desmonte as estantes', 'Prateleiras primeiro, estrutura por último. Use a parafusadeira.']
          : !volReady() ? ['Embale os quatro volumes', 'Cantoneira, manta, stretch e etiqueta RMA, nesta ordem.']
            : st.pack.some(p => p < 4) ? ['Etiquete e feche a coleta', 'Confira as etiquetas e leve o termo ao cliente.']
              : ['Colha a assinatura', 'Vá até o cliente e confirme o termo de coleta.'];
    if (o[0] !== lastObj) { lastObj = o[0]; G.objective('Fase 1 · Coleta no cliente', o[0], o[1]); }
    G.checklist([[st.rma ? true : 'now', 'Conferir RMA na prancheta'], [run.photos.size === 2, `Fotos “antes” (${run.photos.size}/2)`], [st.epi !== null, 'Vestir o EPI'], [st.emptied.every(Boolean), 'Esvaziar as estantes'], [allVols(), `Desmontar (${st.vol.filter(Boolean).length}/4 volumes)`], [st.pack.every(p => p >= 3), `Proteger (${st.pack.filter(p => p >= 3).length}/4)`], [st.pack.every(p => p === 4), `Etiquetar (${st.pack.filter(p => p === 4).length}/4)`], [st.done, 'Termo assinado']]);
  };

  try {
    while (!st.done) {
      setObj();
      const ev = await G.until(dt => {
        const ax = I.axis();
        if (ax.x || ax.y) {
          const f = new THREE.Vector3().subVectors(W.controls.target, W.camera.position); f.y = 0; f.normalize(); const r = new THREE.Vector3(-f.z, 0, f.x);
          const m = f.multiplyScalar(ax.y).add(r.multiplyScalar(ax.x)).normalize().multiplyScalar(1.9 * dt);
          player.position.add(m); player.position.x = THREE.MathUtils.clamp(player.position.x, -1.6, 2.2); player.position.z = THREE.MathUtils.clamp(player.position.z, -1.45, 4.5);
          player.rotation.y = Math.atan2(m.x, m.z); player.position.y = Math.abs(Math.sin(performance.now() / 90)) * .04;
        } else player.position.y = 0;
        const tg = new THREE.Vector3(player.position.x * .55, .7, player.position.z * .55 + .25), cp = tg.clone().add(new THREE.Vector3(3.6, 3.0, 4.3)), k = 1 - Math.pow(.02, dt);
        W.controls.target.lerp(tg, k); W.camera.position.lerp(cp, k);
        if (I.pressed('L')) { st.tool = (st.tool + 4) % 5; A.sfx('move'); } if (I.pressed('R')) { st.tool = (st.tool + 1) % 5; A.sfx('move'); }
        G.belt(TOOLS, st.tool);
        let near = null, best = .75; for (const s of stations()) { const d = Math.hypot(s.p.x - player.position.x, s.p.z - player.position.z); if (d < best) { best = d; near = s; } }
        // anel guia: mostra a estação atual ou, com SELECT, a próxima recomendada
        const list = stations(), guide = near || (G.hint ? list.find(s => s.id === G.hint) : null);
        ring.visible = !!guide; if (guide) { ring.position.set(guide.p.x, .06, guide.p.z); ring.scale.setScalar(1 + Math.sin(performance.now() / 180) * .12); }
        G.prompt(near ? `${G.key('B')} ${near.label}${near.y ? ` · ${G.key('Y')} Fotografar` : ''}` : '');
        if (I.pressed('select') || I.idleSeconds() > 10 && !G.hint) {
          const order = ['epi', 'e0', 'e1', 'v0', 'v1', 'v2', 'v3', 'termo']; const next = order.find(id => list.some(s => s.id === id));
          G.hint = next; const s = list.find(x => x.id === next); G.toast(!st.rma ? `Dica: abra a prancheta com ${G.key('X')}.` : s ? `Dica: ${s.label.toLowerCase()} (anel no chão).` : 'Dica: siga a lista ao lado.', 'info'); I.lastActivity = performance.now();
        }
        if (I.pressed('X')) return { fn: clipboard };
        if (I.pressed('B') && near) return { fn: near.fn };
        if (I.pressed('Y')) { if (near?.y) return { fn: near.y }; G.toast('Chegue mais perto de uma estante inteira para fotografar.', 'info'); }
      });
      G.prompt(''); G.hint = null; await ev.fn(); I.lastActivity = performance.now();
    }
    setObj();
  } finally { G.prompt(''); G.belt(null); cleanup(); }
}
