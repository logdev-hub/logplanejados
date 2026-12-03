// Fase 2 · Carga e rota até o CD: veículo, arrumação do baú, direção e conferência na doca.
import * as THREE from 'three';
import { G, $ } from './game.js';
import { VEH, SC } from './model.js';
import { zv } from './scene.js';

const Z0 = 300, LANE = 1.8, END = 660;

function buildRoad(W) {
  const g = new THREE.Group(); g.position.z = Z0; W.scene.add(g);
  const add = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
  add(W.box(820, .1, 90, 0x1a211c, { rough: 1, shadow: false }), 330, -.12, 0);
  add(W.box(820, .06, 7.6, 0x23282a, { rough: 1, shadow: false }), 330, -.05, 0);
  for (const z of [-5, 5]) add(W.box(820, .1, 2.4, 0x3a423c, { rough: 1, shadow: false }), 330, -.03, z);
  for (let x = -20; x < 700; x += 5) add(W.box(2.4, .02, .14, 0xe0b341, { shadow: false }), x, .0, 0);
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, pal = [0x3c4640, 0x4a5650, 0x33403a, 0x56635b, 0x6a5445];
  for (let x = -20; x < 640; x += 7.5) for (const side of [-1, 1]) {
    if (rnd() < .22) { const t = new THREE.Group(); const trunk = W.cyl(.14, 1.4, 0x5a4632); trunk.position.y = .7; const top = new THREE.Mesh(new THREE.ConeGeometry(.9, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0x3d6b4f, roughness: 1 })); top.position.y = 2.3; t.add(trunk, top); add(t, x, 0, side * 7.4); continue; }
    const h = 2.5 + rnd() * 7, b = add(W.box(5.5, h, 5, pal[Math.floor(rnd() * pal.length)], { rough: .9, shadow: false }), x, h / 2, side * 10.5);
    for (let y = -h / 2 + 1; y < h / 2 - .5; y += 1.4) { const win = W.box(4.2, .5, .05, 0x9fb8a8, { em: rnd() < .4 ? 0x3a3320 : 0x0c120e, shadow: false }); win.position.set(0, y, -side * 2.53); b.add(win); }
  }
  const sign = (x, text, sub, color = '#efc493') => { const b = W.badge(text, color, .55, sub); add(b, x, 4.4, 5.6); };
  // lombadas
  const bumps = [95, 485].map(x => { for (let i = 0; i < 6; i++) add(W.box(.9, .12, .55, i % 2 ? 0xe0b341 : 0x15181a, { shadow: false }), x, .05, -3.2 + i * 1.28); sign(x - 28, 'LOMBADA', '25 km/h'); return { x, done: false }; });
  // semáforos
  const lights = [195, 565].map(x => {
    add(W.box(.35, .02, 7.4, 0xf2eee7, { shadow: false }), x, .01, 0);
    const p = new THREE.Group(); const pole = W.cyl(.09, 3.6, 0x555b57); pole.position.y = 1.8; p.add(pole); const head = W.box(.35, 1.25, .5, 0x15181a); head.position.y = 3.9; p.add(head);
    const lamps = [0xd84a3a, 0xe0b341, 0x4fc27a].map((c, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0 })); m.position.set(-.22, 4.28 - i * .38, 0); m.userData.c = c; p.add(m); return m; });
    add(p, x + .4, 0, 4.4); return { x, state: 'g', t: 0, passed: false, armed: false, lamps };
  });
  const set = (l, s) => { l.state = s; l.lamps.forEach((m, i) => { const on = 'ryg'[i] === s; m.material.color.set(on ? m.userData.c : 0x222222); m.material.emissive.set(on ? m.userData.c : 0); }); };
  lights.forEach(l => set(l, 'g'));
  // obra na faixa da direita
  const work = new THREE.Group(); for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.28, .75, 12), new THREE.MeshStandardMaterial({ color: 0xe0662b, emissive: 0x4a1e08 })); c.position.set(i * 1.5, .38, LANE + (i < 2 ? .9 - i * .7 : -.35)); work.add(c); } add(work, 300, 0, 0); sign(266, 'OBRA', 'pista da direita');
  // carro que sai da vaga sem avisar
  const car = new THREE.Group(); const body = W.box(3.4, .8, 1.7, 0x3b6ea5, { rough: .35, metal: .3 }); body.position.y = .7; const roof = W.box(1.8, .65, 1.6, 0x9fc3d6, { rough: .15 }); roof.position.set(-.2, 1.4, 0); car.add(body, roof); for (const x of [-1.15, 1.15]) for (const z of [-.85, .85]) { const w = W.cyl(.34, .22, 0x15181a); w.rotation.x = Math.PI / 2; w.position.set(x, .34, z); car.add(w); } add(car, 405, 0, 4.9);
  // doca do CD
  add(W.box(18, .03, 3.6, 0x3d4a35, { shadow: false }), END - 1, .0, LANE);
  add(W.box(.6, 5, 9, 0x2a332d), END + 20, 2.5, 3); add(W.box(.2, 3.2, 3.4, 0xe0b341, { rough: .5 }), END + 19.6, 1.6, LANE);
  add(W.badge('Rota Reversa · CD', '#7a9c85', .8, 'pare na faixa verde'), END + 8, 6.4, 3);
  return { g, bumps, lights, set, car, obstacle: { x0: 300, x1: 309, z: LANE, hit: false }, sudden: { x: 405, state: 'parked', t: 0 } };
}

