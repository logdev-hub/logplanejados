import * as THREE from 'three';
import { World, ZONES, zv, CLIENT_X, DEPOT_X, STOP_X, RACK_C } from './scene.js';
import { ORDER, VEH, plan, money, money0, num } from './model.js';
import { STAGES, VIEWS, STATUS, QUIZ, SRC } from './content.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = h => String(h).replace(/<[^>]+>/g, '');
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

const S = {
  stage: 0, hs: -1, auto: false, speed: 1, narr: false, seen: new Set(), visited: new Set(), timer: null, speaking: false,
  params: {}, P: null, chkOrder: new Set(), approved: false, picked: 0, pack: 0, load: 0, docs: new Set(), veh: new Set(), released: false,
  travel: 0, incid: {}, unload: 0, inst: 0, acc: new Set(), occ: {}, signed: false, nps: 9, left: 0, quiz: {}, bip: '',
};
let world, hsList = [], pins = [];
const val = (x, ...a) => typeof x === 'function' ? x(S, ...a) : x;
const replan = () => { S.P = plan(S.params); };

/* ───────── início ───────── */
async function init() {
  replan(); world = new World($('#gl'), $('#stage')); buildStepper(); bindDock(); bindHud();
  try { await world.load('maquete-sala.glb'); } catch (e) { console.error(e); $('#loading').classList.add('d-none'); $('#load-error').classList.remove('d-none'); return; }
  world.buildVolumes(); world.buildPackClone(); world.onFrame = updatePins; $('#loading').classList.add('hide');
  const m = location.hash.match(/e(\d+)/); goStage(m && STAGES[+m[1]] ? +m[1] : 0, -1, true);
}

/* ───────── cena por etapa ───────── */
const viewOf = (v, st) => { v = v || st.view; if (v.startsWith('zone:')) return zv(v.slice(5)); return VIEWS[v]; };
function truckPose(i) {
  const w = world;
  if (i === 7) { w.setTruckU(S.travel / 100, false); w.others.visible = S.travel < 52; }
  else if (i === 8 || i === 9) { w.setTruckU(1, false); }
  else if (i === 10) { S.left ? w.setTruckU(S.left === 3 ? 0 : 1, S.left >= 2) : w.setTruckU(1, false); }
  else w.setTruckU(0, false);
  if (i < 7) w.others.visible = i >= 5 && S.load >= 2; else if (i >= 8) w.others.visible = false;
  w.straps.visible = i >= 5 && i <= 7 && S.load >= 3;
}
function volLocFor(i) {
  const n = ORDER.vols.length;
  if (i === 3) return { loc: 'picking', only: [...Array(S.picked).keys()] };
  if (i === 4) return S.pack >= 6 ? { loc: 'embal' } : null;
  if (i === 5) return { loc: S.load >= 1 ? 'truck' : 'doca' };
  if (i === 6 || i === 7) return { loc: 'truck' };
  if (i === 8) return { loc: ['truck', 'curb', 'in'][S.unload] };
  if (i === 9) return S.inst === 0 ? { loc: 'in' } : null;
  return null;
}
function applyScene(i) {
  const st = STAGES[i], w = world;
  w.truck.visible = st.truck !== undefined || i === 7 || i === 8 || i === 9; if (w.truck.visible) truckPose(i);
  w.helperF.visible = i === 8 || i === 9; w.helperF.position.set(CLIENT_X - 1.4, 0, 5.6); w.drvOut.visible = i === 8; w.drvOut.position.set(CLIENT_X + .6, 0, 6.1);
  const rs = i === 9 ? S.inst : (st.rack ?? 0); w.setRackStep(rs, false);
  w.hideVolumes(); const vl = volLocFor(i); if (vl) w.moveVolumes(vl.loc, .01, null, vl.only);
  w.packG.visible = i === 4; if (i === 4) w.setPackStep(S.pack, false);
  w.setZoneActive(st.zone || null); w.setFocus(typeof st.focus === 'function' ? st.focus(S) : st.focus);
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
  if (it.pk) setPack(it.pk); if (it.load) setLoad(it.load); if (it.inst) setInst(it.inst);
  const pos = hsWorld(it), v = viewOf(it.view, st), z = Math.min(.92, (it.z ?? .5) * (st.view === 'room' && !it.view ? 1 : 1.25));
  const base = new THREE.Vector3(...v.pos), tg = new THREE.Vector3(...v.tgt), nt = tg.clone().lerp(pos, z), cp = nt.clone().add(base.sub(tg).multiplyScalar(1 - z * .5));
  world.flyTo(cp.toArray(), nt.toArray(), 1.2); updateHsUI(); showCaption(it); updateChrome();
  S.speaking = false; speak(it, () => { if (S.auto) scheduleNext(900); }); scheduleNext();
}
function hsWorld(it) {
  if (it.w) return new THREE.Vector3(...it.w);
  if (it.rack) return new THREE.Vector3(RACK_C[0] + it.rack[0], RACK_C[1] + it.rack[1], RACK_C[2] + it.rack[2]);
  if (it.zone) { const [k, dx, y, dz] = it.zone, p = ZONES[k].p; return new THREE.Vector3(p[0] + dx, y, p[1] + dz); }
  if (it.truckP) return world.truck.localToWorld(new THREE.Vector3(...it.truckP));
  if (it.pack) return world.packPos(it.pack);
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
  $('#legend').innerHTML = `<span><i style="background:#c88b55"></i>${ORDER.id}</span>`; updateCost();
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

/* ───────── custo acumulado ───────── */
function costLines() {
  const P = S.P, t = P.t, c = P.c, pool = c.veiculo + c.equipe, D = t.visita + 2 * t.rota, k = m => pool * m / D, stg = S.stage, tr = S.travel / 100;
  const L = [
    [1, 'Processamento do pedido', c.pedido, S.approved || stg > 1 ? 1 : .4],
    [3, 'Separação (picking)', c.picking, stg > 3 ? 1 : S.picked / ORDER.vols.length],
    [4, 'Embalagem e etiquetas', c.embal, stg > 4 ? 1 : S.pack / 6],
    [5, 'Carregamento', c.carga, stg > 5 ? 1 : S.load / 4],
    [6, 'Documentos fiscais e seguro', c.docs + c.seguro, stg > 6 ? 1 : S.docs.size / 5],
    [7, 'Frete · ida até o cliente', k(t.rota), stg > 7 ? 1 : tr],
    [8, 'Equipe · descarga e acesso', k(t.chegada + t.descarga + t.levar), stg > 8 ? 1 : S.unload / 2],
    [9, 'Montagem do rack', k(t.inst) + c.montagem, stg > 9 ? 1 : S.inst / 5],
    [10, 'Aceite, retorno e risco', k(t.aceite + t.rota) + c.risco, stg > 10 ? 1 : S.signed ? .7 : .1],
  ];
  return L.filter(([st]) => st <= stg).map(([st, n, v, f]) => ({ st, n, v: v * Math.max(0, Math.min(1, f)) }));
}
let _costShown = 0;
function updateCost() {
  const el = $('#costhud'); if (!el) return; const lines = costLines(), tot = sum(lines, l => l.v), open = el.classList.contains('open');
  el.innerHTML = `<small>Custo logístico acumulado do pedido</small><b id="cost-val">${money0(_costShown)}</b><small>${S.P ? num(tot / ORDER.valor * 100, 1) + '% do valor do pedido' : ''}</small><ul>${lines.map(l => `<li class="${l.st === S.stage ? 'cur' : ''}"><span>${l.n}</span><span>${money0(l.v)}</span></li>`).join('')}</ul>`;
  el.classList.toggle('open', open); const from = _costShown; cancelAnimationFrame(updateCost._r); const t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / 700); _costShown = from + (tot - from) * k; const v = $('#cost-val'); if (v) v.textContent = money0(_costShown); if (k < 1) updateCost._r = requestAnimationFrame(step); }; updateCost._r = requestAnimationFrame(step);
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
const stIdx = () => [0, S.approved ? 1 : 0, 1, 2, 3, S.load >= 4 ? 4 : 3, S.released ? 5 : 4, S.travel >= 100 ? 7 : S.travel > 0 ? 6 : 5, 7, 8, 8, 8, 8][S.stage];
const timeline = () => { const k = stIdx(); return `<div class="tl">${STATUS.map((s, i) => `<div class="tl-i ${i <= k ? 'on' : ''} ${i === k ? 'cur' : ''}"><i></i><span>${s}</span></div>`).join('')}</div>`; };
function reload(keep = true) { replan(); hsList = STAGES[S.stage].hs(S); buildPins(); refreshWidget(keep); updateHsUI(); }
const chk = (arr, set, key) => arr.map(([k, n, h], i) => `<label class="chk"><input type="checkbox" data-${key}="${k}" ${set.has(k) ? 'checked' : ''}><span>${n}${h ? `<br><small style="color:var(--sage)">${h}</small>` : ''}</span></label>`).join('');
const bindChk = (r, key, set, after) => $$(`[data-${key}]`, r).forEach(c => c.onchange = () => { const k = c.dataset[key]; c.checked ? set.add(k) : set.delete(k); after?.(); refreshWidget(true); });

