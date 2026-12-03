// Áudio: leitor de arquivos .mid + sintetizador WebAudio, efeitos sonoros e narração em português.
export function parseMidi(buf) {
  const d = new DataView(buf); let p = 0;
  const u8 = () => d.getUint8(p++), u16 = () => { const v = d.getUint16(p); p += 2; return v; }, u32 = () => { const v = d.getUint32(p); p += 4; return v; };
  const tag = () => String.fromCharCode(u8(), u8(), u8(), u8());
  const vlq = () => { let v = 0, b; do { b = u8(); v = (v << 7) | (b & 127); } while (b & 128); return v; };
  if (tag() !== 'MThd') throw new Error('arquivo .mid inválido');
  const hlen = u32(); u16(); const ntr = u16(), div = u16(); p = 8 + hlen;
  if (div & 0x8000) throw new Error('divisão SMPTE não suportada');
  const raw = [], tempos = [[0, 500000]]; let endTick = 0;
  for (let t = 0; t < ntr; t++) {
    const id = tag(), len = u32(), end = p + len; if (id !== 'MTrk') { p = end; continue; }
    let tick = 0, status = 0;
    while (p < end) {
      tick += vlq(); let b = d.getUint8(p);
      if (b & 128) { p++; if (b < 0xf0) status = b; } else b = status;
      if (b === 0xff) { const type = u8(), n = vlq(); if (type === 0x51) tempos.push([tick, (d.getUint8(p) << 16) | (d.getUint8(p + 1) << 8) | d.getUint8(p + 2)]); p += n; }
      else if (b === 0xf0 || b === 0xf7) { const n = vlq(); p += n; }
      else { const hi = b & 0xf0, ch = b & 15, a = u8(), c = (hi === 0xc0 || hi === 0xd0) ? 0 : u8(); raw.push({ tick, hi, ch, a, c, t: t }); }
    }
    endTick = Math.max(endTick, tick); p = end;
  }
  tempos.sort((a, b) => a[0] - b[0]);
  const sec = tick => { let s = 0, last = 0, us = 500000; for (const [tk, u] of tempos) { if (tk >= tick) break; s += (tk - last) / div * us / 1e6; last = tk; us = u; } return s + (tick - last) / div * us / 1e6; };
  raw.sort((a, b) => a.tick - b.tick);
  const prog = new Array(16).fill(0), open = new Map(), notes = [];
  for (const e of raw) {
    const k = e.ch * 128 + e.a;
    if (e.hi === 0xc0) prog[e.ch] = e.a;
    else if (e.hi === 0x90 && e.c > 0) { const n = { time: sec(e.tick), dur: .1, note: e.a, vel: e.c / 127, ch: e.ch, program: prog[e.ch] }; open.set(k, n); notes.push(n); }
    else if (e.hi === 0x80 || e.hi === 0x90) { const n = open.get(k); if (n) { n.dur = Math.max(.03, sec(e.tick) - n.time); open.delete(k); } }
  }
  return { notes, duration: sec(endTick) };
}

