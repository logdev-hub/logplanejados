// Cena 3D: maquete, bancada de materiais, estação de embalagem e baú de carga.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ZONES, lvl, LVL_COLOR } from './data.js';

const GOLD = 0xc88b55;
export const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);

export class World {
  constructor(canvas, stageEl) {
    this.canvas = canvas; this.stageEl = stageEl;
    this.tweens = []; this.clock = new THREE.Clock(); this.frame = 0;
    this.roomMeshes = []; this.isolate = true; this.focus = []; this.pulse = true;
    this.onFrame = null; this.type = 'A'; this.packStep = 0; this.loadStep = 0;
    this.pinTargets = [];

    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, .05, 100);
    this.camera.position.set(3.9, 2.9, 4.7);
    const c = this.controls = new OrbitControls(this.camera, canvas);
    c.enableDamping = true; c.dampingFactor = .08; c.minDistance = .8; c.maxDistance = 16;
    c.maxPolarAngle = Math.PI * .495; c.target.set(-.25, .95, -.15); c.autoRotateSpeed = .8;
    c.addEventListener('start', () => { this.userMoved = true; });

    this.#lights(); this.#ground();
    this.room = new THREE.Group(); this.scene.add(this.room);
    this.#buildBench(); this.#buildStation(); this.#buildTruck();
    this.resize(); new ResizeObserver(() => this.resize()).observe(stageEl);
    this.raycaster = new THREE.Raycaster(); this.raycaster.camera = this.camera;
    r.setAnimationLoop(() => this.#tick());
  }

