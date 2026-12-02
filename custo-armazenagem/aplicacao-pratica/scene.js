// Cena 3D: varanda do cliente (GLB), armazém de produto acabado com porta-paletes, equipamentos, doca, caminhão e portaria.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ORDER, VOLS, addr, equipFor, LOAD_ORDER } from './model.js';

const GOLD = 0xc88b55;
export const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
export const ROWS = { A: -6.6, B: -3.2, C: .2 };
export const bayX = m => 9.2 + (m - 1) * 2.35;
export const lvlY = l => .08 + l * 1.2;
const aisleZ = row => ROWS[row] + 1.75;
const CROSS_X = 19;
export const ZONES = {
  conf: { n: 'Conferência', p: [21.4, -3.4], col: 0xefc493, w: 3.6, d: 4.6 },
  emb: { n: 'Embalagem e unitização', p: [25.4, -3.4], col: 0x7a9c85, w: 3.6, d: 4.6 },
  staging: { n: 'Pré-expedição (staging)', p: [24.4, 2.4], col: 0xbb9a68, w: 6.4, d: 4.0 },
  doca: { n: 'Doca 1', p: [29.6, 4.6], col: 0xc88b55, w: 3.6, d: 3.2 },
  equip: { n: 'Equipamentos', p: [8.6, 4.8], col: 0x6f9fb3, w: 3.8, d: 2.6 },
  wms: { n: 'Escritório WMS', p: [30, -5.4], col: 0x9a8fb3, w: 3.6, d: 3.4 },
  portaria: { n: 'Portaria', p: [37.8, 5.4], col: 0x8ea190, w: 2.6, d: 2.4 },
};
export const DOCK_X = 29.6, GATE_X = 35.5;
export const zv = k => ({ pos: [ZONES[k].p[0] + 3.2, 6, ZONES[k].p[1] + 9], tgt: [ZONES[k].p[0], .8, ZONES[k].p[1]] });

