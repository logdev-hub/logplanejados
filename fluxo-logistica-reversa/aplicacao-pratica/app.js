import * as THREE from 'three';
import { World, ZONES, zv, CLIENT_X, DEPOT_X } from './scene.js';
import { SC, DEST, VEH, plan, laudoMesa, laudoPrat, volume, money, money0, num } from './model.js';
import { STAGES, VIEWS, STATUS, QUIZ, SRC } from './content.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = h => String(h).replace(/<[^>]+>/g, '');
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

const S = {
  sc: 'mesa', stage: 0, hs: -1, auto: false, speed: 1, narr: false, seen: new Set(), visited: new Set(), timer: null, speaking: false,
  params: {}, P: null, dest: 'doacao', laudo: { empen: true, lasc: false, furo: false, fita: false, transp: false, umid: false, mont: false }, laudoM: { tampo: true, estrut: true, compl: true, umid: false, infest: false },
  app: { step: 0, motivo: 0, photos: [false, false, false], dia: 'Seg 08/12', janela: 'Manhã (8–12h)', done: false, dias: 12 },
  prep: 0, ship: 0, travel: 0, recv: 0, ocorr: {}, visit: new Set(), signed: false, quiz: {}, chk: new Set(),
};
let world, hsList = [], pins = [];
const val = (x, ...a) => typeof x === 'function' ? x(S, ...a) : x;
const sc = () => SC[S.sc];
const replan = () => { S.P = plan(S.sc, { ...S.params, dest: S.dest }); };
const pick = (a, b) => S.sc === 'mesa' ? a : b;
const laudo = () => S.sc === 'mesa' ? laudoMesa(S.laudoM) : laudoPrat(S.laudo);
const curDest = () => S.dest;

/* ───────── início ───────── */
async function init() {
  S.dest = 'doacao'; replan();
  world = new World($('#gl'), $('#stage')); buildStepper(); bindDock(); bindHud(); bindChoose();
  try { await world.load('maquete-escritorio.glb'); } catch (e) { console.error(e); $('#loading').classList.add('d-none'); $('#load-error').classList.remove('d-none'); return; }
  world.onFrame = updatePins; $('#loading').classList.add('hide');
  const m = location.hash.match(/e(\d+)(?:-(mesa|prat))?/);
  if (m && m[2]) { setCase(m[2], true); goStage(+m[1] < STAGES.length ? +m[1] : 0, -1, true); $('#choose').classList.add('d-none'); }
  else { world.setFocus(['__none__']); world.flyTo(VIEWS.room.pos, VIEWS.room.tgt, .01); }
}
function bindChoose() {
  $$('#choose [data-case]').forEach(b => b.onclick = () => { setCase(b.dataset.case, true); $('#choose').classList.add('d-none'); goStage(0); });
  $('#btn-case').onclick = () => { manual(); $('#choose').classList.remove('d-none'); };
}
function setCase(k, first) {
  S.sc = k; S.dest = k === 'mesa' ? 'doacao' : 'troca'; S.params = {}; S.prep = 0; S.ship = 0; S.deliv = 0; S.travel = 0; S.recv = 0; S.signed = false; S.visit = new Set(); S.app = { step: 0, motivo: 0, photos: [false, false, false], dia: 'Seg 08/12', janela: 'Manhã (8–12h)', done: false, dias: 12 }; S.seen = new Set(); S.visited = new Set(); S.ocorr = {};
  replan(); world.buildVolumes(k); world.prepDisassembly(SC[k].prefix); world.resetItem(); $('#btn-case span').textContent = SC[k].short;
}

/* ───────── cena por etapa ───────── */
const viewOf = (v, st) => { v = v || st.view; if (!arguments_ok(v, st)) return VIEWS.room; if (st && st.id === 'dest' && v.startsWith('zone:')) return zv(DEST[S.dest].zone); if (v.startsWith('zone:')) return zv(v.slice(5)); if (v === 'depot2') return zv('doca'); return VIEWS[v]; };
function arguments_ok(v, st) { return true; }
function applyScene(i) {
  const st = STAGES[i], w = world, c = sc();
  w.showPin(!!st.pin); w.truck.visible = st.truck !== undefined; if (st.truck !== undefined) w.setTruckU(i === 6 ? (S.travel > 0 ? 1 - S.travel / 100 : 1) : st.truck, i === 6 && S.travel > 0);
  if (i === 7) w.setTruckU(0, true);
  w.pinMarker.position.x = c.c[0]; w.pinMarker.position.z = c.c[2]; w.ring.position.x = c.c[0]; w.ring.position.z = c.c[2];
  w.helperF.visible = i === 4 || i === 5; w.helperF.position.set(CLIENT_X - 1.2, 0, 4.4); w.drvOut.visible = i === 4 || i === 5; w.drvOut.position.set(CLIENT_X + .4, 0, 6.1);
  // item na maquete
  w.resetItem();
  if (i === 5) { const t = S.prep; w.declutter(c.onTop, t >= 1 ? 1 : 0); w.disassemble(t >= 2 ? 1 : 0); if (t >= 3) { w.setItemHidden(c.prefix, true); } }
  if (i >= 9 && S.deliv >= 2) { w.resetItem(); } else if (i >= 6) { w.setItemHidden(c.prefix, true); w.setItemHidden(c.onTop, S.sc === 'prat' ? true : false); w.declutter(c.onTop, 1); }
  // volumes
  w.hideVolumes();
  const loc = volLocFor(i); if (loc) { w.moveVolumes(loc, .01); if (loc === 'truck') w.vols.forEach(v => v.visible = true); }
  w.setZoneActive(st.zone || null);
  w.setFocus(typeof st.focus === 'function' ? st.focus(S) : st.focus);
}
function volLocFor(i) {
  if (i < 5) return null; if (i === 5) return S.prep >= 3 ? 'room' : null;
  if (i === 6) return S.ship >= 1 ? 'truck' : 'room'; if (i === 7) return ['doca', 'doca', 'recep', 'quar'][S.recv] || 'doca';
  if (i === 8) return 'triagem'; if (i === 9) return DEST[S.dest].zone; return DEST[S.dest].zone;
}