  #lights() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight(0xe8efe6, 0x1b231e, 1.0));
    const d = this.sun = new THREE.DirectionalLight(0xfff1de, 2.3);
    d.position.set(4, 7, 5); d.target.position.set(2.5, 0, 0); s.add(d, d.target);
    d.castShadow = true; d.shadow.mapSize.set(2048, 2048);
    Object.assign(d.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 22 });
    d.shadow.bias = -.0004; d.shadow.normalBias = .02;
    const f = new THREE.DirectionalLight(0xbcd0ff, .6); f.position.set(-5, 3, 4); s.add(f);
  }
  #ground() {
    const g = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshStandardMaterial({ color: 0x131914, roughness: 1 }));
    g.rotation.x = -Math.PI / 2; g.position.y = -.06; g.receiveShadow = true; this.scene.add(g);
    const grid = new THREE.GridHelper(32, 32, 0x2f3d34, 0x202b25); grid.position.y = -.055; this.scene.add(grid);
  }

  /* ───────── carregamento do GLB ───────── */
  load(url) {
    return new Promise((res, rej) => new GLTFLoader().load(url, gltf => {
      const root = gltf.scene; this.room.add(root); this.model = root;
      root.traverse(o => {
        if (!o.isMesh) return;
        o.material = o.material.clone();
        o.material.emissive = new THREE.Color(GOLD); o.material.emissiveIntensity = 0;
        o.castShadow = o.receiveShadow = true;
        const tags = []; for (let p = o; p; p = p.parent) tags.push(p.name || '');
        const shell = /^(piso|parede|regua)/.test(o.name);
        this.roomMeshes.push({ mesh: o, tags, shell, op: 1, em: 0 });
      });
      res(root);
    }, undefined, rej));
  }
  nodeByName(n) { return this.model.getObjectByName(n); }

  /* ───────── foco / isolamento ───────── */
  setFocus(prefixes) {
    this.focus = prefixes || [];
    const none = this.focus.includes('__none__');
    for (const rm of this.roomMeshes) {
      const hit = !none && this.focus.some(p => rm.tags.some(t => t.startsWith(p)));
      if (!this.focus.length) { rm.tOp = 1; rm.tEm = 0; }
      else if (none) { rm.tOp = rm.shell ? .55 : (this.isolate ? .14 : 1); rm.tEm = 0; }
      else if (hit) { rm.tOp = 1; rm.tEm = .38; }
      else { rm.tOp = this.isolate ? (rm.shell ? .45 : .13) : 1; rm.tEm = 0; }
    }
  }
  setIsolate(v) { this.isolate = v; this.setFocus(this.focus); }

  /* ───────── câmera ───────── */
  flyTo(pos, tgt, dur = 1.2) {
    const p0 = this.camera.position.clone(), t0 = this.controls.target.clone();
    const p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...tgt);
    this.#tween(dur, k => { const e = ease(k); this.camera.position.lerpVectors(p0, p1, e); this.controls.target.lerpVectors(t0, t1, e); }, 'cam');
  }
  #tween(dur, fn, key, done) {
    if (key) this.tweens = this.tweens.filter(t => t.key !== key);
    this.tweens.push({ t: 0, dur, fn, key, done, delay: 0 });
  }
  anim(dur, fn, delay = 0, done) { this.tweens.push({ t: -delay, dur, fn, done }); }

  resize() {
    const w = this.stageEl.clientWidth, h = this.stageEl.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 55 : 40; this.camera.updateProjectionMatrix();
  }

  #tick() {
    const dt = Math.min(this.clock.getDelta(), .05), time = this.clock.elapsedTime; this.frame++;
    for (const t of this.tweens) {
      t.t += dt; if (t.t < 0) continue;
      const k = Math.min(1, t.t / t.dur); t.fn(k); if (k >= 1) { t.finished = true; t.done?.(); }
    }
    this.tweens = this.tweens.filter(t => !t.finished);
    const pulse = this.pulse ? .75 + .25 * Math.sin(time * 3.2) : 1;
    for (const rm of this.roomMeshes) {
      if (rm.tOp === undefined) continue;
      rm.op += (rm.tOp - rm.op) * .14; rm.em += (rm.tEm - rm.em) * .14;
      const m = rm.mesh.material; const tr = rm.op < .995; m.opacity = rm.op; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.depthWrite = rm.op > .5;
      m.emissiveIntensity = rm.em * pulse;
    }
    this.#animateExtras(time);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.onFrame?.(this.frame);
  }

  /* ───────── helpers de geometria ───────── */
  #box(w, h, d, color, o = {}) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .85, metalness: o.metal ?? 0, transparent: o.op !== undefined, opacity: o.op ?? 1, depthWrite: o.dw ?? (o.op === undefined || o.op > .6), emissive: o.em ?? 0x000000 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.castShadow = o.shadow ?? true; m.receiveShadow = true; m.userData.own = true;
    if (o.edge) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: .35 })); m.add(e); }
    return m;
  }
  static canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  badge(text, color = '#7a9c85', scale = .5) {
    const tex = World.canvasTex(512, 160, (g, w, h) => {
      g.fillStyle = '#101513'; g.strokeStyle = color; g.lineWidth = 8;
      g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 28); g.fill(); g.stroke();
      g.fillStyle = '#f2eee7'; g.font = '700 58px "DM Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3);
    });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    s.scale.set(scale * 3.2, scale, 1); s.renderOrder = 20; return s;
  }
  labelTexture(vol) {
    return World.canvasTex(512, 360, (g, w, h) => {
      g.fillStyle = '#fffdf8'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#101513'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = '#101513'; g.fillRect(10, 10, w - 20, 76);
      g.fillStyle = '#efc493'; g.font = '700 40px "DM Sans",sans-serif'; g.textBaseline = 'middle'; g.fillText('LOGPLANEJADOS', 28, 50);
      g.fillStyle = '#101513'; g.font = '700 46px "DM Sans",sans-serif'; g.fillText('PEDIDO 0457 · ITEM 03', 28, 130);
      g.font = '800 92px "DM Sans",sans-serif'; g.fillText('VOL ' + vol, 28, 215);
      g.font = '700 30px "DM Sans",sans-serif';
      g.fillText('▲ ESTE LADO P/ CIMA', 28, 285); g.fillText('FRÁGIL · NÃO EMPILHAR', 28, 325);
      g.fillStyle = '#c88b55'; g.fillRect(w - 128, 106, 100, 100);
      g.fillStyle = '#101513'; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i * 7 + j * 3 + i * j) % 3 !== 0) g.fillRect(w - 120 + i * 18, 114 + j * 18, 14, 14);
    });
  }

  /* ───────── bancada de materiais (M1–M8) ───────── */
  #buildBench() {
    const g = this.bench = new THREE.Group(); g.position.set(.45, 0, 1.4); g.visible = false; this.scene.add(g);
    g.add(this.#at(this.#box(3.2, .06, .75, 0x8a6a4a, { rough: .6 }), 0, .5, 0));
    for (const x of [-1.5, 1.5]) for (const z of [-.3, .3]) g.add(this.#at(this.#box(.06, .47, .06, 0x2a332d), x, .235, z));
    this.benchItems = [];
    const y = .53, put = (i, obj) => { obj.position.set(-1.33 + i * .38, y, 0); obj.userData.base = 1; g.add(obj); this.benchItems[i] = obj; return obj; };
    const kraft = 0xb98f5b, grp = () => new THREE.Group();
    // M1 cantoneira L
    { const o = grp(); o.add(this.#at(this.#box(.04, .3, .008, kraft), 0, .15, 0), this.#at(this.#box(.008, .3, .04, kraft), -.016, .15, .016)); o.rotation.y = .5; put(0, o); }
    // M2 canto EPS (copo de 3 placas)
    { const o = grp(); o.add(this.#at(this.#box(.12, .02, .12, 0xf4f1ea), 0, .01, 0), this.#at(this.#box(.12, .12, .02, 0xf4f1ea), 0, .06, -.05), this.#at(this.#box(.02, .12, .12, 0xf4f1ea), -.05, .06, 0)); put(1, o); }
    // M3 manta (rolo azulado)
    { const o = grp(); const c = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .3, 24), new THREE.MeshStandardMaterial({ color: 0x9fc3d6, roughness: .9 })); c.rotation.z = Math.PI / 2; c.position.y = .06; c.castShadow = true; o.add(c); put(2, o); }
    // M4 papelão (pilha)
    { const o = grp(); for (let i = 0; i < 4; i++) o.add(this.#at(this.#box(.3, .012, .22, kraft - i * 0x030303), 0, .007 + i * .014, 0)); o.rotation.y = .15; put(3, o); }
    // M5 stretch
    { const o = grp(); const c = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .3, 28), new THREE.MeshStandardMaterial({ color: 0xdff3ff, transparent: true, opacity: .6, roughness: .1 })); c.position.y = .15; const core = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .32, 16), new THREE.MeshStandardMaterial({ color: kraft })); core.position.y = .15; o.add(c, core); put(4, o); }
    // M6 fitas
    { const o = grp(); const m1 = new THREE.Mesh(new THREE.TorusGeometry(.06, .025, 14, 28), new THREE.MeshStandardMaterial({ color: 0x3b6ea5, roughness: .5 })); m1.rotation.x = Math.PI / 2; m1.position.y = .03; const m2 = m1.clone(); m2.material = new THREE.MeshStandardMaterial({ color: 0xe0b341, roughness: .5 }); m2.position.y = .085; o.add(m1, m2); put(5, o); }
    // M7 calços
    { const o = grp(); o.add(this.#at(this.#box(.14, .07, .08, 0xf4f1ea, { edge: true }), -.04, .035, .05), this.#at(this.#box(.14, .07, .08, 0xf4f1ea, { edge: true }), .02, .035, -.06)); put(6, o); }
    // M8 etiquetas
    { const o = grp(); const p = new THREE.Mesh(new THREE.PlaneGeometry(.28, .2), new THREE.MeshStandardMaterial({ map: this.labelTexture('1/3'), roughness: .6, side: THREE.DoubleSide })); p.position.y = .12; p.rotation.x = -.12; p.castShadow = true; o.add(p, this.#at(this.#box(.04, .12, .03, 0x2a332d), 0, .06, -.03)); put(7, o); }
  }
  #at(o, x, y, z) { o.position.set(x, y, z); return o; }
  highlightBench(i) {
    this.benchItems.forEach((o, k) => { const tgt = i === null ? 1 : (k === i ? 1.45 : .85); this.#tween(.4, t => { const s = o.scale.x + (tgt - o.scale.x) * ease(t); o.scale.setScalar(s); }, 'b' + k); });
  }
  benchPos(i) { const v = new THREE.Vector3(0, .2, 0); return this.benchItems[i].localToWorld(v); }

  /* ───────── estação de embalagem ───────── */
  #buildStation() {
    const s = this.station = new THREE.Group(); s.position.set(.9, 0, 1.2); s.visible = false; this.scene.add(s);
    const mat = this.#box(1.9, .02, 1.7, 0x26332b, { rough: .9 }); mat.position.y = .01; s.add(mat);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.9, .02, 1.7)), new THREE.LineBasicMaterial({ color: GOLD })); e.position.y = .01; s.add(e);
    this.lift = new THREE.Group(); s.add(this.lift);
    this.BASE = .02;
    this.zv = { A: {}, B: {} };
    for (const t of ['A', 'B']) for (const z of ZONES[t]) this.zv[t][z.id] = [z.g, z.p];
  }

  buildPiece(type) {
    this.type = type;
    const L = this.lift;
    for (const c of [...L.children]) L.remove(c);
    this.station.children.filter(c => c.userData.calco).forEach(c => this.station.remove(c));
    const src = this.nodeByName(type === 'A' ? 'armario_2_portas' : 'armario_6_portas_porta_1');
    const holder = new THREE.Group(); L.add(holder);
    const clone = src.clone(true); holder.add(clone);
    clone.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(GOLD); } });
    L.position.set(0, this.BASE, 0); L.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone), c = box.getCenter(new THREE.Vector3());
    clone.position.add(new THREE.Vector3(this.station.position.x - c.x, this.BASE - box.min.y, this.station.position.z - c.z));
    this.pieceMeshes = []; clone.traverse(o => o.isMesh && this.pieceMeshes.push(o));
    const sz = box.getSize(new THREE.Vector3()); this.size = sz;
    // pacote de proteção
    const pack = this.pack = new THREE.Group(); L.add(pack);
    this.parts = {}; this.packStep = 0; this.liftAmt = 0; this.suspAmt = 0; this.shown = new Set();
    this.#buildPack(type, sz);
    this.#buildHeat(type, sz);
    this.setPackStep(0, false);
    this.setHeat(false);
  }

  // posição local (no pacote) a partir de fração do volume
  packLocal(f) {
    const [fx, fy, fz] = f, s = this.size, out = v => (Math.abs(v) >= .5 ? Math.sign(v) * .07 : 0);
    return new THREE.Vector3(fx * s.x + out(fx), s.y / 2 + fy * s.y + out(fy), fz * s.z + out(fz));
  }
  packWorld(f) { return this.pack.localToWorld(this.packLocal(f)); }

  #buildPack(type, sz) {
    const P = this.pack, { x: sx, y: sy, z: sz_ } = sz, hx = sx / 2, hz = sz_ / 2, thin = sx < .1;
    const add = (step, obj, o = {}) => { obj.userData.step = step; obj.userData.only = o.only; obj.visible = false; (o.parent || P).add(obj); (this.parts[step] ||= []).push(obj); return obj; };
    const EPS = 0xf4f1ea, KRAFT = 0xb98f5b;
    // 1 · varredura de limpeza
    const scan = this.#box(sx + .08, .012, sz_ + .08, 0x7ad6a0, { op: .5, shadow: false }); scan.position.set(0, 0, 0); scan.userData.scan = true;
    add(1, scan, { only: true });
    // 2 · cantos EPS e calços
    const cs = thin ? .1 : .11;
    const corners = thin ? [[1, 0], [1, 1]].flatMap(([_, top]) => [-1, 1].map(zz => [1, top, zz])) : [-1, 1].flatMap(a => [0, 1].flatMap(b => [-1, 1].map(c => [a, b, c])));
    corners.forEach(([a, b, c]) => { const m = this.#box(cs, cs, cs, EPS, { edge: true }); m.position.set(a * hx, b * sy, c * hz); add(2, m); });
    for (const z of [-.5, .5]) { const k = this.#box(thin ? .16 : .22, .05, .08, EPS, { edge: true }); k.position.set(0, -.025, z * sz_ * .7); k.userData.calco = true; add(2, k); }
    // 3 · cantoneiras
    const ct = thin ? .03 : .04, edge = (w, h, d, x, y, z) => { const m = this.#box(w, h, d, KRAFT, { rough: .95 }); m.position.set(x, y, z); add(3, m); };
    for (const a of [-1, 1]) for (const c of [-1, 1]) edge(ct, sy, ct, a * hx, sy / 2, c * hz);           // arestas verticais
    for (const b of [0, 1]) for (const c of [-1, 1]) edge(sx + (thin ? .02 : ct), ct, ct, 0, b * sy, c * hz);  // arestas ao longo de x
    for (const a of [-1, 1]) for (const b of [0, 1]) edge(ct, ct, sz_, a * hx, b * sy, 0);               // arestas ao longo de z
    // 4 · manta + papelão
    add(4, this.#box(sx + .012, sy + .012, sz_ + .012, 0x9fc3d6, { op: .55, shadow: false, rough: .9 }).translateY(sy / 2));
    const pw = Math.max(sx - .04, sx * .9), plate = (w, h, d, x, y, z) => { const m = this.#box(w, h, d, KRAFT, { op: .82, shadow: false, rough: .95 }); m.position.set(x, y, z); add(4, m); };
    const inset = thin ? .05 : .09;
    for (const a of [-1, 1]) plate(.008, sy - inset * 2, sz_ - inset * 2, a * (hx + .012), sy / 2, 0);
    for (const c of [-1, 1]) plate(pw, sy - inset * 2, .008, 0, sy / 2, c * (hz + .012));
    for (const b of [0, 1]) plate(pw, .008, sz_ - inset * 2, 0, b * sy + (b ? .012 : -.012), 0);
    // 5 · fixar componentes (fita sobre o papelão, nunca no acabamento)
    const TAPE = 0x3b6ea5;
    for (const yy of [.2, .8]) { const m = this.#box(.012, .04, sz_ - inset * 2.4, TAPE, { rough: .4 }); m.position.set(hx + .022, yy * sy, 0); add(5, m); }
    // 6 · stretch
    const wrap = new THREE.Group(); const body = this.#box(sx + .05, sy + .05, sz_ + .05, 0xdff3ff, { op: .2, shadow: false, rough: .1, metal: .1 }); body.position.y = sy / 2; wrap.add(body);
    [.06, .26, .5, .74, .94].forEach(f => { const b = this.#box(sx + .062, .075, sz_ + .062, 0xeaf7ff, { op: .35, shadow: false, rough: .1 }); b.position.y = f * sy; wrap.add(b); });
    for (const a of [-1, 1]) for (const c of [-1, 1]) { const b = this.#box(.07, sy + .065, .07, 0xeaf7ff, { op: .35, shadow: false, rough: .1 }); b.position.set(a * hx, sy / 2, c * hz); wrap.add(b); }
    wrap.userData.wrap = true; add(6, wrap);
    // 7 · fita de fechamento + etiqueta
    const band = this.#box(sx + .075, .05, sz_ + .075, TAPE, { op: .8, shadow: false, rough: .35 }); band.position.y = sy * .5; add(7, band);
    const lw = thin ? .17 : .24, lh = lw * .7;
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), new THREE.MeshBasicMaterial({ map: this.labelTexture(type === 'A' ? '1/3' : '2/3'), side: THREE.DoubleSide }));
    lab.rotation.y = Math.PI / 2; lab.position.set(hx + .045, sy * .7, thin ? 0 : -hz * .3); add(7, lab);
    // 8 · verificação
    const ok = this.badge('FIQ ✔ conforme', '#7a9c85', .17); ok.position.set(0, sy + .32, 0); add(8, ok, { only: true });
    // cinta (apenas na conferência)
    const strap = new THREE.Group(); const sb = this.#box(sx + .1, .05, sz_ + .1, 0xe0b341, { op: .95, shadow: false, rough: .4 }); sb.position.y = sy * .32; strap.add(sb);
    strap.visible = false; strap.userData.strap = true; P.add(strap); this.strap = strap;
  }

  #buildHeat(type, sz) {
    const P = this.pack, { x: sx, y: sy, z: sz_ } = sz, hx = sx / 2, hz = sz_ / 2, thin = sx < .1;
    this.heat = new THREE.Group(); this.heat.visible = false; P.add(this.heat); this.zones = {};
    const mk = (w, h, d, x, y, z) => { const m = this.#box(w, h, d, 0xffffff, { op: .45, shadow: false, dw: false, em: 0x000000 }); m.position.set(x, y, z); m.renderOrder = 6; this.heat.add(m); return m; };
    const o = .015, th = thin ? .05 : .014, sph = r => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75, depthWrite: false })); m.renderOrder = 7; this.heat.add(m); return m; };
    const Z = (id, meshes) => (this.zones[id] = { meshes });
    const verts = () => { const a = []; for (const x of [-1, 1]) for (const y of [0, 1]) for (const z of [-1, 1]) { const s = sph(thin ? .045 : .06); s.position.set(x * hx, y * sy, z * hz); a.push(s); } return a; };
    Z('front', [mk(th, sy, sz_, hx + o, sy / 2, 0)]);
    Z('back', [mk(th, sy, sz_, -hx - o, sy / 2, 0)]);
    Z('vert', verts());
    if (type === 'A') {
      Z('side', [-1, 1].map(c => mk(sx, sy, th, 0, sy / 2, c * (hz + o))));
      Z('top', [mk(sx, th, sz_, 0, sy + o, 0), mk(sx, th, sz_, 0, -o, 0)]);
    } else {
      Z('edge', [-1, 1].map(c => mk(.05, sy, .05, 0, sy / 2, c * hz)));
      Z('tops', [mk(.06, .05, sz_, 0, sy + .02, 0), mk(.06, .05, sz_, 0, -.02, 0)]);
    }
    this.updateHeat();
  }
  updateHeat(sel = this.selZone) {
    this.selZone = sel;
    for (const [id, z] of Object.entries(this.zones)) {
      const [g, p] = this.zv[this.type][id], col = LVL_COLOR[lvl(g * p)];
      z.meshes.forEach(m => { m.material.color.setHex(col); m.material.opacity = id === sel ? .85 : (m.geometry.type === 'SphereGeometry' ? .6 : .48); m.userData.sel = id === sel; });
    }
  }
  setHeat(v) { if (this.heat) this.heat.visible = v; }

  setPackStep(n, animate = true) {
    this.packStep = n; const shown = this.shown;
    for (const [k, arr] of Object.entries(this.parts)) {
      const s = +k;
      for (const o of arr) {
        const vis = o.userData.only ? s === n : s <= n;
        if (vis && !shown.has(o)) {
          shown.add(o); o.visible = true; o.userData.s0 ||= o.scale.clone();
          if (animate) this.#popIn(o); else o.scale.copy(o.userData.s0);
        } else if (!vis && shown.has(o)) { shown.delete(o); o.visible = false; }
      }
    }
    const lift = n >= 2 ? .05 : 0, a0 = this.liftAmt;
    this.#tween(animate ? .5 : .01, t => { this.liftAmt = a0 + (lift - a0) * ease(t); this.#applyLift(); }, 'lift');
    if (this.strap) this.strap.visible = !!this.showStrap;
  }
  #applyLift() { this.lift.position.y = this.BASE + this.liftAmt + this.suspAmt; }
  #popIn(o) {
    const s0 = o.userData.s0;
    if (o.userData.wrap) { o.scale.set(1, .01, 1); this.anim(1.1, k => { o.scale.y = Math.max(.01, easeOut(k)); }); return; }
    o.scale.copy(s0).multiplyScalar(.01);
    this.anim(.5, k => { o.scale.copy(s0).multiplyScalar(Math.max(.01, easeOut(k))); }, Math.random() * .35);
  }
  setStrap(v) { this.showStrap = v; if (this.strap) this.strap.visible = v; }
  suspend(on, done) {
    const from = this.suspAmt, to = on ? .22 : 0;
    this.#tween(.7, t => { this.suspAmt = from + (to - from) * ease(t); this.#applyLift(); if (t >= 1) done?.(); }, 'susp');
  }

  /* ───────── baú de carga ───────── */
  #buildTruck() {
    const g = this.truck = new THREE.Group(); g.visible = false; this.scene.add(g);
    g.add(this.#at(this.#box(4.5, .08, 2.0, 0x39413b, { rough: 1 }), 5.3, -.04, 0));
    g.add(this.#at(this.#box(.06, 2.3, 2.0, 0x101513, { op: .5, shadow: false }), 7.45, 1.15, 0));
    g.add(this.#at(this.#box(4.5, 2.3, .04, 0x101513, { op: .22, shadow: false }), 5.3, 1.15, -1.02));
    const fr = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4.2, 2.2, 1.9)), new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: .6 })); fr.position.set(5.3, 1.1, 0); g.add(fr);
    this.cargo = new THREE.Group(); g.add(this.cargo); this.cargoItems = [];
    const item = (step, obj) => { obj.userData.step = step; obj.visible = false; this.cargo.add(obj); this.cargoItems.push(obj); return obj; };
    const KR = 0xb98f5b, EPS = 0xf4f1ea;
    const wrapBox = (w, h, d, col = KR) => { const gr = new THREE.Group(); gr.add(this.#box(w, h, d, col, { edge: true, rough: .95 })); gr.add(this.#box(w + .02, h + .02, d + .02, 0xdff3ff, { op: .18, shadow: false })); return gr; };
    // 1 · módulos A (2 níveis, M4 entre eles)
    [7.05, 6.4].forEach(x => [-.5, .5].forEach(z => {
      for (const dz of [-.18, .18]) item(1, this.#at(this.#box(.5, .05, .1, EPS, { edge: true }), x, .025, z + dz));
      item(1, this.#at(wrapBox(.55, .72, .8), x, .05 + .36, z));
    }));
    [7.05, 6.4].forEach(x => { item(1, this.#at(this.#box(.55, .012, .8, 0xd9c19a, { rough: 1 }), x, .05 + .72 + .006, .5)); item(1, this.#at(wrapBox(.55, .72, .8), x, .05 + .72 + .012 + .36, .5)); });
    // 2 · painéis B em pé, encostados na lateral
    [4.55, 5.4].forEach(x => {
      item(2, this.#at(this.#box(.7, .05, .22, EPS, { edge: true }), x, .025, -.82));
      for (let i = 0; i < 3; i++) item(2, this.#at(wrapBox(.62, 2.1, .045, 0xcdb48c), x, .05 + 1.05, -.9 + i * .06));
      item(2, this.#at(this.#box(.7, .06, .03, 0x6b4f35), x, 1.9, -.7));
    });
    // 3 · ferragens
    [[3.6, .55], [3.6, -.05], [4.05, .55]].forEach(([x, z], i) => {
      item(3, this.#at(this.#box(.4, .05, .3, EPS, { edge: true }), x, .025, z));
      item(3, this.#at(this.#box(.36, .22, .26, 0xc8a574, { edge: true }), x, .05 + .11, z));
    });
    // 4 · cintas de 50 mm sobre protetores
    [6.4, 7.05].forEach(x => {
      item(4, this.#at(this.#box(.07, .02, 1.88, 0xe0b341, { rough: .4 }), x, 1.57, 0));
      for (const z of [-.95, .95]) item(4, this.#at(this.#box(.07, 1.55, .02, 0xe0b341, { rough: .4 }), x, .78, z));
      for (const z of [-.3, .3, .5]) item(4, this.#at(this.#box(.12, .02, .12, KR), x, 1.585, z));
    });
    item(4, this.#at(this.#box(2.2, .05, .02, 0xe0b341, { rough: .4 }), 5.0, 1.3, -.7));
    // 5 · selo do teste de empurrar
    const b = this.badge('✔ Nada se move', '#7a9c85', .24); b.position.set(5.3, 2.05, .3); b.userData.step = 5; b.visible = false; g.add(b); this.cargoBadge = b;
    this.cargoItems.push(b); this.loadShown = new Set();
  }
  setLoadStep(n, animate = true) {
    this.loadStep = n;
    this.cargoItems.forEach((o, i) => {
      const vis = o.userData.step <= n;
      if (vis && !this.loadShown.has(o)) {
        this.loadShown.add(o); o.visible = true;
        if (animate) { const y0 = o.position.y; o.position.y = y0 + 1.1; this.anim(.7, k => { o.position.y = y0 + 1.1 * (1 - easeOut(k)); }, (i % 12) * .05); }
      } else if (!vis) { o.visible = false; this.loadShown.delete(o); }
    });
    if (n === 5 && animate) this.anim(1.2, k => { this.cargo.position.x = Math.sin(k * 26) * .012 * (1 - k); this.cargo.position.z = Math.cos(k * 19) * .01 * (1 - k); }, .6, () => this.cargo.position.set(0, 0, 0));
  }
  truckPos(v) { return new THREE.Vector3(...v); }

  #animateExtras(time) {
    if (this.station.visible && this.parts?.[1]) {
      const sc = this.parts[1].find(o => o.userData.scan);
      if (sc?.visible) sc.position.y = (this.size?.y || 2) * (.5 + .5 * Math.sin(time * 2.2));
    }
    if (this.heat?.visible) for (const z of Object.values(this.zones)) for (const m of z.meshes) if (m.userData.sel) m.material.opacity = .6 + .25 * Math.sin(time * 4);
  }

  /* ───────── projeção de pinos ───────── */
  occluders() { return [this.room, this.station, this.bench, this.truck].filter(o => o.visible); }
  isOccluded(pos) {
    const cam = this.camera.position, dir = pos.clone().sub(cam), dist = dir.length(); dir.normalize();
    this.raycaster.set(cam, dir); this.raycaster.far = dist - .14;
    const hits = this.raycaster.intersectObjects(this.occluders(), true);
    return hits.some(h => h.object.isMesh && h.object.visible && h.object.material && !h.object.material.map?.isCanvasTexture && (h.object.material.opacity ?? 1) > .6 && h.object.type === 'Mesh');
  }
}