export class World {
  constructor(canvas, stageEl) {
    this.canvas = canvas; this.stageEl = stageEl; this.tweens = []; this.clock = new THREE.Clock(); this.frame = 0; this.roomMeshes = []; this.isolate = true; this.focus = []; this.onFrame = null; this.vols = []; this.bins = {}; this.zoneActive = null;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(40, 1, .05, 220); this.camera.position.set(4.2, 3, 5);
    const c = this.controls = new OrbitControls(this.camera, canvas); c.enableDamping = true; c.dampingFactor = .08; c.minDistance = .8; c.maxDistance = 90; c.maxPolarAngle = Math.PI * .495; c.target.set(0, .8, 0); c.autoRotateSpeed = .8;
    this.#lights(); this.room = new THREE.Group(); this.scene.add(this.room);
    this.wh = new THREE.Group(); this.scene.add(this.wh);
    this.#ground(); this.#floor(); this.#racks(); this.#zones(); this.#yard(); this.#equipment(); this.#truck();
    this.raycaster = new THREE.Raycaster(); this.raycaster.camera = this.camera; this.resize(); new ResizeObserver(() => this.resize()).observe(stageEl); r.setAnimationLoop(() => this.#tick());
  }
  #lights() {
    const s = this.scene; s.add(new THREE.HemisphereLight(0xe8efe6, 0x1b231e, 1.05));
    const d = this.sun = new THREE.DirectionalLight(0xfff1de, 2.2); s.add(d, d.target); d.castShadow = true; d.shadow.mapSize.set(2048, 2048);
    Object.assign(d.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 45 }); d.shadow.bias = -.0004; d.shadow.normalBias = .02;
    const f = new THREE.DirectionalLight(0xbcd0ff, .6); f.position.set(-5, 3, 4); s.add(f);
  }
  /* ───────── helpers ───────── */
  box(w, h, d, color, o = {}) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .8, metalness: o.metal ?? 0, transparent: o.op !== undefined, opacity: o.op ?? 1, depthWrite: o.dw ?? (o.op === undefined || o.op > .6), emissive: o.em ?? 0 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = o.shadow ?? true; m.receiveShadow = true;
    if (o.edge) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: o.edgeColor ?? 0, transparent: true, opacity: .35 })));
    return m;
  }
  at(o, x, y, z) { o.position.set(x, y, z); return o; }
  add(p, w, h, d, c, x, y, z, o) { const m = this.at(this.box(w, h, d, c, o), x, y, z); p.add(m); return m; }
  cyl(r, h, color, o = {}) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, o.r2 ?? r, h, o.seg ?? 20), new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .6, metalness: o.metal ?? 0, emissive: o.em ?? 0, transparent: o.op !== undefined, opacity: o.op ?? 1 })); m.castShadow = true; return m; }
  static canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  badge(text, color = '#7a9c85', scale = .5, sub) {
    const tex = World.canvasTex(512, sub ? 200 : 160, (g, w, h) => { g.fillStyle = '#101513'; g.strokeStyle = color; g.lineWidth = 8; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 28); g.fill(); g.stroke(); g.fillStyle = '#f2eee7'; let fs = 52; do { g.font = `700 ${fs}px "DM Sans",sans-serif`; fs -= 2; } while (g.measureText(text).width > w - 44 && fs > 22); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, sub ? h / 2 - 22 : h / 2 + 3); if (sub) { g.fillStyle = '#efc493'; g.font = '500 36px "DM Sans",sans-serif'; g.fillText(sub, w / 2, h / 2 + 48); } });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(scale * 3.2, scale * (sub ? 1.25 : 1), 1); s.renderOrder = 20; return s;
  }
  tag(w, h, text, bg = '#fffdf8', fg = '#101513') { const t = World.canvasTex(256, Math.round(256 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; let fs = Math.round(H * .6); do { g.font = `700 ${fs}px "DM Sans",sans-serif`; fs -= 2; } while (g.measureText(text).width > W - 14 && fs > 8); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 2); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); }
  figure(color, hat = 0xefc493) {
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .62, 6, 12), new THREE.MeshStandardMaterial({ color, roughness: .7 })); body.position.y = .7; body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe0b48c, roughness: .8 })); head.position.y = 1.32; head.castShadow = true;
    const h = new THREE.Mesh(new THREE.SphereGeometry(.16, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: hat, roughness: .5 })); h.position.y = 1.35;
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .3, 14), new THREE.MeshStandardMaterial({ color: 0xe0b341, roughness: .6 })); vest.position.y = .8; g.add(body, head, h, vest); return g;
  }

  /* ───────── varanda do cliente (GLB) ───────── */
  load(url) {
    return new Promise((res, rej) => new GLTFLoader().load(url, gltf => {
      const root = gltf.scene; this.room.add(root); this.model = root;
      root.traverse(o => {
        if (!o.isMesh) return; o.material = o.material.clone(); o.material.emissive = new THREE.Color(GOLD); o.material.emissiveIntensity = 0; o.castShadow = o.receiveShadow = true;
        const tags = []; for (let p = o; p; p = p.parent) tags.push(p.name || ''); const nm = o.name || '';
        const shell = /^(deck|parede|porta|regua|tapete|guarda)/.test(nm);
        this.roomMeshes.push({ mesh: o, name: nm, tags, shell, op: 1, em: 0, tOp: 1, tEm: 0, glass: /vidro/.test(nm) });
      });
      const b = this.badge('Varanda do cliente', '#efc493', .3, 'projeto sob medida'); b.position.set(0, 3.6, 0); this.room.add(b);
      res(root);
    }, undefined, rej));
  }
  setFocus(prefixes) {
    this.focus = prefixes || []; const none = this.focus.includes('__none__');
    for (const rm of this.roomMeshes) {
      const hit = !none && this.focus.some(p => rm.name.startsWith(p));
      if (!this.focus.length) { rm.tOp = 1; rm.tEm = 0; } else if (none) { rm.tOp = rm.shell ? .55 : (this.isolate ? .12 : 1); rm.tEm = 0; }
      else if (hit) { rm.tOp = 1; rm.tEm = .42; } else { rm.tOp = this.isolate ? (rm.shell ? .45 : .16) : 1; rm.tEm = 0; }
    }
  }
  setIsolate(v) { this.isolate = v; this.setFocus(this.focus); }

  /* ───────── câmera / tween ───────── */
  flyTo(pos, tgt, dur = 1.3) { const p0 = this.camera.position.clone(), t0 = this.controls.target.clone(), p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...tgt); this.tween(dur, k => { const e = ease(k); this.camera.position.lerpVectors(p0, p1, e); this.controls.target.lerpVectors(t0, t1, e); }, 'cam'); }
  tween(dur, fn, key, done) { if (key) this.tweens = this.tweens.filter(t => t.key !== key); this.tweens.push({ t: 0, dur, fn, key, done }); }
  anim(dur, fn, delay = 0, done) { this.tweens.push({ t: -delay, dur, fn, done }); }
  cancel(prefix) { this.tweens = this.tweens.filter(t => !String(t.key || '').startsWith(prefix)); }
  resize() { const w = this.stageEl.clientWidth, h = this.stageEl.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = w / h < 1 ? 55 : 40; this.camera.updateProjectionMatrix(); }
  #tick() {
    const dt = Math.min(this.clock.getDelta(), .3), time = this.clock.elapsedTime; this.frame++;
    for (const t of [...this.tweens]) { t.t += dt; if (t.t < 0) continue; const k = Math.min(1, t.t / t.dur); t.fn(k); if (k >= 1 && !t.finished) { t.finished = true; t.done?.(); } }
    this.tweens = this.tweens.filter(t => !t.finished);
    const pulse = .75 + .25 * Math.sin(time * 3.2);
    for (const rm of this.roomMeshes) { rm.op += (rm.tOp - rm.op) * .14; rm.em += (rm.tEm - rm.em) * .14; const m = rm.mesh.material, op = rm.glass ? rm.op * .4 : rm.op, tr = op < .995; m.opacity = op; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.depthWrite = op > .5; m.emissiveIntensity = rm.em * pulse; }
    const tg = this.controls.target; this.sun.position.set(tg.x + 5, 11, tg.z + 7); this.sun.target.position.copy(tg);
    for (const [k, b] of Object.entries(this.bins)) { b.glow.material.opacity = b.hot ? .28 + .2 * Math.sin(time * 4) : 0; }
    if (this.beacon) this.beacon.material.emissiveIntensity = this.moving ? .5 + .5 * Math.sin(time * 12) : 0;
    if (this.wrapRing) { const on = this.zoneActive === 'emb'; this.wrapRing.visible = on; this.wrapRing.position.y = .3 + (Math.sin(time * 1.5) * .5 + .5) * .9; }
    this.controls.update(); this.renderer.render(this.scene, this.camera); this.onFrame?.(this.frame);
  }

  /* ───────── armazém ───────── */
  #ground() { const g = new THREE.Mesh(new THREE.CircleGeometry(150, 64), new THREE.MeshStandardMaterial({ color: 0x131914, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.position.set(20, -.14, 0); g.receiveShadow = true; this.scene.add(g); }
  #floor() {
    const W = this.wh, add = this.add.bind(this);
    add(W, 27, .1, 15.6, 0x3a423c, 20, -.07, -1.1, { rough: 1, shadow: false });
    for (const row of Object.keys(ROWS)) add(W, 11, .012, .08, 0xe0b341, 13, 0, aisleZ(row) + .62, { shadow: false }), add(W, 11, .012, .08, 0xe0b341, 13, 0, aisleZ(row) - .62, { shadow: false });
    for (let z = -6.4; z < 4.6; z += .8) add(W, .08, .012, .45, 0xe0b341, CROSS_X - .75, 0, z, { shadow: false }), add(W, .08, .012, .45, 0xe0b341, CROSS_X + .6, 0, z, { shadow: false });
    // faixa de pedestres
    for (let x = 8; x < 18.5; x += .6) add(W, .3, .014, .8, 0xe8e6df, x, 0, 3.55, { shadow: false });
    // paredes e pilares
    for (const [x, z, w, d, h] of [[20, -8.9, 27, .2, 3], [6.5, -1.1, .2, 15.6, 1.2], [33.5, -4.2, .2, 9.4, 3]]) add(W, w, h, d, 0x46514a, x, h / 2, z, { op: .45, shadow: false });
    for (let x = 7; x <= 33; x += 6.5) add(W, .25, 5.4, .25, 0x5a655d, x, 2.7, -8.6);
    for (let x = 8; x <= 32; x += 6) { add(W, .04, .6, .04, 0x777f79, x, 7.1, -2, { shadow: false }); add(W, 1.6, .1, .35, 0xffffff, x, 6.75, -2, { em: 0xfff1de, shadow: false }); }
    // extintores e placas
    for (const [x, z] of [[7.2, -8.3], [19.9, -8.3], [32.9, -.5]]) { const e = this.cyl(.12, .5, 0xa94d4e); e.position.set(x, .7, z); W.add(e); add(W, .3, .3, .03, 0xa94d4e, x, 1.35, z); }
    const title = this.badge('Estoque PA', '#bb9a68', .36, 'produto acabado · WMS'); title.position.set(13, 6.2, -6.6); W.add(title);
  }
  #racks() {
    const W = this.wh, add = this.add.bind(this); let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [row, z] of Object.entries(ROWS)) {
      for (let i = 0; i <= 4; i++) { const x = bayX(1) - 1.175 + i * 2.35; for (const dz of [-.5, .5]) add(W, .09, 4.9, .09, 0x3b6ea5, x, 2.45, z + dz, { rough: .5, metal: .3 }); for (let y = .6; y < 4.8; y += .9) add(W, .03, .03, 1.0, 0x3b6ea5, x, y, z, { shadow: false }); add(W, .22, .35, .14, 0xe0b341, x, .18, z + .62); }
      for (let l = 0; l < 4; l++) for (let m = 1; m <= 4; m++) {
        const x = bayX(m), y = lvlY(l), key = `${row}-${String(m).padStart(2, '0')}-${l}`;
        if (l > 0) for (const dz of [-.5, .5]) add(W, 2.28, .1, .07, 0xd9742b, x, y - .09, z + dz, { rough: .5, metal: .2 });
        const mine = VOLS.some(v => addr(v) === key);
        // etiqueta de endereço
        const t = this.tag(.62, .13, key, mine ? '#efc493' : '#fffdf8'); t.position.set(x - .75, y - .09, z + .545); W.add(t);
        if (!mine) { // estoque de outros pedidos
          if (rnd() < .82) { add(W, 1.9, .07, .85, 0x8a6a4a, x, y + .035, z); const n = 1 + Math.floor(rnd() * 2); for (let k = 0; k < n; k++) { const bw = n === 1 ? 1.2 + rnd() * .6 : .8, bh = .35 + rnd() * .45; add(W, bw, bh, .75, [0xa9895f, 0x9a8a72, 0x7d8a80, 0x8a7056][Math.floor(rnd() * 4)], x + (n === 1 ? 0 : (k ? .48 : -.48)), y + .07 + bh / 2, z, { edge: true }); } }
        } else add(W, 1.98, .07, .9, 0xa07c56, x, y + .035, z);
        const glow = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.0, 1.04), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, depthWrite: false })); glow.position.set(x, y + .5, z); W.add(glow); this.bins[key] = { glow, hot: false, x, y, z };
      }
      const lb = this.badge(`Rua ${row}`, '#6f9fb3', .2); lb.position.set(bayX(4) + 1.9, 3.0, z + .4); W.add(lb);
    }
  }
  setHot(keys) { for (const [k, b] of Object.entries(this.bins)) b.hot = keys.includes(k); }

  #zones() {
    const W = this.wh; this.zone = {}; const add = this.add.bind(this);
    for (const [k, z] of Object.entries(ZONES)) { const g = new THREE.Group(); g.position.set(z.p[0], 0, z.p[1]); W.add(g); this.zone[k] = g; g.add(this.box(z.w, .025, z.d, 0x465047, { rough: 1, shadow: false })); g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(z.w, .035, z.d)), new THREE.LineBasicMaterial({ color: z.col }))); const nm = this.badge(z.n, '#' + z.col.toString(16).padStart(6, '0'), .2); nm.position.set(0, k === 'wms' ? 3 : 2.9, k === 'staging' ? -1.4 : k === 'portaria' ? 0 : z.d / 2 - .3); g.add(nm); }
    const Z = this.zone;
    { const g = Z.conf; add(g, 1.0, .8, 1.6, 0xd9d6cf, 1.15, .4, -1.2, { rough: .5 }); add(g, .5, .35, .05, 0x15181a, 1.2, 1.15, -1.7); add(g, .44, .28, .01, 0x7ad6a0, 1.2, 1.15, -1.67, { em: 0x1c5a3a }); add(g, .8, .1, .8, 0xb9bec2, 1.2, .06, .6, { metal: .7, rough: .3 }); add(g, .1, .9, .1, 0x555b57, 1.65, .45, .95); add(g, .35, .22, .06, 0x15181a, 1.65, 1.0, .95); const f = this.figure(0xefc493); f.position.set(.45, 0, -1.2); f.rotation.y = -Math.PI / 2; g.add(f); this.confFig = f; }
    { const g = Z.emb; add(g, 1.0, .8, 1.5, 0x8a6a4a, 1.15, .4, -1.3); add(g, .4, .35, .4, 0x2a2f2c, 1.15, .98, -1.6); add(g, .3, .22, .01, 0xfffdf8, 1.15, 1.0, -1.38); for (let i = 0; i < 3; i++) { const c = this.cyl(.12, .4, 0xdff3ff, { op: .7 }); c.position.set(.9 + i * .28, 1.02, -.85); g.add(c); } const ring = new THREE.Mesh(new THREE.TorusGeometry(.85, .03, 8, 40), new THREE.MeshStandardMaterial({ color: 0xdff3ff, transparent: true, opacity: .55 })); ring.rotation.x = Math.PI / 2; ring.position.set(-.3, .3, .8); g.add(ring); this.wrapRing = ring; for (const [x, z] of [[.6, .6], [-1.3, -1.6]]) { const f = this.figure(0x7a9c85); f.position.set(x, 0, z); g.add(f); } }
    { const g = Z.staging; for (let i = -1; i <= 1; i++) { add(g, .06, .014, 3.6, 0xe8e6df, i * 2.1 - 1.05, .02, 0, { shadow: false }); const t = this.tag(.9, .24, `FAIXA ${i + 2}`, '#101513', '#efc493'); t.rotation.x = -Math.PI / 2; t.position.set(i * 2.1, .03, 1.65); g.add(t); } add(g, .06, .014, 3.6, 0xe8e6df, 3.15, .02, 0, { shadow: false }); this.pallets = new THREE.Group(); for (const [x, z] of [[-1.05, -.1], [1.05, -.1]]) { this.pallets.add(this.at(this.box(1.95, .12, 1.9, 0x8a6a4a, { edge: true }), x, .08, z)); } this.pallets.visible = false; g.add(this.pallets); this.wraps = new THREE.Group(); for (const x of [-1.05, 1.05]) this.wraps.add(this.at(this.box(2.0, 1.5, 1.95, 0xdff3ff, { op: .16, shadow: false, rough: .1 }), x, .9, -.1)); this.wraps.visible = false; g.add(this.wraps); }
    { const g = Z.doca; add(g, 3.4, .14, 1.0, 0xe0b341, 0, .07, 1.35, { rough: .5 }); for (const x of [-1.75, 1.75]) add(g, .18, 3.2, .25, 0x46514a, x, 1.6, 1.75); add(g, 3.7, .2, .25, 0x46514a, 0, 3.25, 1.75); this.doorPanel = add(g, 3.3, .6, .08, 0x8ea190, 0, 2.9, 1.75, { op: .85 }); const l = this.cyl(.09, .09, 0x3a4a40); l.position.set(1.9, 2.6, 1.9); g.add(l); this.dockLamp = l; for (const x of [-1.3, 1.3]) add(g, .2, .4, .2, 0x15181a, x, .35, 1.9); const f = this.figure(0xc88b55); f.position.set(-1.5, 0, .2); g.add(f); }
    { const g = Z.equip; for (let i = 0; i < 3; i++) { add(g, .35, 1.0, .3, 0x4a504c, -1.5 + i * .5, .5, .95); add(g, .06, .06, .02, 0x7ad6a0, -1.5 + i * .5, .9, 1.11, { em: 0x2a8a5a }); } add(g, 1.2, .8, .4, 0x8a6a4a, 1.2, .4, 1.0); for (let i = 0; i < 4; i++) add(g, .14, .28, .06, 0x15181a, .8 + i * .26, .95, 1.0); }
    { const g = Z.wms; add(g, 3.4, 1.0, .08, 0x9fc3d6, 0, .9, 1.55, { op: .3, shadow: false }); for (const x of [-.9, .6]) { add(g, 1.1, .75, .6, 0x8a6a4a, x, .38, -.3); add(g, .6, .4, .05, 0x15181a, x, 1.1, -.45); add(g, .54, .34, .01, 0x7ad6a0, x, 1.1, -.42, { em: 0x1c5a3a }); const f = this.figure(0x9a8fb3); f.position.set(x, 0, .35); f.rotation.y = Math.PI; g.add(f); } add(g, 1.8, .9, .06, 0x15181a, 0, 2.0, -1.6); const sc = this.tag(1.7, .8, ORDER.id, '#101513', '#7ad6a0'); sc.position.set(0, 2.0, -1.55); g.add(sc); }
    this.picker = this.figure(0x6f9fb3); this.picker.position.set(18.2, 0, 3.2); W.add(this.picker);
  }

  #yard() {
    const W = this.wh, add = this.add.bind(this);
    add(W, 64, .06, 3.7, 0x1c201e, 30, -.07, 8.6, { rough: 1, shadow: false });
    for (let x = 8; x < 58; x += 2.2) add(W, 1.1, .015, .12, 0xe0b341, x, -.03, 8.6, { shadow: false });
    add(W, 27, .04, 1.0, 0x2f3731, 20, -.09, 6.5, { shadow: false });
    // portaria e cancela
    const g = this.zone.portaria; add(g, 1.7, 2.0, 1.5, 0x56635b, .2, 1.0, -.2); add(g, 2.0, .15, 1.8, 0x6b4f35, .2, 2.08, -.2); add(g, 1.2, .6, .05, 0x9fc3d6, .2, 1.35, .56, { op: .6 }); const f = this.figure(0x8ea190); f.position.set(-.9, 0, .8); g.add(f);
    add(W, .25, 1.1, .25, 0x46514a, GATE_X, .55, 6.9); this.arm = new THREE.Group(); this.arm.position.set(GATE_X, 1.05, 6.9); for (let i = 0; i < 7; i++) this.arm.add(this.at(this.box(.1, .1, .5, i % 2 ? 0xa94d4e : 0xf2eee7), 0, 0, .25 + i * .5)); W.add(this.arm);
    for (let x = 44; x < 58; x += 3.4) { add(W, .14, .9, .14, 0x5a4632, x, .45, 5.6); const c = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0x3d6b4f, roughness: 1 })); c.position.set(x, 1.6, 5.6); W.add(c); }
  }
  gate(open) { const a0 = this.arm.rotation.x, a1 = open ? -Math.PI * .47 : 0; this.tween(.9, k => this.arm.rotation.x = a0 + (a1 - a0) * ease(k), 'gate'); }

  /* ───────── equipamentos ───────── */
  #equipment() {
    const wheel = (g, x, z, r = .22) => { const w = this.cyl(r, .16, 0x15181a, { seg: 18 }); w.rotation.x = Math.PI / 2; w.position.set(x, r, z); g.add(w); };
    // empilhadeira retrátil: frente = +x
    const F = this.fork = new THREE.Group(), add = this.add.bind(this); add(F, 1.1, .6, .85, 0xe0b341, -.35, .55, 0, { rough: .5, metal: .2 }); add(F, .35, .5, .85, 0x2a2f2c, -.95, .75, 0);
    for (const z of [-.4, .4]) add(F, .05, 1.1, .05, 0x15181a, -.75, 1.35, z), add(F, .05, 1.1, .05, 0x15181a, .1, 1.35, z); add(F, .95, .05, .85, 0x15181a, -.32, 1.92, 0);
    for (const z of [-.36, .36]) add(F, .08, 4.3, .08, 0x555b57, .24, 2.2, z, { metal: .5 });
    const car = this.carFork = new THREE.Group(); car.position.set(.32, .1, 0); add(car, .06, .5, .8, 0x15181a, 0, .2, 0); for (const z of [-.28, .28]) add(car, 1.0, .05, .12, 0x9aa0a4, .52, -.02, z, { metal: .7, rough: .3 }); F.add(car);
    wheel(F, .05, -.45); wheel(F, .05, .45); wheel(F, -.85, -.4); wheel(F, -.85, .4);
    const op = this.figure(0x3b6ea5); op.scale.setScalar(.72); op.position.set(-.45, .65, 0); F.add(op);
    const be = this.beacon = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe0881f, emissive: 0xe0881f, emissiveIntensity: 0 })); be.position.set(-.35, 2.03, 0); F.add(be);
    F.position.set(7.9, 0, 4.6); this.wh.add(F);
    // transpaleteira elétrica: frente = +x
    const J = this.jack = new THREE.Group(); add(J, .4, .75, .62, 0xc88b55, -.35, .5, 0, { rough: .5 }); add(J, .06, .55, .06, 0x15181a, -.62, 1.05, 0); add(J, .06, .06, .4, 0x15181a, -.62, 1.33, 0);
    const cj = this.carJack = new THREE.Group(); cj.position.set(-.1, .1, 0); for (const z of [-.22, .22]) add(cj, 1.15, .07, .16, 0x9aa0a4, .57, 0, z, { metal: .6, rough: .35 }); J.add(cj); wheel(J, -.35, -.34, .13); wheel(J, -.35, .34, .13);
    const wj = this.figure(0x6f9fb3); wj.position.set(-1.05, 0, 0); J.add(wj); J.position.set(9.6, 0, 4.6); this.wh.add(J);
    this.home = { fork: [7.9, 4.6], jack: [9.6, 4.6] };
  }
  resetEquip() { this.cancel('mv'); this.moving = false; this.fork.position.set(...[this.home.fork[0], 0, this.home.fork[1]]); this.fork.rotation.y = 0; this.jack.position.set(this.home.jack[0], 0, this.home.jack[1]); this.jack.rotation.y = 0; this.carFork.position.y = .1; this.carJack.position.y = .1; }

  // movimento encadeado de um veículo por pontos [x,z]; face=false mantém a orientação (ré)
  path(obj, pts, done, speed = 7, face = true) {
    const next = i => {
      if (i >= pts.length) return done?.();
      const [x, z] = pts[i], p0 = obj.position.clone(), dx = x - p0.x, dz = z - p0.z, d = Math.hypot(dx, dz); if (d < .02) return next(i + 1);
      const go = () => this.tween(Math.max(.18, d / speed), k => { const e = ease(k); obj.position.x = p0.x + dx * e; obj.position.z = p0.z + dz * e; }, 'mv' + obj.id, () => next(i + 1));
      if (face) this.turn(obj, Math.atan2(-dz, dx), go); else go();
    };
    next(0);
  }
  turn(obj, rot, done) { const r0 = obj.rotation.y; let d = rot - r0; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < .03) { obj.rotation.y = rot; return done?.(); } this.tween(.22, k => obj.rotation.y = r0 + d * k, 'mv' + obj.id, done); }
  lift(car, y, done, dur) { const y0 = car.position.y; this.tween(dur ?? Math.max(.25, Math.abs(y - y0) * .28), k => car.position.y = y0 + (y - y0) * ease(k), 'mvlift', done); }

  /* ───────── volumes ───────── */
  buildVolumes() {
    VOLS.forEach((v, i) => {
      const g = new THREE.Group(), [w, h, d] = v.s; g.add(this.box(w, h, d, 0xc8975f, { edge: true, rough: .95 })); const wr = this.box(w + .04, h + .04, d + .04, 0xdff3ff, { op: .2, shadow: false, rough: .1 }); wr.visible = false; g.add(wr); g.userData.wrap = wr;
      const front = this.tag(Math.min(.7, w * .8), .18, v.code, '#fffdf8'); front.position.set(0, 0, d / 2 + .026); g.add(front);
      const top = this.tag(Math.min(.7, w * .8), .18, v.code, '#fffdf8'); top.rotation.x = -Math.PI / 2; top.position.set(0, h / 2 + .026, 0); g.add(top);
      g.userData.size = v.s; this.scene.add(g); this.vols.push(g);
    });
    this.placeAll('rack');
  }
  slot(loc, i) {
    const v = VOLS[i], [w, h] = v.s, P = new THREE.Vector3();
    if (loc === 'rack') return P.set(bayX(v.mod), lvlY(v.lvl) + .07 + h / 2, ROWS[v.row]);
    if (loc === 'conf') { const k = i % 4, l = Math.floor(i / 4); const z = ZONES.conf.p[1] - 1.55 + k * 1.05; return P.set(ZONES.conf.p[0] - .75, .05 + h / 2 + l * .8, z); }
    if (loc === 'emb') { const k = i % 4, l = Math.floor(i / 4); return P.set(ZONES.emb.p[0] - .75, .05 + h / 2 + l * .8, ZONES.emb.p[1] - 1.55 + k * 1.05); }
    if (loc === 'pal' || loc === 'doca') {
      const T = [[0, -.48, .14], [0, .48, .59], [1, -.48, .14], [1, .48, .14], [0, .48, .14], [1, -.48, .84], [1, .48, .84], [0, -.48, .59]][i];
      const base = loc === 'pal' ? [ZONES.staging.p[0] + (T[0] ? 1.05 : -1.05), ZONES.staging.p[1] - .1] : [ZONES.doca.p[0] + (T[0] ? .85 : -.85), ZONES.doca.p[1] - .1];
      const sx = loc === 'doca' ? .82 : 1; return P.set(base[0] + (loc === 'doca' && w > 1.7 ? (T[0] ? .1 : -.1) : 0), T[2] + h / 2, base[1] + T[1] * sx);
    }
    if (loc === 'truck') { const T = [[-.15, -.5, 0], [-.15, -.5, .45], [-2.2, -.52, 0], [-2.2, .5, 0], [-.15, .5, .25], [-.15, .5, .6], [-2.2, 0, .7], [-.15, .5, 0]][i]; return this.truck.localToWorld(new THREE.Vector3(T[0], .65 + T[2] + h / 2, T[1])); }
    return P;
  }
  quat(loc) { return loc === 'truck' ? this.truck.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion(); }
  place(i, loc) { const v = this.vols[i]; this.scene.attach(v); this.truck.updateMatrixWorld(true); v.position.copy(this.slot(loc, i)); v.quaternion.copy(this.quat(loc)); if (loc === 'truck') this.truck.attach(v); v.userData.loc = loc; }
  placeAll(loc) { this.cancel('vol'); this.vols.forEach((_, i) => this.place(i, loc)); }
  moveVol(i, loc, dur = 1.3, done, hop = .6) { const v = this.vols[i]; this.scene.attach(v); v.userData.loc = loc; const p0 = v.position.clone(), q0 = v.quaternion.clone(), p1 = this.slot(loc, i), q1 = this.quat(loc); this.tween(dur, k => { const e = ease(k); v.position.lerpVectors(p0, p1, e); v.position.y += Math.sin(e * Math.PI) * hop; v.quaternion.slerpQuaternions(q0, q1, e); }, 'vol' + i, () => { if (loc === 'truck') this.truck.attach(v); done?.(); }); }
  setWrapped(on) { this.vols.forEach(v => v.userData.wrap.visible = on); }

  // coleta física: equipamento vai ao endereço, eleva, retira, desce e leva à conferência
  pick(i, done) {
    const v = VOLS[i], kind = equipFor(v), eq = this[kind], car = kind === 'fork' ? this.carFork : this.carJack, vol = this.vols[i];
    const x = bayX(v.mod), az = aisleZ(v.row), rz = ROWS[v.row] + (kind === 'fork' ? 1.2 : 1.28), cz = this.slot('conf', i).z, lift = kind === 'fork' ? lvlY(v.lvl) + .02 : .1;
    this.moving = true;
    const p = eq.position, onCross = Math.abs(p.x - CROSS_X) < .4;
    const toCross = onCross ? [[CROSS_X, az]] : [[CROSS_X, p.z > 3 ? 4.0 : p.z], [CROSS_X, az]];
    this.path(eq, [...toCross, [x, az]], () => this.turn(eq, Math.PI / 2, () => this.lift(car, lift + (kind === 'fork' ? 0 : .02), () => this.path(eq, [[x, rz]], () => {
      car.attach(vol); const [, h] = v.s; const lx = kind === 'fork' ? .55 : .62; const p0 = vol.position.clone(), q0 = vol.quaternion.clone(), q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2 + 0), p1 = new THREE.Vector3(lx, h / 2 + .05, 0);
      this.tween(.35, k => { vol.position.lerpVectors(p0, p1, k); vol.quaternion.slerpQuaternions(q0, q1, k); }, 'vol' + i, () => this.lift(car, lift + .14, () => this.path(eq, [[x, az]], () => this.lift(car, .25, () => this.path(eq, [[CROSS_X, az], [CROSS_X, cz]], () => this.turn(eq, 0, () => {
        this.moveVol(i, 'conf', .8, () => { this.lift(car, .1, () => { this.moving = false; done?.(); }); }, .15);
      })), .2), 5, false), .3));
    }, 3, false))));
  }
  // leva volumes (índices) da zona atual para outra com a transpaleteira
  ferry(ids, to, done) {
    const J = this.jack, car = this.carJack; this.moving = true; let k = 0;
    const one = () => {
      if (k >= ids.length) { this.moving = false; return done?.(); }
      const group = ids.slice(k, k + 4); k += 4; const from = this.vols[group[0]].position;
      this.path(J, [[from.x - 1.5, 4.1], [from.x - 1.5, from.z]], () => { group.forEach((i, n) => this.moveVol(i, to, 1.4 + n * .12, null, .9)); const t = this.slot(to, group[0]); this.path(J, [[t.x - 2.2, 4.1], [t.x - 2.2, Math.min(4.1, t.z)]], () => this.lift(car, .1, one, .4), 6); }, 7);
    };
    one();
  }

  /* ───────── caminhão ───────── */
  #truck() {
    const T = this.truck = new THREE.Group(); this.wh.add(T);
    T.add(this.at(this.box(3.9, .2, 2.1, 0x2a2f2c, { rough: .5 }), -1.1, .55, 0));
    const wall = (w, h, d, x, y, z) => T.add(this.at(this.box(w, h, d, 0xe8e6df, { op: .5, shadow: false, rough: .4 }), x, y, z));
    wall(3.9, 2.0, .06, -1.1, 1.65, -1.03); wall(.06, 2.0, 2.1, .85, 1.65, 0);
    this.sideWall = this.at(this.box(3.9, 2.0, .06, 0xe8e6df, { op: .16, shadow: false }), -1.1, 1.65, 1.03); T.add(this.sideWall);
    this.rearDoor = new THREE.Group(); this.rearDoor.position.set(-3.05, 2.65, 0); this.rearDoor.add(this.at(this.box(.06, 2.0, 2.1, 0xe8e6df, { op: .6 }), 0, -1.0, 0)); T.add(this.rearDoor);
    const fr = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.9, 2.2, 2.1)), new THREE.LineBasicMaterial({ color: GOLD })); fr.position.set(-1.1, 1.65, 0); T.add(fr);
    T.add(this.at(this.box(1.5, 1.3, 2.0, 0xc88b55, { rough: .4, metal: .2 }), 1.7, 1.2, 0)); T.add(this.at(this.box(.1, .65, 1.6, 0x9fc3d6, { rough: .1 }), 2.45, 1.55, 0)); T.add(this.at(this.box(.15, .35, 2.0, 0x15181a), 2.5, .45, 0));
    for (const x of [-2.4, -.5, 1.9]) for (const z of [-1.05, 1.05]) { const w = this.cyl(.38, .26, 0x15181a, { seg: 20 }); w.rotation.x = Math.PI / 2; w.position.set(x, .38, z); T.add(w); }
    const lb = this.badge('LOGPLANEJADOS', '#efc493', .13); lb.position.set(-1.1, 3.3, 0); T.add(lb);
    this.straps = new THREE.Group(); [-2.2, -.15].forEach(x => { this.straps.add(this.at(this.box(.07, .02, 2.0, 0x3b6ea5, { rough: .4 }), x, 2.28, 0)); for (const z of [-1, 1]) this.straps.add(this.at(this.box(.07, 1.7, .02, 0x3b6ea5, { rough: .4 }), x, 1.45, z * .98)); }); this.straps.visible = false; T.add(this.straps);
    this.seal = this.at(this.box(.1, .18, .18, 0xa94d4e, { em: 0x501a1a }), -3.12, 1.0, 0); this.seal.visible = false; T.add(this.seal);
    this.driver = this.figure(0x56635b); this.driver.position.set(2.6, 0, -1.9); this.driver.visible = false; T.add(this.driver);
    this.setTruck('away');
  }
  setDoor(open, instant) { const a = open ? .08 : 1; if (instant) { this.cancel('door'); this.rearDoor.scale.y = a; return; } const a0 = this.rearDoor.scale.y; this.tween(.8, k => this.rearDoor.scale.y = a0 + (a - a0) * ease(k), 'door'); }
  setTruck(state) {
    const T = this.truck; this.cancel('truck'); T.visible = state !== 'away';
    if (state === 'dock') { T.position.set(DOCK_X, 0, 7.9); T.rotation.y = Math.PI; } else if (state === 'gone') { T.position.set(52, 0, 9.4); T.rotation.y = 0; } else { T.position.set(50, 0, 7.9); T.rotation.y = Math.PI; }
  }
  arrive(done) { const T = this.truck; this.setTruck('away'); T.visible = true; this.gate(true); this.tween(5, k => { T.position.x = 50 + (DOCK_X - 50) * ease(k); }, 'truck', () => { this.gate(false); done?.(); }); }
  depart(done) {
    const T = this.truck, cx = DOCK_X; this.setDoor(false);
    this.tween(3.4, k => { const a = ease(k) * Math.PI; T.position.x = cx - 3.2 * Math.sin(a); T.position.z = 8.65 - .75 * Math.cos(a); T.rotation.y = Math.atan2(-.75 * Math.sin(a), -3.2 * Math.cos(a)); }, 'truck', () => {
      T.rotation.y = 0; this.gate(true); this.tween(5, k => T.position.x = cx + (52 - cx) * ease(k), 'truck', () => { this.gate(false); done?.(); });
    });
  }

  setZoneActive(k) { this.zoneActive = k; }
  occluders() { return [this.room, this.wh]; }
  isOccluded(pos) { const cam = this.camera.position, dir = pos.clone().sub(cam), dist = dir.length(); dir.normalize(); this.raycaster.set(cam, dir); this.raycaster.far = dist - .3; return this.raycaster.intersectObjects(this.occluders(), true).some(h => h.object.isMesh && h.object.visible && h.object.material && (h.object.material.opacity ?? 1) > .6 && !h.object.material.map?.isCanvasTexture); }
}