/* ───────── navegação ───────── */
function goStage(i, h = -1, instant = false) {
  clearTimeout(S.timer); stopSpeech(); S.stage = i; S.hs = -1; S.visited.add(i); replan();
  const st = STAGES[i]; applyScene(i); hsList = st.hs(S);
  const v = viewOf(null, st); world.flyTo(v.pos, v.tgt, instant ? .01 : 1.6);
  history.replaceState(null, '', `#e${i}-${S.sc}`); renderPanel(); buildPins(); updateChrome();
  if (h >= 0) focusHS(h); else { showCaption(null); scheduleNext(); }
}
function focusHS(h) {
  clearTimeout(S.timer); const st = STAGES[S.stage], it = hsList[h]; if (!it) return; S.hs = h; S.seen.add(S.stage + ':' + h);
  const fc = it.focus ?? (typeof st.focus === 'function' ? st.focus(S) : st.focus); world.setFocus(fc);
  if (it.deliver) deliver(); if (it.prep) setPrep(it.prep); if (it.ship) { if (it.ship >= 1 && S.ship < 1) doLoad(); if (it.ship >= 2 && S.ship < 2) doSeal(); if (it.ship >= 3) startTravel(); }
  const pos = hsWorld(it), v = viewOf(it.view === 'depot2' ? 'zone:doca' : it.view, st), z = Math.min(.9, (it.z ?? .5) * (st.view === 'room' && !it.view ? 1 : 1.25));
  const base = new THREE.Vector3(...v.pos), tg = new THREE.Vector3(...v.tgt), nt = tg.clone().lerp(pos, z), cp = nt.clone().add(base.sub(tg).multiplyScalar(1 - z * .5));
  world.flyTo(cp.toArray(), nt.toArray(), 1.2); updateHsUI(); showCaption(it); updateChrome();
  S.speaking = false; speak(it, () => { if (S.auto) scheduleNext(900); }); scheduleNext();
}
function hsWorld(it) {
  if (it.w) return new THREE.Vector3(...it.w);
  if (it.room) { const c = sc().c; return new THREE.Vector3(c[0] + it.room[0], c[1] + it.room[1], c[2] + it.room[2]); }
  if (it.zone) { const [k, dx, y, dz] = it.zone, p = ZONES[k].p; return new THREE.Vector3(p[0] + dx, y, p[1] + dz); }
  if (it.truckP) return world.truck.localToWorld(new THREE.Vector3(...it.truckP));
  return new THREE.Vector3();
}
const dwell = it => (it ? 3800 + strip((val(it.d) || []).join(' ')).length * 38 + strip(val(it.s)).length * 20 : 4500) * S.speed;
function scheduleNext(extra = 0) {
  clearTimeout(S.timer); const bar = $('#track-dwell'); bar.style.transition = 'none'; bar.style.width = '0'; if (!S.auto || (S.narr && S.speaking)) return;
  const ms = dwell(S.hs >= 0 ? hsList[S.hs] : null) + extra; requestAnimationFrame(() => { bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%'; }); S.timer = setTimeout(() => next(), ms);
}
const counts = () => STAGES.map(st => st.hs(S).length);
const seqAll = () => { const a = [], cn = counts(); STAGES.forEach((st, i) => { a.push([i, -1]); for (let k = 0; k < cn[i]; k++) a.push([i, k]); }); return a; };
const pos = () => seqAll().findIndex(([i, k]) => i === S.stage && k === S.hs);
function next() { const a = seqAll(), p = pos(); if (p >= a.length - 1) { if (S.auto) setAuto(false); return; } const [i, k] = a[p + 1]; i === S.stage ? focusHS(k) : goStage(i, k); }
function prev() { const a = seqAll(), p = pos(); if (p <= 0) return; const [i, k] = a[p - 1]; if (i === S.stage) { k < 0 ? goStage(i, -1) : focusHS(k); } else goStage(i, k); }
function setAuto(v) {
  S.auto = v; $('#btn-play').setAttribute('aria-pressed', v); $('#play-ico').textContent = v ? '❚❚' : '▶'; $('#play-txt').textContent = v ? 'Pausar' : 'Automático';
  if (!v) { clearTimeout(S.timer); stopSpeech(); $('#track-dwell').style.width = '0'; return; } if (pos() === seqAll().length - 1) goStage(0); if (S.hs < 0) scheduleNext(); else focusHS(S.hs);
}
const manual = () => { if (S.auto) setAuto(false); };
function stopSpeech() { S.speaking = false; try { speechSynthesis.cancel(); } catch { } }
function speak(it, done) { if (!S.narr || !('speechSynthesis' in window)) return; stopSpeech(); S.speaking = true; const u = new SpeechSynthesisUtterance(`${val(it.t)}. ${strip(val(it.s))} ${strip((val(it.d) || []).join('. '))}`); u.lang = 'pt-BR'; u.rate = 1.02; u.onend = u.onerror = () => { S.speaking = false; done?.(); }; speechSynthesis.speak(u); }

/* ───────── pinos e chrome ───────── */
function buildPins() { const box = $('#pins'); box.innerHTML = ''; pins = []; hsList.forEach((it, i) => { const b = document.createElement('button'); b.className = 'pin'; b.type = 'button'; b.innerHTML = `${i + 1}<span class="pin-label">${esc(val(it.t))}</span>`; b.onclick = () => { manual(); focusHS(i); }; box.appendChild(b); pins.push({ el: b, it }); }); }
const _v = new THREE.Vector3();
function updatePins(frame) {
  const w = $('#stage').clientWidth, h = $('#stage').clientHeight;
  pins.forEach((p, i) => { _v.copy(hsWorld(p.it)).project(world.camera); const vis = _v.z < 1 && Math.abs(_v.x) < 1.15 && Math.abs(_v.y) < 1.15; p.el.style.display = vis ? '' : 'none'; if (!vis) return; const x = (_v.x * .5 + .5) * w, y = (-_v.y * .5 + .5) * h; p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; p.el.classList.toggle('flip', x > w - 240); if ((frame + i * 3) % 10 === 0) p.el.classList.toggle('occluded', world.isOccluded(hsWorld(p.it))); });
}
function updateHsUI() {
  pins.forEach((p, i) => { p.el.classList.toggle('active', i === S.hs); p.el.classList.toggle('seen', S.seen.has(S.stage + ':' + i)); });
  $$('.hs-chip[data-i]').forEach((c, i) => { c.classList.toggle('active', i === S.hs); c.classList.toggle('seen', S.seen.has(S.stage + ':' + i)); });
  const card = $('#hs-card'), it = hsList[S.hs]; if (!card) return; if (!it) { card.classList.add('d-none'); return; }
  card.classList.remove('d-none'); card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
  card.innerHTML = `<h3><span class="hs-num">${S.hs + 1}</span>${esc(val(it.t))}</h3><div class="short">${val(it.s)}</div><ul>${(val(it.d) || []).map(d => `<li>${d}</li>`).join('')}</ul>${it.tip ? `<div class="tip">💡 ${it.tip}</div>` : ''}`;
  card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function showCaption(it) { const c = $('#caption'); if (!it) { c.classList.add('hidden'); return; } c.innerHTML = `<h3>${esc(val(it.t))}</h3><p>${val(it.s)}</p>`; c.classList.remove('hidden'); }
function buildStepper() { $('#stepper').innerHTML = STAGES.map((s, i) => `<button class="step-pill" type="button" data-i="${i}"><b>${i}</b>${esc(s.short)}</button>`).join(''); $('#stepper').onclick = e => { const b = e.target.closest('.step-pill'); if (b) { manual(); goStage(+b.dataset.i); } }; }
function updateChrome() {
  $$('.step-pill').forEach((b, i) => { b.classList.toggle('active', i === S.stage); b.classList.toggle('done', i !== S.stage && S.visited.has(i)); }); $('.step-pill.active')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  const st = STAGES[S.stage], a = seqAll(), p = pos(); $('#hud-stage').innerHTML = `<span class="chip-stage"><b>${S.stage}</b>${esc(st.short)}</span>`;
  $('#dock-title').textContent = S.hs >= 0 ? `${st.short} · ${val(hsList[S.hs].t)}` : `${st.short} · introdução`; $('#dock-count').textContent = `${p + 1} / ${a.length}`; $('#track-total').style.width = ((p + 1) / a.length * 100) + '%';
  $('#legend').innerHTML = `<span><i style="background:#c88b55"></i>${esc(sc().short)}</span>`; updateCost();
}
function bindDock() {
  $('#btn-next').onclick = () => { manual(); next(); }; $('#btn-prev').onclick = () => { manual(); prev(); }; $('#btn-play').onclick = () => setAuto(!S.auto);
  $('#speed').onchange = e => { S.speed = +e.target.value; if (S.auto) scheduleNext(); }; $('#narrate').onchange = e => { S.narr = e.target.checked; if (!S.narr) stopSpeech(); if (S.hs >= 0) focusHS(S.hs); };
  $('#btn-help').onclick = () => bootstrap.Modal.getOrCreateInstance('#helpModal').show(); document.querySelector('[data-act=home]').onclick = e => { e.preventDefault(); goStage(0); };
  addEventListener('keydown', e => { if (e.target.matches('input,select,textarea') || !$('#choose').classList.contains('d-none')) return; const k = e.key.toLowerCase(); if (k === 'arrowright') { e.preventDefault(); manual(); next(); } else if (k === 'arrowleft') { e.preventDefault(); manual(); prev(); } else if (k === ' ') { e.preventDefault(); setAuto(!S.auto); } else if (k === 'r') resetCam(); else if (k === 'x') $('#btn-xray').click(); else if (k === 'g') $('#btn-rotate').click(); else if (k === 'f') $('#btn-full').click(); });
}
function resetCam() { const v = viewOf(null, STAGES[S.stage]); world.flyTo(v.pos, v.tgt, .9); if (S.hs >= 0) setTimeout(() => focusHS(S.hs), 950); }
function bindHud() {
  $('#costhud').onclick = e => e.currentTarget.classList.toggle('open');
  $('#btn-reset').onclick = resetCam; $('#btn-rotate').onclick = e => { const on = !world.controls.autoRotate; world.controls.autoRotate = on; e.currentTarget.setAttribute('aria-pressed', on); };
  $('#btn-xray').onclick = e => { const on = !world.isolate; world.setIsolate(on); e.currentTarget.setAttribute('aria-pressed', on); }; $('#btn-full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); };
}

/* ───────── painel ───────── */
function renderPanel() {
  const st = STAGES[S.stage], panel = $('#panel');
  panel.innerHTML = `<div class="kicker">${esc(val(st.kicker) || '')}</div><h1 class="serif">${esc(val(st.title))}</h1><div class="src-row"><span class="src cs">${esc(sc().tag)}</span>${st.src.map(k => `<span class="src">${esc(SRC[k])}</span>`).join('')}</div><p class="lead-p">${val(st.intro)}</p>
    ${hsList.length ? `<div class="card-x"><h4>Pontos no 3D · toque para ver</h4><div class="hs-list">${hsList.map((h, i) => `<button class="hs-chip" type="button" data-i="${i}"><b>${i + 1}</b>${esc(String(val(h.t)).replace(/^\d+ · /, '').slice(0, 34))}</button>`).join('')}</div></div>` : ''}
    <div class="card-x hs-card d-none" id="hs-card" aria-live="polite"></div><div id="widget"></div>
    <div class="nav-btns"><button class="btn btn-outline-gold btn-sm" data-nav="prev">‹ Anterior</button><button class="btn btn-gold btn-sm ms-auto" data-nav="next">${S.stage === STAGES.length - 1 ? 'Recomeçar' : 'Próximo'} ›</button></div>`;
  panel.scrollTop = 0;
  panel.onclick = e => { const c = e.target.closest('.hs-chip[data-i]'); if (c) { manual(); focusHS(+c.dataset.i); return; } const n = e.target.closest('[data-nav]'); if (n) { manual(); if (n.dataset.nav === 'prev') prev(); else if (S.stage === STAGES.length - 1 && S.hs >= hsList.length - 1) goStage(0); else next(); } };
  refreshWidget();
}
function refreshWidget(keep) {
  document.activeElement?.blur?.(); const st = STAGES[S.stage], el = $('#widget'); if (!el || !el.parentNode) return; const fn = W[st.widget], n = el.cloneNode(false), y = $('#panel').scrollTop;
  n.innerHTML = fn ? fn(st) : ''; el.replaceWith(n); updateCost(); fn && W[st.widget + 'Bind']?.(n, st); updateHsUI(); if (keep) $('#panel').scrollTop = y;
}
const seg = (opts, cur, act) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" class="${String(v) === String(cur) ? 'on' : ''}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
const bindAct = (root, map) => root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && map[b.dataset.act]) map[b.dataset.act](b.dataset.v, b, e); });
const kpi = (l, v, sub = '') => `<div class="kpi"><span>${l}</span><strong>${v}</strong>${sub ? `<small>${sub}</small>` : ''}</div>`;
const bar = (p, c = 'var(--gold)') => `<div class="mbar"><i style="width:${Math.max(0, Math.min(100, p))}%;background:${c}"></i></div>`;
const stIdx = () => { if (S.stage === 6) return S.travel >= 100 ? 6 : S.travel > 0 ? 5 : S.ship >= 1 ? 4 : 3; return [0, S.app.done ? 0 : -1, 1, 2, 3, 3, 4, 6, 7, 8, 9, 9][S.stage]; };
const timeline = () => { const k = stIdx(); return `<div class="tl">${STATUS.map((s, i) => `<div class="tl-i ${i <= k ? 'on' : ''} ${i === k ? 'cur' : ''}"><i></i><span>${s}</span></div>`).join('')}</div>`; };
/* ───────── custos acumulados da operação ───────── */
function costLines() {
  const P = S.P, t = P.t, c = P.c, pool = c.veiculo + c.equipe, D = t.visita + 2 * t.drive, k = m => pool * m / D, stg = S.stage;
  const L = [
    [1, 'App Rota Reversa (plataforma)', c.plataforma, S.app.done || stg > 1 ? 1 : 0],
    [4, 'Veículo e equipe · ida e chegada', k(t.drive + t.chegada + t.conf + t.acesso + t.termo), stg > 4 ? 1 : Math.min(1, (S.visit.size + (S.signed ? 1 : 0)) / 7)],
    [5, 'Veículo e equipe · desmontagem', k(t.desm + t.emb), stg > 5 ? 1 : S.prep / 3],
    [5, 'Materiais de proteção', c.protecao, stg > 5 ? 1 : S.prep / 3],
    [6, 'Veículo e equipe · carga e retorno', k(t.carga + t.drive), stg > 6 ? 1 : Math.min(1, S.ship / 3 * .5 + S.travel / 200)],
    [7, 'Descarga e recepção', c.recepcao, stg > 7 ? 1 : S.recv / 3],
    [8, 'Triagem e laudo', c.triagem, stg > 8 ? 1 : 0.5],
    [9, 'Destinação · ' + DEST[S.dest].n, P.dest, stg > 9 ? 1 : (S.deliv >= 2 ? 1 : .5)],
  ];
  return L.filter(([st]) => st <= stg).map(([st, n, v, f]) => ({ st, n, v: v * Math.max(0, Math.min(1, f)) }));
}
let _costShown = 0;
function updateCost() {
  const el = $('#costhud'); if (!el) return; const lines = costLines(), tot = sum(lines, l => l.v), rec = S.stage >= 9 ? S.P.rec : 0;
  const open = el.classList.contains('open');
  el.innerHTML = `<small>Custo acumulado da operação</small><b id="cost-val">${money0(_costShown)}</b>${rec ? `<small>recuperado ${money0(rec)} · líquido ${money0(tot - rec)}</small>` : '<small>cresce a cada etapa e ação</small>'}<ul>${lines.map(l => `<li class="${l.st === S.stage ? 'cur' : ''}"><span>${l.n}</span><span>${money0(l.v)}</span></li>`).join('')}${rec ? `<li class="neg"><span>Valor recuperado</span><span>− ${money0(rec)}</span></li>` : ''}</ul>`;
  el.classList.toggle('open', open);
  const from = _costShown; cancelAnimationFrame(updateCost._r); const t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / 700); _costShown = from + (tot - from) * k; const v = $('#cost-val'); if (v) v.textContent = money0(_costShown); if (k < 1) updateCost._r = requestAnimationFrame(step); };
  updateCost._r = requestAnimationFrame(step);
}
function reload(keep = true) { replan(); const st = STAGES[S.stage]; hsList = st.hs(S); buildPins(); refreshWidget(keep); updateHsUI(); }
function changeCase(k) { setCase(k, false); goStage(S.stage); }

