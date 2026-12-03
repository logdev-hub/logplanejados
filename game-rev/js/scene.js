// Cena 3D: escritório do cliente (GLB), rua, rota, caminhão, volumes e centro de logística reversa.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SC, DEST } from './model.js';

const GOLD = 0xc88b55, ROAD_Z = 8;
export const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
export const ZONES = {
  doca: { n: 'Doca', p: [33, 4], col: 0x8ea190 }, recep: { n: 'Recepção', p: [37.5, 4], col: 0xbb9a68 }, quar: { n: 'Quarentena', p: [42, 4], col: 0xa94d4e },
  triagem: { n: 'Triagem e laudo', p: [46.5, 4], col: 0xefc493 }, fornec: { n: 'Fornecedor / RNC', p: [51, 4], col: 0xc97858 },
  troca: { n: 'Troca / expedição', p: [37.5, -3.5], col: 0x7a9c85 }, reparo: { n: 'Reparo', p: [42, -3.5], col: 0xbb9a68 }, doacao: { n: 'Doação', p: [46.5, -3.5], col: 0xefc493 }, recicla: { n: 'Reciclagem', p: [51, -3.5], col: 0xc88b55 },
};
export const CLIENT_X = 1.5, DEPOT_X = 33;
export const zv = k => ({ pos: [ZONES[k].p[0] + 4, 7, ZONES[k].p[1] + 13], tgt: [ZONES[k].p[0], 1, ZONES[k].p[1]] });