/* ───────── ações de cena ───────── */
function setPack(n) { if (S.stage !== 4) return; S.pack = n; world.setPackStep(Math.min(n, 5), true); if (n >= 6) { world.moveVolumes('embal', 1.6); } else world.hideVolumes(); refreshWidget(true); }
function setLoad(n) {
  if (S.stage !== 5 || n <= S.load) { return; } S.load = n;
  if (n >= 1) world.moveVolumes('truck', 1.6); world.others.visible = n >= 2; world.straps.visible = n >= 3; refreshWidget(true);
}
function setInst(n) { if (S.stage !== 9) return; S.inst = n; world.setRackStep(n, true); if (n >= 1) world.hideVolumes(); refreshWidget(true); }
function startTravel() {
  if (S.travel > 0 && S.travel < 100) return; S.travel = 1; world.flyTo(VIEWS.route.pos, VIEWS.route.tgt, 1.4);
  const go = (u0, u1, dur, done) => { world.tween(dur, k => { const u = u0 + (u1 - u0) * k; S.travel = Math.round(u * 100); world.setTruckU(u, false); world.others.visible = u < .52; }, 'travel', () => { S.travel = Math.round(u1 * 100); done?.(); refreshWidget(true); updateCost(); }); };
  go(0, .52, 6, () => setTimeout(() => go(.52, 1, 6, () => { world.others.visible = false; }), 1500));
}

