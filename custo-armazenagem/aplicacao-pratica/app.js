import * as THREE from 'three';
import { World, ZONES, zv, ROWS } from './scene.js';
import { ORDER, VOLS, LOAD_ORDER, VEH, STRAT, plan, addr, equipFor, money, money0, num, hm } from './model.js';
import { STAGES, VIEWS, STATUS, QUIZ, SRC } from './content.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = h => String(h).replace(/<[^>]+>/g, '');
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

const PRE = [
  ['Empilhadeira retrátil', ['Garfos e mastro sem trincas', 'Freios e direção', 'Buzina, luz e giroflex', 'Bateria carregada']],
  ['Transpaleteira e coletor', ['Timão, freio e rodas da transpaleteira', 'Coletor RF carregado e logado']],
  ['Pessoas e área', ['EPIs: colete, capacete, calçado, luvas', 'Operador habilitado (NR-11)', 'Corredores livres e sinalizados']],
];
const PRE_ALL = PRE.flatMap(g => g[1]);
const VCHK = [['doc', 'CNH, documento e agendamento', true], ['piso', 'Piso do baú seco e limpo, sem pregos', true], ['estr', 'Paredes e teto sem furos ou umidade', true], ['cinta', 'Cintas íntegras e em quantidade', true], ['pneu', 'Pneus, luzes e freios', true], ['ext', 'Extintor válido', false], ['calco', 'Calços nas rodas e doca nivelada', true], ['odor', 'Sem odores ou resíduos', false]];

const S = {
  stage: 0, hs: -1, auto: false, speed: 1, narr: false, seen: new Set(), visited: new Set(), timer: null, speaking: false,
  params: {}, P: null, sel: '', pipe: 0, pre: new Set(), picked: 0, busy: false, picking: false, follow: true, msg: '', conf: 0, err: '', fixed: false,
  pack: 0, moved: false, mvc: new Set(), arrived: false, vc: {}, vok: false, load: 0, strapped: false, docs: new Set(), sealed: false, departed: false, quiz: {},
};
let world, hsList = [], pins = [];
const val = (x, ...a) => typeof x === 'function' ? x(S, ...a) : x;
const replan = () => { S.P = plan(S.params); };
const viewOf = (v, st) => { v = v || st.view; return v.startsWith('zone:') ? zv(v.slice(5)) : VIEWS[v]; };

/* ───────── início ───────── */
async function init() {
  replan(); world = new World($('#gl'), $('#stage')); buildStepper(); bindDock(); bindHud();
  try { await world.load('maquete-varanda.glb'); } catch (e) { console.error(e); $('#loading').classList.add('d-none'); $('#load-error').classList.remove('d-none'); return; }
  world.buildVolumes(); world.onFrame = f => { updatePins(f); followCam(); }; $('#loading').classList.add('hide');
  const m = location.hash.match(/e(\d+)/); goStage(m && STAGES[+m[1]] ? +m[1] : 0, -1, true);
}

/* ───────── cena por etapa ───────── */
function applyScene(i) {
  const st = STAGES[i], w = world;
  S.picking = false; S.busy = false; w.resetEquip(); w.cancel('door'); w.gate(false);
  const truck = i < 8 ? 'away' : i === 8 ? (S.arrived ? 'dock' : 'away') : i === 9 ? 'dock' : i === 10 ? (S.departed ? 'gone' : 'dock') : 'gone';
  w.setTruck(truck); w.setDoor((i === 8 && S.vok) || i === 9, true);
  w.truck.updateMatrixWorld(true);
  VOLS.forEach((_, k) => w.place(k, locFor(i, k)));
  w.setWrapped(i >= 7 || (i === 6 && S.pack >= 1));
  const onPal = (i === 6 && S.pack >= 3) || (i === 7 && !S.moved); w.pallets.visible = onPal; w.wraps.visible = onPal;
  w.straps.visible = i >= 9 && S.strapped; w.seal.visible = i >= 10 && S.sealed; w.driver.visible = truck === 'dock';
  w.dockLamp.material.color.setHex(S.vok && i >= 8 ? 0x3ac06a : 0xa94d4e); w.dockLamp.material.emissive.setHex(S.vok && i >= 8 ? 0x1c7a3a : 0x5a1a1a);
  hotFor(i);
  w.setZoneActive(st.zone || null); w.setFocus(typeof st.focus === 'function' ? st.focus(S) : st.focus);
}
function locFor(i, k) {
  if (i < 4) return 'rack';
  if (i === 4) return k < S.picked ? 'conf' : 'rack';
  if (i === 5) return 'conf';
  if (i === 6) return S.pack >= 3 ? 'pal' : 'emb';
  if (i === 7) return S.moved ? 'doca' : 'pal';
  if (i === 8) return 'doca';
  if (i === 9) return LOAD_ORDER.indexOf(k) < S.load ? 'truck' : 'doca';
  return 'truck';
}
function hotFor(i) {
  const keys = i === 1 || (i === 2 && S.pipe >= 2) ? VOLS.map(addr) : i === 4 && S.picked < VOLS.length ? [addr(VOLS[S.picked])] : [];
  world.setHot(keys);
}

/* ───────── custo e tempo acumulados ───────── */
function costLines() {
  const P = S.P, stg = S.stage;
  const frac = { 2: S.pipe / 5, 3: S.pre.size / PRE_ALL.length, 4: S.picked / VOLS.length, 5: S.conf / VOLS.length, 6: S.pack / 3, 7: S.moved ? 1 : 0, 8: S.vok ? 1 : S.arrived ? .5 : 0, 9: (S.load + (S.strapped ? 1 : 0)) / (VOLS.length + 1), 10: S.departed ? 1 : S.docs.size / 6 };
  const L = P.acts.filter(a => a.stage <= stg).map(a => { const f = a.stage < stg ? 1 : Math.max(0, Math.min(1, frac[a.stage] ?? 0)); return { st: a.stage, n: a.n, v: a.cost * f, m: a.min * f }; });
  const direct = sum(L, l => l.v);
  if (stg >= 1) L.unshift({ st: 1, n: 'Armazenagem (permanência)', v: P.storage, m: 0 });
  if (direct > 0) L.push({ st: 0, n: `Indiretos ${P.P.indir}%`, v: direct * P.P.indir / 100, m: 0 });
  return L;
}
let _costShown = 0;
function updateCost() {
  const el = $('#costhud'); if (!el || !S.P) return; const lines = costLines(), tot = sum(lines, l => l.v), min = sum(lines, l => l.m), open = el.classList.contains('open');
  el.innerHTML = `<small>Custo acumulado · tempo operacional</small><b><span id="cost-val">${money0(_costShown)}</span> · ${hm(min)}</b><small>clique para detalhar por atividade</small><ul>${lines.map(l => `<li class="${l.st === S.stage ? 'cur' : ''}"><span>${l.n}</span><span>${l.m ? num(l.m, 0) + ' min · ' : ''}${money0(l.v)}</span></li>`).join('')}</ul>`;
  el.classList.toggle('open', open); const from = _costShown; cancelAnimationFrame(updateCost._r); const t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / 700); _costShown = from + (tot - from) * k; const v = $('#cost-val'); if (v) v.textContent = money0(_costShown); if (k < 1) updateCost._r = requestAnimationFrame(step); }; updateCost._r = requestAnimationFrame(step);
}
const stIdx = () => [0, 0, S.pipe >= 5 ? 1 : 0, 1, S.picked >= 8 ? 3 : S.picked ? 2 : 1, S.conf >= 8 ? 4 : 3, S.pack >= 3 ? 5 : 4, S.moved ? 6 : 5, 6, S.strapped ? 7 : 6, S.departed ? 8 : 7, 8, 8][S.stage];
const timeline = () => { const k = stIdx(); return `<div class="tl">${STATUS.map((s, i) => `<div class="tl-i ${i <= k ? 'on' : ''} ${i === k ? 'cur' : ''}"><i></i><span>${s}</span></div>`).join('')}</div>`; };