export async function phase2() {
  const W = G.world, I = G.input, A = G.audio, run = G.run;
  let straps = 0, sealed = false, road = null, truck = null;
  W.setFocus([]); W.showPin(false); W.truck.visible = false; W.helperF.visible = false; W.drvOut.visible = false;

  const cleanup = () => { A.engine(null); if (road) W.scene.remove(road.g); if (truck) W.scene.remove(truck); W.scene.fog = null; $('#drive').classList.remove('show'); G.prompt(''); };
  try {
    /* 1 · veículo */
    G.objective('Fase 2 · Carga', 'Escolha o veículo', 'São 4 volumes, 76 quilos, com peças de 2,20 metros.');
    G.checklist([['now', 'Escolher o veículo'], [false, 'Arrumar o baú'], [false, 'Cintas e lacre'], [false, 'Dirigir até o CD'], [false, 'Conferir na doca']]);
    W.moveVolumes('room', .1); W.flyTo([4.8, 3.6, 6.8], [0, .5, 2.6], 1.2);
    for (;;) {
      const v = await G.menu({ kicker: 'Volume calculado ≈ 0,75 m³ · maior peça 2,20 m', title: 'Qual veículo vai fazer a coleta?', cols: 3,
        options: [['fior', 'compartimento ≈ 1,9 m'], ['van', 'compartimento ≈ 3,0 m'], ['vuc', 'baú ≈ 4,5 m']].map(([k, s]) => ({ value: k, label: VEH[k].n, sub: `${VEH[k].cap} m³ · ${s} · R$ ${VEH[k].km.toFixed(2).replace('.', ',')}/km` })) });
      if (v === 'fior') { G.penalty('cus', 30, 'A peça de 2,20 m não cabe no utilitário: seria uma viagem perdida. Confira o comprimento, não só o volume.'); continue; }
      if (v === 'vuc') G.penalty('cus', 50, 'O VUC leva, mas custa mais por km e por hora para 0,75 m³. A van resolve.');
      else G.toast('Van de carga: cabe o comprimento sem pagar capacidade ociosa.', 'good');
      run.veh = v; break;
    }

    /* 2 · arrumação do baú */
    G.objective('Fase 2 · Carga', 'Arrume o baú', 'Peças longas no assoalho, pacotes de prateleiras por cima.');
    G.checklist([[true, 'Escolher o veículo'], ['now', 'Arrumar o baú'], [false, 'Cintas e lacre'], [false, 'Dirigir até o CD'], [false, 'Conferir na doca']]);
    await G.fade(() => { W.truck.visible = true; W.setTruckU(0, false); W.truck.position.set(1.8, 0, 7.3); W.driver.visible = false; });
    W.flyTo([8.2, 5.4, 11.9], [1.7, .9, 7.1], 1.2);
    const grid = [null, null, null, null], POS = ['Assoalho · esquerda', 'Assoalho · direita', 'Em cima · esquerda', 'Em cima · direita'];
    const local = k => new THREE.Vector3(-1.1, .66 + (k > 1 ? .42 : 0), k % 2 ? .5 : -.5);
    for (const i of [1, 0, 3, 2]) {
      const v = W.vols[i], s = v.userData.size, long = s[0] > 1.5;
      const k = await G.menu({ kicker: `Volume ${i + 1} de 4 · 19 kg`, title: SC.prat.vols[i].n, html: `<p>${long ? 'Peça <b>longa</b> (2,20 m).' : 'Pacote <b>curto</b> (0,96 m).'} Onde ele vai?</p>`, cols: 2, start: 2, side: true,
        options: [2, 3, 0, 1].map(k => ({ value: k, label: POS[k], sub: grid[k] === null ? 'livre' : `ocupado · volume ${grid[k] + 1}` })).filter(o => grid[o.value] === null) });
      grid[k] = i; v.visible = true; W.truck.attach(v);
      const p0 = v.position.clone(), p1 = local(k); p1.y += s[1] / 2; v.rotation.set(0, 0, 0);
      W.anim(.6, t => { v.position.lerpVectors(p0, p1, t); v.position.y += Math.sin(t * Math.PI) * .9; }, 0, () => A.sfx('thud'));
      await G.wait(.7);
    }
    if (grid.slice(0, 2).some(i => i % 2 === 1)) G.penalty('cus', 35, 'Peça longa vai no assoalho; em cima de pacote curto ela fica sem apoio e empena.');

    /* 3 · cintas e lacre */
    G.checklist([[true, 'Escolher o veículo'], [true, 'Arrumar o baú'], ['now', 'Cintas e lacre'], [false, 'Dirigir até o CD'], [false, 'Conferir na doca']]);
    G.objective('Fase 2 · Carga', 'Trave a carga e lacre', 'Nada se move durante a viagem.');
    for (;;) {
      const v = await G.menu({ kicker: 'Antes de sair', title: 'Carga no baú', side: true, html: `<p>Cintas presas: <b>${straps}/2</b> · Lacre: <b>${sealed ? 'colocado' : 'não'}</b></p>`, start: straps < 2 ? 0 : sealed ? 2 : 1,
        options: [{ label: 'Prender uma cinta', sub: 'sobre a cantoneira', value: 'c' }, { label: 'Colocar o lacre numerado', value: 'l' }, { label: 'Partir para o CD', value: 'go', primary: true }] });
      if (v === 'c' && straps < 2) { const s = W.box(.09, .06, 1.9, 0xd84a3a); s.position.set(straps ? -.55 : -1.65, 1.52, 0); W.truck.add(s); (W.truck.userData.straps ||= []).push(s); straps++; A.sfx('tape'); }
      if (v === 'l') { if (!sealed) A.sfx('sign'); sealed = true; }
      if (v === 'go') break;
    }
    if (straps < 2) G.penalty('seg', (2 - straps) * 25, 'Saiu com carga solta. Duas cintas impedem que os volumes se desloquem.');
    if (!sealed) G.penalty('ras', 30, 'Sem lacre numerado não há prova da cadeia de custódia na viagem.');

    /* 4 · direção */
    G.checklist([[true, 'Escolher o veículo'], [true, 'Arrumar o baú'], [straps === 2 && sealed ? true : 'miss', 'Cintas e lacre'], ['now', 'Dirigir até o CD'], [false, 'Conferir na doca']]);
    await G.fade(() => {
      road = buildRoad(W); truck = W.truck; W.driver.visible = true; truck.position.set(0, 0, Z0 + LANE); truck.rotation.y = 0;
      W.scene.fog = new THREE.Fog(0x18211c, 45, 150); $('#drive').classList.add('show');
    });
    G.legend([[['B'], 'Acelerar (↑)'], ['Y', 'Frear / ré (↓)'], ['dpad', 'Mudar de faixa'], [['L', 'R'], 'Retrovisores'], ['select', 'Câmera'], ['X', 'Rota'], ['A', 'Pisca-alerta'], ['start', 'Pausa']]);
    G.objective('Fase 2 · Rota', 'Dirija até o centro de logística reversa', 'Respeite 50 por hora, semáforos e lombadas. Pare na faixa verde e ligue o pisca-alerta com A.');
    let x = 0, vel = 0, z = LANE, lane = LANE, brakeT = 0, harsh = false, over = 0, overCool = 0, cab = false, stopT = 0, blink = false, arrived = false, moved = false;
    const hurt = (msg) => { if (straps < 2 && !run.damaged) { run.damaged = true; G.penalty('cus', 45, msg + ' Com a carga solta, um volume avariou.'); A.sfx('crash'); } };
    const setCam = (snap, dt) => {
      let p, t; const wz = Z0 + z;
      if (I.held('L') || I.held('R')) { const s = I.held('L') ? -1 : 1; p = [x + 1.6, 2.5, wz + s * 2.1]; t = [x - 14, 1, wz + s * 3.4]; }
      else if (cab) { p = [x + 2.65, 2.15, wz - .3]; t = [x + 22, 1.1, wz - .3]; }
      else { p = [x - 10.5, 5.6, Z0 + z * .45 + .6]; t = [x + 8, .9, Z0 + z * .6]; }
      const P = new THREE.Vector3(...p), T = new THREE.Vector3(...t), k = snap || cab ? 1 : 1 - Math.pow(.001, dt);
      W.camera.position.lerp(P, k); W.controls.target.lerp(T, k);
    };
    W.tweens = W.tweens.filter(t => t.key !== 'cam'); setCam(true, 0);
    await G.until(dt => {
      const gas = I.held('B') || I.held('up'), brake = I.held('Y') || I.held('down');
      if (I.pressed('select')) { cab = !cab; A.sfx('move'); setCam(true, 0); }
      if (I.pressed('left')) { lane = -LANE; A.sfx('move'); } if (I.pressed('right')) { lane = LANE; A.sfx('move'); }
      if (I.pressed('X')) G.toast(`Faltam <b>${Math.max(0, Math.round(END - x))} m</b> até a faixa verde da doca.`, 'info');
      if (brake && vel > .05) { brakeT += dt; const decel = 3 + Math.min(brakeT / 1.6, 1) * 6.5; vel = Math.max(0, vel - decel * dt); if (decel > 8 && vel > 7 && !harsh) { harsh = true; A.sfx('brake'); G.penalty('seg', 20, 'Freada brusca. Antecipe: toque o freio em pulsos e comece antes.'); hurt('A freada deslocou a carga.'); } }
      else {
        if (!brake) { brakeT = 0; harsh = false; }
        if (vel >= 0 && gas) vel = Math.min(19.4, vel + (vel < 8 ? 4.2 : 2.6) * dt);
        else if (vel > 0) vel = Math.max(0, vel - .7 * dt);
        else if (brake && !gas) { stopT += dt; if (stopT > .5 || vel < 0) vel = Math.max(-2.5, vel - 2 * dt); }
        else if (vel < 0) vel = Math.min(0, vel + 6 * dt);
      }
      if (!brake) stopT = 0; if (vel > .5) moved = true;
      const prev = x; x = Math.max(-5, x + vel * dt); if (x + 2.6 > END + 17) { x = END + 14.4; vel = 0; }
      z += THREE.MathUtils.clamp(lane - z, -3.2 * dt * Math.min(1, Math.abs(vel) / 4), 3.2 * dt * Math.min(1, Math.abs(vel) / 4));
      truck.position.set(x, 0, Z0 + z); truck.rotation.y = -(lane - z) * .06 * Math.sign(vel);
      const kmh = Math.round(Math.abs(vel) * 3.6);
      overCool -= dt; if (kmh > 55) { over += dt; if (over > 2 && overCool <= 0) { overCool = 8; over = 0; G.penalty('seg', 20, 'Acima de 50 km/h em área urbana.'); } } else over = 0;
      let warn = '';
      for (const b of road.bumps) {
        if (!b.done && b.x - x > 0 && b.x - x < 45) warn = `Lombada em ${Math.round(b.x - x)} m · 25 km/h`;
        if (!b.done && x + 2 >= b.x) { b.done = true; if (vel * 3.6 > 28) { G.penalty('seg', 25, 'Lombada acima de 25 km/h.'); A.sfx('thud'); hurt('O salto na lombada soltou a carga.'); W.anim(.5, t => { truck.position.y = Math.sin(t * Math.PI * 3) * .18 * (1 - t); }); } else A.sfx('thud'); }
      }
      for (const l of road.lights) {
        const d = l.x - (x + 2.6);
        if (!l.armed && d < 62 && d > 0) { l.armed = true; road.set(l, 'y'); l.t = 0; }
        if (l.armed && l.state !== 'g') { l.t += dt; if (l.state === 'y' && l.t > 1.6) road.set(l, 'r'); if (l.state === 'r' && (l.t > 9 || (Math.abs(vel) < .3 && d < 22 && (l.s = (l.s || 0) + dt) > 3))) road.set(l, 'g'); }
        if (!l.passed && d <= 0) { l.passed = true; if (l.state === 'r') { G.penalty('seg', 60, 'Avançou o sinal vermelho.'); A.sfx('horn'); } }
        if (!l.passed && d < 55) warn = l.state === 'r' ? `Sinal VERMELHO em ${Math.max(0, Math.round(d))} m` : l.state === 'y' ? `Sinal amarelo em ${Math.round(d)} m` : `Sinal verde`;
      }
      const o = road.obstacle;
      if (!o.hit && o.x0 - x > 0 && o.x0 - x < 55 && lane > 0) warn = `Obra em ${Math.round(o.x0 - x)} m · mude para a esquerda`;
      if (!o.hit && x + 2.5 > o.x0 && x - 3 < o.x1 && z > .5) { o.hit = true; A.sfx('crash'); G.penalty('seg', 60, 'Colisão com a sinalização da obra.'); G.penalty('cus', 30, 'Colisão gera reparo e atraso.', true); vel = 0; lane = z = -LANE; hurt('O impacto deslocou a carga.'); }
      const s = road.sudden;
      if (s.state === 'parked' && x > s.x - 40 && x < s.x - 8) { s.state = 'out'; s.t = 0; A.sfx('horn'); G.toast('<b>Carro saindo da vaga!</b> Freie ou mude de faixa.', 'bad', 3); }
      if (s.state === 'out') {
        s.t += dt; road.car.position.z = THREE.MathUtils.lerp(4.9, LANE, Math.min(1, s.t / .9)); road.car.position.x += Math.max(0, s.t - 1.2) * 7 * dt; warn = 'Atenção: veículo à frente';
        const dx = road.car.position.x - (x + 2.5);
        if (dx < 1.7 && dx > -5 && Math.abs(road.car.position.z - z) < 1.7) { s.state = 'gone'; A.sfx('crash'); G.penalty('seg', 60, 'Colisão com o carro que saiu da vaga. Reduza perto de veículos estacionados.'); G.penalty('cus', 40, 'Colisão gera reparo e atraso.', true); vel = 0; road.car.position.set(x + 30, 0, 4.9); hurt('O impacto deslocou a carga.'); }
        else if (s.t > 6) { s.state = 'gone'; road.car.position.z = 9; }
      }
      const inDock = x > END - 10 && x < END + 6 && lane > 0 && z > .9;
      if (!warn && x > END - 70) warn = inDock ? (Math.abs(vel) < .2 ? 'Parado na doca: aperte A (pisca-alerta)' : 'Pare na faixa verde') : x > END + 6 ? 'Passou da doca: dê ré (segure o freio)' : `Doca em ${Math.round(END - x)} m · faixa da direita`;
      if (I.pressed('A')) { blink = !blink; A.sfx('move'); if (blink && inDock && Math.abs(vel) < .2) arrived = true; else if (blink) G.toast('Pisca-alerta ligado. Use-o ao encostar na doca.', 'info', 2); }
      setCam(false, dt); A.engine(vel);
      $('#speed-v').textContent = kmh; $('#speed-v').classList.toggle('hot', kmh > 55); $('#dist').textContent = `${Math.max(0, Math.round(END - x))} m`; $('#route-bar').style.width = `${Math.min(100, Math.max(0, x / END * 100))}%`;
      $('#warn').textContent = warn; $('#warn').classList.toggle('show', !!warn); $('#blink').classList.toggle('on', blink && performance.now() % 700 < 350);
      G.prompt(!moved ? `Segure ${G.key('B')} para acelerar` : '');
      if (arrived) return true;
    });
    A.engine(null); A.sfx('dock'); G.toast('Encostado na doca.', 'good'); await G.wait(1.1);

    /* 5 · doca */
    await G.fade(() => {
      W.scene.remove(road.g); road = null; W.scene.fog = null; $('#drive').classList.remove('show'); G.prompt('');
      truck.rotation.y = Math.PI; truck.position.set(33.4, 0, 7.3); W.driver.visible = false; truck = null;
      const v = zv('doca'); W.camera.position.set(v.pos[0] - 1, 6.5, v.pos[2] + 1); W.controls.target.set(34, 1, 5);
    });
    G.legend([['dpad', 'Escolher'], ['B', 'Confirmar'], ['start', 'Pausa']]);
    G.checklist([[true, 'Escolher o veículo'], [true, 'Arrumar o baú'], [straps === 2 && sealed ? true : 'miss', 'Cintas e lacre'], [true, 'Dirigir até o CD'], ['now', 'Conferir na doca']]);
    G.objective('Fase 2 · Doca', 'Receba a carga', 'Confira antes de abrir, conte os volumes contra o RMA e segregue na quarentena.');
    const first = await G.menu({ kicker: 'Doca de recebimento', title: 'O caminhão chegou. Primeiro passo?', options: [{ label: 'Abrir o baú e descarregar já', value: 'abrir' }, { label: 'Conferir o lacre e fotografar o baú aberto', value: 'lacre' }, { label: 'Levar direto ao estoque', value: 'estoque' }] });
    if (first !== 'lacre') G.penalty('ras', 30, 'Na doca, primeiro se confere o lacre e se registra o baú; depois se mexe na carga.');
    W.truck.updateMatrixWorld(true); W.moveVolumes('doca', 1.4); await G.wait(1.8);
    const miss = run.labels.filter(l => !l).length;
    const c = await G.menu({ kicker: 'Conferência RMA × físico', title: `Leitor: ${4 - miss} de 4 etiquetas lidas`, html: `<p>Esperado: <b>4 volumes, 76 kg</b>. Contados: <b>4 volumes</b>. ${miss ? `<b>${miss} sem etiqueta.</b>` : 'Todas as etiquetas conferem.'} ${run.damaged ? '<br><b>Um volume chegou com a embalagem rasgada.</b>' : ''}</p>`,
      options: [{ label: 'Aceitar sem ressalva', value: 'ok' }, { label: 'Registrar ocorrência com fotos', value: 'oc' }] });
    if ((miss || run.damaged) && c !== 'oc') G.penalty('ras', 35, 'Divergência ou avaria precisa de ocorrência registrada antes de aceitar o recebimento.');
    else if (!miss && !run.damaged && c === 'oc') G.penalty('pra', 20, 'Ocorrência sem divergência só atrasa o fluxo.');
    const d = await G.menu({ kicker: 'Destino imediato', title: 'Para onde vão os volumes antes do laudo?', options: [{ label: 'Estoque de produto acabado', value: 'e' }, { label: 'Caçamba de reciclagem', value: 'r' }, { label: 'Quarentena', value: 'q' }] });
    if (d !== 'q') G.penalty('ras', 40, 'Item sem laudo fica em quarentena: não volta ao estoque nem é descartado antes da decisão.');
    W.moveVolumes('quar', 1.8); W.setZoneActive('quar'); const q = zv('quar'); W.flyTo(q.pos, q.tgt, 1.6); await G.wait(2.4);
  } finally {
    cleanup(); (W.truck.userData.straps || []).forEach(s => W.truck.remove(s)); W.truck.userData.straps = []; W.driver.visible = true;
  }
}