/* ───────── ações de cena ───────── */
function setPrep(n) {
  if (S.stage !== 5) return; const c = sc(); S.prep = n; const w = world;
  w.setFocus(n === 3 ? ['__none__'] : c.focus);
  w.tween(1.4, k => { if (n >= 1) w.declutter(c.onTop, n >= 1 ? k : 0); if (n === 2) w.disassemble(k); if (n === 3) w.disassemble(1); }, 'prep', () => { if (n >= 1) w.declutter(c.onTop, 1); if (n === 3) { w.setItemHidden(c.prefix, true); w.moveVolumes('room', 1.4); } });
  if (n < 2) w.disassemble(0); if (n < 3) { w.setItemHidden(c.prefix, false); w.hideVolumes(); }
  if (n < 1) w.declutter(c.onTop, 0);
}
function deliver() {
  if (S.deliv) return; S.deliv = 1; const w = world; w.hideVolumes(); w.setItemHidden(sc().prefix, true); w.truck.visible = true; w.setTruckU(0, false);
  w.flyTo(VIEWS.route.pos, VIEWS.route.tgt, 1.4); w.moveVolumes('truck', 1.4, () => {
    w.driveTruck(1, false, 5, () => { w.flyTo(VIEWS.street.pos, VIEWS.street.tgt, 1.2); w.moveVolumes('room', 1.6, () => {
      w.resetItem(); w.setFocus(sc().focus); w.hideVolumes(); S.deliv = 2; refreshWidget(true);
      setTimeout(() => { w.uturn(() => { w.flyTo(VIEWS.route.pos, VIEWS.route.tgt, 1.4); w.driveTruck(0, true, 5, () => { S.deliv = 3; refreshWidget(true); }); }); }, 900);
    }); });
  });
  refreshWidget(true);
}
function doLoad() { if (S.ship >= 1) return; S.ship = 1; world.moveVolumes('truck', 1.6); }
function doSeal() { if (S.ship < 1) doLoad(); S.ship = Math.max(S.ship, 2); }
function startTravel() { if (S.ship >= 3 && S.travel > 0) return; S.ship = 3; if (S.travel < 100) { world.flyTo(VIEWS.street.pos, VIEWS.street.tgt, 1); world.uturn(() => { world.flyTo(VIEWS.route.pos, VIEWS.route.tgt, 1.6); S.travel = 1; setTravel(100, true); }); } }
function setTravel(v, animate) {
  const from = S.travel; S.travel = v; const w = world, u0 = 1 - from / 100, u1 = 1 - v / 100;
  if (animate) w.tween(Math.max(1, Math.abs(v - from) / 14), k => w.setTruckU(u0 + (u1 - u0) * k, true), 'drive', () => { w.setTruckU(u1, true); refreshWidget(true); }); else w.setTruckU(u1, v > 0);
}