/* ───────── ações físicas ───────── */
const guard = stage => S.stage === stage && !S.busy;
function pickNext(auto) {
  if (!guard(4) || S.picked >= VOLS.length) return; const i = S.picked; S.busy = true; S.picking = equipFor(VOLS[i]); S.msg = ''; hotFor(4); refreshWidget(true);
  world.pick(i, () => { S.busy = false; S.picking = false; S.picked++; hotFor(4); hsList = STAGES[4].hs(S); updateHsUI(); refreshWidget(true); if (auto && S.stage === 4 && S.picked < VOLS.length) setTimeout(() => pickNext(true), 300); });
}
function packTo(n) {
  if (S.stage !== 6) return; S.pack = n; world.setWrapped(n >= 1);
  const pal = n >= 3; world.pallets.visible = pal; VOLS.forEach((_, i) => world.moveVol(i, pal ? 'pal' : 'emb', 1.2 + i * .08)); world.wraps.visible = false; if (pal) setTimeout(() => { if (S.stage === 6 && S.pack >= 3) world.wraps.visible = true; }, 2200); refreshWidget(true);
}
function moveToDock() {
  if (!guard(7) || S.moved) return; S.busy = true; world.wraps.visible = false; refreshWidget(true); world.flyTo(VIEWS.geral.pos, VIEWS.geral.tgt, 1.2);
  world.ferry(VOLS.map((_, i) => i), 'doca', () => { S.busy = false; S.moved = true; world.pallets.visible = false; refreshWidget(true); });
}
function callTruck() {
  if (!guard(8) || S.arrived) return; S.busy = true; world.flyTo(VIEWS.patio.pos, VIEWS.patio.tgt, 1.2); refreshWidget(true);
  world.arrive(() => { S.busy = false; S.arrived = true; world.driver.visible = true; world.flyTo(VIEWS.doca.pos, VIEWS.doca.tgt, 1.4); refreshWidget(true); });
}
function loadNext(auto) {
  if (!guard(9) || S.load >= VOLS.length) return; const i = LOAD_ORDER[S.load]; S.busy = true; S.msg = '';
  world.moveVol(i, 'truck', 1.2, () => { S.busy = false; S.load++; refreshWidget(true); if (auto && S.stage === 9 && S.load < VOLS.length) loadNext(true); }, 1.1);
  refreshWidget(true);
}
function release() {
  if (!guard(10) || S.departed) return; S.busy = true; world.driver.visible = false; world.flyTo(VIEWS.patio.pos, VIEWS.patio.tgt, 1.2); refreshWidget(true);
  world.depart(() => { S.busy = false; S.departed = true; refreshWidget(true); });
}
function followCam() {
  if (!S.follow || !S.picking || S.stage !== 4) return; const eq = world[S.picking].position, c = world.controls.target;
  const t = new THREE.Vector3(eq.x, 1.6, eq.z - .6); const d = t.clone().sub(c).multiplyScalar(.06); c.add(d); world.camera.position.add(d);
  const want = c.clone().add(new THREE.Vector3(4.5, 10.5, 7.5)); world.camera.position.lerp(want, .03);
}

