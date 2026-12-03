// Entrada unificada: teclado + controle USB de Super Nintendo (Gamepad API), com calibração.
export const ACTIONS = ['up', 'down', 'left', 'right', 'B', 'Y', 'A', 'X', 'L', 'R', 'select', 'start'];
export const LABEL = { up: 'Cima', down: 'Baixo', left: 'Esquerda', right: 'Direita', B: 'B', Y: 'Y', A: 'A', X: 'X', L: 'L', R: 'R', select: 'SELECT', start: 'START' };
export const KEYTXT = { up: '↑ / W', down: '↓ / S', left: '← / A', right: '→ / D', B: 'Espaço', Y: 'F', A: 'Backspace', X: 'E', L: 'Q', R: 'R', select: 'H', start: 'Enter' };

const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'B', KeyK: 'B', KeyF: 'Y', KeyJ: 'Y', Backspace: 'A', KeyL: 'A', Escape: 'A', KeyE: 'X', KeyI: 'X', KeyQ: 'L', KeyR: 'R',
  KeyH: 'select', Tab: 'select', ShiftRight: 'select', Enter: 'start', NumpadEnter: 'start', KeyP: 'start', KeyM: 'mute',
};

const STORE = 'rotareversa.pad.v1';
// mapeamento padrão do navegador (posição física = layout SNES: baixo=B, direita=A, esquerda=Y, cima=X)
const STANDARD = { B: { b: 0 }, A: { b: 1 }, Y: { b: 2 }, X: { b: 3 }, L: { b: 4 }, R: { b: 5 }, select: { b: 8 }, start: { b: 9 }, up: { b: 12 }, down: { b: 13 }, left: { b: 14 }, right: { b: 15 } };
// controles SNES USB genéricos mais comuns: botões X,A,B,Y,L,R,-,-,SELECT,START e direcional nos eixos 0/1
const GENERIC = { X: { b: 0 }, A: { b: 1 }, B: { b: 2 }, Y: { b: 3 }, L: { b: 4 }, R: { b: 5 }, select: { b: 8 }, start: { b: 9 }, up: { a: 1, s: -1 }, down: { a: 1, s: 1 }, left: { a: 0, s: -1 }, right: { a: 0, s: 1 } };

export class Input {
  constructor() {
    this.keys = new Set(); this.queue = new Set(); this.padNow = new Set(); this.edge = new Set(); this.pad = null; this.map = null; this.lastDevice = 'teclado';
    this.lastActivity = performance.now(); this.onGesture = null; this.onPadChange = null;
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      this.onGesture?.();
      const a = KEYS[e.code]; if (!a) return;
      e.preventDefault(); this.keys.add(e.code); this.lastDevice = 'teclado'; this.lastActivity = performance.now();
      if (!e.repeat) this.queue.add(a);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    addEventListener('pointerdown', () => { this.onGesture?.(); this.lastActivity = performance.now(); });
    addEventListener('gamepadconnected', e => this.onPadChange?.(true, e.gamepad.id));
    addEventListener('gamepaddisconnected', e => this.onPadChange?.(false, e.gamepad.id));
  }
  rawPad() { const list = navigator.getGamepads ? [...navigator.getGamepads()] : []; return list.find(p => p && p.connected) || null; }
  saved() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } }
  mapFor(p) { return this.saved()[p.id] || (p.mapping === 'standard' ? STANDARD : GENERIC); }
  saveMap(id, map) { const all = this.saved(); all[id] = map; try { localStorage.setItem(STORE, JSON.stringify(all)); } catch { } this.pad = null; }
  static bind(p, m) { if (!m) return false; if (m.b !== undefined) return !!p.buttons[m.b]?.pressed; return (p.axes[m.a] ?? 0) * m.s > .6; }
  // chamado uma vez por quadro
  update() {
    const p = this.rawPad(), now = new Set();
    if (p) {
      if (this.pad !== p.id) { this.pad = p.id; this.map = this.mapFor(p); }
      for (const a of ACTIONS) if (Input.bind(p, this.map[a])) now.add(a);
    } else this.pad = null;
    this.edge = new Set(this.queue); this.queue.clear();
    for (const a of now) if (!this.padNow.has(a)) { this.edge.add(a); this.lastDevice = 'controle'; }
    if (now.size) this.lastActivity = performance.now();
    this.padNow = now;
  }
  pressed(a) { return this.edge.has(a); }
  held(a) { if (this.padNow.has(a)) return true; for (const k of this.keys) if (KEYS[k] === a) return true; return false; }
  axis() { return { x: (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0), y: (this.held('up') ? 1 : 0) - (this.held('down') ? 1 : 0) }; }
  consume() { this.edge.clear(); }
  idleSeconds() { return (performance.now() - this.lastActivity) / 1000; }
  // leitura crua para calibração: devolve o primeiro botão/eixo acionado em relação à base
  snapshot() { const p = this.rawPad(); return p ? { id: p.id, b: p.buttons.map(b => b.pressed), a: [...p.axes] } : null; }
  static diff(base, cur) {
    for (let i = 0; i < cur.b.length; i++) if (cur.b[i] && !base.b[i]) return { b: i };
    for (let i = 0; i < cur.a.length; i++) { const v = cur.a[i], d = v - (base.a[i] ?? 0); if (Math.abs(v) > .6 && Math.abs(v) <= 1.05 && Math.abs(d) > .6) return { a: i, s: Math.sign(v) }; }
    return null;
  }
  static neutral(base, cur) { return cur.b.every((v, i) => !v || base.b[i]) && cur.a.every((v, i) => Math.abs(v - (base.a[i] ?? 0)) < .4); }
}