/* ───────── widgets ───────── */
const W = {
  start() {
    const P = S.P;
    return `<div class="card-x"><h4>Caso desta apresentação</h4><div class="case-pick">${['mesa', 'prat'].map(k => `<button type="button" class="case-card ${S.sc === k ? 'on' : ''}" data-act="case" data-v="${k}"><b>${SC[k].short}</b><small>${SC[k].item}</small></button>`).join('')}</div></div>
      <div class="card-x"><h4>Ficha do caso</h4><div class="kpis">${kpi('Pedido', sc().ped, money0(sc().price))}${kpi('Peso / volumes', sc().kg + ' kg', P.nv + ' volumes')}${kpi('Veículo previsto', P.veh.n.split(' (')[0], num(P.vol, 1) + ' m³ de carga')}${kpi('Ciclo estimado', num(P.days, 0) + ' dias', 'do pedido ao fechamento')}</div></div>
      <div class="card-x"><h4>O fluxo, em 11 etapas · toque para ir</h4><div class="d-grid gap-2">${STAGES.slice(1).map((s, i) => `<button type="button" class="hs-chip" data-act="go" data-v="${i + 1}" style="border-radius:10px;padding:7px 10px"><b>${i + 1}</b>${esc(val(s.title).replace(/:.*/, ''))}</button>`).join('')}</div></div>`;
  },
  startBind(r) { bindAct(r, { case: v => { if (v !== S.sc) changeCase(v); }, go: v => { manual(); goStage(+v); } }); },

  app() {
    const a = S.app, c = sc(), steps = 7;
    const items = Object.values(SC).map(s => `<div class="ph-opt ${s.key === S.sc ? 'on' : ''}" data-ph="item" data-v="${s.key}"><b>${s.item}</b><small>${s.ped} · ${money0(s.price)}</small></div>`).join('');
    const motivos = c.motivos.map((m, i) => `<div class="ph-opt ${a.motivo === i ? 'on' : ''}" data-ph="motivo" data-v="${i}">${m[1]}</div>`).join('');
    const need = S.sc === 'prat' && a.motivo !== 2 ? 2 : 0, ph = a.photos.filter(Boolean).length;
    const days = ['Seg 08/12', 'Ter 09/12', 'Qua 10/12', 'Qui 11/12'], jan = ['Manhã (8–12h)', 'Tarde (13–17h)'];
    const screens = [
      `<div class="ph-hero"><span>Olá, cliente 👋</span><b>Seus pedidos</b></div>${items}<button class="ph-btn" data-ph="next">Solicitar coleta</button>`,
      `<h5>1 · Qual item?</h5>${items}<button class="ph-btn" data-ph="next">Continuar</button>`,
      `<h5>2 · Motivo</h5>${motivos}<button class="ph-btn" data-ph="next">Continuar</button>`,
      `<h5>3 · Fotos ${need ? '<em>(mín. 2)</em>' : '<em>(opcional)</em>'}</h5><div class="ph-photos">${a.photos.map((p, i) => `<div class="ph-ph ${p ? 'on' : ''}" data-ph="photo" data-v="${i}">${p ? '📷 ok' : '+'}</div>`).join('')}</div><small>${S.sc === 'prat' ? 'Fotografe o defeito de perto e a peça inteira.' : 'Mostre o estado geral do móvel.'}</small>${ph < need ? `<div class="ph-warn">Anexe pelo menos ${need} fotos (${ph}/${need}).</div>` : ''}<button class="ph-btn" data-ph="next" ${ph < need ? 'disabled' : ''}>Continuar</button>`,
      `<h5>4 · Local e horário</h5><div class="ph-row">${days.map(d => `<span class="ph-chip ${a.dia === d ? 'on' : ''}" data-ph="dia" data-v="${d}">${d}</span>`).join('')}</div><div class="ph-row">${jan.map(d => `<span class="ph-chip ${a.janela === d ? 'on' : ''}" data-ph="jan" data-v="${d}">${d}</span>`).join('')}</div><label class="ph-line"><input type="checkbox" data-ph="elev" ${S.params.elev !== false ? 'checked' : ''}> Há elevador</label>${S.params.elev === false ? `<label class="ph-line">Andar: <input type="number" min="0" max="12" value="${S.params.andar ?? 2}" data-ph="andar" style="width:56px"></label>` : ''}<button class="ph-btn" data-ph="next">Revisar</button>`,
      `<h5>5 · Confirmar</h5><dl class="ph-sum"><dt>Item</dt><dd>${c.item}</dd><dt>Motivo</dt><dd>${c.motivos[a.motivo][1]}</dd><dt>Coleta</dt><dd>${a.dia}, ${a.janela}</dd><dt>Acesso</dt><dd>${S.params.elev === false ? 'andar ' + (S.params.andar ?? 2) + ', sem elevador' : 'com elevador'}</dd></dl><button class="ph-btn" data-ph="confirm">Confirmar solicitação</button>`,
      `<div class="ph-ok">✔ Solicitação enviada</div><div class="ph-proto">RMA-2026-0457</div><small>Protocolo gerado. Acompanhe o status:</small>${timeline()}`,
    ];
    return `<div class="card-x"><h4>App Rota Reversa · simulador</h4><div class="phone"><div class="ph-notch"></div><div class="ph-top"><b>🔄 Rota Reversa</b><span>${a.step + 1}/${steps}</span></div><div class="ph-screen">${screens[a.step]}</div><div class="ph-nav"><button data-ph="back" ${a.step === 0 ? 'disabled' : ''}>‹ Voltar</button></div></div>
      <p class="small mt-2 mb-0" style="color:var(--sage)">Toque nos elementos do celular. Elevador e andar mudam a equipe e o tempo da coleta.</p></div>`;
  },
  appBind(r) {
    r.addEventListener('click', e => {
      const b = e.target.closest('[data-ph]'); if (!b || b.disabled) return; const a = S.app, k = b.dataset.ph, v = b.dataset.v;
      if (k === 'next') a.step = Math.min(6, a.step + 1); else if (k === 'back') a.step = Math.max(0, a.step - 1);
      else if (k === 'item') { if (v !== S.sc) { changeCase(v); return; } } else if (k === 'motivo') a.motivo = +v; else if (k === 'photo') a.photos[+v] = !a.photos[+v];
      else if (k === 'dia') a.dia = v; else if (k === 'jan') a.janela = v; else if (k === 'confirm') { a.step = 6; a.done = true; }
      else return; replan(); refreshWidget(true);
    });
    r.addEventListener('change', e => { const b = e.target.closest('[data-ph]'); if (!b) return; if (b.dataset.ph === 'elev') S.params.elev = b.checked; if (b.dataset.ph === 'andar') S.params.andar = +b.value; replan(); refreshWidget(true); });
  },

  rma() {
    const a = S.app, c = sc(), ph = a.photos.filter(Boolean).length, mot = c.motivos[a.motivo][0];
    let dec, cls, why;
    if (S.sc === 'prat') {
      if (ph < 2) { dec = 'Pendência: fotos insuficientes'; cls = 'neutral'; why = 'O app solicita novas fotos do defeito antes de aprovar.'; }
      else if (mot === 'arr') { if (a.dias <= 7) { dec = 'Aprovado: arrependimento'; cls = 'ok'; why = 'Dentro de 7 dias da entrega, o cliente pode desistir.'; } else { dec = 'Negado: fora do prazo de arrependimento'; cls = 'bad'; why = 'Passou de 7 dias: só cabe análise se houver defeito.'; } }
      else if (a.dias <= 90) { dec = 'Aprovado: vício aparente'; cls = 'ok'; why = 'Dentro de 90 dias da entrega para bem durável.'; }
      else if (a.dias <= 365) { dec = 'Aprovado com análise técnica'; cls = 'neutral'; why = 'Fora do prazo legal, mas dentro da garantia contratual: o laudo decide.'; }
      else { dec = 'Negado: fora da garantia'; cls = 'bad'; why = 'Sem cobertura contratual; pode ser oferecido serviço pago.'; }
    } else { dec = mot === 'doa' ? 'Aprovado: doação' : mot === 'desc' ? 'Aprovado: descarte ambiental' : 'Aprovado: pós-consumo'; cls = 'ok'; why = 'Serviço voluntário: aprovado automaticamente; o destino sairá do laudo.'; }
    return `<div class="card-x"><h4>Dados da solicitação</h4><dl class="kv"><dt>Pedido</dt><dd>${c.ped}</dd><dt>Motivo</dt><dd>${c.motivos[a.motivo][1]}</dd><dt>Fotos</dt><dd>${ph} anexada(s)</dd><dt>Janela</dt><dd>${a.dia} · ${a.janela}</dd></dl>
      ${S.sc === 'prat' ? `<label class="small mt-2 mb-0">Dias desde a entrega: <b>${a.dias}</b></label><input type="range" class="form-range" min="1" max="400" value="${a.dias}" id="dias">` : ''}
      ${!a.done ? '<div class="ph-warn mt-2">Confirme a solicitação no app (etapa 1) para gerar o RMA.</div>' : ''}</div>
      <div class="card-x"><h4>Decisão da central</h4><div class="result ${cls}">${dec}<small>${why}</small></div>
      <h4 class="mt-3">Documentos e prazos</h4><table class="tbl"><tbody><tr><td>RMA</td><td><b>RMA-2026-0457</b></td></tr><tr><td>Documento fiscal</td><td>${S.sc === 'prat' ? 'Retorno/devolução de venda' : 'Remessa para destinação'}</td></tr><tr><td>Agendamento</td><td>até ${S.P.sla.agenda} dias úteis</td></tr><tr><td>Etiqueta</td><td>QR com RMA e itens</td></tr></tbody></table></div><div class="card-x"><h4>Status no app</h4>${timeline()}</div>`;
  },
  rmaBind(r) { r.querySelector('#dias')?.addEventListener('input', e => { S.app.dias = +e.target.value; refreshWidget(true); }); },

  plan() {
    const P = S.P, k = P.P, t = P.t, tot = Math.round(t.visita + t.drive * 2 + t.desc + t.rec + t.tri);
    const seq = [['Visita no cliente', t.visita, '#c88b55'], ['Viagem (ida + volta)', t.drive * 2, '#6f9fb3'], ['Descarga e recepção', t.desc + t.rec, '#bb9a68'], ['Triagem', t.tri, '#efc493']];
    return `<div class="card-x"><h4>Veículo</h4>${seg(Object.entries(VEH).map(([v, o]) => [v, o.n.split(' (')[0]]), k.veh, 'veh')}
      <div class="small mt-2" style="color:var(--paper-2)">${P.veh.n}: ${P.veh.cap} m³ · ${P.veh.kg} kg · R$ ${num(P.veh.km, 2)}/km</div>
      <div class="u-row"><span>Volume ${num(P.vol, 1)} / ${P.veh.cap} m³</span>${bar(P.vol / P.veh.cap * 100, P.fits ? 'var(--prevention)' : 'var(--external)')}<em>${num(P.vol / P.veh.cap * 100, 0)}%</em></div>
      <div class="u-row"><span>Peso ${P.kg} / ${P.veh.kg} kg</span>${bar(P.kg / P.veh.kg * 100, 'var(--prevention)')}<em>${num(P.kg / P.veh.kg * 100, 0)}%</em></div>
      <div class="result ${P.fits ? 'ok' : 'bad'}">${P.fits ? 'Capacidade adequada' : 'Capacidade insuficiente'}<small>${P.fits ? 'Carga com folga para calços e proteção.' : 'Escolha um veículo maior ou divida a coleta.'}</small></div></div>
      <div class="card-x"><h4>Equipe, acesso e rota</h4>${seg([[1, '1 ajudante'], [2, '2 ajudantes']], k.helpers, 'help')}
      <label class="small mt-3 mb-0">Distância ao cliente: <b>${k.km} km</b></label><input type="range" class="form-range" min="5" max="60" value="${k.km}" data-r="km">
      <label class="small mb-0">Paradas na rota: <b>${k.stops}</b></label><input type="range" class="form-range" min="1" max="5" value="${k.stops}" data-r="stops">
      <label class="chk p-0"><input type="checkbox" id="pel" ${k.elev ? 'checked' : ''}> Prédio com elevador</label>${!k.elev ? `<label class="small mb-0">Andar: <b>${k.andar}</b></label><input type="range" class="form-range" min="0" max="12" value="${k.andar}" data-r="andar">` : ''}</div>
      <div class="card-x"><h4>Tempo do ciclo físico: ${tot} min</h4><div class="stack">${seq.map(([n, v, c]) => `<i style="width:${v / tot * 100}%;background:${c}" title="${n}"></i>`).join('')}</div><table class="tbl mt-2"><tbody>${seq.map(([n, v, c]) => `<tr><td><i class="dot" style="background:${c}"></i>${n}</td><td>${num(v, 0)} min</td></tr>`).join('')}</tbody></table>
      <h4 class="mt-3">Kit da equipe</h4><div class="chips">${['Chaves Allen e phillips', 'Parafusadeira', 'Manta e cantoneiras', 'Stretch e cintas', 'Etiquetas RMA', 'EPIs (luvas, calçado)', 'Carrinho de carga', 'Celular com app'].map(i => `<span>${i}</span>`).join('')}</div></div>
      <div class="card-x"><h4>Custo da coleta (rateado)</h4><div class="kpis">${kpi('Veículo', money0(P.c.veiculo))}${kpi('Equipe', money0(P.c.equipe))}${kpi('Materiais', money0(P.c.protecao))}${kpi('Plataforma', money0(P.c.plataforma))}</div></div>`;
  },
  planBind(r) {
    const re = () => { replan(); world.setTruckU(0, false); reload(true); };
    bindAct(r, { veh: v => { S.params.veh = v; re(); }, help: v => { S.params.helpers = +v; re(); } });
    $$('[data-r]', r).forEach(i => i.oninput = () => { S.params[i.dataset.r] = +i.value; clearTimeout(S._pt); S._pt = setTimeout(re, 150); });
    r.querySelector('#pel').onchange = e => { S.params.elev = e.target.checked; re(); };
  },

  visit() {
    const items = ['Apresentar crachá e protocolo RMA', 'Confirmar identidade do solicitante', 'Verificar acesso, elevador e proteção de piso', pick('Conferir mesa e gaveteiro com o pedido', 'Conferir estantes A e B com o pedido'), 'Fotografar estado (antes) e o defeito/itens', 'Explicar o procedimento e o prazo ao cliente'];
    const done = items.filter((_, i) => S.visit.has(i)).length;
    return `<div class="card-x"><h4>Checklist da visita · ${done}/${items.length}</h4>${items.map((c, i) => `<label class="chk"><input type="checkbox" data-vk="${i}" ${S.visit.has(i) ? 'checked' : ''}><span>${c}</span></label>`).join('')}${bar(done / items.length * 100, 'var(--prevention)')}</div>
      <div class="card-x"><h4>Termo de coleta no app</h4><div class="sign ${S.signed ? 'on' : ''}"><svg viewBox="0 0 260 70"><path d="M10 50 C 40 5, 60 70, 90 30 S 140 10, 160 45 S 210 60, 250 20" fill="none" stroke="#efc493" stroke-width="3" stroke-linecap="round" class="sg"/></svg></div>
      <button class="btn btn-sm ${S.signed ? 'btn-gold' : 'btn-outline-gold'} mt-2" data-act="sign" ${done < items.length ? 'disabled' : ''}>${S.signed ? '✔ Termo assinado' : '✍ Assinar no app'}</button>
      <div class="result ${S.signed ? 'ok' : 'neutral'}">${S.signed ? 'Guarda do item transferida à empresa' : done < items.length ? 'Conclua o checklist para liberar a assinatura' : 'Pronto para assinar'}<small>O termo registra data, itens, estado e responsável.</small></div></div>`;
  },
  visitBind(r) { $$('[data-vk]', r).forEach(c => c.onchange = () => { c.checked ? S.visit.add(+c.dataset.vk) : S.visit.delete(+c.dataset.vk); refreshWidget(true); }); bindAct(r, { sign: () => { S.signed = true; refreshWidget(true); } }); },

  prep() {
    const P = S.P, steps = [['Esvaziar', 'Retirar pertences e liberar'], ['Desmontar', 'Ordem inversa da montagem'], ['Embalar', 'Proteger e etiquetar volumes']];
    return `<div class="card-x"><h4>Passo a passo na maquete</h4><div class="sub-steps" style="grid-template-columns:repeat(3,1fr)">${steps.map(([a, b], i) => `<button type="button" data-act="prep" data-v="${i + 1}" class="${S.prep === i + 1 ? 'on' : S.prep > i + 1 ? 'done' : ''}"><b>${i + 1}</b>${a}</button>`).join('')}</div>
      <div class="d-flex gap-2 mt-3"><button class="btn btn-sm btn-outline-gold" data-act="prep" data-v="0">↺ Recomeçar</button><button class="btn btn-sm btn-gold" data-act="prepnext">Próximo passo ›</button></div>
      <p class="small mt-2 mb-0" style="color:var(--sage)">Tempo previsto: desmontagem ${num(P.t.desm, 0)} min · embalagem ${num(P.t.emb, 0)} min.</p></div>
      <div class="card-x"><h4>Ferramentas e materiais</h4><div class="chips">${pick(['Chave Allen 5 mm', 'Chave phillips', 'Parafusadeira', 'Alicate', 'Sacos p/ parafusos', 'Manta', 'Cantoneiras', 'Stretch', 'Etiquetas RMA'], ['Chave Allen 4 mm', 'Chave phillips', 'Parafusadeira', 'Régua de aço', 'Sacos p/ parafusos', 'Manta', 'Cantoneiras', 'Stretch', 'Etiquetas RMA']).map(i => `<span>${i}</span>`).join('')}</div></div>
      <div class="card-x"><h4>Volumes gerados</h4><table class="tbl"><thead><tr><th>#</th><th>Volume</th><th>Dimensões (m)</th><th>kg</th></tr></thead><tbody>${sc().vols.map((v, i) => `<tr><td>${i + 1}</td><td>${v.n}</td><td>${v.s.map(x => num(x, 2)).join(' × ')}</td><td>${v.kg}</td></tr>`).join('')}</tbody></table></div>`;
  },
  prepBind(r) { bindAct(r, { prep: v => { manual(); setPrep(+v); refreshWidget(true); }, prepnext: () => { manual(); setPrep(Math.min(3, S.prep + 1)); refreshWidget(true); } }); },

  ship() {
    const loaded = S.ship >= 1, sealed = S.ship >= 2, eta = Math.round(S.P.t.drive * (1 - S.travel / 100));
    return `<div class="card-x"><h4>Sequência de saída</h4><div class="sub-steps" style="grid-template-columns:repeat(3,1fr)"><button data-act="load" class="${loaded ? 'done' : ''}"><b>1</b>Carregar</button><button data-act="seal" class="${sealed ? 'done' : ''}" ${loaded ? '' : 'disabled'}><b>2</b>Conferir e lacrar</button><button data-act="go" class="${S.ship >= 3 ? 'done' : ''}" ${sealed ? '' : 'disabled'}><b>3</b>Iniciar viagem</button></div>
      <h4 class="mt-3">Leitura de etiquetas (QR)</h4><table class="tbl"><tbody>${sc().vols.map((v, i) => `<tr><td>${i + 1}</td><td>${v.n}</td><td>${sealed ? '<span class="text-success">✔ lido</span>' : loaded ? 'a conferir' : '—'}</td></tr>`).join('')}</tbody></table>
      ${sealed ? '<div class="result ok">Lacre nº 0457-A aplicado<small>Cadeia de custódia registrada no app.</small></div>' : ''}</div>
      <div class="card-x"><h4>Viagem até o CD</h4><label class="small mb-0">Progresso: <b>${S.travel}%</b> · ETA ${eta} min</label><input type="range" class="form-range" min="0" max="100" value="${S.travel}" id="trv" ${sealed ? '' : 'disabled'}>
      <div class="result neutral">${S.travel >= 100 ? 'Chegou ao CD' : S.travel > 0 ? 'Em trânsito' : 'Aguardando saída'}<small>Rastreamento em tempo real no app do cliente e no CD.</small></div>${timeline()}</div>`;
  },
  shipBind(r) {
    bindAct(r, { load: () => { doLoad(); refreshWidget(true); setTimeout(() => refreshWidget(true), 2500); }, seal: () => { doSeal(); refreshWidget(true); }, go: () => { startTravel(); refreshWidget(true); } });
    r.querySelector('#trv')?.addEventListener('input', e => { S.travel = +e.target.value; world.setTruckU(1 - S.travel / 100, S.travel > 0); $('b', e.target.previousElementSibling).textContent = S.travel + '%'; });
    r.querySelector('#trv')?.addEventListener('change', () => refreshWidget(true));
  },

  recv() {
    const P = S.P, oc = S.ocorr, n = Object.values(oc).filter(Boolean).length;
    return `<div class="card-x"><h4>Fluxo no CD</h4><div class="sub-steps" style="grid-template-columns:repeat(3,1fr)">${['Descarregar', 'Conferir', 'Quarentena'].map((t, i) => `<button data-act="rv" data-v="${i + 1}" class="${S.recv === i + 1 ? 'on' : S.recv > i + 1 ? 'done' : ''}"><b>${i + 1}</b>${t}</button>`).join('')}</div>
      <p class="small mt-2 mb-0" style="color:var(--sage)">Esperado: ${P.nv} volumes · ${P.kg} kg · RMA-2026-0457 · Lacre 0457-A.</p></div>
      <div class="card-x"><h4>Simule ocorrências na conferência</h4>${[['falta', 'Volume faltando', 'Bloqueia o recebimento e aciona transportadora e cliente.'], ['rasgo', 'Embalagem violada ou rasgada', 'Fotos, registro de avaria e inspeção reforçada.'], ['peso', 'Peso divergente do esperado', 'Nova pesagem e verificação de peças/ferragens.'], ['lacre', 'Lacre rompido', 'Quebra de custódia: abrir investigação.']].map(([k, n, a]) => `<label class="chk ${oc[k] ? 'nc' : ''}"><input type="checkbox" data-oc="${k}" ${oc[k] ? 'checked' : ''}><span><b>${n}</b><br><small style="color:var(--sage)">${a}</small></span></label>`).join('')}
      <div class="result ${n ? 'bad' : 'ok'}">${n ? `${n} ocorrência(s) registrada(s)` : 'Recebimento sem divergências'}<small>${n ? 'Registrar em ocorrência e seguir para quarentena com ressalva; o laudo considera estes registros.' : 'Documentos e volumes conferem: liberar para quarentena.'}</small></div></div>
      <div class="card-x"><h4>Registros do recebimento</h4><div class="chips">${['Foto do baú aberto', 'Leitura dos QR', 'Pesagem', 'Foto de avarias', 'Assinatura do recebedor', 'Etiqueta de quarentena'].map(i => `<span>${i}</span>`).join('')}</div></div>`;
  },
  recvBind(r) {
    bindAct(r, { rv: v => { manual(); S.recv = +v; world.moveVolumes(['doca', 'doca', 'recep', 'quar'][S.recv] || 'doca', 1.6); world.setZoneActive(['doca', 'doca', 'recep', 'quar'][S.recv]); const z = zv(['doca', 'doca', 'recep', 'quar'][S.recv]); world.flyTo(z.pos, z.tgt, 1.4); refreshWidget(true); } });
    $$('[data-oc]', r).forEach(c => c.onchange = () => { S.ocorr[c.dataset.oc] = c.checked; refreshWidget(true); });
  },

  laudo() {
    const L = laudo(), l = S.laudo, m = S.laudoM;
    const chkP = [['empen', 'Empenamento > 3 mm/m'], ['lasc', 'Lascamento / quebra de material'], ['furo', 'Furação fora de posição'], ['fita', 'Fita de borda descolada'], ['transp', 'Avaria de transporte (marcas de impacto)'], ['umid', 'Umidade / mau uso'], ['mont', 'Montagem incorreta pelo cliente']];
    const chkM = [['tampo', 'Tampo íntegro (sem quebras)', 1], ['estrut', 'Estrutura firme (pernas e travessa)', 1], ['compl', 'Móvel completo (gaveteiro e ferragens)', 1], ['umid', 'Umidade severa / mofo', 0], ['infest', 'Cupim ou outra infestação', 0]];
    const body = S.sc === 'mesa' ? chkM.map(([k, n]) => `<label class="chk ${(['umid', 'infest'].includes(k) ? m[k] : !m[k]) ? 'nc' : ''}"><input type="checkbox" data-lk="${k}" ${m[k] ? 'checked' : ''}><span>${n}</span></label>`).join('') : chkP.map(([k, n]) => `<label class="chk ${l[k] ? 'nc' : ''}"><input type="checkbox" data-lk="${k}" ${l[k] ? 'checked' : ''}><span>${n}</span></label>`).join('');
    return `<div class="card-x"><h4>Checklist de triagem · marque os achados</h4>${body}</div>
      <div class="card-x"><h4>Laudo</h4><div class="cond c${L.cond}"><b>${L.cond}</b><span>${{ A: 'Íntegro', B: 'Recuperável', C: 'Sem uso / material aproveitável', D: 'Não aproveitável' }[L.cond]}</span></div>
      <div class="result ${L.cond === 'A' || L.cond === 'B' ? 'ok' : L.cond === 'C' ? 'neutral' : 'bad'}">${S.sc === 'prat' ? ({ fab: 'Defeito procedente (fabricação)', transp: 'Avaria de transporte', improc: 'Improcedente (uso/instalação)', sem: 'Sem defeito' }[L.proc]) : 'Condição ' + L.cond}<small>${L.why}</small></div>
      <h4 class="mt-3">Destinos possíveis · recomendado em destaque</h4><div class="d-flex flex-wrap gap-2">${L.opts.map((d, i) => `<button class="hs-chip ${S.dest === d ? 'active' : ''}" style="padding:5px 12px" data-act="dst" data-v="${d}">${i === 0 ? '★ ' : ''}${DEST[d].n}</button>`).join('')}</div>
      <p class="small mt-2 mb-0" style="color:var(--sage)">Escolha o destino e avance para ver o passo a passo e a movimentação no 3D.</p></div>`;
  },
  laudoBind(r) {
    $$('[data-lk]', r).forEach(c => c.onchange = () => { (S.sc === 'mesa' ? S.laudoM : S.laudo)[c.dataset.lk] = c.checked; const L = laudo(); S.dest = L.dest; replan(); refreshWidget(true); });
    bindAct(r, { dst: v => { S.dest = v; replan(); refreshWidget(true); } });
    if (!laudo().opts.includes(S.dest)) { S.dest = laudo().dest; replan(); }
  },

  dest() {
    const L = laudo(), d = S.dest, P = S.P, all = Object.keys(DEST);
    const flows = hsList.map((h, i) => `<li class="${S.hs === i ? 'cur' : ''}">${String(val(h.t)).replace(/^\d+ · /, '')}<br><small>${val(h.s)}</small></li>`).join('');
    const docs = { troca: ['Pedido de reposição', 'NF de remessa de reposição', 'RNC'], reparo: ['Orçamento interno', 'Ordem de reparo', 'Termo de entrega'], credito: ['Aprovação do laudo', 'Comprovante de estorno'], devolver: ['Laudo de improcedência', 'Comprovante de reenvio'], fornec: ['RNC', 'NF de devolução ao fornecedor'], doacao: ['Termo de doação', 'Recibo da instituição', 'Foto da entrega'], recicla: ['MTR', 'Balanço de massa', 'CDF da recicladora'], descarte: ['MTR', 'CDF do destinador'] }[d];
    let mass = '';
    if (d === 'recicla' || d === 'descarte') mass = `<div class="card-x"><h4>Balanço de massa · ${sc().kg} kg</h4><div class="stack">${sc().comp.map(([n, f, c]) => `<i style="width:${f * 100}%;background:${c}" title="${n}"></i>`).join('')}</div><table class="tbl mt-2"><tbody>${sc().comp.map(([n, f, c, v]) => `<tr><td><i class="dot" style="background:${c}"></i>${n}</td><td>${num(sc().kg * f, 1)} kg</td><td>${v >= 0 ? money0(sc().kg * f * v) : '− ' + money0(sc().kg * f * -v)}</td></tr>`).join('')}</tbody></table><p class="small mt-2 mb-0" style="color:var(--sage)">Preços de sucata e custos de rejeito são premissas didáticas.</p></div>`;
    const delivCard = ['troca', 'reparo', 'devolver'].includes(d) ? `<div class="card-x"><h4>Entrega ao cliente</h4>${S.sc === 'prat' ? seg([['troca', 'Produto novo (troca)'], ['reparo', 'Produto reparado']], d === 'devolver' ? 'troca' : d, 'dst') : ''}
      <p class="small mt-2" style="color:var(--paper-2)">${d === 'troca' ? 'A empresa entrega um <b>produto novo</b> e recolhe o defeituoso (já no CD).' : d === 'reparo' ? 'A empresa entrega o <b>produto reparado</b> e inspecionado.' : 'O item volta ao cliente com o laudo.'} Depois da entrega o caminhão <b>faz o retorno em U</b> e volta ao CD.</p>
      <button class="btn btn-sm ${S.deliv >= 1 ? 'btn-gold' : 'btn-outline-gold'}" data-act="deliver" ${S.deliv === 1 ? 'disabled' : ''}>${S.deliv === 0 ? '🚚 Entregar ao cliente' : S.deliv === 1 ? 'Entregando…' : S.deliv === 2 ? '✔ Entregue · retornando' : '✔ Entregue · caminhão no CD'}</button>
      <div class="result ${S.deliv >= 2 ? 'ok' : 'neutral'}">${S.deliv >= 2 ? 'Cliente recebeu e assinou o aceite' : S.deliv === 1 ? 'Em rota de entrega ao cliente' : 'Aguardando expedição'}<small>Frete de entrega já incluído no custo da destinação (${money0(P.dest)}).</small></div></div>` : '';
    return `<div class="card-x"><h4>Destino escolhido</h4><div class="d-flex flex-wrap gap-2 mb-2">${all.map(k => `<button class="hs-chip ${d === k ? 'active' : ''}" style="padding:4px 11px;${L.opts.includes(k) ? '' : 'opacity:.55'}" data-act="dst" data-v="${k}">${DEST[k].icon} ${DEST[k].n}</button>`).join('')}</div>
      <div class="result ${L.opts.includes(d) ? 'ok' : 'neutral'}">${DEST[d].n}<small>${L.opts.includes(d) ? 'Compatível com o laudo.' : 'Fora das opções do laudo: exige justificativa e aprovação.'}</small></div></div>
      ${delivCard}<div class="card-x"><h4>Passo a passo</h4><ol class="proc">${flows}</ol></div>${mass}
      <div class="card-x"><h4>Documentos</h4><div class="chips">${docs.map(i => `<span>${i}</span>`).join('')}</div><div class="kpis mt-3">${kpi('Prazo do destino', S.P.sla.destino + ' dias úteis')}${kpi('Custo do destino', money0(P.dest))}${kpi('Recuperado', money0(P.rec))}${kpi('Ciclo total', num(P.days, 0) + ' dias')}</div></div>`;
  },
  destBind(r) { bindAct(r, { deliver: () => { manual(); deliver(); }, dst: v => { if (S.deliv) { S.deliv = 0; world.setItemHidden(sc().prefix, true); world.hideVolumes(); world.truck.visible = false; } manual(); S.dest = v; replan(); hsList = STAGES[S.stage].hs(S); S.hs = -1; renderPanel(); buildPins(); showCaption(null); world.moveVolumes(DEST[v].zone, 1.8); world.setZoneActive(DEST[v].zone); const z = zv(DEST[v].zone); world.flyTo(z.pos, z.tgt, 1.6); updateChrome(); } }); },

  cost() {
    const P = S.P, c = P.c, cats = [['Veículo', c.veiculo, '#6f9fb3'], ['Equipe', c.equipe, '#c88b55'], ['Materiais e app', c.protecao + c.plataforma, '#d9c19a'], ['Recepção', c.recepcao, '#bb9a68'], ['Triagem e laudo', c.triagem, '#efc493'], ['Destinação', P.dest, '#a94d4e']];
    const cmp = Object.keys(DEST).map(k => { const q = plan(S.sc, { ...S.params, dest: k }); return [k, q.total, q.rec, q.total - q.rec, q.sla.destino]; });
    const best = Math.min(...cmp.map(x => x[3]));
    return `<div class="card-x"><h4>Resumo do ciclo reverso</h4><div class="kpis">${kpi('Custo total', money0(P.total))}${kpi('Valor recuperado', money0(P.rec))}${kpi('Custo líquido', money0(P.total - P.rec), DEST[S.dest].n)}${kpi('Prazo', num(P.days, 0) + ' dias', 'do pedido ao fechamento')}</div>
      <div class="stack">${cats.map(([n, v, col]) => `<i style="width:${v / P.total * 100}%;background:${col}" title="${n}"></i>`).join('')}</div>
      <table class="tbl mt-2"><tbody>${cats.map(([n, v, col]) => `<tr><td><i class="dot" style="background:${col}"></i>${n}</td><td>${money0(v)}</td><td>${num(v / P.total * 100, 0)}%</td></tr>`).join('')}</tbody></table></div>
      <div class="card-x"><h4>Alavancas</h4><label class="small mb-0">Distância: <b>${P.P.km} km</b></label><input type="range" class="form-range" min="5" max="60" value="${P.P.km}" data-r="km"><label class="small mb-0">Paradas na rota: <b>${P.P.stops}</b></label><input type="range" class="form-range" min="1" max="5" value="${P.P.stops}" data-r="stops">${seg([[1, '1 ajudante'], [2, '2 ajudantes']], P.P.helpers, 'help')}</div>
      <div class="card-x"><h4>Comparar destinos (custo líquido)</h4><table class="tbl"><thead><tr><th>Destino</th><th>Líquido</th><th>Prazo</th></tr></thead><tbody>${cmp.map(([k, t, r, n, dd]) => `<tr class="${k === S.dest ? 'hl' : ''}"><td>${DEST[k].icon} ${DEST[k].n}</td><td>${money0(n)}${n === best ? ' ★' : ''}</td><td>${dd} d</td></tr>`).join('')}</tbody></table><p class="small mt-2 mb-0" style="color:var(--sage)">Menor custo nem sempre é o destino correto: o laudo e a legislação definem as opções.</p></div>`;
  },
  costBind(r) {
    $$('[data-r]', r).forEach(i => i.oninput = () => { S.params[i.dataset.r] = +i.value; clearTimeout(S._pt); S._pt = setTimeout(() => reload(true), 150); });
    bindAct(r, { help: v => { S.params.helpers = +v; reload(true); } });
  },

  close() {
    const P = S.P, right = Object.entries(S.quiz).filter(([i, k]) => QUIZ[i].a === k).length;
    const docs = [['RMA', 'Autorização e rastreio do retorno'], ['Termo de coleta', 'Assinado no app, com fotos “antes”'], ['Ordem de coleta e rota', 'Veículo, equipe e janela'], ['Lacre e cadeia de custódia', 'Do cliente ao CD'], ['Laudo técnico', 'Condição A/B/C/D e causa'], [DEST[S.dest].n, S.dest === 'recicla' || S.dest === 'descarte' ? 'MTR e CDF' : S.dest === 'doacao' ? 'Recibo da instituição' : 'Comprovante e baixa no sistema']];
    return `<div class="card-x"><h4>Resumo do caso</h4><div class="kpis">${kpi('Caso', sc().short)}${kpi('Destino', DEST[S.dest].n.split(' (')[0])}${kpi('Custo líquido', money0(P.total - P.rec))}${kpi('Ciclo', num(P.days, 0) + ' dias')}</div>${(() => { stIdx(); return ''; })()}</div>
      <div class="card-x"><h4>Status no app · concluído</h4><div class="tl">${STATUS.map(s => `<div class="tl-i on"><i></i><span>${s}</span></div>`).join('')}</div></div>
      <div class="card-x"><h4>Dossiê de documentos</h4>${docs.map(([a, b]) => `<div class="doc-item"><b>${a}</b><span>${b}</span></div>`).join('')}</div>
      <div class="card-x"><h4>Teste rápido</h4>${QUIZ.map((q, i) => `<div class="quiz-q"><p>${i + 1}. ${q.q}</p>${q.o.map((o, k) => `<button type="button" class="quiz-opt ${S.quiz[i] === undefined ? '' : k === q.a ? 'right' : S.quiz[i] === k ? 'wrong' : ''}" data-qi="${i}" data-v="${k}">${o}</button>`).join('')}<div class="quiz-fb">${S.quiz[i] === undefined ? '' : esc(q.f)}</div></div>`).join('')}<div class="result ${Object.keys(S.quiz).length === QUIZ.length ? 'ok' : 'neutral'}">Acertos: ${right} / ${QUIZ.length}</div></div>
      <div class="card-x" style="border-color:var(--gold)"><h4>Mensagem final</h4><p class="serif mb-0" style="font-size:20px;color:var(--gold-light)">Logística reversa bem feita transforma devolução em aprendizado, material recuperado e cliente confiante.</p></div>`;
  },
  closeBind(r) { r.addEventListener('click', e => { const b = e.target.closest('[data-qi]'); if (!b || S.quiz[b.dataset.qi] !== undefined) return; S.quiz[b.dataset.qi] = +b.dataset.v; refreshWidget(true); }); },
};

init();