/* ───────── widgets ───────── */
const W = {
  start() {
    const P = S.P;
    return `<div class="card-x"><h4>Pedido ${ORDER.id}</h4><table class="tbl"><thead><tr><th>Linha</th><th>Qtd</th><th>Valor</th></tr></thead><tbody>${ORDER.lines.map(l => `<tr class="${l.k === 'rack' ? 'hl' : ''}"><td>${l.n}</td><td>${l.q}</td><td>${money0(l.v)}</td></tr>`).join('')}<tr><td><b>Total</b></td><td></td><td><b>${money0(ORDER.valor)}</b></td></tr></tbody></table></div>
      <div class="card-x"><h4>Serviço contratado</h4><label class="chk p-0"><input type="checkbox" id="smon" ${P.P.montagem ? 'checked' : ''}> Entrega com montagem</label><label class="chk p-0"><input type="checkbox" id="ssob" ${P.P.sobMedida ? 'checked' : ''}> Item sob medida (entra em produção)</label>
      <div class="kpis mt-2">${kpi('Volumes', P.nv, P.kg + ' kg')}${kpi('Veículo', P.veh.n.split(' (')[0], num(P.vol, 1) + ' m³')}${kpi('Prazo prometido', P.days + ' dias', 'úteis')}${kpi('Custo logístico', money0(P.total), num(P.pct, 1) + '% do pedido')}</div></div>
      <div class="card-x"><h4>Fluxo · toque para ir</h4><div class="d-grid gap-2">${STAGES.slice(1).map((s, i) => `<button type="button" class="hs-chip" data-act="go" data-v="${i + 1}" style="border-radius:10px;padding:7px 10px"><b>${i + 1}</b>${esc(val(s.title).replace(/:.*/, ''))}</button>`).join('')}</div></div>`;
  },
  startBind(r) { bindAct(r, { go: v => { manual(); goStage(+v); } }); r.querySelector('#smon').onchange = e => { S.params.montagem = e.target.checked; reload(true); }; r.querySelector('#ssob').onchange = e => { S.params.sobMedida = e.target.checked; reload(true); }; },

  order() {
    const items = [['cad', 'Cadastro e endereço válidos', 'CEP, número e referência conferidos'], ['pag', 'Pagamento aprovado', 'Pix/cartão confirmado e antifraude ok'], ['est', 'Estoque disponível (ATP)', S.P.P.sobMedida ? 'Item sob medida: reserva de capacidade de produção' : 'Saldo reservado para o pedido'], ['aces', 'Acesso e janela confirmados', S.P.P.elev ? 'Prédio com elevador de serviço' : `Escada, andar ${S.P.P.andar}`]];
    const ok = items.every(([k]) => S.chkOrder.has(k));
    return `<div class="card-x"><h4>Validações do pedido</h4>${chk(items, S.chkOrder, 'oc')}
      <label class="small mt-2 mb-0">Distância até o cliente: <b>${S.P.P.km} km</b></label><input type="range" class="form-range" min="5" max="120" value="${S.P.P.km}" data-r="km">
      <label class="chk p-0"><input type="checkbox" id="oelev" ${S.P.P.elev ? 'checked' : ''}> Prédio com elevador</label>${!S.P.P.elev ? `<label class="small mb-0">Andar: <b>${S.P.P.andar}</b></label><input type="range" class="form-range" min="1" max="10" value="${S.P.P.andar}" data-r="andar">` : ''}
      <div class="result ${S.approved ? 'ok' : ok ? 'neutral' : 'bad'}" id="ord-res">${S.approved ? `Pedido aprovado · entrega prometida em ${S.P.days} dias úteis` : ok ? 'Validações concluídas: pronto para aprovar' : 'Faltam validações para aprovar'}<small>Prazo = processamento + separação + expedição + transporte + entrega${S.P.P.sobMedida ? ' + produção' : ''}${S.P.P.montagem ? ' + montagem' : ''}.</small></div>
      <button class="btn btn-gold w-100" data-act="approve" ${ok ? '' : 'disabled'}>${S.approved ? '✔ Aprovado' : 'Aprovar pedido e reservar estoque'}</button></div>
      <div class="card-x"><h4>Status para o cliente</h4>${timeline()}</div>`;
  },
  orderBind(r) { bindChk(r, 'oc', S.chkOrder); bindAct(r, { approve: () => { S.approved = true; refreshWidget(true); } }); $$('[data-r]', r).forEach(i => i.oninput = () => { S.params[i.dataset.r] = +i.value; clearTimeout(S._pt); S._pt = setTimeout(() => reload(true), 150); }); r.querySelector('#oelev').onchange = e => { S.params.elev = e.target.checked; reload(true); }; },

  plan() {
    const P = S.P, k = P.P, t = P.t, tot = Math.round(t.carga + t.rota * 2 + t.visita), seq = [['Carga', t.carga, '#c88b55'], ['Viagem (ida + volta)', t.rota * 2, '#6f9fb3'], ['Entrega e montagem', t.visita, '#7a9c85']];
    return `<div class="card-x"><h4>Veículo</h4>${seg(Object.entries(VEH).map(([v, o]) => [v, o.n.split(' (')[0]]), k.veh, 'veh')}<div class="small mt-2" style="color:var(--paper-2)">${P.veh.n}: ${P.veh.cap} m³ · ${P.veh.kg} kg · R$ ${num(P.veh.km, 2)}/km</div>
      <div class="u-row"><span>Volume ${num(P.vol, 1)} / ${P.veh.cap} m³</span>${bar(P.vol / P.veh.cap * 100, P.fits ? 'var(--prevention)' : 'var(--external)')}<em>${num(P.vol / P.veh.cap * 100, 0)}%</em></div>
      <div class="u-row"><span>Peso ${P.kg} / ${P.veh.kg} kg</span>${bar(P.kg / P.veh.kg * 100, 'var(--prevention)')}<em>${num(P.kg / P.veh.kg * 100, 0)}%</em></div>
      <div class="result ${P.fits ? 'ok' : 'bad'}">${P.fits ? 'Capacidade adequada' : 'Capacidade insuficiente'}<small>${P.fits ? 'Folga para calços, mantas e a carga da Parada 1.' : 'Escolha um veículo maior.'}</small></div></div>
      <div class="card-x"><h4>Equipe, rota e janela</h4>${seg([[1, '1 ajudante'], [2, '2 ajudantes']], k.helpers, 'help')}
      <label class="small mt-3 mb-0">Distância: <b>${k.km} km</b></label><input type="range" class="form-range" min="5" max="120" value="${k.km}" data-r="km"><label class="small mb-0">Paradas na rota: <b>${k.stops}</b></label><input type="range" class="form-range" min="1" max="6" value="${k.stops}" data-r="stops">
      <label class="chk p-0"><input type="checkbox" id="pmon" ${k.montagem ? 'checked' : ''}> Com montagem (2 montadores)</label></div>
      <div class="card-x"><h4>Tempo do ciclo físico: ${num(tot / 60, 1)} h</h4><div class="stack">${seq.map(([n, v, c]) => `<i style="width:${v / tot * 100}%;background:${c}" title="${n}"></i>`).join('')}</div><table class="tbl mt-2"><tbody>${seq.map(([n, v, c]) => `<tr><td><i class="dot" style="background:${c}"></i>${n}</td><td>${num(v, 0)} min</td></tr>`).join('')}</tbody></table></div>
      <div class="card-x"><h4>Custo da entrega (rateado)</h4><div class="kpis">${kpi('Veículo', money0(P.c.veiculo))}${kpi('Equipe', money0(P.c.equipe))}${kpi('Montagem', money0(P.c.montagem))}${kpi('Seguro e docs', money0(P.c.seguro + P.c.docs))}</div></div>`;
  },
  planBind(r) { const re = () => { reload(true); applyScene(2); }; bindAct(r, { veh: v => { S.params.veh = v; re(); }, help: v => { S.params.helpers = +v; re(); } }); $$('[data-r]', r).forEach(i => i.oninput = () => { S.params[i.dataset.r] = +i.value; clearTimeout(S._pt); S._pt = setTimeout(re, 150); }); r.querySelector('#pmon').onchange = e => { S.params.montagem = e.target.checked; re(); }; },

  pick() {
    const V = ORDER.vols, nxt = S.picked, done = nxt >= V.length;
    return `<div class="card-x"><h4>Lista de picking · coletor RF</h4><table class="tbl"><thead><tr><th>#</th><th>Endereço</th><th>Volume</th><th></th></tr></thead><tbody>${V.map((v, i) => `<tr class="${i === nxt ? 'hl' : ''}"><td>${i + 1}</td><td>${v.loc}</td><td>${v.n}</td><td>${i < nxt ? '<span class="text-success">✔</span>' : `<button class="btn btn-sm ${i === nxt ? 'btn-gold' : 'btn-outline-gold'} py-0" data-act="bip" data-v="${i}">bipar</button>`}</td></tr>`).join('')}</tbody></table>
      <div class="result ${done ? 'ok' : S.bip ? 'bad' : 'neutral'}">${done ? 'Separação completa e conferida' : S.bip || `Próximo endereço: <b>${V[nxt].loc}</b>`}<small>${done ? 'Volumes seguem para a embalagem.' : 'Siga a ordem sugerida: ela minimiza a caminhada no armazém.'}</small></div>
      <button class="btn btn-sm btn-outline-gold mt-2" data-act="rpick">↺ Refazer</button></div>
      <div class="card-x"><h4>Indicadores do picking</h4><div class="kpis">${kpi('Tempo previsto', num(S.P.t.picking, 0) + ' min')}${kpi('Custo', money0(S.P.c.picking))}${kpi('Volumes', `${Math.min(nxt, V.length)}/${V.length}`)}${kpi('Peso', sum(V.slice(0, nxt), v => v.kg) + ' kg')}</div></div>`;
  },
  pickBind(r) {
    bindAct(r, { bip: v => { const i = +v; if (i === S.picked) { S.bip = ''; S.picked++; world.moveVolumes('picking', 1.2, null, [i]); } else { S.bip = `Fora da rota otimizada: o volume ${i + 1} está em outro corredor (+caminhada). Pegue primeiro ${ORDER.vols[S.picked].loc}.`; } refreshWidget(true); }, rpick: () => { S.picked = 0; S.bip = ''; world.hideVolumes(); refreshWidget(true); } });
  },

  pack() {
    const steps = ['Cantos e calços', 'Cantoneiras', 'Manta', 'Stretch', 'Etiqueta QR'];
    return `<div class="card-x"><h4>Embalagem do rack · passo a passo</h4><div class="sub-steps" style="grid-template-columns:repeat(5,1fr)">${steps.map((t, i) => `<button data-act="pk" data-v="${i + 1}" class="${S.pack === i + 1 ? 'on' : S.pack > i + 1 ? 'done' : ''}"><b>${i + 1}</b>${t}</button>`).join('')}</div>
      <div class="d-flex gap-2 mt-3"><button class="btn btn-sm btn-outline-gold" data-act="pk" data-v="0">↺ Recomeçar</button><button class="btn btn-sm btn-gold" data-act="pk" data-v="6" ${S.pack >= 5 ? '' : 'disabled'}>Fechar e gerar volumes</button></div>
      <p class="small mt-2 mb-0" style="color:var(--sage)">Tempo: ${num(S.P.t.embal, 0)} min · custo ${money0(S.P.c.embal)} (MO + materiais).</p></div>
      <div class="card-x"><h4>Volumes do pedido</h4><table class="tbl"><thead><tr><th>#</th><th>Volume</th><th>Dim. (m)</th><th>kg</th></tr></thead><tbody>${ORDER.vols.map((v, i) => `<tr class="${S.pack >= 6 ? 'hl' : ''}"><td>${i + 1}</td><td>${v.n}</td><td>${v.s.map(x => num(x, 2)).join(' × ')}</td><td>${v.kg}</td></tr>`).join('')}</tbody></table></div>
      <div class="card-x"><h4>Controles da embalagem</h4><div class="chips">${['Sobreposição do stretch ≥ 50%', '3 camadas nas bordas', 'Fita nunca no acabamento', 'Etiqueta legível em 2 faces', 'Pictogramas: frágil e este lado para cima'].map(i => `<span>${i}</span>`).join('')}</div></div>`;
  },
  packBind(r) { bindAct(r, { pk: v => { manual(); setPack(+v); } }); },

  load() {
    const steps = [['1', 'Nosso pedido (última parada) primeiro'], ['2', 'Outras entregas (Parada 1) por último'], ['3', 'Calços e cintas'], ['4', 'Conferir QR e fechar']], ord = [['3', 'Calços e cintas'], ['1', 'Nosso pedido (última parada) primeiro'], ['4', 'Conferir QR e fechar'], ['2', 'Outras entregas (Parada 1) por último']];
    return `<div class="card-x"><h4>Plano de carga · toque na ordem certa</h4><p class="small" style="color:var(--paper-2)">Regra: <b>última entrega entra primeiro</b>, a primeira entrega fica perto da porta.</p>
      <div class="d-flex flex-wrap gap-2">${ord.map(([k, l]) => `<button type="button" class="hs-chip ${S.load >= +k ? 'seen' : ''}" data-act="ld" data-v="${k}" style="padding:6px 12px">${l}</button>`).join('')}</div>
      <div class="result ${S.load >= 4 ? 'ok' : 'neutral'}" id="ld-msg">${S.load >= 4 ? 'Carga completa, travada e conferida ✔' : `Próximo: <b>${steps[S.load][1]}</b>?<small>Dica: pense em quem precisa sair primeiro do baú.</small>`}</div>
      <button class="btn btn-sm btn-outline-gold mt-2" data-act="ldreset">↺ Esvaziar baú</button></div>
      <div class="card-x"><h4>Capacidade</h4><div class="u-row"><span>Volume</span>${bar(S.P.vol / S.P.veh.cap * 100, S.P.fits ? 'var(--prevention)' : 'var(--external)')}<em>${num(S.P.vol / S.P.veh.cap * 100, 0)}%</em></div><div class="u-row"><span>Peso</span>${bar(S.P.kg / S.P.veh.kg * 100, 'var(--prevention)')}<em>${num(S.P.kg / S.P.veh.kg * 100, 0)}%</em></div><p class="small mt-2 mb-0" style="color:var(--sage)">Tempo de carga: ${num(S.P.t.carga, 0)} min · custo ${money0(S.P.c.carga)}.</p></div>`;
  },
  loadBind(r) { bindAct(r, { ld: v => { const k = +v, msg = $('#ld-msg', r); if (k === S.load + 1) { setLoad(k); } else { msg.className = 'result bad'; msg.innerHTML = `Ainda não!<small>${k <= S.load ? 'Esse passo já foi feito.' : 'A carga segue a ordem inversa da entrega: nosso pedido (última parada) → outras entregas → cintas → conferência.'}</small>`; } }, ldreset: () => { S.load = 0; world.others.visible = false; world.straps.visible = false; world.moveVolumes('doca', 1.2); refreshWidget(true); } }); },

  dispatch() {
    const docs = [['nfe', 'NF-e emitida e DANFE impresso', 'Chave de acesso conferida'], ['rom', 'Romaneio de carga assinado', 'Volumes por parada'], ['mdf', S.P.P.interestadual ? 'MDF-e emitido (viagem interestadual)' : 'MDF-e não exigido neste trecho', 'Conforme regra fiscal da operação'], ['seg', 'Seguro de carga averbado', money0(S.P.c.seguro)], ['aviso', 'Aviso de saída enviado ao cliente', 'Link de rastreio']];
    const veh = [['pneu', 'Pneus e freios conferidos'], ['carga', 'Carga travada e porta lacrada'], ['doc', 'Documentos do motorista e do veículo']];
    const ok = docs.every(([k]) => S.docs.has(k)) && veh.every(([k]) => S.veh.has(k));
    return `<div class="card-x"><h4>Documentos de saída</h4>${chk(docs, S.docs, 'dk')}<label class="chk p-0"><input type="checkbox" id="dint" ${S.P.P.interestadual ? 'checked' : ''}> Viagem interestadual</label><label class="chk p-0"><input type="checkbox" id="dter" ${S.P.P.terceiro ? 'checked' : ''}> Transporte por terceiro (CT-e)</label></div>
      <div class="card-x"><h4>Checklist do veículo</h4>${chk(veh.map(([k, n]) => [k, n, '']), S.veh, 'vk')}
      <div class="result ${S.released ? 'ok' : ok ? 'neutral' : 'bad'}">${S.released ? 'Veículo liberado para a rota' : ok ? 'Tudo conferido: pronto para liberar' : 'Pendências impedem a saída'}<small>Custo de documentos e seguro: ${money0(S.P.c.docs + S.P.c.seguro)}.</small></div>
      <button class="btn btn-gold w-100" data-act="release" ${ok ? '' : 'disabled'}>${S.released ? '✔ Liberado' : 'Liberar saída'}</button></div><div class="card-x"><h4>Status no app do cliente</h4>${timeline()}</div>`;
  },
  dispatchBind(r) { bindChk(r, 'dk', S.docs); bindChk(r, 'vk', S.veh); bindAct(r, { release: () => { S.released = true; refreshWidget(true); } }); r.querySelector('#dint').onchange = e => { S.params.interestadual = e.target.checked; reload(true); }; r.querySelector('#dter').onchange = e => { S.params.terceiro = e.target.checked; reload(true); }; },

  transit() {
    const tr = S.travel, eta = Math.round(S.P.t.rota * (1 - tr / 100) + (S.incid.transito ? 25 : 0) + (S.incid.chuva ? 15 : 0) + (S.incid.parada && tr < 52 ? 20 : 0));
    const ev = [[0, 'Saída da fábrica · GPS ativo'], [30, 'Trecho urbano · trânsito monitorado'], [52, 'Parada 1: entrega de outro cliente'], [85, 'Aviso “a caminho” ao cliente'], [100, 'Chegada ao endereço']];
    return `<div class="card-x"><h4>Viagem</h4><div class="d-flex align-items-center gap-2"><button class="btn btn-sm ${tr > 0 && tr < 100 ? 'btn-gold' : 'btn-outline-gold'}" data-act="go" ${tr > 0 ? 'disabled' : ''}>▶ Iniciar rota</button><input type="range" class="form-range flex-grow-1" min="0" max="100" value="${tr}" id="trv"><b>${tr}%</b></div>
      <div class="kpis mt-2">${kpi('ETA', eta + ' min', tr >= 100 ? 'chegou' : 'até o cliente')}${kpi('Distância', S.P.P.km + ' km', num(S.P.P.km * (1 - tr / 100), 0) + ' km restantes')}</div>
      <h4 class="mt-3">Ocorrências · marque para simular</h4>${[['transito', 'Trânsito intenso (+25 min)'], ['chuva', 'Chuva forte (+15 min)'], ['parada', 'Parada 1 demorou (+20 min)']].map(([k, n]) => `<label class="chk"><input type="checkbox" data-ik="${k}" ${S.incid[k] ? 'checked' : ''}><span>${n}</span></label>`).join('')}
      <div class="result ${Object.values(S.incid).some(Boolean) ? 'neutral' : 'ok'}">${Object.values(S.incid).some(Boolean) ? 'Atraso previsto: cliente é avisado e a janela é renegociada' : 'Rota dentro do previsto'}<small>Ocorrências geram aviso automático e podem exigir nova janela.</small></div></div>
      <div class="card-x"><h4>Linha do tempo do rastreio</h4><div class="tl">${ev.map(([p, n]) => `<div class="tl-i ${tr >= p ? 'on' : ''}"><i></i><span>${n}</span></div>`).join('')}</div>${timeline()}</div>`;
  },
  transitBind(r) {
    bindAct(r, { go: () => { manual(); startTravel(); refreshWidget(true); } });
    $$('[data-ik]', r).forEach(c => c.onchange = () => { S.incid[c.dataset.ik] = c.checked; refreshWidget(true); });
    r.querySelector('#trv').oninput = e => { S.travel = +e.target.value; world.setTruckU(S.travel / 100, false); world.others.visible = S.travel < 52; $('b', e.target.parentElement).textContent = S.travel + '%'; };
    r.querySelector('#trv').onchange = () => refreshWidget(true);
  },

  arrive() {
    const steps = ['Descarregar na calçada', 'Levar até a sala', 'Conferir volumes'];
    return `<div class="card-x"><h4>Última milha</h4><div class="sub-steps" style="grid-template-columns:repeat(3,1fr)"><button data-act="un" data-v="1" class="${S.unload >= 1 ? 'done' : ''}"><b>1</b>${steps[0]}</button><button data-act="un" data-v="2" class="${S.unload >= 2 ? 'done' : ''}" ${S.unload >= 1 ? '' : 'disabled'}><b>2</b>${steps[1]}</button><button data-act="un" data-v="3" class="${S.unload >= 3 ? 'done' : ''}" ${S.unload >= 2 ? '' : 'disabled'}><b>3</b>${steps[2]}</button></div>
      <div class="kpis mt-3">${kpi('Descarga', num(S.P.t.descarga, 0) + ' min')}${kpi('Levar à sala', num(S.P.t.levar, 0) + ' min', S.P.P.elev ? 'com elevador' : `escada · andar ${S.P.P.andar}`)}</div>
      <div class="result ${S.unload >= 3 ? 'ok' : 'neutral'}">${S.unload >= 3 ? 'Volumes conferidos com o cliente' : 'Siga a sequência para descarregar'}<small>Proteja piso e batentes; peças longas conduzidas por duas pessoas.</small></div></div>
      <div class="card-x"><h4>Volumes recebidos</h4><table class="tbl"><tbody>${ORDER.vols.map((v, i) => `<tr><td>${i + 1}</td><td>${v.n}</td><td>${S.unload >= 3 ? '<span class="text-success">✔ íntegro</span>' : S.unload >= 1 ? 'a conferir' : '—'}</td></tr>`).join('')}</tbody></table></div>`;
  },
  arriveBind(r) { bindAct(r, { un: v => { const n = +v; if (n === S.unload + 1) { S.unload = n; if (n <= 2) { world.setTruckU(1, false); world.moveVolumes(n === 1 ? 'curb' : 'in', 1.6); } refreshWidget(true); } } }); },

  install() {
    const st = [['Corpo e pernas', 'Nivelar e fixar na parede'], ['Portas', 'Dobradiças e regulagem'], ['Prateleira alta', 'Suportes ocultos'], ['Quadros', 'Fixação e alinhamento'], ['Suporte e TV', 'TV do cliente por último']];
    return `<div class="card-x"><h4>Montagem na sala · ${S.P.P.montagem ? '2 montadores' : 'sem montagem contratada'}</h4><div class="sub-steps" style="grid-template-columns:repeat(5,1fr)">${st.map(([a], i) => `<button data-act="ins" data-v="${i + 1}" class="${S.inst === i + 1 ? 'on' : S.inst > i + 1 ? 'done' : ''}"><b>${i + 1}</b>${a}</button>`).join('')}</div>
      <div class="d-flex gap-2 mt-3"><button class="btn btn-sm btn-outline-gold" data-act="ins" data-v="0">↺ Recomeçar</button><button class="btn btn-sm btn-gold" data-act="insn">Próximo passo ›</button></div>
      <p class="small mt-2 mb-0" style="color:var(--sage)">${S.inst ? `Passo ${S.inst}: ${st[S.inst - 1][1]}.` : 'Os volumes ainda estão fechados na sala.'} Tempo total: ${num(S.P.t.inst, 0)} min · custo ${money0(S.P.c.montagem)}.</p></div>
      <div class="card-x"><h4>Ferramentas e controles</h4><div class="chips">${['Nível a laser', 'Parafusadeira', 'Gabarito de furação', 'Buchas e parafusos', 'Mantas de proteção do piso', 'Aspirador e panos'].map(i => `<span>${i}</span>`).join('')}</div><ul class="small mt-3 mb-0 ps-3" style="color:var(--paper-2)"><li>Nivelamento do corpo: ≤ 2 mm/m</li><li>Folga entre portas: 2 a 3 mm</li><li>Fixação conforme tipo de parede (alvenaria ou drywall)</li><li>Sobras de embalagem recolhidas e descartadas</li></ul></div>`;
  },
  installBind(r) { bindAct(r, { ins: v => { manual(); setInst(+v); if (+v === 0) { world.setRackStep(0, false); world.moveVolumes('in', 1, null); } }, insn: () => { manual(); setInst(Math.min(5, S.inst + 1)); } }); },

  accept() {
    const items = [['port', 'Portas alinhadas e sem atrito'], ['aca', 'Acabamento sem riscos ou manchas'], ['fix', 'Rack firme e nivelado'], ['lim', 'Local limpo e embalagens recolhidas']];
    const occ = S.occ, n = Object.values(occ).filter(Boolean).length, ok = items.every(([k]) => S.acc.has(k)) && !n;
    return `<div class="card-x"><h4>Conferência com o cliente</h4>${chk(items.map(([k, v]) => [k, v, '']), S.acc, 'ak')}
      <h4 class="mt-3">Ocorrências · simule</h4>${[['avaria', 'Avaria visível em uma porta'], ['falta', 'Item faltando (kit de ferragens)'], ['ausente', 'Cliente ausente na janela']].map(([k, nm]) => `<label class="chk ${occ[k] ? 'nc' : ''}"><input type="checkbox" data-ok="${k}" ${occ[k] ? 'checked' : ''}><span>${nm}</span></label>`).join('')}
      <div class="result ${n ? 'bad' : ok ? 'ok' : 'neutral'}">${n ? 'Ocorrência registrada: aceite com ressalva' : ok ? 'Pronto para o aceite' : 'Complete a conferência'}<small>${occ.avaria ? 'Fotos no termo, RNC e reposição da porta programada.' : occ.falta ? 'Kit de ferragens enviado em até 3 dias úteis.' : occ.ausente ? 'Reentrega: custo extra de ' + money0(220) + ' e nova janela.' : 'Sem pendências.'}</small></div>
      <label class="small mb-0">Nota do cliente (NPS): <b>${S.nps}</b></label><input type="range" class="form-range" min="0" max="10" value="${S.nps}" id="nps">
      <button class="btn btn-sm ${S.signed ? 'btn-gold' : 'btn-outline-gold'}" data-act="sign" ${S.acc.size < items.length ? 'disabled' : ''}>${S.signed ? '✔ Termo assinado' : '✍ Assinar termo de entrega'}</button></div>
      <div class="card-x"><h4>Retorno do veículo</h4><p class="small" style="color:var(--paper-2)">Após o aceite o caminhão faz o <b>retorno em U</b> na via e volta à fábrica.</p><button class="btn btn-sm ${S.left ? 'btn-gold' : 'btn-outline-gold'}" data-act="leave" ${S.signed && !S.left ? '' : 'disabled'}>${S.left === 0 ? '🚚 Liberar caminhão' : S.left < 3 ? 'Retornando…' : '✔ Caminhão de volta à fábrica'}</button></div>`;
  },
  acceptBind(r) {
    bindChk(r, 'ak', S.acc); $$('[data-ok]', r).forEach(c => c.onchange = () => { S.occ[c.dataset.ok] = c.checked; refreshWidget(true); });
    r.querySelector('#nps').oninput = e => { S.nps = +e.target.value; $('b', e.target.previousElementSibling).textContent = S.nps; };
    bindAct(r, { sign: () => { S.signed = true; refreshWidget(true); }, leave: () => {
      S.left = 1; world.flyTo(VIEWS.street.pos, VIEWS.street.tgt, 1); refreshWidget(true);
      world.uturn(() => { S.left = 2; world.flyTo(VIEWS.route.pos, VIEWS.route.tgt, 1.4); world.driveTruck(0, true, 6, () => { S.left = 3; refreshWidget(true); }); });
    } });
  },

  cost() {
    const P = S.P, c = P.c, cats = [['Pedido e processamento', c.pedido, '#6f9fb3'], ['Separação', c.picking, '#efc493'], ['Embalagem', c.embal, '#7a9c85'], ['Carregamento', c.carga, '#c88b55'], ['Documentos', c.docs, '#9a8fb3'], ['Seguro', c.seguro, '#bb9a68'], ['Veículo', c.veiculo, '#8ea190'], ['Equipe de entrega', c.equipe, '#d9c19a'], ['Montagem', c.montagem, '#c97858'], ['Risco esperado', c.risco, '#a94d4e']];
    const onTime = Math.max(0, 100 - (S.incid.transito ? 8 : 0) - (S.incid.chuva ? 6 : 0) - (S.incid.parada ? 6 : 0) - P.P.pAusente), inFull = Math.max(0, 100 - P.P.pAvaria - (S.occ.falta ? 12 : 0)), otif = onTime * inFull / 100;
    return `<div class="card-x"><h4>Resumo do custo logístico</h4><div class="kpis">${kpi('Custo total', money0(P.total))}${kpi('% do pedido', num(P.pct, 1) + '%', 'valor ' + money0(ORDER.valor))}${kpi('Prazo', P.days + ' dias')}${kpi('Por volume', money0(P.total / P.nv))}</div>
      <div class="stack">${cats.map(([n, v, col]) => `<i style="width:${v / P.total * 100}%;background:${col}" title="${n}"></i>`).join('')}</div><table class="tbl mt-2"><tbody>${cats.map(([n, v, col]) => `<tr><td><i class="dot" style="background:${col}"></i>${n}</td><td>${money0(v)}</td><td>${num(v / P.total * 100, 0)}%</td></tr>`).join('')}</tbody></table></div>
      <div class="card-x"><h4>Alavancas</h4><label class="small mb-0">Distância: <b>${P.P.km} km</b></label><input type="range" class="form-range" min="5" max="120" value="${P.P.km}" data-r="km"><label class="small mb-0">Paradas na rota: <b>${P.P.stops}</b></label><input type="range" class="form-range" min="1" max="6" value="${P.P.stops}" data-r="stops">
      <label class="small mb-0">Risco de avaria: <b>${P.P.pAvaria}%</b></label><input type="range" class="form-range" min="0" max="8" step=".5" value="${P.P.pAvaria}" data-r="pAvaria"><label class="small mb-0">Cliente ausente: <b>${P.P.pAusente}%</b></label><input type="range" class="form-range" min="0" max="20" value="${P.P.pAusente}" data-r="pAusente">${seg(Object.entries(VEH).map(([v, o]) => [v, o.n.split(' (')[0]]), P.P.veh, 'veh')}</div>
      <div class="card-x"><h4>OTIF · nível de serviço</h4><div class="kpis">${kpi('On time', num(onTime, 0) + '%', 'no prazo')}${kpi('In full', num(inFull, 0) + '%', 'completo')}${kpi('OTIF', num(otif, 0) + '%', 'meta ≥ 95%')}${kpi('Custo/entrega', money0(P.total))}</div>${bar(otif, otif >= 95 ? 'var(--prevention)' : 'var(--internal)')}</div>`;
  },
  costBind(r) { $$('[data-r]', r).forEach(i => i.oninput = () => { S.params[i.dataset.r] = +i.value; clearTimeout(S._pt); S._pt = setTimeout(() => reload(true), 150); }); bindAct(r, { veh: v => { S.params.veh = v; reload(true); } }); },

  close() {
    const P = S.P, right = Object.entries(S.quiz).filter(([i, k]) => QUIZ[i].a === k).length;
    const docs = [['Pedido e aprovação', 'ERP, pagamento e prazo prometido'], ['Lista de picking e etiquetas', 'Rastreabilidade por volume'], ['NF-e / DANFE e romaneio', 'Venda e carga por parada'], ['Checklist de saída e lacre', 'Veículo e carga'], ['Rastreio e comprovantes', 'Eventos da rota'], ['Termo de entrega assinado', 'Aceite, fotos e NPS']];
    return `<div class="card-x"><h4>Resumo do pedido</h4><div class="kpis">${kpi('Pedido', ORDER.id, money0(ORDER.valor))}${kpi('Custo logístico', money0(P.total), num(P.pct, 1) + '% do valor')}${kpi('Prazo', P.days + ' dias')}${kpi('Volumes', P.nv, P.kg + ' kg')}</div></div>
      <div class="card-x"><h4>Status no app · concluído</h4><div class="tl">${STATUS.map(s => `<div class="tl-i on"><i></i><span>${s}</span></div>`).join('')}</div></div>
      <div class="card-x"><h4>Dossiê do pedido</h4>${docs.map(([a, b]) => `<div class="doc-item"><b>${a}</b><span>${b}</span></div>`).join('')}</div>
      <div class="card-x"><h4>Teste rápido</h4>${QUIZ.map((q, i) => `<div class="quiz-q"><p>${i + 1}. ${q.q}</p>${q.o.map((o, k) => `<button type="button" class="quiz-opt ${S.quiz[i] === undefined ? '' : k === q.a ? 'right' : S.quiz[i] === k ? 'wrong' : ''}" data-qi="${i}" data-v="${k}">${o}</button>`).join('')}<div class="quiz-fb">${S.quiz[i] === undefined ? '' : esc(q.f)}</div></div>`).join('')}<div class="result ${Object.keys(S.quiz).length === QUIZ.length ? 'ok' : 'neutral'}">Acertos: ${right} / ${QUIZ.length}</div></div>
      <div class="card-x" style="border-color:var(--gold)"><h4>Mensagem final</h4><p class="serif mb-0" style="font-size:20px;color:var(--gold-light)">Entregar bem é planejar a carga ao contrário, registrar cada passo e deixar o cliente com o móvel montado e a promessa cumprida.</p></div>`;
  },
  closeBind(r) { r.addEventListener('click', e => { const b = e.target.closest('[data-qi]'); if (!b || S.quiz[b.dataset.qi] !== undefined) return; S.quiz[b.dataset.qi] = +b.dataset.v; refreshWidget(true); }); },
};

init();
