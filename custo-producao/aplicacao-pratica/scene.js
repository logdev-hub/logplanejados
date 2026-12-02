// Cena 3D: cozinha (OBJ), vitrine de módulos (explodido/plano de corte) e chão de fábrica procedural.
import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MODS, EXT_PRE, SHELL_PRE, FIN, SHEET, T, partsOf, modBy } from './model.js';

const GOLD = 0xc88b55;
export const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
export const ST = { almox: [9, 0, 0], corte: [13.5, 0, 0], fita: [18, 0, 0], furo: [22.5, 0, 0], monta: [27, 0, 0], qa: [31.5, 0, 0], exped: [36, 0, 0] };
export const ST_NAME = { almox: 'Almoxarifado', corte: 'Corte', fita: 'Fitagem', furo: 'Furação', monta: 'Montagem', qa: 'Qualidade', exped: 'Expedição' };
export const SHOW = [0.3, 0, 4.3];

function woodTex(base, dark, seed = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256); let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { g.strokeStyle = dark; g.globalAlpha = .07 + rnd() * .14; g.lineWidth = .6 + rnd() * 1.8; g.beginPath(); const y = rnd() * 256; g.moveTo(0, y); g.bezierCurveTo(80, y + rnd() * 14 - 7, 170, y + rnd() * 14 - 7, 256, y + rnd() * 10 - 5); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const MTL = {
  laminado_branco: { color: 0xeeece6, roughness: .9 }, azulejo_branco: { color: 0xf5f6f2, roughness: .25 }, regua_escala: { color: 0xd8564c, roughness: .8 },
  aco_inox: { color: 0xb9bec2, roughness: .32, metalness: .75 }, vidro_preto: { color: 0x15181a, roughness: .12, metalness: .3 }, puxador: { color: 0x9aa0a4, roughness: .3, metalness: .85 },
  bancada_granito: { color: 0x34383a, roughness: .35 }, vidro_janela: { color: 0xa9d2e4, roughness: .05, transparent: true, opacity: .35 },
};

export class World {
  constructor(canvas, stageEl) {
    this.canvas = canvas; this.stageEl = stageEl; this.tweens = []; this.clock = new THREE.Clock(); this.frame = 0;
    this.roomMeshes = []; this.isolate = true; this.focus = []; this.onFrame = null; this.stActive = null; this.t = 0;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(40, 1, .05, 160);
    this.camera.position.set(4.2, 3, 5.2);
    const c = this.controls = new OrbitControls(this.camera, canvas);
    c.enableDamping = true; c.dampingFactor = .08; c.minDistance = .8; c.maxDistance = 60; c.maxPolarAngle = Math.PI * .495; c.target.set(-.2, .95, -.1); c.autoRotateSpeed = .8;
    this.#lights();
    this.room = new THREE.Group(); this.scene.add(this.room);
    this.show = new THREE.Group(); this.show.position.set(...SHOW); this.scene.add(this.show);
    this.#ground(); this.#factory();
    this.raycaster = new THREE.Raycaster(); this.raycaster.camera = this.camera;
    this.resize(); new ResizeObserver(() => this.resize()).observe(stageEl);
    r.setAnimationLoop(() => this.#tick());
  }
  #lights() {
    const s = this.scene; s.add(new THREE.HemisphereLight(0xe8efe6, 0x1b231e, 1.0));
    const d = this.sun = new THREE.DirectionalLight(0xfff1de, 2.3); d.position.set(4, 7, 5); s.add(d, d.target);
    d.castShadow = true; d.shadow.mapSize.set(2048, 2048); Object.assign(d.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); d.shadow.bias = -.0004; d.shadow.normalBias = .02;
    const f = new THREE.DirectionalLight(0xbcd0ff, .6); f.position.set(-5, 3, 4); s.add(f);
  }
  #ground() {
    const g = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: 0x131914, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.position.set(18, -.12, 0); g.receiveShadow = true; this.scene.add(g);
    const grid = new THREE.GridHelper(120, 120, 0x2f3d34, 0x202b25); grid.position.set(18, -.115, 0); this.scene.add(grid);
  }

  /* ───────── OBJ ───────── */
  load(url) {
    const tex = { nogueira: woodTex('#7a5236', '#3b2414', 3), cerejeira: woodTex('#b5703c', '#6e3a18', 7) };
    return new Promise((res, rej) => new OBJLoader().load(url, root => {
      this.model = root; this.room.add(root);
      root.traverse(o => {
        if (!o.isMesh) return;
        const n = o.material.name || '', def = MTL[n];
        let m;
        if (def) m = new THREE.MeshStandardMaterial({ ...def });
        else if (n.startsWith('nogueira')) m = new THREE.MeshStandardMaterial({ map: tex.nogueira, color: n.includes('porta') ? 0xffffff : 0xe4d0c0, roughness: .6 });
        else if (n.startsWith('cerejeira')) m = new THREE.MeshStandardMaterial({ map: tex.cerejeira, color: n.includes('porta') ? 0xffffff : 0xe8d6c6, roughness: .6 });
        else m = new THREE.MeshStandardMaterial({ color: 0xcccccc });
        m.emissive = new THREE.Color(GOLD); m.emissiveIntensity = 0; o.material = m; o.castShadow = o.receiveShadow = true;
        const tags = []; for (let p = o; p; p = p.parent) tags.push(p.name || '');
        const nm = o.name || '';
        const shell = SHELL_PRE.some(p => nm.startsWith(p)), ext = EXT_PRE.some(p => nm.startsWith(p));
        const mod = MODS.find(x => x.pre.some(p => nm.startsWith(p)));
        this.roomMeshes.push({ mesh: o, tags, name: nm, shell, ext, mod: mod?.k, op: 1, em: 0, tOp: 1, tEm: 0, col: new THREE.Color(GOLD), tCol: new THREE.Color(GOLD), baseCol: m.color.clone() });
      });
      res(root);
    }, undefined, rej));
  }

  setFocus(prefixes) {
    this.focus = prefixes || []; this.stateMode = false;
    const none = this.focus.includes('__none__');
    for (const rm of this.roomMeshes) {
      const hit = !none && this.focus.some(p => rm.name.startsWith(p));
      rm.tCol.setHex(GOLD); rm.tint = null;
      if (!this.focus.length) { rm.tOp = 1; rm.tEm = 0; }
      else if (none) { rm.tOp = rm.shell ? .5 : (this.isolate ? .12 : 1); rm.tEm = 0; }
      else if (hit) { rm.tOp = 1; rm.tEm = .4; }
      else { rm.tOp = this.isolate ? (rm.shell ? .4 : .12) : 1; rm.tEm = 0; }
    }
  }
  // estados por módulo: {key:{op, em, col}}
  setModStates(map) {
    for (const rm of this.roomMeshes) {
      const s = rm.mod && map[rm.mod];
      if (s) { rm.tOp = s.op ?? 1; rm.tEm = s.em ?? 0; rm.tCol.set(s.col || GOLD); }
      else { rm.tOp = rm.shell ? .45 : rm.ext ? .35 : 1; rm.tEm = 0; rm.tCol.setHex(GOLD); }
    }
  }
  setIsolate(v) { this.isolate = v; this.setFocus(this.focus); }
  modCenter(k) { return new THREE.Vector3(...modBy(k).c); }

  /* ───────── câmera ───────── */
  flyTo(pos, tgt, dur = 1.2) {
    const p0 = this.camera.position.clone(), t0 = this.controls.target.clone(), p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...tgt);
    this.#tween(dur, k => { const e = ease(k); this.camera.position.lerpVectors(p0, p1, e); this.controls.target.lerpVectors(t0, t1, e); }, 'cam');
  }
  #tween(dur, fn, key, done) { if (key) this.tweens = this.tweens.filter(t => t.key !== key); this.tweens.push({ t: 0, dur, fn, key, done }); }
  tween(dur, fn, key, done) { this.#tween(dur, fn, key, done); }
  anim(dur, fn, delay = 0, done) { this.tweens.push({ t: -delay, dur, fn, done }); }
  resize() { const w = this.stageEl.clientWidth, h = this.stageEl.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = w / h < 1 ? 55 : 40; this.camera.updateProjectionMatrix(); }

  #tick() {
    const dt = Math.min(this.clock.getDelta(), .3), time = this.t = this.clock.elapsedTime; this.frame++;
    for (const t of this.tweens) { t.t += dt; if (t.t < 0) continue; const k = Math.min(1, t.t / t.dur); t.fn(k); if (k >= 1) { t.finished = true; t.done?.(); } }
    this.tweens = this.tweens.filter(t => !t.finished);
    const pulse = .75 + .25 * Math.sin(time * 3.2);
    for (const rm of this.roomMeshes) {
      rm.op += (rm.tOp - rm.op) * .14; rm.em += (rm.tEm - rm.em) * .14; rm.col.lerp(rm.tCol, .14);
      const m = rm.mesh.material, tr = rm.op < .995 || rm.mesh.name === 'janela_vidro';
      m.opacity = rm.mesh.name === 'janela_vidro' ? rm.op * .35 : rm.op; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.depthWrite = rm.op > .5;
      m.emissive.copy(rm.col); m.emissiveIntensity = rm.em * pulse;
    }
    // sol segue o alvo da câmera (sombras nítidas em qualquer ponto)
    const tg = this.controls.target; this.sun.position.set(tg.x + 4, 8, tg.z + 5); this.sun.target.position.copy(tg);
    this.#animateFactory(time);
    this.controls.update(); this.renderer.render(this.scene, this.camera); this.onFrame?.(this.frame);
  }

  /* ───────── helpers ───────── */
  box(w, h, d, color, o = {}) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .8, metalness: o.metal ?? 0, transparent: o.op !== undefined, opacity: o.op ?? 1, depthWrite: o.dw ?? (o.op === undefined || o.op > .6), emissive: o.em ?? 0, map: o.map || null });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = o.shadow ?? true; m.receiveShadow = true;
    if (o.edge) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: o.edgeColor ?? 0x000000, transparent: true, opacity: .35 })));
    return m;
  }
  at(o, x, y, z) { o.position.set(x, y, z); return o; }
  cyl(r, h, color, o = {}) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, o.r2 ?? r, h, o.seg ?? 24), new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .6, metalness: o.metal ?? 0, emissive: o.em ?? 0, transparent: o.op !== undefined, opacity: o.op ?? 1 })); m.castShadow = true; return m; }
  static canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  badge(text, color = '#7a9c85', scale = .5, sub) {
    const tex = World.canvasTex(512, sub ? 200 : 160, (g, w, h) => {
      g.fillStyle = '#101513'; g.strokeStyle = color; g.lineWidth = 8; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 28); g.fill(); g.stroke();
      g.fillStyle = '#f2eee7'; g.font = '700 58px "DM Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, sub ? h / 2 - 22 : h / 2 + 3);
      if (sub) { g.fillStyle = '#efc493'; g.font = '500 38px "DM Sans",sans-serif'; g.fillText(sub, w / 2, h / 2 + 48); }
    });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(scale * 3.2, scale * (sub ? 1.25 : 1), 1); s.renderOrder = 20; return s;
  }
  figure(color) {
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .62, 6, 12), new THREE.MeshStandardMaterial({ color, roughness: .7 })); body.position.y = .7; body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe0b48c, roughness: .8 })); head.position.y = 1.32; head.castShadow = true;
    const hat = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xefc493, roughness: .5 })); hat.position.y = 1.35;
    g.add(body, head, hat); return g;
  }

  /* ───────── módulo desmontado / montado ───────── */
  buildModule(parent, key, { plinth = true } = {}) {
    const m = modBy(key), S = .001, W = m.W * S, H = m.H * S, D = m.D * S, t = T * S, inner = W - 2 * t;
    const pl = (m.kind === 'base' || m.kind === 'ilha' || m.kind === 'torre') ? .1 : 0, div = m.kind !== 'torre' && m.W >= 1000;
    const g = new THREE.Group(); parent.add(g); const items = [];
    const col = new THREE.Color(FIN[m.fin].color), tex = woodTex(FIN[m.fin].color, m.fin === 'NOG' ? '#3b2414' : '#6e3a18', m.fin === 'NOG' ? 3 : 7);
    const mk = (n, role, w, h, d, pos, ex, step, o = {}) => {
      const mat = new THREE.MeshStandardMaterial({ color: o.color ?? (role === 'por' ? col.clone().offsetHSL(0, 0, .06) : role === 'fun' ? 0xe9e6df : col), map: o.nomap ? null : tex, roughness: o.rough ?? .6, metalness: o.metal ?? 0, transparent: true, opacity: 1, emissive: new THREE.Color(GOLD), emissiveIntensity: 0 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(...pos);
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: 0x1b1410, transparent: true, opacity: .45 })));
      const it = { mesh, n, role, home: new THREE.Vector3(...pos), ex: new THREE.Vector3(...ex), step, size: [w, h, d], idx: items.length, mat, hw: !!o.hw, vis: true };
      g.add(mesh); items.push(it); return it;
    };
    const tape = (it, side) => { // fita de borda aplicada (frente +z)
      const [w, h, d] = it.size, z = d / 2 + .0015; const tp = new THREE.Mesh(new THREE.BoxGeometry(w, h, .004), new THREE.MeshStandardMaterial({ color: 0xf3e3c6, roughness: .5 })); tp.position.set(0, 0, z); it.mesh.add(tp);
    };
    // laterais
    for (const s of [-1, 1]) mk('Lateral', 'lat', t, H, D, [s * (W / 2 - t / 2), H / 2, 0], [s * .5, 0, 0], 1).tape = 1;
    const baseY = pl + t / 2 + (m.kind === 'aereo' ? -pl : 0);
    mk('Base', 'bas', inner, t, D, [0, m.kind === 'aereo' ? t / 2 : pl + t / 2, 0], [0, -.45, 0], 2);
    if (m.kind === 'aereo' || m.kind === 'torre') mk('Topo', 'top', inner, t, D, [0, H - t / 2, 0], [0, .5, 0], 2);
    else for (const s of [-1, 1]) mk('Travessa', 'trv', inner, t, .1, [0, H - t / 2, s * (D / 2 - .05)], [0, .5, s * .15], 2);
    if (div) mk('Divisória', 'div', t, H - 2 * t - pl, D - .02, [0, (H + pl) / 2, -.01], [0, .75, 0], 3);
    const nsh = m.kind === 'torre' ? 4 : 1, secs = div ? 2 : 1, sw = div ? (W - 3 * t) / 2 - .002 : inner - .002;
    for (let sc = 0; sc < secs; sc++) for (let k = 0; k < nsh; k++) {
      const y = pl + t + (k + 1) * (H - pl - 2 * t) / (nsh + 1), x = div ? (sc ? 1 : -1) * (W / 4 - t / 4) : 0;
      mk('Prateleira', 'pra', sw, t, D - .03, [x, y, -.015], [0, 0, .55], 4);
    }
    mk('Fundo 3 mm', 'fun', W - .006, H - .006, .003, [0, H / 2, -D / 2 + .0015], [0, 0, -.6], 5, { nomap: true });
    const dw = W / m.doors - .003, dh = H - .004;
    for (let i = 0; i < m.doors; i++) {
      const x = -W / 2 + dw / 2 + .0015 + i * (W / m.doors);
      const d = mk('Porta', 'por', dw, dh, t, [x, dh / 2 + .002, D / 2 + t / 2 + .002], [0, 0, 1.0], 6); d.door = i;
      const hy = m.kind === 'aereo' ? dh - .07 : m.kind === 'torre' ? 1.0 : dh - .07, hx = x + (i % 2 ? -1 : 1) * (dw / 2 - .06);
      mk('Puxador', 'hw', .016, .12, .02, [hx, hy, D / 2 + t + .014], [0, 0, 1.25], 7, { nomap: true, color: 0x9aa0a4, metal: .8, rough: .3, hw: true });
    }
    if (pl) for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk('Pé regulável', 'hw', .04, pl, .04, [sx * (W / 2 - .06), pl / 2, sz * (D / 2 - .06)], [sx * .2, -.4, sz * .2], 7, { nomap: true, color: 0x2a2f2c, hw: true });
    if (m.kind === 'aereo') for (const sx of [-1, 1]) mk('Suporte de fixação', 'hw', .1, .08, .02, [sx * (W / 2 - .12), H - .1, -D / 2 + .02], [0, .3, -.5], 7, { nomap: true, color: 0x6a706c, metal: .6, hw: true });
    // fita de borda frontal
    items.forEach(it => { if (['lat', 'bas', 'top', 'trv', 'pra', 'div'].includes(it.role)) tape(it); });
    const world = this;
    const api = {
      m, group: g, items, size: [W, H, D], step: 7, ex: 0, hl: null,
      setExplode(v) { api.ex = v; items.forEach(it => it.mesh.position.copy(it.home).addScaledVector(it.ex, v * 1.0)); },
      setStep(n, animate = true) {
        api.step = n;
        items.forEach(it => {
          const vis = it.step <= n; if (vis && !it.vis) { it.vis = true; it.mesh.visible = true; if (animate) { const e0 = it.ex.clone().multiplyScalar(1.0), pos = it.home; world.anim(.7, k => { it.mesh.position.copy(pos).addScaledVector(it.ex, (1 - easeOut(k)) * 1.0 + api.ex * easeOut(k)); }, 0); } else it.mesh.position.copy(it.home).addScaledVector(it.ex, api.ex); }
          else if (!vis && it.vis) { it.vis = false; it.mesh.visible = false; }
        });
      },
      setHighlight(i) { const set = i === null || i === undefined ? null : new Set([].concat(i)); api.hl = set; items.forEach((it, k) => { it.mat.opacity = !set ? 1 : (set.has(k) ? 1 : .2); it.mat.emissiveIntensity = set && set.has(k) ? .45 : 0; it.mat.depthWrite = it.mat.opacity > .5; }); },
      pinPos(i) { return it2w(items[i]); },
      dispose() { parent.remove(g); },
    };
    const it2w = it => it.mesh.getWorldPosition(new THREE.Vector3());
    return api;
  }

  /* ───────── plano de corte em 3D ───────── */
  buildSheet(parent, nestRes, idx, matKey) {
    const g = new THREE.Group(); parent.add(g); const sh = nestRes.sheets[idx]; const S = .001; const items = [];
    const slab = this.box(SHEET.W * S, .018, SHEET.H * S, matKey === 'BR' ? 0xd8d4cb : 0x8b6b4b, { rough: .8, op: .55, shadow: false }); g.add(slab);
    g.add(this.at(this.box(SHEET.W * S + .3, .06, SHEET.H * S + .3, 0x2a332d, { rough: .9 }), 0, -.05, 0));
    const trim = 10;
    if (!sh) return { group: g, items, dispose: () => parent.remove(g) };
    sh.items.forEach((p, i) => {
      const mod = modBy(p.mod), w = p.w * S, d = p.h * S;
      const col = new THREE.Color(mod.col);
      const mesh = this.box(w, .02, d, matKey === 'BR' ? 0xf1eee8 : FIN[p.fin].color, { rough: .6, edge: true, edgeColor: 0x000000 });
      mesh.material.color.lerp(col, .38);
      mesh.position.set((p.x + trim + p.w / 2) * S - SHEET.W * S / 2, .019, (p.y + trim + p.h / 2) * S - SHEET.H * S / 2);
      const lab = this.partLabel(`${mod.n.split(' ')[0].slice(0, 6)} ${p.id}`); const pl = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * .9, .5), Math.min(w * .9, .5) * .22), new THREE.MeshBasicMaterial({ map: lab, transparent: true, depthWrite: false })); pl.rotation.x = -Math.PI / 2; pl.position.y = .0115; if (p.rot !== (p.w < p.h) && d > w) pl.rotation.z = Math.PI / 2; if (d > w * 1.4) pl.rotation.z = Math.PI / 2;
      mesh.add(pl); mesh.scale.y = .01; g.add(mesh); items.push({ mesh, p, i });
      this.anim(.45, k => { mesh.scale.y = Math.max(.01, easeOut(k)); }, .15 + i * .07);
    });
    return { group: g, items, dispose: () => parent.remove(g) };
  }
  partLabel(txt) {
    this._lab ||= {}; if (this._lab[txt]) return this._lab[txt];
    return this._lab[txt] = World.canvasTex(256, 56, (g, w, h) => { g.fillStyle = 'rgba(16,21,19,.72)'; g.fillRect(0, 0, w, h); g.fillStyle = '#efc493'; g.font = '700 30px "DM Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2); });
  }

  /* ───────── fábrica ───────── */
  #factory() {
    const F = this.fab = new THREE.Group(); this.scene.add(F); this.stn = {}; this.crewFigs = {};
    F.add(this.at(this.box(34, .1, 10, 0x262b27, { rough: 1 }), 22.5, -.07, 0));
    for (let z of [-4.9, 4.9]) F.add(this.at(this.box(34, .005, .08, 0xe0b341, { rough: .6 }), 22.5, -.015, z));
    const col = { almox: 0x8ea190, corte: 0xc88b55, fita: 0xbb9a68, furo: 0xc97858, monta: 0x7a9c85, qa: 0xefc493, exped: 0xd9c19a };
    const cn = Object.keys(ST);
    for (const [i, k] of cn.entries()) {
      const [x] = ST[k], g = new THREE.Group(); g.position.set(x, 0, 0); F.add(g);
      const pad = this.box(4.1, .03, 6.2, 0x303832, { rough: 1, shadow: false }); pad.position.y = .0; g.add(pad);
      const ed = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4.1, .03, 6.2)), new THREE.LineBasicMaterial({ color: col[k] })); g.add(ed);
      const nm = this.badge(`${i + 1} · ${ST_NAME[k]}`, '#' + col[k].toString(16).padStart(6, '0'), .2); nm.position.set(0, 3.2, 3.4); g.add(nm);
      const pole = this.cyl(.03, 1.9, 0x444a46); pole.position.set(-1.9, .95, 3); g.add(pole);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), new THREE.MeshStandardMaterial({ color: 0x3a4a40, emissive: 0x000000 })); lamp.position.set(-1.9, 2, 3); g.add(lamp);
      if (i < cn.length - 1) for (let a = 0; a < 3; a++) { const ar = new THREE.Mesh(new THREE.ConeGeometry(.16, .4, 3), new THREE.MeshStandardMaterial({ color: 0xc88b55, emissive: 0x6a4020 })); ar.rotation.z = -Math.PI / 2; ar.rotation.y = 0; ar.position.set(2.6 + a * .5 - .2, .03, 3.9); ar.scale.set(1, 1, .3); g.add(ar); }
      this.stn[k] = { g, lamp, anim: null, active: false };
      this.crewFigs[k] = [];
    }
    this.#mAlmox(); this.#mCorte(); this.#mFita(); this.#mFuro(); this.#mMonta(); this.#mQa(); this.#mExped(); this.#tokens();
    this.setCrew({ corte: 2, fita: 2, furo: 1, monta: 2, qa: 1, exped: 2, almox: 1 });
  }
  #stack(g, x, z, n, color, sc = .6) { const w = SHEET.W * .001 * sc, d = SHEET.H * .001 * sc; g.add(this.at(this.box(w + .1, .12, d + .1, 0x6a5a45, { rough: 1 }), x, .06, z)); for (let i = 0; i < n; i++) g.add(this.at(this.box(w, .035, d, color, { rough: .8, edge: true }), x, .15 + i * .04, z)); }
  #mAlmox() {
    const g = this.stn.almox.g;
    this.#stack(g, -.4, -1.9, 9, 0x7a5236); this.#stack(g, -.4, -.5, 8, 0xb5703c); this.#stack(g, -.4, .9, 5, 0xe9e6df);
    // prateleira de ferragens e fitas
    g.add(this.at(this.box(.6, 2, 3.6, 0x4a504c, { rough: .7 }), 1.6, 1, 0)); const cols = [0x7a5236, 0xb5703c, 0xefc493, 0x8ea190];
    for (let r = 0; r < 4; r++) { for (let j = 0; j < 4; j++) { const c = this.cyl(.17, .1, cols[j % 4], { seg: 20 }); c.rotation.z = Math.PI / 2; c.position.set(1.2, .35 + r * .5, -1.3 + j * .8); g.add(c); } }
    for (let i = 0; i < 6; i++) g.add(this.at(this.box(.35, .2, .45, [0xc8a574, 0x9aa0a4, 0x3b6ea5][i % 3], { edge: true }), 1.6, 2.1 + .01, -1.4 + i * .55));
    // bancada de inspeção de recebimento (Q1)
    g.add(this.at(this.box(1.2, .8, .8, 0x8a6a4a, { rough: .6 }), 1.3, .4, 2.4)); g.add(this.at(this.box(.12, .02, .36, 0xb9bec2, { metal: .7, rough: .3 }), 1.1, .81, 2.4));
    const qb = this.badge('Q1 · Recebimento', '#efc493', .2); qb.position.set(1.3, 1.5, 2.4); g.add(qb);
    this.stn.almox.anim = (t, on) => { };
  }
  #mCorte() {
    const g = this.stn.corte.g; const table = this.box(3.4, .85, 2.5, 0x4a504c, { rough: .7, metal: .2 }); table.position.y = .43; g.add(table);
    const sheet = this.box(2.7, .04, 1.8, 0x7a5236, { rough: .8, edge: true }); sheet.position.y = .88; g.add(sheet); this.sawSheet = sheet;
    const bridge = new THREE.Group(); const bar = this.box(.14, .14, 2.8, 0xc88b55, { rough: .5, metal: .3 }); bar.position.y = 1.4; bridge.add(bar);
    for (const z of [-1.3, 1.3]) bridge.add(this.at(this.box(.2, .55, .2, 0x303532), 0, 1.15, z));
    const blade = this.cyl(.22, .015, 0xdfe3e5, { metal: .9, rough: .25, seg: 40 }); blade.rotation.x = Math.PI / 2; blade.position.set(0, 1.0, 0); bridge.add(blade);
    g.add(bridge); this.sawBridge = bridge; this.sawBlade = blade;
    const cutps = []; for (let i = 0; i < 5; i++) { const p = this.box(.5, .045, .5 + (i % 2) * .3, 0xb5703c, { edge: true }); p.position.set(-1.6, .92, -1.0 + i * .5); p.visible = false; g.add(p); cutps.push(p); } this.sawParts = cutps;
    const panel = this.box(.6, 1.1, .4, 0x1d2420, { rough: .5 }); panel.position.set(1.9, .95, 1.5); g.add(panel); g.add(this.at(this.box(.5, .3, .02, 0x7ad6a0, { em: 0x2a6a4a }), 1.9, 1.2, 1.71));
    const qb = this.badge('Q2 · 1ª peça', '#efc493', .2); qb.position.set(1.9, 2.0, 1.5); g.add(qb);
    this.stn.corte.anim = (t, on) => {
      this.sawBridge.position.x = on ? Math.sin(t * 1.2) * 1.2 : 0; this.sawBlade.rotation.y += on ? .5 : 0;
      this.sawParts.forEach((p, i) => { p.visible = on; if (on) p.position.x = -1.6 + (((t * .4 + i * .2) % 1)) * 1.1 - 0; });
    };
  }
  #mFita() {
    const g = this.stn.fita.g; g.add(this.at(this.box(3.8, .9, 1.1, 0x3f4642, { rough: .5, metal: .3 }), 0, .45, 0));
    g.add(this.at(this.box(3.8, .16, 1.1, 0x5e6a64, { rough: .4, metal: .4, edge: true }), 0, 1.0, 0)); g.add(this.at(this.box(3.9, .02, .5, 0x1d2420), 0, 1.1, 0));
    for (let i = 0; i < 3; i++) g.add(this.at(this.box(.5, .5, .5 + .1, 0x303532, { edge: true }), -1.2 + i * 1.2, 1.37, 0));
    const pot = this.cyl(.25, .3, 0xe08a30, { em: 0x7a3a0a }); pot.position.set(-1.2, 1.78, 0); g.add(pot);
    for (let i = 0; i < 2; i++) { const r = this.cyl(.28, .08, i ? 0xb5703c : 0x7a5236, { seg: 24 }); r.rotation.x = Math.PI / 2; r.position.set(1.9, 1.3 + i * .55, .9); g.add(r); }
    this.fitaParts = []; for (let i = 0; i < 5; i++) { const p = this.box(.55, .02, .32, 0x7a5236, { edge: true }); p.position.set(-1.9, 1.13, 0); p.add(this.at(this.box(.55, .02, .02, 0xf3e3c6), 0, 0, .17)); g.add(p); this.fitaParts.push(p); }
    const qb = this.badge('Q3 · Bordas', '#efc493', .2); qb.position.set(0, 2.4, 1.6); g.add(qb);
    this.stn.fita.anim = (t, on) => this.fitaParts.forEach((p, i) => { p.visible = true; p.position.x = on ? -1.9 + (((t * .22 + i / 5) % 1)) * 3.8 : -1.9 + i * .9; });
  }
  #mFuro() {
    const g = this.stn.furo.g; g.add(this.at(this.box(3.2, .8, 1.8, 0x4a504c, { rough: .6, metal: .2 }), 0, .4, 0));
    this.cncPanel = this.box(1.8, .03, .9, 0xb5703c, { edge: true }); this.cncPanel.position.set(0, .82, 0); g.add(this.cncPanel);
    this.holes = []; for (let i = 0; i < 12; i++) { const h = this.cyl(.028, .005, 0x1a1210, { seg: 12 }); h.position.set(-.8 + (i % 6) * .32, .84, -.25 + Math.floor(i / 6) * .5); h.visible = false; g.add(h); this.holes.push(h); }
    for (const z of [-1.1, 1.1]) g.add(this.at(this.box(.22, 1.9, .22, 0x2f3733), 0, .95, z)); g.add(this.at(this.box(.22, .22, 2.4, 0x2f3733), 0, 1.95, 0));
    this.cncHead = new THREE.Group(); const hd = this.box(.35, .4, .35, 0xc97858, { rough: .5, metal: .3 }); hd.position.y = 1.6; const bit = this.cyl(.015, .5, 0xdfe3e5, { metal: .9 }); bit.position.y = 1.2; this.cncHead.add(hd, bit); g.add(this.cncHead);
    const qb = this.badge('Q4 · Gabarito', '#efc493', .2); qb.position.set(0, 2.9, 1.8); g.add(qb);
    this.stn.furo.anim = (t, on) => {
      const k = on ? (t * .3) % 1 : 0; this.cncHead.position.set(on ? -.8 + (Math.floor(k * 12) % 6) * .32 : 0, 0, on ? -.25 + Math.floor(k * 2) * .5 : 0);
      this.cncHead.position.y = on ? Math.abs(Math.sin(t * 9)) * -.08 : 0; this.holes.forEach((h, i) => h.visible = on ? i <= Math.floor(k * 12) : i < 12 && !on ? false : false);
    };
  }
  #mMonta() {
    const g = this.stn.monta.g; g.add(this.at(this.box(3.0, .8, 1.7, 0x8a6a4a, { rough: .6 }), 0, .4, 0)); g.add(this.at(this.box(3.0, .05, 1.7, 0x2a332d, { rough: .9 }), 0, .82, 0));
    this.asmHolder = new THREE.Group(); this.asmHolder.position.set(0, .85, 0); g.add(this.asmHolder);
    g.add(this.at(this.box(.5, .08, .12, 0xe0b341), 1.1, .9, .6)); g.add(this.at(this.box(.1, .22, .12, 0xe0b341), 1.2, .8, .6));
    for (let i = 0; i < 3; i++) g.add(this.at(this.box(.3, .1, .2, [0xb9bec2, 0xc8a574, 0x3b6ea5][i], { edge: true }), -1.2 + i * .4, .9, .7));
    const qb = this.badge('Q5 · Esquadro/folgas', '#efc493', .2); qb.position.set(0, 2.6, 1.4); g.add(qb);
    this.stn.monta.anim = (t, on) => { this.asmHolder.rotation.y = on ? Math.sin(t * .6) * .12 : 0; };
  }
  #mQa() {
    const g = this.stn.qa.g; g.add(this.at(this.box(3.0, .8, 1.6, 0xd9d6cf, { rough: .5 }), 0, .4, 0)); g.add(this.at(this.box(2.9, .04, 1.5, 0xf5f4ef, { rough: .3 }), 0, .82, 0));
    this.qaHolder = new THREE.Group(); this.qaHolder.position.set(-.3, .86, 0); g.add(this.qaHolder);
    const lamp = this.box(2.4, .06, .5, 0xffffff, { em: 0xfff1de, shadow: false }); lamp.position.set(0, 2.5, 0); g.add(lamp); for (const x of [-1, 1]) g.add(this.at(this.cyl(.02, 1.7, 0x555b57), x, 1.65, -.2));
    g.add(this.at(this.box(.4, .02, .4, 0x2a332d), 1.2, .86, .5)); g.add(this.at(this.box(.4, .02, .06, 0x2a332d), 1.2, .87, .32)); g.add(this.at(this.box(.06, .02, .4, 0x2a332d), 1.03, .87, .5));
    const mon = this.box(.9, .55, .06, 0x15181a, { rough: .2 }); mon.position.set(1.0, 1.4, -.7); g.add(mon); g.add(this.at(this.box(.8, .45, .01, 0x7ad6a0, { em: 0x1c5a3a }), 1.0, 1.4, -.66));
    const qb = this.badge('Q6 · FIQ', '#efc493', .2); qb.position.set(0, 3.1, 0); g.add(qb);
    this.qaOk = this.badge('FIQ ✔ conforme', '#7a9c85', .2); this.qaOk.position.set(-.3, 2.1, 0); this.qaOk.visible = false; g.add(this.qaOk);
    this.stn.qa.anim = (t, on) => { this.qaOk.visible = on; lamp.material.emissiveIntensity = on ? 1 : .6; };
  }
  #mExped() {
    const g = this.stn.exped.g; g.add(this.at(this.box(2.2, .14, 1.6, 0x8a6a4a, { rough: .9, edge: true }), 0, .1, 0));
    const wrapGroup = new THREE.Group(); const pk = this.box(1.2, .88, .66, 0xb98f5b, { edge: true }); pk.position.y = .64; wrapGroup.add(pk);
    const st = this.box(1.26, .94, .72, 0xdff3ff, { op: .22, shadow: false, rough: .1 }); st.position.y = .64; wrapGroup.add(st); wrapGroup.add(this.at(this.box(.3, .2, .01, 0xfffdf8), .3, .8, .34)); g.add(wrapGroup);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.95, .03, 8, 40), new THREE.MeshStandardMaterial({ color: 0xdff3ff, transparent: true, opacity: .5 })); ring.rotation.x = Math.PI / 2; ring.position.y = .3; g.add(ring); this.wrapRing = ring;
    for (let i = 0; i < 3; i++) g.add(this.at(this.box(.9, .7, .5, 0xb98f5b, { edge: true }), 1.5, .45 + i * .72, -1.6 + 0)); // volumes empilhados
    const qb = this.badge('Q7 · Conferência', '#efc493', .2); qb.position.set(0, 2.4, 1.2); g.add(qb);
    this.stn.exped.anim = (t, on) => { ring.position.y = on ? .3 + (Math.sin(t * 1.4) * .5 + .5) * .7 : .3; ring.visible = on; wrapGroup.rotation.y = on ? t * .5 : 0; };
  }
  #tokens() {
    const g = this.tokens = new THREE.Group(); g.visible = false; this.scene.add(g); this.tokMap = {};
    MODS.forEach(m => { const b = new THREE.Group(); b.add(this.box(.55, .34, .34, new THREE.Color(m.col).getHex(), { edge: true })); const l = this.badge(m.n.split(' ')[0].slice(0, 6) + (m.n.split(' ')[1] ? ' ' + m.n.split(' ')[1].slice(0, 3) : ''), m.col, .16); l.position.y = .4; b.add(l); b.position.set(...ST.almox); b.userData.target = new THREE.Vector3(...ST.almox); g.add(b); this.tokMap[m.k] = b; });
  }
  setTokens(sched, t) {
    const stOf = { saw: 'corte', edge: 'fita', cnc: 'furo', asm: 'monta', qa: 'qa', pack: 'exped' };
    const q = {}; const states = {};
    for (const k of Object.keys(this.tokMap)) {
      const ops = sched.ops.filter(o => o.mod === k).sort((a, b) => a.s - b.s); let st = 'almox', sub = 0, state = 'wait';
      const last = ops[ops.length - 1];
      if (t >= last.e) { st = 'exped'; state = 'done'; sub = 1; }
      else for (const o of ops) { if (t >= o.s && t < o.e) { st = stOf[o.res]; sub = o.w ?? 0; state = 'work'; break; } else if (t >= o.e) { st = stOf[o.res]; state = 'queue'; } }
      if (state === 'queue') { const idx = ops.findIndex(o => t < o.s); const next = ops[idx]; if (next) { st = stOf[next.res]; state = 'wait-' + st; } }
      q[st] = (q[st] || 0); const n = q[st]++; states[k] = state;
      const [x, , z] = ST[st]; const tgt = new THREE.Vector3(x - 1.2 + (n % 3) * .85, .4 + Math.floor(n / 6) * .4 + (state === 'work' ? .85 : 0), -2.2 + Math.floor((n % 6) / 3) * 1.1 + (state === 'work' ? 1.4 : 0) + (st === 'monta' ? sub * .6 : 0) + (state === 'done' ? 2 : 0));
      this.tokMap[k].userData.target.copy(tgt); this.tokMap[k].children[0].material.emissive?.setHex(state === 'work' ? 0x6a4020 : 0x000000);
    }
    return states;
  }
  setCrew(map) {
    const roles = { almox: 0x3b6ea5, corte: 0xc88b55, fita: 0xbb9a68, furo: 0xc97858, monta: 0x7a9c85, qa: 0xefc493, exped: 0xd9c19a };
    const slots = { almox: [[-1.8, 2.6]], corte: [[2.2, .9], [-2.2, 1.4], [2.2, -.9]], fita: [[-2, 1.2], [2, 1.2], [0, 1.2]], furo: [[1.5, 1.4], [-1.6, 1.4]], monta: [[-.6, 1.2], [.6, 1.2], [1.6, 0], [-1.6, 0]], qa: [[-.3, 1.2], [.6, 1.3]], exped: [[-1.3, 1.1], [1.3, 1.1]] };
    for (const [k, n] of Object.entries(map)) {
      const g = this.stn[k].g, figs = this.crewFigs[k];
      while (figs.length < Math.min(n, slots[k].length)) { const f = this.figure(roles[k]); const [x, z] = slots[k][figs.length]; f.position.set(x, 0, z); f.rotation.y = Math.PI; g.add(f); figs.push(f); }
      figs.forEach((f, i) => f.visible = i < n);
    }
  }
  setActive(k) {
    this.stActive = k;
    for (const [n, s] of Object.entries(this.stn)) { s.active = n === k; s.lamp.material.color.setHex(n === k ? 0x7ad6a0 : 0x3a4a40); s.lamp.material.emissive.setHex(n === k ? 0x2a8a5a : 0x000000); }
  }
  #animateFactory(t) {
    for (const [k, s] of Object.entries(this.stn)) s.anim?.(t, s.active || this.allActive);
    for (const b of Object.values(this.tokMap || {})) b.position.lerp(b.userData.target, .08);
  }
  stationPos(k, o = [0, 0, 0]) { return new THREE.Vector3(ST[k][0] + o[0], o[1], o[2]); }
  occluders() { return [this.room, this.show, this.fab].filter(o => o.visible); }
  isOccluded(pos) {
    const cam = this.camera.position, dir = pos.clone().sub(cam), dist = dir.length(); dir.normalize(); this.raycaster.set(cam, dir); this.raycaster.far = dist - .2;
    return this.raycaster.intersectObjects(this.occluders(), true).some(h => h.object.isMesh && h.object.visible && h.object.material && (h.object.material.opacity ?? 1) > .6 && !h.object.material.map?.isCanvasTexture);
  }
}