/* ───────── navegação ───────── */
function goStage(i, h = -1, instant = false) {
  clearTimeout(S.timer); stopSpeech(); S.stage = i; S.hs = -1; S.visited.add(i); replan();
  const st = STAGES[i]; applyScene(i); hsList = st.hs(S);
  const v = viewOf(null, st); world.flyTo(v.pos, v.tgt, instant ? .01 : 1.6);
  history.replaceState(null, '', `#e${i}`); renderPanel(); buildPins(); updateChrome();
  if (h >= 0) focusHS(h); else { showCaption(null); scheduleNext(); }
}
function focusHS(h) {
  clearTimeout(S.timer); const st = STAGES[S.stage], it = hsList[h]; if (!it) return; S.hs = h; S.seen.add(S.stage + ':' + h);
  world.setFocus(it.focus ?? (typeof st.focus === 'function' ? st.focus(S) : st.focus));
  if (it.bin) world.setHot([it.bin]);
  const pos = hsWorld(it), v = viewOf(it.view, st), z = Math.min(.92, (it.z ?? .5) * (st.view === 'varanda' && !it.view ? 1 : 1.2));
  const base = new THREE.Vector3(...v.pos), tg = new THREE.Vector3(...v.tgt), nt = tg.clone().lerp(pos, z), cp = nt.clone().add(base.sub(tg).multiplyScalar(1 - z * .5));
  world.flyTo(cp.toArray(), nt.toArray(), 1.2); updateHsUI(); showCaption(it); updateChrome();
  S.speaking = false; speak(it, () => { if (S.auto) scheduleNext(900); }); scheduleNext();
}
function hsWorld(it) {
  if (it.w) return new THREE.Vector3(...it.w);
  if (it.truckP) return world.truck.visible ? world.truck.localToWorld(new THREE.Vector3(...it.truckP)) : new THREE.Vector3(29.6 + it.truckP[0] * -1, it.truckP[1], 7.9 - it.truckP[2]);
  if (it.eq) return world[it.eq].position.clone().add(new THREE.Vector3(0, it.eq === 'fork' ? 2.4 : 1.7, 0));
  return new THREE.Vector3();
}
const dwell = it => (it ? 3800 + strip((val(it.d) || []).join(' ')).length * 38 + strip(val(it.s)).length * 20 : 4500) * S.speed;
function scheduleNext(extra = 0) {
  clearTimeout(S.timer); const bar = $('#track-dwell'); bar.style.transition = 'none'; bar.style.width = '0'; if (!S.auto || (S.narr && S.speaking)) return;
  const ms = dwell(S.hs >= 0 ? hsList[S.hs] : null) + extra; requestAnimationFrame(() => { bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%'; }); S.timer = setTimeout(() => next(), ms);
}
const seqAll = () => { const a = []; STAGES.forEach((st, i) => { a.push([i, -1]); for (let k = 0; k < st.hs(S).length; k++) a.push([i, k]); }); return a; };
const pos = () => seqAll().findIndex(([i, k]) => i === S.stage && k === S.hs);
function next() { const a = seqAll(), p = pos(); if (p >= a.length - 1) { if (S.auto) setAuto(false); return; } const [i, k] = a[p + 1]; i === S.stage ? focusHS(k) : goStage(i, k); }
function prev() { const a = seqAll(), p = pos(); if (p <= 0) return; const [i, k] = a[p - 1]; if (i === S.stage) { k < 0 ? goStage(i, -1) : focusHS(k); } else goStage(i, k); }
function setAuto(v) { S.auto = v; $('#btn-play').setAttribute('aria-pressed', v); $('#play-ico').textContent = v ? '❚❚' : '▶'; $('#play-txt').textContent = v ? 'Pausar' : 'Automático'; if (!v) { clearTimeout(S.timer); stopSpeech(); $('#track-dwell').style.width = '0'; return; } if (pos() === seqAll().length - 1) goStage(0); if (S.hs < 0) scheduleNext(); else focusHS(S.hs); }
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
  $('#legend').innerHTML = `<span><i style="background:#c88b55"></i>${ORDER.id} · ${ORDER.cliente}</span>`; updateCost();
}
function bindDock() {
  $('#btn-next').onclick = () => { manual(); next(); }; $('#btn-prev').onclick = () => { manual(); prev(); }; $('#btn-play').onclick = () => setAuto(!S.auto);
  $('#speed').onchange = e => { S.speed = +e.target.value; if (S.auto) scheduleNext(); }; $('#narrate').onchange = e => { S.narr = e.target.checked; if (!S.narr) stopSpeech(); if (S.hs >= 0) focusHS(S.hs); };
  $('#btn-help').onclick = () => bootstrap.Modal.getOrCreateInstance('#helpModal').show(); document.querySelector('[data-act=home]').onclick = e => { e.preventDefault(); goStage(0); };
  addEventListener('keydown', e => { if (e.target.matches('input,select,textarea')) return; const k = e.key.toLowerCase(); if (k === 'arrowright') { e.preventDefault(); manual(); next(); } else if (k === 'arrowleft') { e.preventDefault(); manual(); prev(); } else if (k === ' ') { e.preventDefault(); setAuto(!S.auto); } else if (k === 'r') resetCam(); else if (k === 'x') $('#btn-xray').click(); else if (k === 'g') $('#btn-rotate').click(); else if (k === 'f') $('#btn-full').click(); });
}
function resetCam() { const v = viewOf(null, STAGES[S.stage]); world.flyTo(v.pos, v.tgt, .9); if (S.hs >= 0) setTimeout(() => focusHS(S.hs), 950); }
function bindHud() {
  $('#costhud').onclick = e => e.currentTarget.classList.toggle('open'); $('#btn-reset').onclick = resetCam;
  $('#btn-rotate').onclick = e => { const on = !world.controls.autoRotate; world.controls.autoRotate = on; e.currentTarget.setAttribute('aria-pressed', on); };
  $('#btn-xray').onclick = e => { const on = !world.isolate; world.setIsolate(on); e.currentTarget.setAttribute('aria-pressed', on); }; $('#btn-full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); };
}

/* ───────── painel ───────── */
function renderPanel() {
  const st = STAGES[S.stage], panel = $('#panel');
  panel.innerHTML = `<div class="kicker">${esc(val(st.kicker))}</div><h1 class="serif">${esc(val(st.title))}</h1><div class="src-row">${st.src.map(k => `<span class="src">${esc(SRC[k])}</span>`).join('')}</div><p class="lead-p">${val(st.intro)}</p>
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
function reload(keep = true) { replan(); hsList = STAGES[S.stage].hs(S); buildPins(); refreshWidget(keep); updateHsUI(); }
const chk = (arr, set, key) => arr.map(([k, n, h], i) => `<label class="chk"><input type="checkbox" data-${key}="${k}" ${set.has(k) ? 'checked' : ''}><span>${n}${h ? `<br><small style="color:var(--sage)">${h}</small>` : ''}</span></label>`).join('');
const bindChk = (r, key, set, after) => $$(`[data-${key}]`, r).forEach(c => c.onchange = () => { const k = c.dataset[key]; c.checked ? set.add(k) : set.delete(k); after?.(); refreshWidget(true); });

/* ───────── widgets ───────── */
const prog = (a, b) => bar(a / b * 100, a >= b ? 'var(--prevention)' : 'var(--gold)');
const W = {
  start() {
    const P = S.P;
    return `<div class="card-x"><h4>Pedido ${ORDER.id} · ${ORDER.cliente}</h4><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Código</th><th>Item sob medida</th><th>Medidas (mm)</th><th>End.</th></tr></thead><tbody>${VOLS.map(v => `<tr><td>${v.code}</td><td>${v.n}</td><td>${v.mm}</td><td>${addr(v)}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="card-x"><h4>Visão do percurso interno</h4><div class="kpis">${kpi('Volumes', P.n, P.kg + ' kg · ' + num(P.vol, 1) + ' m³')}${kpi('Tempo previsto', hm(P.minutes), 'do WMS à portaria')}${kpi('Custo interno', money0(P.total), num(P.pct, 1) + '% do pedido')}${kpi('Doca / rota', ORDER.doca, ORDER.rota)}</div></div>
      <div class="card-x"><h4>Fluxo · toque para ir</h4><div class="d-grid gap-2">${STAGES.slice(1).map((s, i) => `<button type="button" class="hs-chip" data-act="go" data-v="${i + 1}" style="border-radius:10px;padding:7px 10px"><b>${i + 1}</b>${esc(val(s.title).replace(/:.*/, ''))}</button>`).join('')}</div></div>`;
  },
  startBind(r) { bindAct(r, { go: v => { manual(); goStage(+v); } }); },

  stock() {
    const map = Object.keys(ROWS).map(row => `<div class="rackmap"><b>Rua ${row}</b><div class="rm-grid">${[3, 2, 1, 0].map(l => [1, 2, 3, 4].map(m => { const k = `${row}-${String(m).padStart(2, '0')}-${l}`, i = VOLS.findIndex(v => addr(v) === k); return `<button type="button" class="rm ${i >= 0 ? 'mine' : ''} ${S.sel === k ? 'sel' : ''}" data-act="bin" data-v="${k}" title="${i >= 0 ? VOLS[i].n : 'outros pedidos'}">${i >= 0 ? VOLS[i].code.slice(4, 7) : '·'}<small>${m}-${l}</small></button>`; }).join('')).join('')}</div></div>`).join('');
    const v = VOLS.find(x => addr(x) === S.sel);
    return `<div class="card-x"><h4>Mapa de endereços (módulo-nível)</h4>${map}<div class="result ${v ? 'ok' : 'neutral'}">${v ? `${S.sel} · ${v.n}` : S.sel ? `${S.sel} · posição de outro pedido` : 'Toque numa posição'}<small>${v ? `${v.code} · ${v.kg} kg · ${equipFor(v) === 'fork' ? 'empilhadeira' : 'transpaleteira'} · status: reservado` : 'Douradas: volumes do pedido da varanda.'}</small></div></div>
      <div class="card-x"><h4>Regras do estoque</h4><label class="small mb-0">Dias em estoque: <b>${S.P.P.dias}</b></label><input type="range" class="form-range" min="1" max="30" value="${S.P.P.dias}" data-r="dias"><div class="kpis">${kpi('Posições do pedido', VOLS.length)}${kpi('Permanência', money0(S.P.storage), `R$ ${num(S.P.P.posDia, 2)}/posição-dia`)}</div><div class="chips mt-2">${['Endereçamento único', 'FIFO por lote', 'Nível baixo p/ pesados', 'Status: disponível/reservado/bloqueado', 'Inventário cíclico'].map(i => `<span>${i}</span>`).join('')}</div></div>`;
  },
  stockBind(r) {
    bindAct(r, { bin: k => { S.sel = k; world.setHot([k]); const b = world.bins[k]; world.flyTo([b.x + 3, b.y + 4.6, b.z + 7.5], [b.x, b.y + .5, b.z], 1.1); refreshWidget(true); } });
    $$('[data-r]', r).forEach(i => i.oninput = () => { S.params.dias = +i.value; clearTimeout(S._pt); S._pt = setTimeout(() => reload(true), 150); });
  },

  order() {
    const steps = [['Liberar pedido', `${ORDER.id} aprovado: itens produzidos, pagos e disponíveis.`], ['Reservar saldo', `${VOLS.length} endereços reservados; status “reservado”.`], ['Gerar rota de coleta', `Estratégia ${STRAT[S.P.P.strategy][0]} · ${S.P.P.optimized ? 'rota otimizada' : 'sem otimização'} · ${num(S.P.dist, 0)} m.`], ['Imprimir etiquetas', `${VOLS.length} etiquetas com código, volume e doca ${ORDER.doca}.`], ['Atribuir tarefa no coletor', `Operador e separador recebem a tarefa em tempo real.`]];
    const route = S.P.P.optimized ? [...VOLS].sort((a, b) => a.row.localeCompare(b.row) || a.mod - b.mod) : VOLS;
    return `<div class="card-x"><h4>Fluxo de informação · execute</h4>${steps.map(([t, d], i) => `<button type="button" class="pipe ${S.pipe > i ? 'done' : S.pipe === i ? 'next' : ''}" data-act="pipe" data-v="${i + 1}"><b>${i + 1}</b><span>${t}<small>${S.pipe > i ? d : ''}</small></span></button>`).join('')}${prog(S.pipe, 5)}</div>
      <div class="card-x"><h4>Estratégia de separação</h4>${seg(Object.entries(STRAT).map(([k, v]) => [k, v[0].split(' (')[0]]), S.P.P.strategy, 'strat')}<label class="chk p-0 mt-2"><input type="checkbox" id="opt" ${S.P.P.optimized ? 'checked' : ''}> Otimizar rota de coleta</label><div class="kpis mt-2">${kpi('Distância', num(S.P.dist, 0) + ' m')}${kpi('Separação', num(S.P.pickMin, 0) + ' min')}</div></div>
      ${S.pipe >= 3 ? `<div class="card-x"><h4>Lista de separação (${ORDER.id})</h4><table class="tbl"><thead><tr><th>Seq.</th><th>Endereço</th><th>Código</th><th>Equip.</th></tr></thead><tbody>${route.map((v, i) => `<tr><td>${i + 1}</td><td>${addr(v)}</td><td>${v.code}</td><td>${equipFor(v) === 'fork' ? 'Empilh.' : 'Transp.'}</td></tr>`).join('')}</tbody></table></div>` : ''}<div class="card-x"><h4>Status do pedido</h4>${timeline()}</div>`;
  },
  orderBind(r) { bindAct(r, { pipe: v => { const n = +v; if (n === S.pipe + 1) { S.pipe = n; hotFor(2); refreshWidget(true); } }, strat: v => { S.params.strategy = v; reload(true); } }); r.querySelector('#opt').onchange = e => { S.params.optimized = e.target.checked; reload(true); }; },

  prep() {
    const ok = S.pre.size === PRE_ALL.length;
    return `${PRE.map(([g, items]) => `<div class="card-x"><h4>${g}</h4>${chk(items.map(t => [t, t, '']), S.pre, 'pk')}</div>`).join('')}
      <div class="card-x"><div class="result ${ok ? 'ok' : 'neutral'}">${ok ? 'Operação liberada: recursos conformes' : `${PRE_ALL.length - S.pre.size} verificação(ões) pendente(s)`}<small>Item reprovado: equipamento etiquetado “não operar” e manutenção acionada.</small></div>${prog(S.pre.size, PRE_ALL.length)}<button class="btn btn-sm btn-outline-gold mt-2" data-act="all">Marcar todos como conformes</button></div>
      <div class="card-x"><h4>Recursos e custo-hora</h4><table class="tbl"><tbody><tr><td>Empilhadeira</td><td>${money0(S.P.P.eq.fork)}/h + operador ${money0(S.P.P.rate.emp)}/h</td></tr><tr><td>Transpaleteira</td><td>${money0(S.P.P.eq.jack)}/h + separador ${money0(S.P.P.rate.sep)}/h</td></tr><tr><td>Coletor RF</td><td>${money0(S.P.P.eq.rf)}/h</td></tr><tr><td>Doca</td><td>${money0(S.P.veh.doca)}/h</td></tr></tbody></table></div>`;
  },
  prepBind(r) { bindChk(r, 'pk', S.pre); bindAct(r, { all: () => { PRE_ALL.forEach(i => S.pre.add(i)); refreshWidget(true); } }); },

  pick() {
    const done = S.picked >= VOLS.length, v = VOLS[S.picked];
    return `<div class="card-x"><h4>Coletor RF · tarefa ${S.picked + (done ? 0 : 1)}/${VOLS.length}</h4>${done ? '<div class="result ok">Separação concluída<small>Todos os volumes estão na área de conferência.</small></div>' : `<dl class="kv"><dt>Ir para</dt><dd><b>${addr(v)}</b></dd><dt>Item</dt><dd>${v.n}</dd><dt>Código</dt><dd>${v.code}</dd><dt>Equipamento</dt><dd>${equipFor(v) === 'fork' ? 'Empilhadeira retrátil (nível ' + v.lvl + ')' : 'Transpaleteira (nível 0)'}</dd><dt>Tempo padrão</dt><dd>${num(S.P.picks[S.picked], 1)} min</dd></dl>
      <div class="d-flex flex-wrap gap-2 mt-2"><button class="btn btn-sm btn-gold" data-act="pick" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Em movimento…' : '▶ Bipar e coletar'}</button><button class="btn btn-sm btn-outline-gold" data-act="pickall" ${S.busy ? 'disabled' : ''}>Separar todos</button><button class="btn btn-sm btn-outline-gold" data-act="wrong" ${S.busy ? 'disabled' : ''}>Simular leitura errada</button></div>`}
      ${S.msg ? `<div class="result bad">${S.msg}</div>` : ''}<label class="chk p-0 mt-2"><input type="checkbox" id="fol" ${S.follow ? 'checked' : ''}> Câmera acompanha o equipamento</label>${prog(S.picked, VOLS.length)}<button class="btn btn-sm btn-outline-gold mt-2" data-act="rst">↺ Devolver ao estoque</button></div>
      <div class="card-x"><h4>Procedimento por volume</h4><ol class="proc"><li>Deslocar ao endereço pela rota indicada.</li><li>Bipar o <b>endereço</b> e depois o <b>código do volume</b>.</li><li>Posicionar, elevar, retirar e recuar com visibilidade.</li><li>Transportar com carga baixa pelo corredor.</li><li>Depositar na conferência e confirmar no coletor.</li></ol></div>
      <div class="card-x"><h4>Volumes</h4><table class="tbl"><tbody>${VOLS.map((x, i) => `<tr class="${i === S.picked ? 'hl' : ''}"><td>${addr(x)}</td><td>${x.n}</td><td>${i < S.picked ? '<span class="text-success">✔</span>' : '—'}</td></tr>`).join('')}</tbody></table></div>`;
  },
  pickBind(r) {
    bindAct(r, { pick: () => { manual(); pickNext(false); }, pickall: () => { manual(); pickNext(true); }, wrong: () => { const v = VOLS[S.picked], o = VOLS[(S.picked + 3) % VOLS.length]; S.msg = `Leitura ${o.code} no endereço ${addr(v)}: não confere!<small>O coletor bloqueia a coleta. Confirme o endereço e o código esperados (${v.code}).</small>`; refreshWidget(true); }, rst: () => { S.picked = 0; S.msg = ''; applyScene(4); refreshWidget(true); } });
    r.querySelector('#fol').onchange = e => { S.follow = e.target.checked; };
  },

  conf() {
    const bad = S.err ? 4 : -1, done = S.conf >= VOLS.length, nc = S.err && !S.fixed;
    const errTxt = { medida: ['Medida fora da tolerância', 'Mesa de centro com 912 mm (projeto 900 ±3). Bloquear, abrir RNC e ajustar na produção ou repor.'], avaria: ['Avaria no acabamento', 'Risco no tampo da mesa. Foto, bloqueio, reparo ou reposição do estoque.'], codigo: ['Código trocado', 'Volume de outro pedido no lugar da mesa. Devolver ao endereço e separar o correto.'], falta: ['Volume faltante', 'Mesa não localizada no endereço. Inventário do endereço e busca antes de liberar.'] };
    return `<div class="card-x"><h4>Conferência 100% · pedido × físico</h4><table class="tbl"><thead><tr><th>Volume</th><th>Código</th><th>Medida</th><th>Estado</th></tr></thead><tbody>${VOLS.map((v, i) => { const ck = i < S.conf, e = ck && i === bad && nc; return `<tr class="${i === S.conf ? 'hl' : ''}"><td>${i + 1}. ${v.n}</td><td>${ck ? (e && S.err === 'codigo' ? '✖' : '✔') : '—'}</td><td>${ck ? (e && S.err === 'medida' ? '<span class="text-warning">+12 mm</span>' : '✔') : '—'}</td><td>${ck ? (e ? '<span class="text-warning">NC</span>' : '<span class="text-success">OK</span>') : '—'}</td></tr>`; }).join('')}</tbody></table>
      <div class="d-flex gap-2 mt-2"><button class="btn btn-sm btn-gold" data-act="c1" ${done ? 'disabled' : ''}>Conferir próximo</button><button class="btn btn-sm btn-outline-gold" data-act="call" ${done ? 'disabled' : ''}>Conferir todos</button><button class="btn btn-sm btn-outline-gold" data-act="crst">↺</button></div>${prog(S.conf, VOLS.length)}</div>
      <div class="card-x"><h4>Simular divergência</h4>${seg([['', 'Nenhuma'], ['medida', 'Medida'], ['avaria', 'Avaria'], ['codigo', 'Código'], ['falta', 'Falta']], S.err, 'err')}
      <div class="result ${nc && S.conf > bad ? 'bad' : done ? 'ok' : 'neutral'}">${nc && S.conf > bad ? errTxt[S.err][0] : done ? (S.err ? 'Divergência tratada · pedido liberado' : 'Separação confere com o pedido') : 'Conferência em andamento'}<small>${nc && S.conf > bad ? errTxt[S.err][1] : done ? `Acuracidade de separação: ${num(S.P.accuracy, 1)}%.` : 'Código, quantidade, medidas (±3 mm), acabamento, peso e etiqueta.'}</small></div>
      ${nc && S.conf > bad ? '<button class="btn btn-sm btn-gold" data-act="fix">Tratar divergência e reconferir</button>' : ''}<p class="small mt-2 mb-0" style="color:var(--sage)">Cada divergência soma ~35 min de retrabalho e material: ${money0(S.P.P.errors * (35 / 60 * S.P.P.rate.conf + 28))}.</p></div>`;
  },
  confBind(r) {
    const set = e => { S.err = e; S.fixed = false; S.params.errors = e ? 1 : 0; reload(true); };
    bindAct(r, { c1: () => { if (S.err && !S.fixed && S.conf > 4) return; S.conf++; refreshWidget(true); }, call: () => { S.conf = S.err && !S.fixed ? 5 : VOLS.length; refreshWidget(true); }, crst: () => { S.conf = 0; S.fixed = false; refreshWidget(true); }, err: v => { S.conf = 0; set(v); }, fix: () => { S.fixed = true; refreshWidget(true); } });
  },

  pack() {
    const steps = ['Proteger', 'Etiquetar', 'Unitizar'];
    return `<div class="card-x"><h4>Passo a passo</h4><div class="sub-steps" style="grid-template-columns:repeat(3,1fr)">${steps.map((t, i) => `<button data-act="pk" data-v="${i + 1}" class="${S.pack === i + 1 ? 'on' : S.pack > i + 1 ? 'done' : ''}"><b>${i + 1}</b>${t}</button>`).join('')}</div><button class="btn btn-sm btn-outline-gold mt-3" data-act="pk" data-v="0">↺ Recomeçar</button><p class="small mt-2 mb-0" style="color:var(--sage)">Tempo: ${num(S.P.acts[4].min, 0)} min · 2 embaladores · ${money0(S.P.acts[4].cost)}.</p></div>
      <div class="card-x"><h4>Etiqueta logística</h4><div class="label"><b>LOGPLANEJADOS</b><span>${ORDER.id} · ${ORDER.rota} · ${ORDER.doca}</span><strong>VOLUME 1/${VOLS.length}</strong><span>${VOLS[0].code} · ${VOLS[0].kg} kg</span><i></i></div></div>
      <div class="card-x"><h4>Unitização</h4><table class="tbl"><tbody><tr><td>Palete 1</td><td>Sofá (estrutura e assentos), mesa, painéis</td></tr><tr><td>Palete 2</td><td>Poltronas, estante e baú</td></tr></tbody></table><div class="chips mt-2">${['Pesados embaixo', 'Sem balanço além do palete', 'Stretch ≥ 50% sobreposto', 'Etiqueta voltada para fora'].map(i => `<span>${i}</span>`).join('')}</div></div>`;
  },
  packBind(r) { bindAct(r, { pk: v => { manual(); packTo(+v); } }); },

  move() {
    return `<div class="card-x"><h4>Movimentar paletes para a ${ORDER.doca}</h4><button class="btn btn-sm btn-gold" data-act="mv" ${S.moved || S.busy ? 'disabled' : ''}>${S.moved ? '✔ Paletes na doca' : S.busy ? 'Em movimento…' : '▶ Levar à doca com a transpaleteira'}</button> <button class="btn btn-sm btn-outline-gold" data-act="back">↺</button>
      <div class="kpis mt-3">${kpi('Tempo', num(S.P.acts[5].min, 0) + ' min')}${kpi('Custo', money0(S.P.acts[5].cost))}</div></div>
      <div class="card-x"><h4>Regras de movimentação</h4>${chk(['Rota livre e faixa de pedestres respeitada', 'Carga baixa, garfos sob toda a base', 'Velocidade reduzida em cruzamentos', 'Volumes depositados na área demarcada', 'Foto da carga na doca'].map(t => [t, t, '']), S.mvc, 'mk')}</div><div class="card-x"><h4>Status</h4>${timeline()}</div>`;
  },
  moveBind(r) { bindChk(r, 'mk', S.mvc); bindAct(r, { mv: () => { manual(); moveToDock(); }, back: () => { S.moved = false; applyScene(7); refreshWidget(true); } }); },

  vehicle() {
    const crit = VCHK.filter(x => x[2]), bad = VCHK.filter(([k]) => S.vc[k] === 'nok'), okAll = VCHK.every(([k]) => S.vc[k] === 'ok');
    return `<div class="card-x"><h4>Veículo programado</h4>${seg(Object.entries(VEH).map(([k, v]) => [k, v.n.split(' (')[0]]), S.P.P.veh, 'veh')}<div class="u-row"><span>Volume</span>${bar(S.P.vol / S.P.veh.cap * 100, S.P.fits ? 'var(--prevention)' : 'var(--external)')}<em>${num(S.P.vol / S.P.veh.cap * 100, 0)}%</em></div><div class="u-row"><span>Peso</span>${bar(S.P.kg / S.P.veh.kg * 100, 'var(--prevention)')}<em>${num(S.P.kg / S.P.veh.kg * 100, 0)}%</em></div>
      <button class="btn btn-sm btn-gold mt-2" data-act="call" ${S.arrived || S.busy ? 'disabled' : ''}>${S.arrived ? '✔ Veículo na doca' : S.busy ? 'Chegando…' : '🚚 Chamar veículo (portaria)'}</button></div>
      <div class="card-x"><h4>Checklist do veículo ${S.arrived ? '' : '(após a chegada)'}</h4>${VCHK.map(([k, t, c]) => `<div class="vline"><span>${t}${c ? ' <em>crítico</em>' : ''}</span><span class="seg"><button type="button" class="${S.vc[k] === 'ok' ? 'on' : ''}" data-act="ok" data-v="${k}" ${S.arrived ? '' : 'disabled'}>OK</button><button type="button" class="${S.vc[k] === 'nok' ? 'on' : ''}" data-act="nok" data-v="${k}" ${S.arrived ? '' : 'disabled'}>NOK</button></span></div>`).join('')}
      <button class="btn btn-sm btn-outline-gold mt-2" data-act="allok" ${S.arrived ? '' : 'disabled'}>Marcar todos OK</button>
      <div class="result ${bad.some(x => x[2]) || !S.P.fits ? 'bad' : S.vok ? 'ok' : 'neutral'}">${!S.P.fits ? 'Veículo sem capacidade: solicitar outro' : bad.some(x => x[2]) ? 'Bloqueado: item crítico reprovado' : S.vok ? 'Doca liberada: pode carregar' : okAll || (S.arrived && !bad.some(x => x[2]) && crit.every(([k]) => S.vc[k] === 'ok')) ? 'Pronto para liberar a doca' : 'Complete a inspeção'}<small>${bad.length ? 'Registrar: ' + bad.map(x => x[1]).join('; ') + '. Corrigir ou trocar o veículo.' : 'Itens críticos reprovados impedem o carregamento.'}</small></div>
      <button class="btn btn-gold w-100" data-act="free" ${S.arrived && S.P.fits && okAll && !S.vok ? '' : 'disabled'}>${S.vok ? '✔ Doca liberada (sinal verde)' : 'Liberar doca para carregamento'}</button></div>`;
  },
  vehicleBind(r) {
    bindAct(r, { veh: v => { S.params.veh = v; reload(true); }, call: () => { manual(); callTruck(); }, ok: k => { S.vc[k] = 'ok'; refreshWidget(true); }, nok: k => { S.vc[k] = 'nok'; S.vok = false; applyDock(); refreshWidget(true); }, allok: () => { VCHK.forEach(([k]) => S.vc[k] = 'ok'); refreshWidget(true); }, free: () => { S.vok = true; applyDock(); world.setDoor(true); refreshWidget(true); } });
  },

  load() {
    const nxt = LOAD_ORDER[S.load], done = S.load >= VOLS.length, order = [3, 0, 5, 1, 7, 6, 4, 2];
    return `<div class="card-x"><h4>Plano de carga · escolha o próximo volume</h4><p class="small" style="color:var(--paper-2)">Base pesada no piso e ao fundo; itens leves apoiados depois.</p><div class="d-flex flex-wrap gap-2">${order.map(i => `<button type="button" class="hs-chip ${LOAD_ORDER.indexOf(i) < S.load ? 'seen' : ''}" data-act="ld" data-v="${i}" style="padding:5px 11px" ${S.busy ? 'disabled' : ''}>${VOLS[i].n} · ${VOLS[i].kg} kg</button>`).join('')}</div>
      <div class="result ${done ? 'ok' : S.msg ? 'bad' : 'neutral'}">${done ? 'Todos os volumes no baú' : S.msg || `Próximo sugerido: ${VOLS[nxt].n}`}</div><div class="d-flex flex-wrap gap-2"><button class="btn btn-sm btn-outline-gold" data-act="auto" ${done || S.busy ? 'disabled' : ''}>Carregar na ordem correta</button><button class="btn btn-sm ${S.strapped ? 'btn-gold' : 'btn-outline-gold'}" data-act="strap" ${done && !S.strapped ? '' : 'disabled'}>${S.strapped ? '✔ Cintas e QR conferidos' : 'Aplicar cintas e conferir QR'}</button><button class="btn btn-sm btn-outline-gold" data-act="rl">↺</button></div>${prog(S.load + (S.strapped ? 1 : 0), 9)}</div>
      <div class="card-x"><h4>Romaneio · leitura na porta</h4><table class="tbl"><tbody>${LOAD_ORDER.map((i, k) => `<tr class="${k === S.load ? 'hl' : ''}"><td>${k + 1}º</td><td>${VOLS[i].n}</td><td>${k < S.load ? '<span class="text-success">✔ lido</span>' : '—'}</td></tr>`).join('')}</tbody></table><p class="small mb-0" style="color:var(--sage)">Tempo: ${num(S.P.acts[7].min, 0)} min · expedidor + 2 carregadores · ${money0(S.P.acts[7].cost)}.</p></div>`;
  },
  loadBind(r) {
    bindAct(r, { ld: v => { const i = +v, p = LOAD_ORDER.indexOf(i); if (p < S.load) S.msg = 'Esse volume já está no baú.'; else if (p === S.load) { manual(); loadNext(false); return; } else S.msg = `Ainda não: antes dele entra ${VOLS[LOAD_ORDER[S.load]].n} (base e peso primeiro).`; refreshWidget(true); }, auto: () => { manual(); loadNext(true); }, strap: () => { S.strapped = true; world.straps.visible = true; S.msg = ''; refreshWidget(true); }, rl: () => { S.load = 0; S.strapped = false; S.msg = ''; applyScene(9); refreshWidget(true); } });
  },

  release() {
    const docs = [['nfe', 'NF-e emitida e DANFE entregue ao motorista'], ['rom', 'Romaneio assinado por expedidor e motorista'], ['chk', 'Checklist do veículo anexado'], ['foto', 'Fotos da carga travada'], ['seal', 'Lacre aplicado e número registrado'], ['orient', 'Motorista orientado: rota, contato e cuidados']];
    const ok = docs.every(([k]) => S.docs.has(k));
    const pend = [!S.strapped && 'carga não conferida/travada', !S.vok && 'veículo sem liberação'].filter(Boolean);
    return `<div class="card-x"><h4>Documentos e lacre</h4>${chk(docs.map(([k, t]) => [k, t, '']), S.docs, 'dk')}<button class="btn btn-sm btn-outline-gold mt-2" data-act="all">Marcar todos</button></div>
      <div class="card-x"><h4>Decisão da portaria</h4><div class="result ${S.departed ? 'ok' : pend.length ? 'bad' : ok ? 'neutral' : 'neutral'}">${S.departed ? 'Veículo liberado e em rota para o cliente' : pend.length ? 'Pendências: ' + pend.join(' e ') : ok ? 'Pronto para liberar' : `Faltam ${docs.length - S.docs.size} item(ns)`}<small>Lacre ${S.sealed ? 'nº 62031-A aplicado' : 'ainda não aplicado'}.</small></div>
      ${pend.length && !S.departed ? '<button class="btn btn-sm btn-outline-gold mb-2" data-act="fixp">Resolver pendências das etapas 8 e 9</button>' : ''}
      <button class="btn btn-gold w-100" data-act="rel" ${ok && !pend.length && !S.departed && !S.busy ? '' : 'disabled'}>${S.departed ? '✔ Liberado' : S.busy ? 'Saindo…' : 'Liberar saída na portaria'}</button></div><div class="card-x"><h4>Status do pedido</h4>${timeline()}</div>`;
  },
  releaseBind(r) {
    $$('[data-dk]', r).forEach(c => c.onchange = () => { const k = c.dataset.dk; c.checked ? S.docs.add(k) : S.docs.delete(k); if (k === 'seal') { S.sealed = c.checked; world.seal.visible = c.checked; } refreshWidget(true); });
    bindAct(r, { all: () => { ['nfe', 'rom', 'chk', 'foto', 'seal', 'orient'].forEach(k => S.docs.add(k)); S.sealed = true; world.seal.visible = true; refreshWidget(true); }, fixp: () => { VCHK.forEach(([k]) => S.vc[k] = 'ok'); S.arrived = S.vok = S.strapped = true; S.load = VOLS.length; applyScene(10); refreshWidget(true); }, rel: () => { manual(); release(); } });
  },

  cost() {
    const P = S.P, cols = ['#6f9fb3', '#8ea190', '#c88b55', '#efc493', '#7a9c85', '#bb9a68', '#9a8fb3', '#c97858', '#d9c19a'];
    let t = 0; const g = P.acts.map((a, i) => { const x = 100 * t / P.minutes; t += a.min; return `<div class="g-row"><span>${a.n}</span><div class="g-bar"><i style="left:${x}%;width:${Math.max(1.5, 100 * a.min / P.minutes)}%;background:${cols[i]}"></i></div><em>${num(a.min, 0)}′</em></div>`; }).join('');
    const sc = [['Atual', {}], ['2 separadores', { pickers: 2 }], ['Separação em onda', { strategy: 'onda' }], ['Sem otimizar rota', { optimized: false }], ['Com 1 divergência', { errors: 1 }]].map(([n, o]) => { const q = plan({ ...S.params, ...o }); return `<tr><td>${n}</td><td>${hm(q.minutes)}</td><td>${money0(q.total)}</td></tr>`; }).join('');
    return `<div class="card-x"><h4>Resumo</h4><div class="kpis">${kpi('Tempo total', hm(P.minutes), 'WMS → portaria')}${kpi('Custo total', money0(P.total), num(P.pct, 1) + '% do pedido')}${kpi('Produtividade', num(P.lph, 1) + ' vol/h', 'na separação')}${kpi('Acuracidade', num(P.accuracy, 1) + '%', 'meta ≥ 99,5%')}</div></div>
      <div class="card-x"><h4>Linha do tempo (sequencial)</h4>${g}</div>
      <div class="card-x"><h4>Recursos e custo por atividade</h4><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Atividade</th><th>Pessoas / equipamentos</th><th>R$</th></tr></thead><tbody>${P.acts.map(a => `<tr><td style="white-space:normal">${a.n}</td><td>${a.who}<br><small>${a.eqn}</small></td><td>${money0(a.cost)}</td></tr>`).join('')}<tr><td>Armazenagem</td><td>${P.P.dias} dias</td><td>${money0(P.storage)}</td></tr><tr><td>Indiretos</td><td>${P.P.indir}%</td><td>${money0(P.indir)}</td></tr><tr class="hl"><td><b>Total</b></td><td></td><td><b>${money0(P.total)}</b></td></tr></tbody></table></div><div class="kpis">${kpi('Pessoas', money0(P.lab))}${kpi('Equipamentos', money0(P.eqc))}${kpi('Materiais', money0(P.mat))}${kpi('Armazenagem', money0(P.storage))}</div></div>
      <div class="card-x"><h4>Alavancas</h4>${seg([[1, '1 separador'], [2, '2 separadores']], P.P.pickers, 'pk')}<div class="mt-2">${seg(Object.entries(STRAT).map(([k, v]) => [k, v[0].split(' (')[0]]), P.P.strategy, 'strat')}</div><label class="small mt-2 mb-0">Dias em estoque: <b>${P.P.dias}</b></label><input type="range" class="form-range" min="1" max="30" value="${P.P.dias}" data-r="dias"><label class="small mb-0">Indiretos: <b>${P.P.indir}%</b></label><input type="range" class="form-range" min="0" max="30" value="${P.P.indir}" data-r="indir"></div>
      <div class="card-x"><h4>Cenários</h4><table class="tbl"><thead><tr><th>Cenário</th><th>Tempo</th><th>Custo</th></tr></thead><tbody>${sc}</tbody></table></div>`;
  },
  costBind(r) { bindAct(r, { pk: v => { S.params.pickers = +v; reload(true); }, strat: v => { S.params.strategy = v; reload(true); } }); $$('[data-r]', r).forEach(i => i.oninput = () => { S.params[i.dataset.r] = +i.value; clearTimeout(S._pt); S._pt = setTimeout(() => reload(true), 150); }); },

  close() {
    const P = S.P, right = Object.entries(S.quiz).filter(([i, k]) => QUIZ[i].a === k).length;
    const docs = [['Ordem de separação', 'Lista, rota e reserva no WMS'], ['Checklist pré-uso', 'Empilhadeira, transpaleteira e EPIs'], ['Conferência 100%', 'Pedido × físico, medidas e estado'], ['Etiquetas e paletes', 'Rastreabilidade por volume'], ['Checklist do veículo', 'Condição, segurança e documentos'], ['NF-e, romaneio e lacre', 'Liberação na portaria']];
    return `<div class="card-x"><h4>Resumo</h4><div class="kpis">${kpi('Pedido', ORDER.id)}${kpi('Tempo interno', hm(P.minutes))}${kpi('Custo interno', money0(P.total))}${kpi('Acuracidade', num(P.accuracy, 1) + '%')}</div></div><div class="card-x"><h4>Dossiê da expedição</h4>${docs.map(([a, b]) => `<div class="doc-item"><b>${a}</b><span>${b}</span></div>`).join('')}</div>
      <div class="card-x"><h4>Teste rápido</h4>${QUIZ.map((q, i) => `<div class="quiz-q"><p>${i + 1}. ${q.q}</p>${q.o.map((o, k) => `<button type="button" class="quiz-opt ${S.quiz[i] === undefined ? '' : k === q.a ? 'right' : S.quiz[i] === k ? 'wrong' : ''}" data-qi="${i}" data-v="${k}">${o}</button>`).join('')}<div class="quiz-fb">${S.quiz[i] === undefined ? '' : esc(q.f)}</div></div>`).join('')}<div class="result ${Object.keys(S.quiz).length === QUIZ.length ? 'ok' : 'neutral'}">Acertos: ${right} / ${QUIZ.length}</div></div>
      <div class="card-x" style="border-color:var(--gold)"><h4>Mensagem final</h4><p class="serif mb-0" style="font-size:20px;color:var(--gold-light)">Informação certa antes do movimento, conferência antes da carga e veículo conforme antes da saída.</p></div>`;
  },
  closeBind(r) { r.addEventListener('click', e => { const b = e.target.closest('[data-qi]'); if (!b || S.quiz[b.dataset.qi] !== undefined) return; S.quiz[b.dataset.qi] = +b.dataset.v; refreshWidget(true); }); },
};
function applyDock() { world.dockLamp.material.color.setHex(S.vok ? 0x3ac06a : 0xa94d4e); world.dockLamp.material.emissive.setHex(S.vok ? 0x1c7a3a : 0x5a1a1a); }

init();