export class Audio {
  constructor() { this.ctx = null; this.songs = new Map(); this.current = null; this.wanted = null; this.musicOn = true; this.sfxOn = true; this.voiceOn = true; this.timer = null; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const x = this.ctx = new C();
    this.master = x.createDynamicsCompressor(); this.master.connect(x.destination);
    this.music = x.createGain(); this.music.gain.value = .34; this.music.connect(this.master);
    this.fx = x.createGain(); this.fx.gain.value = .5; this.fx.connect(this.master);
    const nb = x.createBuffer(1, x.sampleRate, x.sampleRate), ch = nb.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; this.noise = nb;
    if (this.wanted) this.play(this.wanted);
  }
  async preload(names) {
    await Promise.all(names.map(async n => { try { const r = await fetch(`audio/${n}.mid`); if (!r.ok) throw new Error(r.status); this.songs.set(n, parseMidi(await r.arrayBuffer())); } catch (e) { console.warn('MIDI não carregado:', n, e); } }));
  }
  play(name) {
    this.wanted = name;
    if (!this.ctx || (this.current?.name === name)) return;
    this.stop(); const song = this.songs.get(name); if (!song || !this.musicOn) return;
    const bus = this.ctx.createGain(); bus.connect(this.music);
    const c = this.current = { name, song, bus, start: this.ctx.currentTime + .08, i: 0 };
    const pump = () => {
      const horizon = this.ctx.currentTime + .35;
      for (;;) {
        if (c.i >= song.notes.length) { c.i = 0; c.start += song.duration; }
        const n = song.notes[c.i]; if (!n) break; const at = c.start + n.time; if (at > horizon) break;
        if (at > this.ctx.currentTime - .05) this.#voice(n, Math.max(at, this.ctx.currentTime), bus); c.i++;
      }
    };
    pump(); this.timer = setInterval(pump, 60);
  }
  stop() { clearInterval(this.timer); const c = this.current; if (!c) return; this.current = null; const t = this.ctx.currentTime; c.bus.gain.setTargetAtTime(0, t, .06); setTimeout(() => c.bus.disconnect(), 600); }
  setMusic(v) { this.musicOn = v; if (!v) this.stop(); else if (this.wanted) this.play(this.wanted); }
  duck(v) { if (this.ctx) this.music.gain.setTargetAtTime(v ? .12 : .34, this.ctx.currentTime, .15); }
  #env(g, t, a, peak, dur, rel) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(peak * .65, t + a, .12); g.gain.setTargetAtTime(0, t + dur, rel); }
  #voice(n, t, bus) {
    const x = this.ctx;
    if (n.ch === 9) return this.#drum(n.note, t, n.vel, bus);
    const f = 440 * Math.pow(2, (n.note - 69) / 12), o = x.createOscillator(), g = x.createGain(), lp = x.createBiquadFilter(); lp.type = 'lowpass';
    let a = .01, peak = n.vel * .22, rel = .06;
    const p = n.program;
    if (p >= 32 && p < 40) { o.type = 'triangle'; peak = n.vel * .5; lp.frequency.value = 900; }
    else if (p >= 8 && p < 16) { o.type = 'sine'; peak = n.vel * .3; rel = .18; lp.frequency.value = 6000; }
    else if (p >= 88) { o.type = 'sawtooth'; a = .25; peak = n.vel * .1; rel = .3; lp.frequency.value = 1100; }
    else { o.type = 'square'; peak = n.vel * .12; lp.frequency.value = 2600; }
    o.frequency.value = f; this.#env(g, t, a, peak, n.dur, rel); o.connect(lp); lp.connect(g); g.connect(bus); o.start(t); o.stop(t + n.dur + rel * 6);
  }
  #hiss(t, dur, peak, type, freq, bus) { const x = this.ctx, s = x.createBufferSource(), g = x.createGain(), fl = x.createBiquadFilter(); s.buffer = this.noise; fl.type = type; fl.frequency.value = freq; g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(fl); fl.connect(g); g.connect(bus); s.start(t, Math.random() * .4); s.stop(t + dur + .02); }
  #tone(t, f0, f1, dur, peak, type, bus) { const x = this.ctx, o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .02); }
  #drum(n, t, v, bus) { if (n === 36) this.#tone(t, 140, 45, .16, v * .8, 'sine', bus); else if (n === 38) { this.#hiss(t, .14, v * .35, 'bandpass', 1800, bus); this.#tone(t, 220, 160, .07, v * .2, 'triangle', bus); } else this.#hiss(t, .045, v * .22, 'highpass', 7000, bus); }
  sfx(name) {
    if (!this.ctx || !this.sfxOn) return; const t = this.ctx.currentTime, b = this.fx;
    const T = (at, f0, f1, d, p, ty = 'square') => this.#tone(t + at, f0, f1, d, p, ty, b), N = (at, d, p, ty, f) => this.#hiss(t + at, d, p, ty, f, b);
    ({
      move: () => T(0, 520, 520, .04, .12), ok: () => { T(0, 660, 660, .07, .2); T(.07, 990, 990, .12, .2); }, back: () => T(0, 440, 260, .1, .15),
      error: () => { T(0, 180, 150, .16, .3, 'sawtooth'); T(.18, 150, 110, .22, .3, 'sawtooth'); },
      photo: () => { N(0, .05, .6, 'highpass', 3000); N(.09, .07, .4, 'highpass', 2000); },
      drill: () => { for (let i = 0; i < 9; i++) T(i * .055, 150 + i * 14, 120, .06, .2, 'sawtooth'); N(0, .5, .12, 'bandpass', 1200); },
      tape: () => { for (let i = 0; i < 6; i++) N(i * .05, .06, .45, 'bandpass', 2500 + i * 300); },
      wrap: () => N(0, .45, .25, 'highpass', 4500), thud: () => { T(0, 110, 35, .3, .8, 'sine'); N(0, .12, .35, 'lowpass', 500); },
      crash: () => { N(0, .6, .8, 'lowpass', 1800); T(0, 90, 30, .5, .7, 'sine'); }, horn: () => { T(0, 330, 330, .5, .22, 'sawtooth'); T(0, 415, 415, .5, .2, 'sawtooth'); },
      brake: () => N(0, .35, .22, 'bandpass', 3200), sign: () => { N(0, .2, .2, 'bandpass', 4000); T(.22, 880, 1320, .18, .2, 'triangle'); },
      medal: () => [523, 659, 784, 1047].forEach((f, i) => T(i * .11, f, f, .22, .22, 'triangle')), dock: () => [0, .3, .6].forEach(a => T(a, 1100, 1100, .12, .16)),
    })[name]?.();
  }
  engine(speed) { // speed em m/s; null desliga
    if (!this.ctx) return;
    if (speed === null || !this.sfxOn) { if (this.eng) { this.eng.o.stop(); this.eng.o2.stop(); this.eng.g.disconnect(); this.eng = null; } return; }
    const x = this.ctx;
    if (!this.eng) { const o = x.createOscillator(), o2 = x.createOscillator(), g = x.createGain(), lp = x.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'square'; lp.type = 'lowpass'; lp.frequency.value = 340; o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(this.fx); g.gain.value = 0; o.start(); o2.start(); this.eng = { o, o2, g }; }
    const s = Math.abs(speed), gear = (s % 5.5) / 5.5, f = 42 + gear * 36 + s * 1.4;
    this.eng.o.frequency.setTargetAtTime(f, x.currentTime, .08); this.eng.o2.frequency.setTargetAtTime(f / 2 + 1.5, x.currentTime, .08); this.eng.g.gain.setTargetAtTime(.1 + s * .006, x.currentTime, .1);
  }
  say(text) {
    if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); if (!this.voiceOn || !text) { this.duck(false); return; }
    const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, '')); u.lang = 'pt-BR'; u.rate = 1.08; this.duck(true); u.onend = u.onerror = () => this.duck(false); speechSynthesis.speak(u);
  }
}
