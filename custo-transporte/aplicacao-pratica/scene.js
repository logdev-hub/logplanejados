// Cena 3D: fábrica/CD, rua e rota, caminhão, volumes e a sala do cliente (GLB) com o rack.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ORDER } from './model.js';

const GOLD = 0xc88b55, ROAD_Z = 8;
export const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
export const ZONES = {
  pedidos: { n: 'Pedidos e faturamento', p: [33, 4], col: 0x6f9fb3 }, estoque: { n: 'Estoque de produto acabado', p: [37.5, 4], col: 0xbb9a68 },
  picking: { n: 'Separação (picking)', p: [42, 4], col: 0xefc493 }, embal: { n: 'Embalagem e etiquetas', p: [46.5, 4], col: 0x7a9c85 }, doca: { n: 'Expedição / doca', p: [51, 4], col: 0xc88b55 },
};
export const CLIENT_X = 1.5, DEPOT_X = 51, STOP_X = 26;
export const zv = k => ({ pos: [ZONES[k].p[0] + 4, 7, ZONES[k].p[1] + 13], tgt: [ZONES[k].p[0], 1, ZONES[k].p[1]] });
export const RACK_C = [-1.8, 0.9, 0.1];
const PARTS = [['aparador_corpo', 'aparador_perna'], ['aparador_porta'], ['prateleira_alta'], ['quadro'], ['tv_']]; // ordem de instalação