export class World {
  constructor(canvas, stageEl) {
    this.canvas = canvas; this.stageEl = stageEl; this.tweens = []; this.clock = new THREE.Clock(); this.frame = 0;
    this.roomMeshes = []; this.isolate = true; this.focus = []; this.onFrame = null; this.t = 0; this.zoneActive = null; this.vols = []; this.volLoc = 'room';
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(40, 1, .05, 220); this.camera.position.set(4.4, 3.1, 5);
    const c = this.controls = new OrbitControls(this.camera, canvas); c.enableDamping = true; c.dampingFactor = .08; c.minDistance = .8; c.maxDistance = 90; c.maxPolarAngle = Math.PI * .495; c.target.set(-.25, .95, -.1); c.autoRotateSpeed = .8;
    this.#lights(); this.room = new THREE.Group(); this.scene.add(this.room);
    this.#world(); this.#depot(); this.#truck(); this.#extras();
    this.raycaster = new THREE.Raycaster(); this.raycaster.camera = this.camera;
    this.resize(); new ResizeObserver(() => this.resize()).observe(stageEl); r.setAnimationLoop(() => this.#tick());
  }
  #lights() {
    const s = this.scene; s.add(new THREE.HemisphereLight(0xe8efe6, 0x1b231e, 1.0));
    const d = this.sun = new THREE.DirectionalLight(0xfff1de, 2.3); d.position.set(4, 7, 5); s.add(d, d.target); d.castShadow = true; d.shadow.mapSize.set(2048, 2048);
    Object.assign(d.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 }); d.shadow.bias = -.0004; d.shadow.normalBias = .02;
    const f = new THREE.DirectionalLight(0xbcd0ff, .6); f.position.set(-5, 3, 4); s.add(f);
  }
  /* ───────── GLB ───────── */
  load(url) {
    return new Promise((res, rej) => new GLTFLoader().load(url, gltf => {
      const root = gltf.scene; this.room.add(root); this.model = root;
      root.traverse(o => {
        if (!o.isMesh) return; o.material = o.material.clone(); o.material.emissive = new THREE.Color(GOLD); o.material.emissiveIntensity = 0; o.castShadow = o.receiveShadow = true;
        const nm = o.name || ''; const shell = /^(piso|parede|regua)/.test(nm);
        this.roomMeshes.push({ mesh: o, name: nm, shell, op: 1, em: 0, tOp: 1, tEm: 0, base: o.position.clone(), hidden: false, ex: new THREE.Vector3() });
      });
      res(root);
    }, undefined, rej));
  }
  setFocus(prefixes) {
    this.focus = prefixes || []; const none = this.focus.includes('__none__');
    for (const rm of this.roomMeshes) {
      const hit = !none && this.focus.some(p => rm.name.startsWith(p));
      if (!this.focus.length) { rm.tOp = 1; rm.tEm = 0; } else if (none) { rm.tOp = rm.shell ? .5 : (this.isolate ? .1 : 1); rm.tEm = 0; }
      else if (hit) { rm.tOp = 1; rm.tEm = .38; } else { rm.tOp = this.isolate ? (rm.shell ? .4 : .12) : 1; rm.tEm = 0; }
    }
  }
  setIsolate(v) { this.isolate = v; this.setFocus(this.focus); }
  // desmontagem real das peças da maquete
  prepDisassembly(prefixes) {
    const parts = this.roomMeshes.filter(r => prefixes.some(p => r.name.startsWith(p))); this.dis = parts;
    const box = new THREE.Box3(); parts.forEach(r => box.expandByObject(r.mesh)); const gc = box.getCenter(new THREE.Vector3());
    parts.forEach(r => { const b = new THREE.Box3().setFromObject(r.mesh), c = b.getCenter(new THREE.Vector3()), d = c.clone().sub(gc); d.y = Math.max(d.y, 0) * .6 + .25 + (r.name.includes('tampo') || r.name.includes('prateleira') ? .2 : 0); d.x *= 1.1; d.z = d.z * 1.1 + .4; r.ex.copy(d.normalize().multiplyScalar(.75)); });
  }
  disassemble(t) { for (const r of this.dis || []) r.mesh.position.copy(r.base).addScaledVector(r.ex, t); }
  declutter(prefixes, t) { for (const r of this.roomMeshes) if (prefixes.some(p => r.name.startsWith(p))) { r.mesh.position.copy(r.base); r.mesh.position.y += t * .9; r.hidden = t >= 1; r.mesh.visible = t < 1; } }
  setItemHidden(prefixes, h) { for (const r of this.roomMeshes) if (prefixes.some(p => r.name.startsWith(p))) { r.mesh.visible = !h; } }
  resetItem() { for (const r of this.roomMeshes) { r.mesh.position.copy(r.base); r.mesh.visible = true; r.hidden = false; } }

  /* ───────── câmera / tween ───────── */
  flyTo(pos, tgt, dur = 1.3) { const p0 = this.camera.position.clone(), t0 = this.controls.target.clone(), p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...tgt); this.tween(dur, k => { const e = ease(k); this.camera.position.lerpVectors(p0, p1, e); this.controls.target.lerpVectors(t0, t1, e); }, 'cam'); }
  tween(dur, fn, key, done) { if (key) this.tweens = this.tweens.filter(t => t.key !== key); this.tweens.push({ t: 0, dur, fn, key, done }); }
  anim(dur, fn, delay = 0, done) { this.tweens.push({ t: -delay, dur, fn, done }); }
  resize() { const w = this.stageEl.clientWidth, h = this.stageEl.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = w / h < 1 ? 55 : 40; this.camera.updateProjectionMatrix(); }
  #tick() {
    const dt = Math.min(this.clock.getDelta(), .3), time = this.t = this.clock.elapsedTime; this.frame++;
    for (const t of this.tweens) { t.t += dt; if (t.t < 0) continue; const k = Math.min(1, t.t / t.dur); t.fn(k); if (k >= 1) { t.finished = true; t.done?.(); } }
    this.tweens = this.tweens.filter(t => !t.finished);
    const pulse = .75 + .25 * Math.sin(time * 3.2);
    for (const rm of this.roomMeshes) {
      rm.op += (rm.tOp - rm.op) * .14; rm.em += (rm.tEm - rm.em) * .14; const m = rm.mesh.material, tr = rm.op < .995 || rm.name === 'janela_vidro';
      m.opacity = rm.name === 'janela_vidro' ? rm.op * .4 : rm.op; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.depthWrite = rm.op > .5; m.emissiveIntensity = rm.em * pulse;
    }
    const tg = this.controls.target; this.sun.position.set(tg.x + 5, 9, tg.z + 6); this.sun.target.position.copy(tg);
    this.#extrasAnim(time); this.controls.update(); this.renderer.render(this.scene, this.camera); this.onFrame?.(this.frame);
  }

  /* ───────── helpers ───────── */
  box(w, h, d, color, o = {}) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .8, metalness: o.metal ?? 0, transparent: o.op !== undefined, opacity: o.op ?? 1, depthWrite: o.dw ?? (o.op === undefined || o.op > .6), emissive: o.em ?? 0 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = o.shadow ?? true; m.receiveShadow = true;
    if (o.edge) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: o.edgeColor ?? 0, transparent: true, opacity: .35 })));
    return m;
  }
  at(o, x, y, z) { o.position.set(x, y, z); return o; }
  cyl(r, h, color, o = {}) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, o.r2 ?? r, h, o.seg ?? 20), new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .6, metalness: o.metal ?? 0, emissive: o.em ?? 0, transparent: o.op !== undefined, opacity: o.op ?? 1 })); m.castShadow = true; return m; }
  static canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  badge(text, color = '#7a9c85', scale = .5, sub) {
    const tex = World.canvasTex(512, sub ? 200 : 160, (g, w, h) => { g.fillStyle = '#101513'; g.strokeStyle = color; g.lineWidth = 8; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 28); g.fill(); g.stroke(); g.fillStyle = '#f2eee7'; g.font = '700 56px "DM Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, sub ? h / 2 - 22 : h / 2 + 3); if (sub) { g.fillStyle = '#efc493'; g.font = '500 36px "DM Sans",sans-serif'; g.fillText(sub, w / 2, h / 2 + 48); } });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(scale * 3.2, scale * (sub ? 1.25 : 1), 1); s.renderOrder = 20; return s;
  }
  figure(color, hat = 0xefc493) {
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .62, 6, 12), new THREE.MeshStandardMaterial({ color, roughness: .7 })); body.position.y = .7; body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe0b48c, roughness: .8 })); head.position.y = 1.32; head.castShadow = true;
    const h = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: hat, roughness: .5 })); h.position.y = 1.35; g.add(body, head, h); return g;
  }

  /* ───────── rua, cidade e rota ───────── */
  #world() {
    const g = this.city = new THREE.Group(); this.scene.add(g);
    const far = new THREE.Mesh(new THREE.CircleGeometry(160, 64), new THREE.MeshStandardMaterial({ color: 0x131914, roughness: 1 })); far.rotation.x = -Math.PI / 2; far.position.set(28, -.13, 4); far.receiveShadow = true; g.add(far);
    g.add(this.at(this.box(120, .1, 30, 0x2a2f2b, { rough: 1, shadow: false }), 28, -.11, ROAD_Z + 3)); // calçada/lote
    g.add(this.at(this.box(120, .06, 3.8, 0x1c201e, { rough: 1, shadow: false }), 28, -.06, ROAD_Z));
    for (let x = -4; x < 60; x += 2.2) g.add(this.at(this.box(1.1, .02, .14, 0xe0b341, { shadow: false }), x, -.02, ROAD_Z));
    g.add(this.at(this.box(8, .02, 4.2, 0x242b26, { shadow: false }), 0, -.04, 3.3)); // quintal
    // prédios e árvores (cenário)
    const pal = [0x3c4640, 0x4a5650, 0x33403a, 0x56635b]; let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let x = -4; x < 28; x += 4.2) { const h = 3 + rnd() * 6; g.add(this.at(this.box(3.6, h, 3.6, pal[Math.floor(rnd() * 4)], { rough: .9 }), x, h / 2, ROAD_Z + 6.5)); }
    for (let x = 6; x < 30; x += 3.6) { const t = new THREE.Group(); t.add(this.at(this.cyl(.1, 1, 0x5a4632), 0, .5, 0), this.at(new THREE.Mesh(new THREE.ConeGeometry(.6, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0x3d6b4f, roughness: 1 })), 0, 1.7, 0)); t.position.set(x, 0, ROAD_Z - 2.6); g.add(t); }
    // linha da rota
    for (let x = DEPOT_X; x > CLIENT_X; x -= 1.2) g.add(this.at(this.box(.7, .03, .16, GOLD, { em: 0x6a4020, shadow: false }), x, .02, ROAD_Z + .8));
    this.routeLabels = [];
    const a = this.badge('Cliente', '#efc493', .34, 'ponto de coleta'); a.position.set(CLIENT_X, 4.6, 4); g.add(a);
    const b = this.badge('Rota Reversa · CD', '#7a9c85', .34, 'recebimento'); b.position.set(DEPOT_X + 4, 6.4, ROAD_Z - 2); g.add(b);
    // pin do app
    const pin = this.pinMarker = new THREE.Group(); const ball = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 16), new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0x6a4020 })); const cone = new THREE.Mesh(new THREE.ConeGeometry(.16, .4, 16), new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0x6a4020 })); cone.rotation.x = Math.PI; cone.position.y = -.28; pin.add(ball, cone); pin.position.set(0, 3.0, 0); this.scene.add(pin); pin.visible = false;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.4, .5, 40), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .6, side: THREE.DoubleSide })); this.ring.rotation.x = -Math.PI / 2; this.ring.position.set(0, .05, 0); this.scene.add(this.ring); this.ring.visible = false;
  }

  /* ───────── centro de logística reversa ───────── */
  #depot() {
    const D = this.depot = new THREE.Group(); this.scene.add(D); this.zone = {}; this.zfig = {};
    D.add(this.at(this.box(27, .1, 15, 0x30372f, { rough: 1, shadow: false }), 42, -.07, 0.5));
    for (const [x, z, w, d] of [[28.6, .5, .2, 15], [55.4, .5, .2, 15], [42, -7, 27, .2]]) D.add(this.at(this.box(w, 2.2, d, 0x46514a, { op: .4, shadow: false }), x, 1.1, z));
    D.add(this.at(this.box(27, .1, .2, 0x46514a, { shadow: false }), 42, .05, 8)); // linha de fachada
    for (const [k, z] of Object.entries(ZONES)) {
      const [x, zz] = z.p, g = new THREE.Group(); g.position.set(x, 0, zz); D.add(g); this.zone[k] = g; this.zfig[k] = [];
      g.add(this.box(3.8, .03, 3.8, 0x3a4239, { rough: 1, shadow: false }));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.8, .03, 3.8)), new THREE.LineBasicMaterial({ color: z.col })));
      const nm = this.badge(z.n, '#' + z.col.toString(16).padStart(6, '0'), .24); nm.position.set(0, 2.9, 1.6); g.add(nm);
    }
    this.#props();
  }
  #props() {
    const Z = this.zone, b = (g, ...a) => g.add(this.box(...a)), at = this.at.bind(this);
    // doca
    { const g = Z.doca; g.add(at(this.box(3.4, 2.4, .12, 0x2a332d, { op: .8 }), 0, 1.2, -1.7)); g.add(at(this.box(2.2, 2.0, .16, 0x15181a, { op: .9 }), 0, 1.0, -1.66)); g.add(at(this.box(2.4, .12, 1.0, 0xe0b341, { rough: .5 }), 0, .1, -1.2)); g.add(at(this.box(.5, .16, 1.0, 0x3b6ea5), 1.4, .1, .6)); }
    // recepção: balança + leitor
    { const g = Z.recep; g.add(at(this.box(2.2, .8, 1.0, 0x8a6a4a, { rough: .6 }), 0, .4, -.6)); g.add(at(this.box(.9, .06, .7, 0xb9bec2, { metal: .7, rough: .3 }), -.5, .83, -.6)); g.add(at(this.box(.5, .35, .06, 0x15181a), .5, 1.1, -.9)); g.add(at(this.box(.44, .28, .01, 0x7ad6a0, { em: 0x1c5a3a }), .5, 1.1, -.86)); g.add(at(this.box(1.3, .3, .8, 0x7a5236, { edge: true }), 1.2, .15, 1.2)); }
    // quarentena: grade
    { const g = Z.quar; for (const [x, z] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) g.add(at(this.cyl(.05, 1.8, 0xa94d4e), x, .9, z)); for (const y of [.6, 1.4]) { g.add(at(this.box(3.4, .04, .04, 0xa94d4e), 0, y, -1.7)); g.add(at(this.box(.04, .04, 3.4, 0xa94d4e), -1.7, y, 0)); g.add(at(this.box(.04, .04, 3.4, 0xa94d4e), 1.7, y, 0)); g.add(at(this.box(3.4, .04, .04, 0xa94d4e), 0, y, 1.7)); } g.add(at(this.box(3.8, .02, .2, 0xe0b341, { shadow: false }), 0, .04, 1.9)); }
    // triagem: mesa + luz + câmera
    { const g = Z.triagem; g.add(at(this.box(2.6, .8, 1.3, 0xd9d6cf, { rough: .5 }), 0, .4, -.4)); g.add(at(this.box(2.5, .04, 1.2, 0xf5f4ef), 0, .82, -.4)); g.add(at(this.box(2.2, .06, .5, 0xffffff, { em: 0xfff1de, shadow: false }), 0, 2.3, -.4)); for (const x of [-1, 1]) g.add(at(this.cyl(.02, 1.5, 0x555b57), x, 1.55, -.9)); g.add(at(this.box(.8, .5, .05, 0x15181a), 1.3, 1.5, 1.0)); g.add(at(this.box(.72, .42, .01, 0x7ad6a0, { em: 0x1c5a3a }), 1.3, 1.5, 1.03)); g.add(at(this.cyl(.1, .25, 0x2a2f2c), -1.2, 1.0, .4)); }
    // fornecedor: pallet RNC
    { const g = Z.fornec; g.add(at(this.box(2.0, .15, 1.4, 0x8a6a4a, { edge: true }), 0, .08, -.3)); const l = this.badge('RNC · NF devolução', '#c97858', .2); l.position.set(0, 1.6, -.3); g.add(l); g.add(at(this.box(1.0, .3, .8, 0xc8a574, { edge: true }), 1.5, .15, 1.1)); }
    // troca / reposição: rack com novas unidades
    { const g = Z.troca; g.add(at(this.box(.2, 2.0, 2.6, 0x4a504c), -1.5, 1, 0)); for (let i = 0; i < 4; i++) g.add(at(this.box(.5, .12, 2.2, 0xb5703c, { edge: true }), -1.5, .35 + i * .5, 0)); g.add(at(this.box(1.6, .8, 1.0, 0x8a6a4a), .9, .4, -.2)); g.add(at(this.box(1.2, .5, .7, 0xb98f5b, { edge: true }), .9, 1.05, -.2)); }
    // reparo: bancada + ferramentas
    { const g = Z.reparo; g.add(at(this.box(2.8, .85, 1.2, 0x8a6a4a), 0, .43, -.4)); g.add(at(this.box(.5, .1, .15, 0xe0b341), .7, .9, -.3)); g.add(at(this.box(.3, .1, .3, 0x3b6ea5), -.5, .9, -.4)); g.add(at(this.box(.04, .8, .04, 0x444a46), -1.3, 1.2, -.9)); }
    // doação: pallet + placa
    { const g = Z.doacao; g.add(at(this.box(2.2, .15, 1.5, 0x8a6a4a, { edge: true }), 0, .08, -.4)); for (let i = 0; i < 3; i++) g.add(at(this.box(.7, .5, .6, 0xefc493, { edge: true }), -.7 + i * .72, .4, -.4)); const h = this.badge('♡ Doação · recibo', '#efc493', .22); h.position.set(0, 1.5, -.4); g.add(h); }
    // reciclagem: caçambas por fração
    { const g = Z.recicla; this.bins = []; [[0xb5703c, -1.2, 'MDF'], [0x9aa0a4, -.4, 'Metal'], [0x6f9fb3, .4, 'Plástico'], [0x555b57, 1.2, 'Rejeito']].forEach(([c, x, n]) => { const bn = new THREE.Group(); bn.add(at(this.box(.7, .8, 1.1, c, { rough: .6, edge: true }), 0, .4, 0)); bn.add(at(this.box(.62, .06, 1.0, 0x15181a), 0, .78, 0)); const l = this.badge(n, '#' + c.toString(16).padStart(6, '0'), .16); l.position.set(0, 1.3, 0); bn.add(l); bn.position.set(x, 0, -.4); g.add(bn); this.bins.push(bn); }); }
    // equipes
    const crews = { doca: [0x3b6ea5, 2], recep: [0xbb9a68, 1], quar: [0xa94d4e, 1], triagem: [0xefc493, 1], fornec: [0xc97858, 1], troca: [0x7a9c85, 1], reparo: [0xbb9a68, 1], doacao: [0xefc493, 1], recicla: [0xc88b55, 1] };
    for (const [k, [col, n]] of Object.entries(crews)) for (let i = 0; i < n; i++) { const f = this.figure(col); f.position.set(-1.0 + i * 1.8, 0, 1.3); f.rotation.y = Math.PI; this.zone[k].add(f); this.zfig[k].push(f); }
    this.zoneLight = k => k;
  }

  /* ───────── caminhão ───────── */
  #truck() {
    const T = this.truck = new THREE.Group(); this.scene.add(T);
    T.add(this.at(this.box(3.9, .2, 2.1, 0x2a2f2c, { rough: .5 }), -1.1, .55, 0)); // chassi + piso do baú
    const wall = (w, h, d, x, y, z) => T.add(this.at(this.box(w, h, d, 0xe8e6df, { op: .55, shadow: false, rough: .4 }), x, y, z));
    wall(3.9, 2.0, .06, -1.1, 1.65, -1.03); wall(3.9, 2.0, .06, -1.1, 1.65, 1.03); wall(.06, 2.0, 2.1, -3.05, 1.65, 0); wall(.06, 2.0, 2.1, .85, 1.65, 0);
    T.add(this.at(this.box(3.9, .05, 2.1, 0xe8e6df, { op: .12, shadow: false }), -1.1, 2.65, 0));
    T.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.9, 2.2, 2.1)), new THREE.LineBasicMaterial({ color: GOLD }))); T.children[T.children.length - 1].position.set(-1.1, 1.65, 0);
    T.add(this.at(this.box(1.5, 1.3, 2.0, 0xc88b55, { rough: .4, metal: .2 }), 1.7, 1.2, 0)); T.add(this.at(this.box(.1, .65, 1.6, 0x9fc3d6, { rough: .1 }), 2.45, 1.55, 0)); T.add(this.at(this.box(.15, .35, 2.0, 0x15181a), 2.5, .45, 0));
    for (const x of [-2.4, -.5, 1.9]) for (const z of [-1.05, 1.05]) { const w = this.cyl(.38, .26, 0x15181a, { seg: 20 }); w.rotation.x = Math.PI / 2; w.position.set(x, .38, z); T.add(w); }
    const lb = this.badge('ROTA REVERSA', '#efc493', .13); lb.position.set(-1.1, 3.3, 0); T.add(lb);
    T.position.set(DEPOT_X, 0, ROAD_Z); T.rotation.y = Math.PI; this.truckU = 0; this.truck.visible = false;
    this.driver = this.figure(0x3b6ea5); this.driver.scale.setScalar(.8); this.driver.position.set(1.7, .6, .4); T.add(this.driver);
    this.helperF = this.figure(0x7a9c85); this.helperF.position.set(0, 0, ROAD_Z - 1.6); this.helperF.visible = false; this.scene.add(this.helperF);
    this.drvOut = this.figure(0x3b6ea5); this.drvOut.position.set(-1.0, 0, 2.8); this.drvOut.visible = false; this.scene.add(this.drvOut);
  }
  // pose do caminhão: pista de ida (rumo ao cliente, ré = false) ou pista de volta (rumo ao CD)
  setTruckU(u, back = this.truckBack) {
    this.truckU = u; this.truckBack = !!back; const T = this.truck;
    T.position.x = DEPOT_X + (CLIENT_X + 1.5 - DEPOT_X) * u; T.position.z = back ? 8.7 : 7.3; T.rotation.y = back ? 0 : Math.PI; T.visible = true;
  }
  driveTruck(u1, back, dur = 3, done) { const u0 = this.truckU; this.tween(dur, k => this.setTruckU(u0 + (u1 - u0) * ease(k), back), 'drive', () => { this.setTruckU(u1, back); done?.(); }); }
  // retorno em U na via: do lado do cliente para a pista de volta
  uturn(done) {
    const T = this.truck, cx = T.position.x; this.truckBack = true;
    this.tween(3.2, k => { const a = ease(k) * Math.PI; T.position.x = cx - 3.4 * Math.sin(a); T.position.z = 8 - .7 * Math.cos(a); T.rotation.y = Math.atan2(-.7 * Math.sin(a), -3.4 * Math.cos(a)); }, 'uturn', () => { this.setTruckU(this.truckU, true); done?.(); });
  }

  /* ───────── volumes ───────── */
  buildVolumes(scKey) {
    this.vols.forEach(v => v.parent?.remove(v)); this.vols = []; this.volLoc = 'room';
    SC[scKey].vols.forEach((v, i) => {
      const g = new THREE.Group(); const [w, h, d] = v.s;
      g.add(this.box(w, h, d, 0xb98f5b, { edge: true, rough: .95 })); g.add(this.box(w + .04, h + .04, d + .04, 0xdff3ff, { op: .2, shadow: false, rough: .1 }));
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(.36, d * .8), .22), new THREE.MeshBasicMaterial({ map: World.canvasTex(256, 160, (c, W, H) => { c.fillStyle = '#fffdf8'; c.fillRect(0, 0, W, H); c.strokeStyle = '#101513'; c.lineWidth = 6; c.strokeRect(4, 4, W - 8, H - 8); c.fillStyle = '#101513'; c.font = '700 30px "DM Sans"'; c.fillText('RMA-0457', 18, 50); c.font = '600 26px "DM Sans"'; c.fillText(`VOL ${i + 1}/${SC[scKey].vols.length}`, 18, 92); c.fillStyle = '#c88b55'; c.fillRect(18, 108, 120, 28); }), side: THREE.DoubleSide }));
      lab.position.set(0, h / 2 + .045, 0); lab.rotation.x = -Math.PI / 2; g.add(lab); g.userData.size = v.s; g.visible = false; this.scene.add(g); this.vols.push(g);
    });
  }
  slot(loc, i, n) {
    const s = this.vols[i].userData.size, P = new THREE.Vector3(), z = (k) => ZONES[k];
    if (loc === 'room') return P.set(-1.2 + 0 * i, s[1] / 2 + .02, 2.6 + i * .55 + 0).add(new THREE.Vector3(0, 0, 0));
    if (loc === 'truck') { const col = i % 3, row = Math.floor(i / 3); return this.truck.localToWorld(new THREE.Vector3(-1.1 - 0.0, .65 + s[1] / 2 + row * .42, -.62 + col * .62)); }
    const zz = z(loc) || z('recep'); return P.set(zz.p[0] - .2, s[1] / 2 + .05 + (loc === 'recicla' ? 0 : 0), zz.p[1] - .8 + i * .55);
  }
  moveVolumes(loc, dur = 1.6, done) {
    const prev = this.volLoc; this.volLoc = loc; const n = this.vols.length;
    this.vols.forEach((v, i) => {
      v.visible = true; if (v.parent !== this.scene) this.scene.attach(v);
      const p0 = v.position.clone(), q0 = v.quaternion.clone();
      const p1 = this.slot(loc, i, n), q1 = loc === 'truck' ? this.truck.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
      this.anim(dur, k => { const e = ease(k); v.position.lerpVectors(p0, p1, e); v.position.y += Math.sin(e * Math.PI) * .7; v.quaternion.slerpQuaternions(q0, q1, e); }, i * .25, () => { if (loc === 'truck') this.truck.attach(v); if (i === n - 1) done?.(); });
    });
  }
  hideVolumes() { this.vols.forEach(v => v.visible = false); }

  /* ───────── extras (animações) ───────── */
  #extras() { this.pinOn = false; }
  #extrasAnim(t) {
    if (this.pinMarker.visible) { this.pinMarker.position.y = 3.0 + Math.sin(t * 3) * .15; const k = (t % 1.6) / 1.6; this.ring.scale.setScalar(1 + k * 3); this.ring.material.opacity = .6 * (1 - k); }
    for (const k of Object.keys(this.zone)) { const act = k === this.zoneActive; (this.zfig[k] || []).forEach((f, i) => { f.position.y = act ? Math.abs(Math.sin(t * 5 + i)) * .05 : 0; }); }
    this.bins?.forEach((b, i) => { b.children[1].material.emissive?.setHex(0); });
    this.helperF.position.y = this.helperF.visible ? Math.abs(Math.sin(t * 6)) * .04 : 0;
  }
  setZoneActive(k) { this.zoneActive = k; }
  showPin(v) { this.pinMarker.visible = v; this.ring.visible = v; }
  occluders() { return [this.room, this.depot, this.truck, this.city].filter(o => o.visible); }
  isOccluded(pos) { const cam = this.camera.position, dir = pos.clone().sub(cam), dist = dir.length(); dir.normalize(); this.raycaster.set(cam, dir); this.raycaster.far = dist - .25; return this.raycaster.intersectObjects(this.occluders(), true).some(h => h.object.isMesh && h.object.visible && h.object.material && (h.object.material.opacity ?? 1) > .6 && !h.object.material.map?.isCanvasTexture); }
}
