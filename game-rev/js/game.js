// Núcleo: estado da partida, pontuação, espera por quadros e componentes de interface.
import { LABEL, KEYTXT } from './input.js';

export const $ = (s, r = document) => r.querySelector(s);
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
export const MAX = { dec: 300, seg: 200, ras: 200, cus: 150, pra: 150 };
export const CAT = { dec: 'Decisão técnica', seg: 'Segurança', ras: 'Rastreabilidade', cus: 'Custo', pra: 'Prazo e sustentabilidade' };
export class Abort extends Error { }

export const G = {
  input: null, audio: null, world: null, run: null, waiters: new Set(), paused: false, phase: 0, session: 0,

  newRun(short) {
    this.run = { short, lost: { dec: 0, seg: 0, ras: 0, cus: 0, pra: 0 }, errors: [], photos: new Set(), labels: [true, true, true, true], damaged: false, veh: 'van', helperUsed: false, time: [0, 0, 0], clock: 0, extraCost: 0 };
    this.updateScore();
  },
  penalty(cat, pts, msg, quiet) {
    const r = this.run; if (!r) return; r.lost[cat] = Math.min(MAX[cat], r.lost[cat] + pts); r.errors.push({ cat, pts, msg }); this.updateScore();
    if (!quiet) { this.toast(`<b>−${pts} · ${CAT[cat]}</b><br>${msg}`, 'bad', 5); this.audio.sfx('error'); }
  },
  score() { return Object.keys(MAX).reduce((t, k) => t + MAX[k] - this.run.lost[k], 0); },
  updateScore() { $('#score').textContent = this.run ? this.score() : '—'; },

  /* ───────── espera por quadros ───────── */
  until(fn) { return new Promise((res, rej) => this.waiters.add({ fn, res, rej })); },
  wait(sec) { let t = 0; return this.until(dt => ((t += dt) >= sec ? true : undefined)); },
  tick(dt) {
    for (const w of [...this.waiters]) {
      if (!this.waiters.has(w)) continue; let v;
      try { v = w.fn(dt); } catch (e) { this.waiters.delete(w); w.rej(e); continue; }
      if (v !== undefined) { this.waiters.delete(w); this.input.consume(); w.res(v); }
    }
  },
  abort() { const list = [...this.waiters]; this.waiters.clear(); this.session++; list.forEach(w => w.rej(new Abort())); },

  /* ───────── teclas na tela ───────── */
  key(a) { return `<kbd class="k k-${a}">${LABEL[a]}</kbd><i class="kt">${KEYTXT[a]}</i>`; },
  legend(items) { $('#legend').innerHTML = items.map(([a, t]) => `<span>${[].concat(a).map(x => x === 'dpad' ? '<kbd class="k">✚</kbd><i class="kt">Setas</i>' : this.key(x)).join('')}<em>${t}</em></span>`).join(''); },
  prompt(html) { const p = $('#prompt'); if (p.dataset.h === (html || '')) return; p.dataset.h = html || ''; p.innerHTML = html || ''; p.classList.toggle('show', !!html); },
  toast(html, kind = 'info', sec = 3.5) { const t = el('div', `toast-g ${kind}`, html); $('#toasts').append(t); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); setTimeout(() => t.remove(), sec * 1000); },
  objective(kicker, title, text, say) {
    $('#obj').innerHTML = `<div class="kicker">${kicker}</div><h2 class="serif">${title}</h2><p>${text}</p>`; if (say !== false) this.audio.say(`${title}. ${text}`); this.input.lastActivity = performance.now(); this.hint = null;
  },
  checklist(items) { const html = items.map(([done, t]) => `<li class="${done === true ? 'done' : done === 'now' ? 'now' : done === 'miss' ? 'miss' : ''}">${t}</li>`).join(''); const c = $('#check'); if (c.dataset.h !== html) { c.dataset.h = html; c.innerHTML = html; } },
  belt(tools, i) { const b = $('#belt'), html = tools ? `<div class="belt-t">${this.key('L')} ferramenta ${this.key('R')}</div>` + tools.map((t, k) => `<span class="${k === i ? 'on' : ''}">${t}</span>`).join('') : ''; if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; } },
  setPhase(n) { this.phase = n; document.querySelectorAll('.step-pill').forEach((p, i) => { p.classList.toggle('active', i + 1 === n); p.classList.toggle('done', i + 1 < n); }); },

  /* ───────── menu em cartão: direcional escolhe, B confirma ───────── */
  menu({ kicker = '', title = '', html = '', options, cols = 1, cancel = false, multi = false, confirm = 'Confirmar', wide = false, side = false, start = 0, say }) {
    const ov = $('#overlay'); ov.innerHTML = ''; ov.classList.add('show'); ov.classList.toggle('side', side);
    const card = el('div', 'card-g' + (wide ? ' wide' : ''), `<div class="kicker">${kicker}</div><h2 class="serif">${title}</h2><div class="card-body-g">${html}</div>`);
    const grid = el('div', 'opts'); grid.style.gridTemplateColumns = `repeat(${cols},1fr)`; card.append(grid); ov.append(card);
    const list = options.slice(); if (multi) list.push({ label: confirm, value: '__ok', primary: true });
    const sel = new Set(); let i = start, clicked = -1;
    const btns = list.map((o, k) => { const b = el('button', 'opt' + (o.primary ? ' primary' : ''), `<b>${o.label}</b>${o.sub ? `<small>${o.sub}</small>` : ''}`); b.type = 'button'; b.onclick = () => { i = k; clicked = k; b.blur(); }; b.onmouseenter = () => { i = k; paint(); }; grid.append(b); return b; });
    const paint = () => btns.forEach((b, k) => { b.classList.toggle('sel', k === i); b.classList.toggle('on', sel.has(list[k].value)); }); paint();
    card.append(el('div', 'card-hint', `${this.key('B')} ${multi ? 'marcar / confirmar' : 'escolher'}${cancel ? ` · ${this.key('A')} voltar` : ''}`));
    if (say) this.audio.say(say);
    const close = v => { ov.classList.remove('show', 'side'); ov.innerHTML = ''; return v; };
    return this.until(() => {
      const I = this.input, n = list.length; let d = 0;
      if (I.pressed('up')) d = -cols; if (I.pressed('down')) d = cols; if (I.pressed('left')) d = -1; if (I.pressed('right')) d = 1;
      if (d) { i = ((i + d) % n + n) % n; this.audio.sfx('move'); paint(); btns[i].scrollIntoView({ block: 'nearest' }); }
      if (cancel && I.pressed('A')) { this.audio.sfx('back'); return close(null); }
      if (I.pressed('B') || clicked >= 0 || (I.pressed('start') && !this.phase)) {
        clicked = -1; const o = list[i]; this.audio.sfx('ok');
        if (multi) { if (o.value === '__ok') return close([...sel]); sel.has(o.value) ? sel.delete(o.value) : sel.add(o.value); paint(); return; }
        return close(o.value);
      }
    });
  },
  closeOverlay() { const ov = $('#overlay'); ov.classList.remove('show', 'side'); ov.innerHTML = ''; },
  async info(kicker, title, html, button = 'Continuar', say) { await this.menu({ kicker, title, html, options: [{ label: button, value: 1, primary: true }], say: say ?? `${title}. ${html}` }); this.audio.say(null); },

  async fade(fn) { const f = $('#fade'); f.classList.add('show'); await this.wait(.35); fn(); await this.wait(.1); f.classList.remove('show'); },
};

export const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