export class World {
  constructor(canvas, stageEl) {
    this.canvas = canvas; this.stageEl = stageEl; this.tweens = []; this.clock = new THREE.Clock(); this.frame = 0; this.roomMeshes = []; this.isolate = true; this.focus = []; this.onFrame = null; this.t = 0; this.zoneActive = null; this.vols = []; this.volLoc = 'zone';
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(40, 1, .05, 240); this.camera.position.set(4.4, 3.1, 5);
    const c = this.controls = new OrbitControls(this.camera, canvas); c.enableDamping = true; c.dampingFactor = .08; c.minDistance = .8; c.maxDistance = 100; c.maxPolarAngle = Math.PI * .495; c.target.set(-.25, .95, -.1); c.autoRotateSpeed = .8;
    this.#lights(); this.room = new THREE.Group(); this.scene.add(this.room);
    this.#city(); this.#factory(); this.#truck();
    this.raycaster = new THREE.Raycaster(); this.raycaster.camera = this.camera; this.resize(); new ResizeObserver(() => this.resize()).observe(stageEl); r.setAnimationLoop(() => this.#tick());
  }
  #lights() {
    const s = this.scene; s.add(new THREE.HemisphereLight(0xe8efe6, 0x1b231e, 1.0));
    const d = this.sun = new THREE.DirectionalLight(0xfff1de, 2.3); d.position.set(4, 7, 5); s.add(d, d.target); d.castShadow = true; d.shadow.mapSize.set(2048, 2048);
    Object.assign(d.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 }); d.shadow.bias = -.0004; d.shadow.normalBias = .02;
    const f = new THREE.DirectionalLight(0xbcd0ff, .6); f.position.set(-5, 3, 4); s.add(f);
  }

  /* ───────── GLB da sala ───────── */
  load(url) {
    return new Promise((res, rej) => new GLTFLoader().load(url, gltf => {
      const root = gltf.scene; this.room.add(root); this.model = root;
      root.traverse(o => {
        if (!o.isMesh) return; o.material = o.material.clone(); o.material.emissive = new THREE.Color(GOLD); o.material.emissiveIntensity = 0; o.castShadow = o.receiveShadow = true;
        const nm = o.name || ''; const shell = /^(piso|parede|regua|rodape|tapete)/.test(nm);
        const inRack = ['aparador', 'tv_', 'prateleira_alta', 'quadro'].some(p => nm.startsWith(p));
        this.roomMeshes.push({ mesh: o, name: nm, shell, inRack, op: 1, em: 0, tOp: 1, tEm: 0, base: o.position.clone(), ex: new THREE.Vector3(), order: PARTS.findIndex(g => g.some(p => nm.startsWith(p))) + 1 });
      });
      this.rack = this.roomMeshes.filter(r => r.inRack);
      this.rack.forEach(r => r.ex.set(2.4, .15 * (r.order % 2 ? 1 : -1) + .4, 0));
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
  // rack no cliente: 0 = ausente; 1..5 = instalado até a etapa n (animado)
  setRackStep(n, animate = false) {
    const prev = this.rackStep ?? -1; this.rackStep = n;
    for (const r of this.rack) {
      const vis = r.order <= n && n > 0, was = r.mesh.visible && prev > 0 && r.order <= prev;
      r.mesh.visible = vis;
      if (vis && !was && animate) { const ex = r.ex, b = r.base; this.anim(1.1, k => r.mesh.position.copy(b).addScaledVector(ex, 1 - easeOut(k)), (r.order - 1) * .05); }
      else if (vis) r.mesh.position.copy(r.base);
    }
  }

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
    for (const rm of this.roomMeshes) { rm.op += (rm.tOp - rm.op) * .14; rm.em += (rm.tEm - rm.em) * .14; const m = rm.mesh.material, tr = rm.op < .995 || rm.name === 'tv_tela'; m.opacity = rm.op; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.depthWrite = rm.op > .5; m.emissiveIntensity = rm.em * pulse; }
    const tg = this.controls.target; this.sun.position.set(tg.x + 5, 9, tg.z + 6); this.sun.target.position.copy(tg);
    this.#anim(time); this.controls.update(); this.renderer.render(this.scene, this.camera); this.onFrame?.(this.frame);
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

  /* ───────── cidade, rua e rota ───────── */
  #city() {
    const g = this.city = new THREE.Group(); this.scene.add(g);
    const far = new THREE.Mesh(new THREE.CircleGeometry(170, 64), new THREE.MeshStandardMaterial({ color: 0x131914, roughness: 1 })); far.rotation.x = -Math.PI / 2; far.position.set(28, -.13, 4); far.receiveShadow = true; g.add(far);
    g.add(this.at(this.box(130, .1, 30, 0x2a2f2b, { rough: 1, shadow: false }), 28, -.11, ROAD_Z + 3));
    g.add(this.at(this.box(130, .06, 3.8, 0x1c201e, { rough: 1, shadow: false }), 28, -.06, ROAD_Z));
    for (let x = -4; x < 66; x += 2.2) g.add(this.at(this.box(1.1, .02, .14, 0xe0b341, { shadow: false }), x, -.02, ROAD_Z));
    g.add(this.at(this.box(8, .02, 4.2, 0x242b26, { shadow: false }), 0, -.04, 3.3));
    const pal = [0x3c4640, 0x4a5650, 0x33403a, 0x56635b]; let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let x = -4; x < 32; x += 4.2) { const h = 3 + rnd() * 6; g.add(this.at(this.box(3.6, h, 3.6, pal[Math.floor(rnd() * 4)], { rough: .9 }), x, h / 2, ROAD_Z + 6.5)); }
    for (let x = 6; x < 50; x += 3.6) { if (Math.abs(x - STOP_X) < 3 || (x > 28 && x < 59)) continue; const t = new THREE.Group(); t.add(this.at(this.cyl(.1, 1, 0x5a4632), 0, .5, 0), this.at(new THREE.Mesh(new THREE.ConeGeometry(.6, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0x3d6b4f, roughness: 1 })), 0, 1.7, 0)); t.position.set(x, 0, ROAD_Z - 2.6); g.add(t); }
    // casa da parada 1 (outra entrega da rota)
    const h1 = new THREE.Group(); h1.add(this.at(this.box(3.4, 2.4, 3, 0x56635b, { rough: .9 }), 0, 1.2, 0), this.at(this.box(3.8, .3, 3.4, 0x6b4f35), 0, 2.55, 0)); h1.position.set(STOP_X, 0, 4.2); g.add(h1);
    const lb = this.badge('Parada 1', '#bb9a68', .26, 'outra entrega da rota'); lb.position.set(STOP_X, 4.2, 4.2); g.add(lb);
    for (let x = DEPOT_X; x > CLIENT_X; x -= 1.2) g.add(this.at(this.box(.7, .03, .16, GOLD, { em: 0x6a4020, shadow: false }), x, .02, ROAD_Z + .8));
    const a = this.badge('Cliente final', '#efc493', .34, 'sala de estar'); a.position.set(CLIENT_X, 4.6, 4); g.add(a);
    const b = this.badge('Fábrica / CD', '#7a9c85', .34, 'expedição'); b.position.set(DEPOT_X, 6.2, ROAD_Z - 2); g.add(b);
    const pin = this.pinMarker = new THREE.Group(); const ball = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 16), new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0x6a4020 })); const cone = new THREE.Mesh(new THREE.ConeGeometry(.16, .4, 16), new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0x6a4020 })); cone.rotation.x = Math.PI; cone.position.y = -.28; pin.add(ball, cone); pin.position.set(-1.8, 3.0, 0); this.scene.add(pin); pin.visible = false;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.4, .5, 40), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .6, side: THREE.DoubleSide })); this.ring.rotation.x = -Math.PI / 2; this.ring.position.set(-1.8, .05, 0); this.scene.add(this.ring); this.ring.visible = false;
  }

  /* ───────── fábrica / CD ───────── */
  #factory() {
    const D = this.depot = new THREE.Group(); this.scene.add(D); this.zone = {}; this.zfig = {};
    D.add(this.at(this.box(30, .1, 15, 0x30372f, { rough: 1, shadow: false }), 42, -.07, 0.5));
    for (const [x, z, w, d] of [[27.4, .5, .2, 15], [56.6, .5, .2, 15], [42, -7, 30, .2]]) D.add(this.at(this.box(w, 2.4, d, 0x46514a, { op: .4, shadow: false }), x, 1.2, z));
    for (const [k, z] of Object.entries(ZONES)) { const [x, zz] = z.p, g = new THREE.Group(); g.position.set(x, 0, zz); D.add(g); this.zone[k] = g; this.zfig[k] = []; g.add(this.box(3.8, .03, 3.8, 0x3a4239, { rough: 1, shadow: false })); g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.8, .03, 3.8)), new THREE.LineBasicMaterial({ color: z.col }))); const nm = this.badge(z.n, '#' + z.col.toString(16).padStart(6, '0'), .22); nm.position.set(0, 3.1, 1.6); g.add(nm); }
    const Z = this.zone, at = this.at.bind(this);
    { const g = Z.pedidos; for (const x of [-1, 0.2, 1.4]) { g.add(at(this.box(1.0, .75, .6, 0x8a6a4a, { rough: .6 }), x, .38, -.7)); g.add(at(this.box(.55, .36, .05, 0x15181a), x, 1.1, -.85)); g.add(at(this.box(.5, .3, .01, 0x7ad6a0, { em: 0x1c5a3a }), x, 1.1, -.82)); } g.add(at(this.box(3.2, 1.2, .08, 0x2a332d), 0, 1.7, -1.8)); const l = this.badge(`${ORDER.id}`, '#6f9fb3', .2, 'ERP · aprovado'); l.position.set(0, 1.75, -1.7); g.add(l); }
    { const g = Z.estoque; for (const x of [-1.4, 0, 1.4]) { for (const y of [0, 1.1, 2.2]) g.add(at(this.box(1.3, .08, 1.1, 0x4a504c), x, .3 + y, -.6)); for (const sx of [-.65, .65]) g.add(at(this.box(.07, 3.0, .07, 0xc88b55), x + sx, 1.5, -1.1)), g.add(at(this.box(.07, 3.0, .07, 0xc88b55), x + sx, 1.5, -.1)); for (let i = 0; i < 6; i++) g.add(at(this.box(.6, .5, .5, [0xc8a574, 0xb98f5b][i % 2], { edge: true }), x + (i % 2 ? .3 : -.3), .6 + Math.floor(i / 2) * 1.1, -.6)); } this.pallet = at(this.box(1.1, .12, .8, 0x8a6a4a), 1.2, .06, 1.2); g.add(this.pallet); }
    { const g = Z.picking; g.add(at(this.box(2.4, .8, 1.1, 0xd9d6cf, { rough: .5 }), 0, .4, -.5)); this.cart = new THREE.Group(); this.cart.add(at(this.box(.9, .08, .6, 0x3b6ea5), 0, .5, 0), at(this.box(.06, 1.0, .06, 0x3b6ea5), -.4, 1, -.25), at(this.box(.06, 1.0, .06, 0x3b6ea5), -.4, 1, .25)); this.cart.position.set(-1.1, 0, 1.0); g.add(this.cart); const sc = this.badge('Coletor RF', '#efc493', .16); sc.position.set(1.0, 1.7, 0.4); g.add(sc); }
    { const g = Z.embal; g.add(at(this.box(2.6, .85, 1.2, 0x8a6a4a, { rough: .6 }), 0, .43, -.6)); const ring = new THREE.Mesh(new THREE.TorusGeometry(.8, .03, 8, 40), new THREE.MeshStandardMaterial({ color: 0xdff3ff, transparent: true, opacity: .5 })); ring.rotation.x = Math.PI / 2; ring.position.set(1.0, .3, 1.2); g.add(ring); this.wrapRing = ring; g.add(at(this.box(.5, .4, .4, 0x2a2f2c), -1.1, 1.05, -.6)); g.add(at(this.box(.3, .3, .01, 0xfffdf8), -1.1, 1.05, -.4)); }
    { const g = Z.doca; g.add(at(this.box(3.4, 2.6, .12, 0x2a332d, { op: .8 }), 0, 1.3, -1.8)); for (const x of [-.9, .9]) g.add(at(this.box(1.2, 2.2, .16, 0x15181a, { op: .9 }), x, 1.1, -1.76)); g.add(at(this.box(.5, .16, 1.0, 0x3b6ea5), 1.4, .1, .6)); g.add(at(this.box(3.0, .02, .16, 0xe0b341, { shadow: false }), 0, .03, 1.7)); }
    const crews = { pedidos: [0x6f9fb3, 1], estoque: [0xbb9a68, 1], picking: [0xefc493, 1], embal: [0x7a9c85, 2], doca: [0xc88b55, 2] };
    for (const [k, [col, n]] of Object.entries(crews)) for (let i = 0; i < n; i++) { const f = this.figure(col); f.position.set(-1 + i * 1.8, 0, 1.3); f.rotation.y = Math.PI; this.zone[k].add(f); this.zfig[k].push(f); }
    // clone do rack (embalagem)
    this.packG = new THREE.Group(); this.packG.visible = false; this.scene.add(this.packG);
  }
  buildPackClone() {
    if (this.packClone) return; const src = this.model.getObjectByName('painel_tv'); const clone = src.clone(true); this.packG.add(clone);
    clone.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); if (/^tv_/.test(o.name)) o.visible = false; } });
    this.packG.updateMatrixWorld(true); const box = new THREE.Box3(); clone.traverse(o => { if (o.isMesh && o.visible) box.expandByObject(o); }); const c = box.getCenter(new THREE.Vector3());
    clone.position.add(new THREE.Vector3(ZONES.embal.p[0] - c.x - .2, -box.min.y + .05, ZONES.embal.p[1] - c.z - 0)); this.packClone = clone;
    const sz = box.getSize(new THREE.Vector3()); this.packSize = sz; const P = new THREE.Group(); P.position.set(ZONES.embal.p[0] - .2, .05, ZONES.embal.p[1]); this.packG.add(P); this.packPx = P;
    const { x: sx, y: sy, z: sz_ } = sz, hx = sx / 2 + .03, hz = sz_ / 2 + .03, KR = 0xb98f5b, parts = { 1: [], 2: [], 3: [], 4: [], 5: [] }, add = (st, o) => { o.visible = false; P.add(o); parts[st].push(o); return o; };
    for (const a of [-1, 1]) for (const b of [0, 1]) for (const cc of [-1, 1]) add(1, this.at(this.box(.12, .12, .12, 0xf4f1ea, { edge: true }), a * hx, b * sy, cc * hz));
    for (const b of [0, 1]) for (const a of [-1, 1]) add(2, this.at(this.box(.05, .05, sz_ + .06, KR), a * hx, b * sy, 0)), add(2, this.at(this.box(sx + .06, .05, .05, KR), 0, b * sy, a * hz));
    for (const a of [-1, 1]) for (const cc of [-1, 1]) add(2, this.at(this.box(.05, sy, .05, KR), a * hx, sy / 2, cc * hz));
    add(3, this.at(this.box(sx + .06, sy + .06, sz_ + .06, 0x9fc3d6, { op: .5, shadow: false }), 0, sy / 2, 0));
    add(4, this.at(this.box(sx + .12, sy + .12, sz_ + .12, 0xdff3ff, { op: .22, shadow: false, rough: .1 }), 0, sy / 2, 0));
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(.5, .32), new THREE.MeshBasicMaterial({ map: World.canvasTex(256, 160, (c2, W, H) => { c2.fillStyle = '#fffdf8'; c2.fillRect(0, 0, W, H); c2.strokeStyle = '#101513'; c2.lineWidth = 6; c2.strokeRect(4, 4, W - 8, H - 8); c2.fillStyle = '#101513'; c2.font = '700 28px "DM Sans"'; c2.fillText(ORDER.id, 14, 44); c2.font = '600 24px "DM Sans"'; c2.fillText('VOL 1/6 · RACK', 14, 84); c2.fillText('FRÁGIL · ESTE LADO', 14, 118); c2.fillStyle = '#c88b55'; c2.fillRect(14, 126, 100, 22); }), side: THREE.DoubleSide }));
    lab.rotation.y = Math.PI / 2; lab.position.set(hx + .09, sy * .5, .3); add(5, lab);
    this.packParts = parts; this.packStep = 0;
  }
  setPackStep(n, animate = true) {
    if (!this.packClone) return; this.packStep = n; this.packClone.visible = n < 6;
    for (const [k, arr] of Object.entries(this.packParts)) for (const o of arr) { const vis = +k <= n && n < 6; if (vis && !o.visible) { o.visible = true; if (animate) { const s0 = o.scale.clone(); o.scale.multiplyScalar(.01); this.anim(.5, kk => o.scale.copy(s0).multiplyScalar(Math.max(.01, easeOut(kk))), Math.random() * .3); } } else if (!vis) o.visible = false; }
  }
  packPos(f) { const s = this.packSize || new THREE.Vector3(.5, 2.3, 2); return this.packPx.localToWorld(new THREE.Vector3(f[0] * s.x, s.y / 2 + f[1] * s.y, f[2] * s.z)); }

  /* ───────── caminhão ───────── */
  #truck() {
    const T = this.truck = new THREE.Group(); this.scene.add(T);
    T.add(this.at(this.box(3.9, .2, 2.1, 0x2a2f2c, { rough: .5 }), -1.1, .55, 0));
    const wall = (w, h, d, x, y, z) => T.add(this.at(this.box(w, h, d, 0xe8e6df, { op: .55, shadow: false, rough: .4 }), x, y, z));
    wall(3.9, 2.0, .06, -1.1, 1.65, -1.03); wall(3.9, 2.0, .06, -1.1, 1.65, 1.03); wall(.06, 2.0, 2.1, -3.05, 1.65, 0); wall(.06, 2.0, 2.1, .85, 1.65, 0);
    T.add(this.at(this.box(3.9, .05, 2.1, 0xe8e6df, { op: .12, shadow: false }), -1.1, 2.65, 0));
    const fr = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.9, 2.2, 2.1)), new THREE.LineBasicMaterial({ color: GOLD })); fr.position.set(-1.1, 1.65, 0); T.add(fr);
    T.add(this.at(this.box(1.5, 1.3, 2.0, 0xc88b55, { rough: .4, metal: .2 }), 1.7, 1.2, 0)); T.add(this.at(this.box(.1, .65, 1.6, 0x9fc3d6, { rough: .1 }), 2.45, 1.55, 0)); T.add(this.at(this.box(.15, .35, 2.0, 0x15181a), 2.5, .45, 0));
    for (const x of [-2.4, -.5, 1.9]) for (const z of [-1.05, 1.05]) { const w = this.cyl(.38, .26, 0x15181a, { seg: 20 }); w.rotation.x = Math.PI / 2; w.position.set(x, .38, z); T.add(w); }
    const lb = this.badge('ENTREGA LOGPLANEJADOS', '#efc493', .12); lb.position.set(-1.1, 3.3, 0); T.add(lb);
    // cargas de outros clientes (parada 1): ficam perto da porta traseira, pois saem primeiro
    this.others = new THREE.Group(); [[-2.45, -.5], [-2.45, .35], [-2.45, 1.0]].forEach(([x, z], i) => this.others.add(this.at(this.box(.55, .6 + (i % 2) * .25, .6, 0x8a929a, { edge: true }), x, .65 + .3 + (i % 2) * .12, z))); this.others.visible = false; T.add(this.others);
    this.straps = new THREE.Group(); [-.6, .25].forEach(x => { this.straps.add(this.at(this.box(.07, .02, 2.0, 0xe0b341, { rough: .4 }), x, 1.5, 0)); for (const z of [-1, 1]) this.straps.add(this.at(this.box(.07, 1.0, .02, 0xe0b341, { rough: .4 }), x, 1.0, z * .98)); }); this.straps.visible = false; T.add(this.straps);
    T.position.set(DEPOT_X, 0, 7.3); T.rotation.y = Math.PI; this.truckU = 0; this.truckBack = false; T.visible = false;
    this.helperF = this.figure(0x7a9c85); this.helperF.visible = false; this.scene.add(this.helperF); this.drvOut = this.figure(0x3b6ea5); this.drvOut.visible = false; this.scene.add(this.drvOut);
  }
  setTruckU(u, back = this.truckBack) { this.truckU = u; this.truckBack = !!back; const T = this.truck; T.position.x = DEPOT_X + (CLIENT_X + 1.5 - DEPOT_X) * u; T.position.z = back ? 8.7 : 7.3; T.rotation.y = back ? 0 : Math.PI; T.visible = true; }
  driveTruck(u1, back, dur = 3, done) { const u0 = this.truckU; this.tween(dur, k => this.setTruckU(u0 + (u1 - u0) * ease(k), back), 'drive', () => { this.setTruckU(u1, back); done?.(); }); }
  uturn(done) { const T = this.truck, cx = T.position.x; this.truckBack = true; this.tween(3.2, k => { const a = ease(k) * Math.PI; T.position.x = cx - 3.4 * Math.sin(a); T.position.z = 8 - .7 * Math.cos(a); T.rotation.y = Math.atan2(-.7 * Math.sin(a), -3.4 * Math.cos(a)); }, 'uturn', () => { this.setTruckU(this.truckU, true); done?.(); }); }

  /* ───────── volumes ───────── */
  buildVolumes() {
    this.vols.forEach(v => v.parent?.remove(v)); this.vols = [];
    ORDER.vols.forEach((v, i) => {
      const g = new THREE.Group(), [w, h, d] = v.s; g.add(this.box(w, h, d, 0xb98f5b, { edge: true, rough: .95 })); g.add(this.box(w + .04, h + .04, d + .04, 0xdff3ff, { op: .2, shadow: false, rough: .1 }));
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(.36, d * .8), .22), new THREE.MeshBasicMaterial({ map: World.canvasTex(256, 160, (c, W, H) => { c.fillStyle = '#fffdf8'; c.fillRect(0, 0, W, H); c.strokeStyle = '#101513'; c.lineWidth = 6; c.strokeRect(4, 4, W - 8, H - 8); c.fillStyle = '#101513'; c.font = '700 30px "DM Sans"'; c.fillText('51207', 18, 50); c.font = '600 26px "DM Sans"'; c.fillText(`VOL ${i + 1}/${ORDER.vols.length}`, 18, 92); c.fillStyle = '#c88b55'; c.fillRect(18, 108, 120, 28); }), side: THREE.DoubleSide }));
      lab.position.set(0, h / 2 + .045, 0); lab.rotation.x = -Math.PI / 2; g.add(lab); g.userData.size = v.s; g.visible = false; this.scene.add(g); this.vols.push(g);
    });
  }
  slot(loc, i) {
    const s = this.vols[i].userData.size, P = new THREE.Vector3();
    if (ZONES[loc]) { const z = ZONES[loc].p; return P.set(z[0] - .1, s[1] / 2 + .08, z[1] - 1.2 + i * .55); }
    if (loc === 'truck') { const col = i % 3, row = Math.floor(i / 3); return this.truck.localToWorld(new THREE.Vector3(-.05, .65 + s[1] / 2 + row * .62, -.65 + col * .65)); }
    if (loc === 'curb') return P.set(CLIENT_X - 1.4 + Math.floor(i / 3) * 1.1, s[1] / 2 + .02, 4.6 + (i % 3) * .5);
    if (loc === 'in') return P.set(-.55 + Math.floor(i / 3) * .0, s[1] / 2 + .02, -1.0 + i * .5);
    return P;
  }
  moveVolumes(loc, dur = 1.6, done, only) {
    this.volLoc = loc; const n = this.vols.length;
    this.vols.forEach((v, i) => {
      if (only && !only.includes(i)) return; v.visible = true; if (v.parent !== this.scene) this.scene.attach(v);
      const p0 = v.position.clone(), q0 = v.quaternion.clone(), p1 = this.slot(loc, i), q1 = loc === 'truck' ? this.truck.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
      this.anim(dur, k => { const e = ease(k); v.position.lerpVectors(p0, p1, e); v.position.y += Math.sin(e * Math.PI) * .7; v.quaternion.slerpQuaternions(q0, q1, e); }, i * .22, () => { if (loc === 'truck') this.truck.attach(v); if (i === n - 1) done?.(); });
    });
  }
  hideVolumes() { this.vols.forEach(v => v.visible = false); }

  #anim(t) {
    if (this.pinMarker.visible) { this.pinMarker.position.y = 3.0 + Math.sin(t * 3) * .15; const k = (t % 1.6) / 1.6; this.ring.scale.setScalar(1 + k * 3); this.ring.material.opacity = .6 * (1 - k); }
    for (const k of Object.keys(this.zone)) { const act = k === this.zoneActive; (this.zfig[k] || []).forEach((f, i) => { f.position.y = act ? Math.abs(Math.sin(t * 5 + i)) * .05 : 0; }); }
    if (this.wrapRing) { const on = this.zoneActive === 'embal'; this.wrapRing.visible = on; this.wrapRing.position.y = .3 + (Math.sin(t * 1.4) * .5 + .5) * .7; }
    this.helperF.position.y = this.helperF.visible ? Math.abs(Math.sin(t * 6)) * .04 : 0;
  }
  setZoneActive(k) { this.zoneActive = k; }
  showPin(v) { this.pinMarker.visible = v; this.ring.visible = v; }
  occluders() { return [this.room, this.depot, this.truck, this.city].filter(o => o.visible); }
  isOccluded(pos) { const cam = this.camera.position, dir = pos.clone().sub(cam), dist = dir.length(); dir.normalize(); this.raycaster.set(cam, dir); this.raycaster.far = dist - .25; return this.raycaster.intersectObjects(this.occluders(), true).some(h => h.object.isMesh && h.object.visible && h.object.material && (h.object.material.opacity ?? 1) > .6 && !h.object.material.map?.isCanvasTexture); }
}
