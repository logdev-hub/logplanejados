import * as THREE from 'three';
import { World, ST, SHOW } from './scene.js';
import { MODS, FIN, SHEET, PRICE, HW_LABEL, ORDERS, buildPlan, clock, money, money0, num, modBy } from './model.js';
import { STAGES, VIEWS, stView, OPS, GATES, FAIL_MULT, QUIZ, SRC } from './content.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = h => String(h).replace(/<[^>]+>/g, '');
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

const S = {
  stage: 0, hs: -1, auto: false, speed: 1, narr: false, seen: new Set(), visited: new Set(), timer: null, speaking: false,
  mod: 'base_pia', explode: .7, nestMat: 'NOG', sheet: 0, params: {}, plan: null, gate: {}, asmStep: 0, time: 0, playing: false,
  stock: { NOG: 2, CER: 0, BR: 3, tapeNOG: 60, tapeCER: 20, hinge: 20, handle: 10, foot: 40, bracket: 4, confirmat: 120, dowel: 200, shelfPin: 20, nail: 300 },
  iqc: { esp: 18.1, umi: 8, emp: 1.2, laudo: true, avaria: false }, qa: {}, defect: 0, stageAt: 3, yield: { corte: 1.5, fita: 3, furo: 1.5, asm: 4 }, quiz: {}, manual: false, running: false,
};
let world, hsList = [], pins = [], expView = null, asmView = null, qaView = null, sheetView = null;
const val = (x, ...a) => typeof x === 'function' ? x(S.plan, S, ...a) : x;
const replan = () => { S.plan = buildPlan({ ...S.params, ...(S.manual ? { rotate: false, kerf: 6, trim: 20 } : {}) }); };

/* ───────── hotspots dinâmicos ───────── */
const ROLE_DEF = [['lat', 'Laterais', 'LAT'], ['bas', 'Base', 'BAS'], ['top', 'Topo', 'TOP'], ['trv', 'Travessas', 'TRV'], ['div', 'Divisória', 'DIV'], ['pra', 'Prateleiras', 'PRA'], ['fun', 'Fundo 3 mm', 'FUN'], ['por', 'Portas', 'POR']];
const ROLE_WHY = { lat: 'Formam a estrutura vertical e recebem os furos do Sistema 32.', bas: 'Apoia as prateleiras e fecha a caixa por baixo.', top: 'Fecha a caixa por cima e fixa o módulo na parede.', trv: 'Travam a caixa do móvel de base e sustentam o tampo.', div: 'Divide o vão e reforça o módulo largo.', pra: 'Ajustáveis nos suportes do Sistema 32.', fun: 'Esquadreja a caixa; é fino e frágil (3 mm).', por: 'Face visível: fita ABS 1 mm nas 4 bordas e furo das dobradiças.' };
function bomHS() {
  const pl = S.plan.mods.find(x => x.m.k === S.mod), L = [];
  for (const [role, n, id] of ROLE_DEF) {
    const idxs = expView.items.filter(i => i.role === role).map(i => i.idx); if (!idxs.length) continue;
    const p = pl.parts.find(q => q.id === id); const thick = p.mat === 'BR' ? 3 : 18;
    L.push({ t: `${n} × ${p.q}`, s: `${Math.round(p.a)} × ${Math.round(p.b)} × ${thick} mm · ${FIN[p.mat].n}`, item: idxs[0], idxs, z: .55, bom: id,
      d: [ROLE_WHY[role], p.tapeLen ? `Fita de borda: <b>${num(p.q * p.tapeLen / 1000)} m</b> (${p.tapeKind === 'door' ? 'ABS 1 mm nas 4 bordas' : '0,45 mm na borda frontal'}).` : 'Sem fita de borda (fica oculto).', `Área: ${num(p.q * p.a * p.b / 1e6, 2)} m² · ${p.q} peça(s).`] });
  }
  const hw = expView.items.filter(i => i.hw).map(i => i.idx);
  L.push({ t: 'Ferragens', s: `${pl.hw.hinge} dobradiças · ${pl.hw.handle} puxadores${pl.hw.foot ? ` · ${pl.hw.foot} pés` : ''}${pl.hw.bracket ? ` · ${pl.hw.bracket} suportes` : ''}`, item: hw[0], idxs: hw, z: .55,
    d: [`Custo de ferragens do módulo: <b>${money(pl.hwCost)}</b>.`, `Também: ${pl.hw.confirmat} confirmat, ${pl.hw.dowel} cavilhas, ${pl.hw.shelfPin} suportes de prateleira.`] });
  return L;
}
const ASM_MAP = [7, 2, 3, 4, 5, 6, 7, 7];
function asmHS() {
  const m = modBy(S.mod); const st = OPS.monta.steps;
  return st.map((t, k) => {
    const n = ASM_MAP[k], first = asmView.items.find(i => i.step === (k === 0 ? 1 : k === 7 ? 6 : n)) || asmView.items[0];
    return { t: `${k + 1} · ${['Conferir o kit', 'Montar a caixa', 'Divisória', 'Prateleiras', 'Fundo de 3 mm', 'Portas e regulagem', 'Ferragens', 'Q5 · Esquadro e folgas'][k]}`, s: t, item: first.idx, z: .5, asm: k, d: [t, k === 1 ? 'Cavilha + cola PVA + confirmat; confira o esquadro com diagonais.' : k === 4 ? 'Pregue o fundo para travar o esquadro da caixa.' : k === 5 ? 'Regule as dobradiças: altura, profundidade e lateral.' : k === 7 ? 'Registre na ficha de montagem e libere para a inspeção final.' : 'Siga a ordem do roteiro; não pule etapas.'], tip: k === 7 ? 'Tempo de montagem deste módulo: ' + num(S.plan.mods.find(x => x.m.k === S.mod).t.asm, 0) + ' min.' : undefined };
  });
}
function costHS() {
  const tot = S.plan.mods; return tot.map(x => ({ t: `${x.m.n} · ${money0(x.total)}`, s: `${num(x.total / S.plan.C.total * 100)}% do custo de fabricação`, mod: x.m.k, o: [0, 0, 0], z: .5, focus: x.m.pre,
    d: [`Peças: <b>${x.pieces}</b> · área de chapa: <b>${num(x.area, 2)} m²</b> · fita: ${num(x.tapeBody + x.tapeDoor)} m.`, `Material ${money0(x.cost.mdf + x.cost.sheetLoss + x.cost.tape + x.cost.hw + x.cost.ins)} · pessoas ${money0(x.cost.lab)} · máquinas ${money0(x.cost.mach)}.`, `Tempo total: ${num(x.t.saw + x.t.edge + x.t.cnc + x.t.asm + x.t.qa + x.t.pack, 0)} min de operação.`] }));
}
function stageHS(i) {
  const st = STAGES[i];
  if (st.id === 'bom') return bomHS();
  if (st.id === 'monta') return asmHS();
  if (st.id === 'cost') return costHS();
  return st.hs;
}

/* ───────── inicialização ───────── */
async function init() {
  replan();
  world = new World($('#gl'), $('#stage'));
  buildStepper(); bindDock(); bindHud();
  try { await world.load('maquete-cozinha.obj'); }
  catch (e) { console.error(e); $('#loading').classList.add('d-none'); $('#load-error').classList.remove('d-none'); return; }
  world.onFrame = updatePins; $('#loading').classList.add('hide');
  const h = parseInt((location.hash.match(/e(\d+)/) || [])[1]);
  goStage(Number.isInteger(h) && STAGES[h] ? h : 0, -1, true);
}
const viewOf = st => st.view.startsWith('st:') ? stView(st.view.slice(3)) : VIEWS[st.view];

function clearViews() { expView?.dispose(); asmView?.dispose(); qaView?.dispose(); sheetView?.dispose(); expView = asmView = qaView = sheetView = null; }
function buildViews() {
  const st = STAGES[S.stage]; clearViews();
  world.show.visible = !!(st.exp || st.sheet); world.tokens.visible = !!st.tokens;
  if (st.exp) { expView = world.buildModule(world.show, S.mod); expView.setExplode(S.explode); }
  if (st.sheet) buildSheet();
  if (st.asm) { asmView = world.buildModule(world.asmHolder, S.mod); S.asmStep = 0; asmView.setExplode(1); asmView.setStep(7, false); }
  if (st.qaMod) { qaView = world.buildModule(world.qaHolder, S.mod); }
  world.setCrew({ corte: S.plan.P.crew.saw, fita: S.plan.P.crew.edge, furo: S.plan.P.crew.cnc, monta: S.plan.P.asm, qa: S.plan.P.crew.qa, exped: S.plan.P.crew.pack, almox: 1 });
}
function buildSheet() {
  sheetView?.dispose(); const nr = S.plan.nests[S.nestMat]; S.sheet = Math.min(S.sheet, nr.sheets.length - 1);
  sheetView = world.buildSheet(world.show, nr, S.sheet, S.nestMat);
}
function heat(sel) {
  const t = S.plan.mods.map(x => x.total), mn = Math.min(...t), mx = Math.max(...t), map = {}, a = new THREE.Color('#7a9c85'), b = new THREE.Color('#c88b55'), c = new THREE.Color('#a94d4e');
  S.plan.mods.forEach(x => { const k = (x.total - mn) / Math.max(1, mx - mn), col = k < .5 ? a.clone().lerp(b, k * 2) : b.clone().lerp(c, (k - .5) * 2); map[x.m.k] = { op: sel && sel !== x.m.k ? .3 : 1, em: sel === x.m.k ? .9 : .45, col: '#' + col.getHexString() }; });
  world.setModStates(map);
}

/* ───────── navegação ───────── */
function goStage(i, h = -1, instant = false) {
  clearTimeout(S.timer); stopSpeech(); S.running = false; world.allActive = false;
  S.stage = i; S.hs = -1; S.visited.add(i); const st = STAGES[i];
  buildViews(); hsList = stageHS(i); world.room.visible = !(st.view.startsWith('st:') || st.view === 'gantt' || st.view === 'sheet');
  world.setActive(st.station || null);
  if (st.heat) heat(); else world.setFocus(st.focus);
  const v = viewOf(st); world.flyTo(v.pos, v.tgt, instant ? .01 : 1.5);
  history.replaceState(null, '', '#e' + i);
  renderPanel(); buildPins(); updateChrome();
  if (h >= 0) focusHS(h); else { showCaption(null); scheduleNext(); }
  if (st.id === 'seq') { S.time = 0; ganttTime(0); }
}
function focusHS(h) {
  clearTimeout(S.timer);
  const st = STAGES[S.stage], it = hsList[h]; if (!it) return;
  S.hs = h; S.seen.add(S.stage + ':' + h);
  if (st.heat) heat(it.mod); else if (it.focus) world.setFocus(it.focus); else world.setFocus(st.focus);
  if (st.id === 'bom') expView.setHighlight(it.idxs);
  if (st.id === 'monta') { S.asmStep = it.asm; const n = ASM_MAP[it.asm]; if (it.asm === 0) { asmView.setStep(7, false); asmView.setExplode(1); } else { asmView.setStep(n, true); asmView.setExplode(0); } asmView.setHighlight(it.asm === 7 ? null : null); }
  const pos = hsWorld(it), v = viewOf(st), z = Math.min(.92, (it.z ?? .5) * (st.view === 'room' ? 1 : (st.zoomK ?? .6)));
  const base = new THREE.Vector3(...v.pos), tg = new THREE.Vector3(...v.tgt), nt = tg.clone().lerp(pos, z), cp = nt.clone().add(base.sub(tg).multiplyScalar(1 - z * .5));
  if (st.view !== 'gantt' || true) world.flyTo(cp.toArray(), nt.toArray(), 1.1);
  updateHsUI(); showCaption(it); updateChrome(); refreshWidget(true);
  S.speaking = false; speak(it, () => { if (S.auto) scheduleNext(900); }); scheduleNext();
}
function hsWorld(it) {
  if (it.w) return new THREE.Vector3(...it.w);
  if (it.st) return world.stationPos(it.st, it.o);
  if (it.mod) return world.modCenter(it.mod).add(new THREE.Vector3(...(it.o || [0, 0, 0])));
  if (it.show) return new THREE.Vector3(SHOW[0] + it.show[0], SHOW[1] + it.show[1], SHOW[2] + it.show[2]);
  if (it.qa && qaView) return qaView.group.localToWorld(new THREE.Vector3(...it.qa));
  if (it.item !== undefined) { const v = STAGES[S.stage].id === 'monta' ? asmView : expView; return v.pinPos(it.item).add(new THREE.Vector3(0, .0, .12)); }
  return new THREE.Vector3();
}
const dwell = it => (it ? 3800 + strip(val(it.d) || []).length * 38 + strip(val(it.s)).length * 20 : 4500) * S.speed;
function scheduleNext(extra = 0) {
  clearTimeout(S.timer); const bar = $('#track-dwell'); bar.style.transition = 'none'; bar.style.width = '0';
  if (!S.auto || (S.narr && S.speaking)) return;
  const ms = dwell(S.hs >= 0 ? { d: (val(hsList[S.hs].d) || []).join(' '), s: val(hsList[S.hs].s) } : null) + extra;
  requestAnimationFrame(() => { bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%'; });
  S.timer = setTimeout(() => next(), ms);
}
const seqAll = () => { const a = []; STAGES.forEach((st, i) => { a.push([i, -1]); stageHSCount(i).forEach((_, k) => a.push([i, k])); }); return a; };
const stageHSCount = i => { const st = STAGES[i]; if (st.id === 'bom') return Array(9).fill(0); if (st.id === 'monta') return Array(8).fill(0); if (st.id === 'cost') return Array(8).fill(0); return st.hs; };
const pos = () => seqAll().findIndex(([i, k]) => i === S.stage && k === S.hs);
function next() { const a = seqAll(), p = pos(); if (p >= a.length - 1) { if (S.auto) setAuto(false); return; } const [i, k] = a[p + 1]; (i === S.stage && k < hsList.length) ? focusHS(k) : goStage(i, k < hsList.length ? k : -1); }
function prev() { const a = seqAll(), p = pos(); if (p <= 0) return; const [i, k] = a[p - 1]; if (i === S.stage) { k < 0 ? goStage(i, -1) : focusHS(k); } else goStage(i, Math.min(k, stageHS(i) && -1 === k ? -1 : k)); }
function setAuto(v) {
  S.auto = v; $('#btn-play').setAttribute('aria-pressed', v); $('#play-ico').textContent = v ? '❚❚' : '▶'; $('#play-txt').textContent = v ? 'Pausar' : 'Automático';
  if (!v) { clearTimeout(S.timer); stopSpeech(); $('#track-dwell').style.width = '0'; return; }
  if (pos() === seqAll().length - 1) goStage(0);
  if (S.hs < 0) scheduleNext(); else focusHS(S.hs);
}
const manual = () => { if (S.auto) setAuto(false); };

/* ───────── narração ───────── */
function stopSpeech() { S.speaking = false; try { speechSynthesis.cancel(); } catch { } }
function speak(it, done) {
  if (!S.narr || !('speechSynthesis' in window)) return; stopSpeech(); S.speaking = true;
  const u = new SpeechSynthesisUtterance(`${it.t}. ${strip(val(it.s))} ${strip((val(it.d) || []).join('. '))}`); u.lang = 'pt-BR'; u.rate = 1.02;
  u.onend = u.onerror = () => { S.speaking = false; done?.(); }; speechSynthesis.speak(u);
}

/* ───────── pinos e legenda ───────── */
function buildPins() {
  const box = $('#pins'); box.innerHTML = ''; pins = [];
  hsList.forEach((it, i) => { const b = document.createElement('button'); b.className = 'pin'; b.type = 'button'; b.setAttribute('aria-label', it.t); b.innerHTML = `${i + 1}<span class="pin-label">${esc(it.t)}</span>`; b.onclick = () => { manual(); focusHS(i); }; box.appendChild(b); pins.push({ el: b, it }); });
}
const _v = new THREE.Vector3();
function updatePins(frame) {
  const w = $('#stage').clientWidth, h = $('#stage').clientHeight;
  pins.forEach((p, i) => {
    _v.copy(hsWorld(p.it)).project(world.camera); const vis = _v.z < 1 && Math.abs(_v.x) < 1.15 && Math.abs(_v.y) < 1.15;
    p.el.style.display = vis ? '' : 'none'; if (!vis) return;
    const x = (_v.x * .5 + .5) * w, y = (-_v.y * .5 + .5) * h; p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; p.el.classList.toggle('flip', x > w - 240);
    if ((frame + i * 3) % 10 === 0) p.el.classList.toggle('occluded', world.isOccluded(hsWorld(p.it)));
  });
  if (S.playing) ganttTick();
}
function updateHsUI() {
  pins.forEach((p, i) => { p.el.classList.toggle('active', i === S.hs); p.el.classList.toggle('seen', S.seen.has(S.stage + ':' + i)); });
  $$('.hs-chip[data-i]').forEach((c, i) => { c.classList.toggle('active', i === S.hs); c.classList.toggle('seen', S.seen.has(S.stage + ':' + i)); });
  const card = $('#hs-card'), it = hsList[S.hs];
  if (!card) return;
  if (!it) { card.classList.add('d-none'); return; }
  card.classList.remove('d-none'); card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
  card.innerHTML = `<h3><span class="hs-num">${S.hs + 1}</span>${esc(it.t)}</h3><div class="short">${val(it.s)}</div><ul>${(val(it.d) || []).map(d => `<li>${d}</li>`).join('')}</ul>${it.tip ? `<div class="tip">💡 ${it.tip}</div>` : ''}${it.warn ? `<div class="tip warn">⚠ ${it.warn}</div>` : ''}`;
  card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function showCaption(it) { const c = $('#caption'); if (!it) { c.classList.add('hidden'); return; } c.innerHTML = `<h3>${esc(it.t)}</h3><p>${val(it.s)}</p>`; c.classList.remove('hidden'); }

/* ───────── chrome ───────── */
function buildStepper() { $('#stepper').innerHTML = STAGES.map((s, i) => `<button class="step-pill" type="button" data-i="${i}"><b>${i}</b>${esc(s.short)}</button>`).join(''); $('#stepper').onclick = e => { const b = e.target.closest('.step-pill'); if (b) { manual(); goStage(+b.dataset.i); } }; }
function updateChrome() {
  $$('.step-pill').forEach((b, i) => { b.classList.toggle('active', i === S.stage); b.classList.toggle('done', i !== S.stage && S.visited.has(i)); });
  $('.step-pill.active')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  const st = STAGES[S.stage], a = seqAll(), p = pos();
  $('#hud-stage').innerHTML = `<span class="chip-stage"><b>${S.stage}</b>${esc(st.short)}</span>`;
  $('#dock-title').textContent = S.hs >= 0 ? `${st.short} · ${hsList[S.hs].t}` : `${st.short} · introdução`;
  $('#dock-count').textContent = `${p + 1} / ${a.length}`; $('#track-total').style.width = ((p + 1) / a.length * 100) + '%';
  $('#legend').innerHTML = st.id === 'cost' ? `<span><i style="background:#7a9c85"></i>menor custo</span><span><i style="background:#c88b55"></i>intermediário</span><span><i style="background:#a94d4e"></i>maior custo</span>` : '';
}
function bindDock() {
  $('#btn-next').onclick = () => { manual(); next(); }; $('#btn-prev').onclick = () => { manual(); prev(); }; $('#btn-play').onclick = () => setAuto(!S.auto);
  $('#speed').onchange = e => { S.speed = +e.target.value; if (S.auto) scheduleNext(); };
  $('#narrate').onchange = e => { S.narr = e.target.checked; if (!S.narr) stopSpeech(); if (S.hs >= 0) focusHS(S.hs); };
  $('#btn-help').onclick = () => bootstrap.Modal.getOrCreateInstance('#helpModal').show();
  document.querySelector('[data-act=home]').onclick = e => { e.preventDefault(); goStage(0); };
  addEventListener('keydown', e => {
    if (e.target.matches('input,select,textarea')) return; const k = e.key.toLowerCase();
    if (k === 'arrowright') { e.preventDefault(); manual(); next(); } else if (k === 'arrowleft') { e.preventDefault(); manual(); prev(); } else if (k === ' ') { e.preventDefault(); setAuto(!S.auto); }
    else if (k === 'r') resetCam(); else if (k === 'x') $('#btn-xray').click(); else if (k === 'g') $('#btn-rotate').click(); else if (k === 'f') $('#btn-full').click();
  });
}
function resetCam() { const v = viewOf(STAGES[S.stage]); world.flyTo(v.pos, v.tgt, .9); if (S.hs >= 0) setTimeout(() => focusHS(S.hs), 950); }
function bindHud() {
  $('#btn-reset').onclick = resetCam;
  $('#btn-rotate').onclick = e => { const on = !world.controls.autoRotate; world.controls.autoRotate = on; e.currentTarget.setAttribute('aria-pressed', on); };
  $('#btn-xray').onclick = e => { const on = !world.isolate; world.setIsolate(on); e.currentTarget.setAttribute('aria-pressed', on); };
  $('#btn-full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); };
}

/* ───────── painel ───────── */
function renderPanel() {
  const st = STAGES[S.stage], panel = $('#panel'), chips = !['bom', 'monta', 'cost'].includes(st.id) || true;
  panel.innerHTML = `<div class="kicker">${esc(st.kicker)}</div><h1 class="serif">${esc(st.title)}</h1>
    <div class="src-row">${st.src.map(k => `<span class="src">${esc(SRC[k])}</span>`).join('')}</div><p class="lead-p">${st.intro}</p>
    ${hsList.length ? `<div class="card-x"><h4>Pontos no 3D · toque para ver</h4><div class="hs-list">${hsList.map((h, i) => `<button class="hs-chip" type="button" data-i="${i}"><b>${i + 1}</b>${esc(String(h.t).replace(/^\d+ · /, '').slice(0, 34))}</button>`).join('')}</div></div>` : ''}
    <div class="card-x hs-card d-none" id="hs-card" aria-live="polite"></div><div id="widget"></div>
    <div class="nav-btns"><button class="btn btn-outline-gold btn-sm" data-nav="prev">‹ Anterior</button><button class="btn btn-gold btn-sm ms-auto" data-nav="next">${S.stage === STAGES.length - 1 ? 'Recomeçar' : 'Próximo'} ›</button></div>`;
  panel.scrollTop = 0;
  panel.onclick = e => {
    const c = e.target.closest('.hs-chip[data-i]'); if (c) { manual(); focusHS(+c.dataset.i); return; }
    const n = e.target.closest('[data-nav]'); if (n) { manual(); if (n.dataset.nav === 'prev') prev(); else if (S.stage === STAGES.length - 1 && S.hs >= hsList.length - 1) goStage(0); else next(); }
  };
  refreshWidget();
}
function refreshWidget(keepScroll) {
  document.activeElement?.blur?.();
  const st = STAGES[S.stage], el = $('#widget'); if (!el || !el.parentNode) return; const fn = W[st.widget], n = el.cloneNode(false); const y = $('#panel').scrollTop;
  n.innerHTML = fn ? fn(st) : ''; el.replaceWith(n); fn && W[st.widget + 'Bind']?.(n, st); updateHsUI(); if (keepScroll) $('#panel').scrollTop = y;
}
const seg = (opts, cur, act) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" class="${String(v) === String(cur) ? 'on' : ''}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
const bindAct = (root, map) => root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && map[b.dataset.act]) map[b.dataset.act](b.dataset.v, b, e); });
const kpi = (l, v, sub = '') => `<div class="kpi"><span>${l}</span><strong>${v}</strong>${sub ? `<small>${sub}</small>` : ''}</div>`;
const bar = (p, c = 'var(--gold)') => `<div class="mbar"><i style="width:${Math.max(0, Math.min(100, p))}%;background:${c}"></i></div>`;
const modChips = act => `<div class="d-flex flex-wrap gap-1">${MODS.map(m => `<button type="button" class="hs-chip ${S.mod === m.k ? 'active' : ''}" data-act="${act}" data-v="${m.k}" style="padding:4px 10px"><i class="dot" style="background:${m.col}"></i>${m.n}</button>`).join('')}</div>`;
const rescale = () => { replan(); };
function rebuildKeep() { const st = STAGES[S.stage]; buildViews(); hsList = stageHS(S.stage); S.hs = -1; renderPanel(); buildPins(); showCaption(null); updateChrome(); world.setActive(st.station || null); if (st.heat) heat(); }

function opTotals(res) {
  const P = S.plan, r = P.P.rate, mc = P.P.mach, c = P.P.crew, t = sum(P.mods, x => x.t[res]);
  const lab = { saw: r.cut + r.aux * (c.saw - 1), edge: r.edge + r.aux * (c.edge - 1), cnc: r.cnc * c.cnc, asm: r.asm, qa: r.qa, pack: r.aux * c.pack }[res], ma = { saw: mc.saw, edge: mc.edge, cnc: mc.cnc, asm: mc.bench, qa: 0, pack: 0 }[res];
  return { t, lab, ma, cLab: t / 60 * lab, cMa: t / 60 * ma };
}

/* ───────── widgets ───────── */
const W = {
  brief() {
    const P = S.plan, area = sum(P.mods, x => x.area), hw = sum(P.mods, x => x.hw.hinge + x.hw.handle + x.hw.foot + x.hw.bracket);
    return `<div class="card-x"><h4>Ficha do projeto (calculada da maquete 3D)</h4><div class="kpis">${kpi('Módulos', '8', '4 base/ilha · 4 aéreo/torre')}${kpi('Peças de MDF', P.totPieces, `${num(area, 1)} m² úteis`)}${kpi('Chapas', P.sheetsTotal, `${P.nests.NOG.sheets.length} NOG · ${P.nests.CER.sheets.length} CER · ${P.nests.BR.sheets.length} fundo`)}${kpi('Fita de borda', num(P.totTape, 0) + ' m', 'com 5% de perda')}${kpi('Ferragens', hw, 'dobradiças, puxadores, pés')}${kpi('Prazo estimado', num(P.sched.days, 1) + ' dias', `${P.P.asm} montadores`)}</div></div>
      <div class="card-x"><h4>Mapa da produção · toque para ir</h4><div class="d-grid gap-2">${STAGES.slice(1, 11).map((s, i) => `<button type="button" class="hs-chip" data-act="go" data-v="${i + 1}" style="border-radius:10px;padding:7px 10px"><b>${i + 1}</b>${esc(s.title.replace(/:.*/, ''))}</button>`).join('')}</div></div>
      <div class="card-x"><h4>Pontos de controle de qualidade</h4><div class="flow">${GATES.map((g, i) => `<span>${g}</span>${i < GATES.length - 1 ? '<em>›</em>' : ''}`).join('')}</div></div>`;
  },
  briefBind(r) { bindAct(r, { go: v => { manual(); goStage(+v); } }); },

  bom() {
    const pl = S.plan.mods.find(x => x.m.k === S.mod), m = pl.m, c = pl.cost;
    return `<div class="card-x"><h4>Módulo explodido</h4>${modChips('mod')}
      <label class="form-label small mt-3 mb-0">Explosão: <b id="exv">${Math.round(S.explode * 100)}%</b></label><input type="range" class="form-range" min="0" max="100" value="${S.explode * 100}" id="ex">
      <div class="small" style="color:var(--sage)">${m.W} × ${m.H} × ${m.D} mm · ${m.doors} portas · ${FIN[m.fin].n}</div></div>
      <div class="card-x"><h4>Lista de peças (BOM do módulo)</h4><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Peça</th><th>Qtd</th><th>Medida (mm)</th><th>Fita</th></tr></thead><tbody>
      ${pl.parts.map(p => `<tr data-bom="${p.id}" style="cursor:pointer"><td>${p.n}</td><td>${p.q}</td><td>${Math.round(p.a)} × ${Math.round(p.b)} × ${p.mat === 'BR' ? 3 : 18}</td><td>${p.tapeLen ? num(p.q * p.tapeLen / 1000) + ' m' : '—'}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="card-x"><h4>Ferragens e insumos do módulo</h4><div class="tbl-wrap"><table class="tbl"><tbody>${Object.entries(pl.hw).filter(([, v]) => v).map(([k, v]) => `<tr><td>${HW_LABEL[k][0]}</td><td>${v} un</td><td>${money(v * PRICE[k])}</td></tr>`).join('')}<tr><td>Cola, lixa, etiquetas e embalagem</td><td>kit</td><td>${money(pl.insumos + pl.pack)}</td></tr></tbody></table></div></div>
      <div class="card-x"><h4>Custo de material do módulo</h4><div class="kpis">${kpi('MDF (aproveitado)', money0(c.mdf))}${kpi('Perda de chapa', money0(c.sheetLoss), 'sobra rateada')}${kpi('Fita de borda', money0(c.tape))}${kpi('Ferragens', money0(c.hw))}</div></div>`;
  },
  bomBind(r) {
    bindAct(r, { mod: v => { S.mod = v; rebuildKeep(); } });
    $('#ex', r).oninput = e => { S.explode = e.target.value / 100; expView.setExplode(S.explode); $('#exv', r).textContent = e.target.value + '%'; };
    r.addEventListener('click', e => { const tr = e.target.closest('tr[data-bom]'); if (!tr) return; const i = hsList.findIndex(h => h.bom === tr.dataset.bom); if (i >= 0) { manual(); focusHS(i); } });
  },

  mp() {
    const P = S.plan, rows = [];
    const tapeNeed = f => sum(P.mods.filter(x => x.m.fin === f), x => x.tapeBody * 1 + x.tapeDoor);
    const hw = k => sum(P.mods, x => x.hw[k]);
    rows.push(['NOG', 'Chapa MDF 18 mm Nogueira', 'un', P.nests.NOG.sheets.length, FIN.NOG.sheet], ['CER', 'Chapa MDF 18 mm Cerejeira', 'un', P.nests.CER.sheets.length, FIN.CER.sheet], ['BR', 'Chapa MDF 3 mm Branco', 'un', P.nests.BR.sheets.length, FIN.BR.sheet],
      ['tapeNOG', 'Fita Nogueira (0,45/ABS 1)', 'm', Math.ceil(tapeNeed('NOG')), 2.2], ['tapeCER', 'Fita Cerejeira', 'm', Math.ceil(tapeNeed('CER')), 2.4]);
    ['hinge', 'handle', 'foot', 'bracket', 'confirmat', 'dowel', 'shelfPin', 'nail'].forEach(k => rows.push([k, HW_LABEL[k][0], 'un', hw(k), PRICE[k]]));
    let total = 0; const body = rows.map(([k, n, u, need, pr]) => { const st = S.stock[k] ?? 0, buy = Math.max(0, need - st), cost = buy * pr; total += cost; return `<tr><td>${n}</td><td>${need} ${u}</td><td><input type="number" min="0" class="form-control form-control-sm stk" data-k="${k}" value="${st}"></td><td class="${buy ? 'text-warning' : ''}">${buy}</td><td>${money(cost)}</td></tr>`; }).join('');
    const q = S.iqc, okE = q.esp >= 17.7 && q.esp <= 18.3, okU = q.umi >= 6 && q.umi <= 10, okP = q.emp <= 2, ok = okE && okU && okP && q.laudo && !q.avaria;
    return `<div class="card-x"><h4>Necessidade × estoque (MRP simplificado)</h4><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Item</th><th>Precisa</th><th>Estoque</th><th>Comprar</th><th>R$</th></tr></thead><tbody>${body}</tbody></table></div>
      <div class="result neutral">Compra necessária: ${money(total)}<small>Edite o estoque e veja a lista de compra recalcular. Preços: premissas didáticas.</small></div></div>
      <div class="card-x"><h4>Simulador Q1 · Inspeção de recebimento da chapa</h4>
      <div class="row g-2"><div class="col-6"><label class="small">Espessura (mm) · 18 ± 0,3</label><input class="form-control form-control-sm iq" data-k="esp" type="number" step="0.1" value="${q.esp}"></div>
      <div class="col-6"><label class="small">Umidade (%) · 6 a 10</label><input class="form-control form-control-sm iq" data-k="umi" type="number" step="0.5" value="${q.umi}"></div>
      <div class="col-6"><label class="small">Empenamento (mm/m) · ≤ 2</label><input class="form-control form-control-sm iq" data-k="emp" type="number" step="0.1" value="${q.emp}"></div>
      <div class="col-6 d-flex flex-column justify-content-end"><label class="chk p-0"><input type="checkbox" class="iqb" data-k="laudo" ${q.laudo ? 'checked' : ''}> Laudo/lote do fornecedor</label><label class="chk p-0"><input type="checkbox" class="iqb" data-k="avaria" ${q.avaria ? 'checked' : ''}> Avaria visível (quina/umidade)</label></div></div>
      <div class="result ${ok ? 'ok' : 'bad'}" id="iqc-res">${ok ? 'Lote aprovado · liberar para o estoque' : 'Lote reprovado · segregar e abrir RNC ao fornecedor'}<small>${[!okE && 'espessura fora de 17,7–18,3', !okU && 'umidade fora de 6–10%', !okP && 'empenamento acima de 2 mm/m', !q.laudo && 'sem laudo do lote', q.avaria && 'avaria visível'].filter(Boolean).join(' · ') || 'Todos os critérios atendidos.'}</small></div></div>`;
  },
  mpBind(r) {
    $$('.stk', r).forEach(i => i.onchange = () => { S.stock[i.dataset.k] = +i.value; const y = $('#panel').scrollTop; refreshWidget(); $('#panel').scrollTop = y; });
    $$('.iq', r).forEach(i => i.onchange = () => { S.iqc[i.dataset.k] = +i.value; const y = $('#panel').scrollTop; refreshWidget(); $('#panel').scrollTop = y; });
    $$('.iqb', r).forEach(i => i.onchange = () => { S.iqc[i.dataset.k] = i.checked; const y = $('#panel').scrollTop; refreshWidget(); $('#panel').scrollTop = y; });
  },

  nest() {
    const P = S.plan, nr = P.nests[S.nestMat], sh = nr.sheets[S.sheet], cost = nr.sheets.length * FIN[S.nestMat].sheet;
    return `<div class="card-x"><h4>Material</h4>${seg([['NOG', 'Nogueira 18'], ['CER', 'Cerejeira 18'], ['BR', 'Fundo 3']], S.nestMat, 'nm')}
      <h4 class="mt-3">Parâmetros do plano</h4><label class="form-label small mb-0">Kerf (corte): <b id="kv">${P.P.kerf}</b> mm</label><input type="range" class="form-range" min="0" max="8" value="${S.manual ? 6 : P.P.kerf}" id="kerf" ${S.manual ? 'disabled' : ''}>
      <label class="chk p-0"><input type="checkbox" id="rot" ${P.P.rotate && !S.manual ? 'checked' : ''} ${S.manual ? 'disabled' : ''}> Permitir rotação das peças (sem veio)</label>
      <label class="chk p-0"><input type="checkbox" id="man" ${S.manual ? 'checked' : ''}> Simular plano feito à mão (sem otimização)</label></div>
      <div class="card-x"><h4>Resultado · ${FIN[S.nestMat].n}</h4><div class="kpis">${kpi('Chapas', nr.sheets.length, money0(cost))}${kpi('Aproveitamento', num(nr.util * 100) + '%', `${num(nr.usedM2, 1)} de ${num(nr.sheetM2, 1)} m²`)}${kpi('Sobra', num((1 - nr.util) * 100) + '%', money0(cost * (1 - nr.util)) + ' perdidos')}</div>
      ${bar(nr.util * 100, nr.util >= .75 ? 'var(--prevention)' : 'var(--internal)')}
      <h4 class="mt-3">Chapa em exibição</h4><div class="d-flex flex-wrap gap-1">${nr.sheets.map((s, i) => `<button type="button" class="hs-chip ${i === S.sheet ? 'active' : ''}" data-act="sh" data-v="${i}" style="padding:4px 12px">Chapa ${i + 1} · ${num(s.used / (SHEET.W * SHEET.H) * 100, 0)}%</button>`).join('')}</div>
      <p class="small mt-2 mb-0" style="color:var(--sage)">${sh ? sh.items.length : 0} peças nesta chapa. A cor de cada peça indica o módulo de destino.</p></div>`;
  },
  nestBind(r) {
    const up = () => { replan(); buildSheet(); hsList = stageHS(S.stage); const y = $('#panel').scrollTop; refreshWidget(); $('#panel').scrollTop = y; updateHsUI(); };
    bindAct(r, { nm: v => { S.nestMat = v; S.sheet = 0; buildSheet(); refreshWidget(); }, sh: v => { S.sheet = +v; buildSheet(); refreshWidget(); } });
    $('#kerf', r).oninput = e => { S.params.kerf = +e.target.value; $('#kv', r).textContent = e.target.value; clearTimeout(S._kt); S._kt = setTimeout(up, 250); };
    $('#rot', r).onchange = e => { S.params.rotate = e.target.checked; up(); };
    $('#man', r).onchange = e => { S.manual = e.target.checked; up(); };
  },

  op(st) {
    const o = OPS[st.op], P = S.plan, T = opTotals(o.res), per = T.t / 8, g = S.gate[st.op] ||= new Set();
    const asm = st.op === 'monta', pl = P.mods.find(x => x.m.k === S.mod);
    const crewCtl = st.op === 'corte' ? `<label class="small">Auxiliares: <b>${P.P.crew.saw - 1}</b></label><input type="range" class="form-range" min="0" max="2" value="${P.P.crew.saw - 1}" data-crew="saw">` : st.op === 'fita' ? `<label class="small">Auxiliares: <b>${P.P.crew.edge - 1}</b></label><input type="range" class="form-range" min="0" max="2" value="${P.P.crew.edge - 1}" data-crew="edge">` : '';
    const done = g.size === o.gate[1].length;
    return `<div class="card-x"><h4>Cartão da operação</h4><dl class="kv"><dt>Máquina</dt><dd>${o.maq}</dd><dt>Pessoas</dt><dd>${o.crew}</dd><dt>Custo hora</dt><dd>MO ${money(T.lab)}/h · máquina ${money(T.ma)}/h</dd></dl>
      ${crewCtl}<h4 class="mt-3">Insumos</h4><ul class="small mb-2 ps-3" style="color:var(--paper-2)">${o.in.map(i => `<li>${i}</li>`).join('')}</ul>
      <h4>Parâmetros de processo</h4><table class="tbl"><tbody>${o.params.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>
      <button class="btn btn-sm ${S.running ? 'btn-gold' : 'btn-outline-gold'} mt-3" data-act="run">${S.running ? '❚❚ Parar animação' : '▶ Executar operação na fábrica'}</button></div>
      <div class="card-x"><h4>Tempo e custo desta operação</h4><div class="kpis">${kpi('Tempo total', num(T.t, 0) + ' min', `${num(T.t / 60, 1)} h no projeto`)}${kpi('Por módulo', num(per, 0) + ' min', 'média')}${kpi('Mão de obra', money0(T.cLab))}${kpi('Máquina', money0(T.cMa))}</div><p class="small mt-2 mb-0" style="color:var(--sage)">${o.why}</p></div>
      ${asm ? `<div class="card-x"><h4>Módulo a montar</h4>${modChips('amod')}<h4 class="mt-3">Passo a passo na bancada</h4><div class="sub-steps">${o.steps.map((s, i) => `<button type="button" data-act="astep" data-v="${i}" class="${S.hs === i ? 'on' : S.seen.has('7:' + i) ? 'done' : ''}"><b>${i + 1}</b>${['Kit', 'Caixa', 'Divisória', 'Prateleiras', 'Fundo', 'Portas', 'Ferragens', 'Q5'][i]}</button>`).join('')}</div><p class="small mt-2 mb-0" style="color:var(--sage)">Tempo deste módulo: <b>${num(pl.t.asm, 0)} min</b> (${money0(pl.t.asm / 60 * P.P.rate.asm)} de mão de obra).</p></div>` : `<div class="card-x"><h4>Procedimento</h4><ol class="proc">${o.steps.map(s => `<li>${s}</li>`).join('')}</ol></div>`}
      <div class="card-x"><h4>${o.gate[0]}</h4>${o.gate[1].map((c, i) => `<label class="chk"><input type="checkbox" data-gk="${i}" ${g.has(i) ? 'checked' : ''}><span>${c}</span></label>`).join('')}
      <div class="result ${done ? 'ok' : 'neutral'}">${done ? 'Aprovado · liberar o lote para a próxima etapa' : `${o.gate[1].length - g.size} item(ns) pendente(s)`}<small>${done ? 'Registre na ficha de processo (CEP) e siga.' : 'Se não conforme: ' + o.gate[2]}</small></div></div>`;
  },
  opBind(r, st) {
    const o = OPS[st.op];
    bindAct(r, { run: () => { S.running = !S.running; world.allActive = S.running; refreshWidget(true); }, amod: v => { S.mod = v; rebuildKeep(); }, astep: v => { manual(); focusHS(+v); } });
    $$('[data-gk]', r).forEach(c => c.onchange = () => { const g = S.gate[st.op]; c.checked ? g.add(+c.dataset.gk) : g.delete(+c.dataset.gk); refreshWidget(true); });
    $$('[data-crew]', r).forEach(c => c.oninput = () => { S.params.crew = { ...(S.params.crew || {}), [c.dataset.crew]: +c.value + 1 }; replan(); world.setCrew({ corte: S.plan.P.crew.saw, fita: S.plan.P.crew.edge }); refreshWidget(true); });
  },

  qa() {
    const defs = [['Corte fora de medida', 1], ['Fita de borda descolada', .7], ['Furo desalinhado', 1.3], ['Porta desalinhada', .9], ['Risco no acabamento', .8]], base = 45;
    const labels = [...GATES.slice(0, 6).map(g => g.split(' · ')[0] + ' ' + (g.split(' · ')[1] || '')), 'Cliente'], mult = [...FAIL_MULT, 100];
    const f = defs[S.defect][1], cost = base * f * mult[S.stageAt], mx = 0;
    const items = [['Esquadro: diagonais ≤ 2 mm', 'esq'], ['Folgas de portas 2–3 mm', 'fol'], ['Acabamento visual (luz rasante)', 'vis'], ['Ferragens funcionam (20 ciclos)', 'fer'], ['Dimensões conforme projeto', 'dim']];
    const nc = items.filter(([, k]) => S.qa[k]).length, ok = nc === 0;
    const y = S.yield, fpy = (1 - y.corte / 100) * (1 - y.fita / 100) * (1 - y.furo / 100) * (1 - y.asm / 100);
    return `<div class="card-x"><h4>FIQ · marque o que está NÃO conforme</h4>${items.map(([n, k]) => `<label class="chk ${S.qa[k] ? 'nc' : ''}"><input type="checkbox" data-qk="${k}" ${S.qa[k] ? 'checked' : ''}><span>${n}</span></label>`).join('')}
      <div class="result ${ok ? 'ok' : nc > 1 ? 'bad' : 'neutral'}">${ok ? 'Aprovado · seguir para embalagem' : nc === 1 ? 'Retrabalho no posto e reinspeção' : 'Reprovado · abrir RNC com causa (6M) e ação'}<small>${ok ? 'Todos os itens da FIQ conformes.' : 'Corrija na origem (corte, fita, furo ou montagem) e registre.'}</small></div></div>
      <div class="card-x"><h4>Quanto custa achar o defeito tarde?</h4><label class="small">Defeito</label><select class="form-select form-select-sm mb-2" id="df">${defs.map((d, i) => `<option value="${i}" ${i === S.defect ? 'selected' : ''}>${d[0]}</option>`).join('')}</select>
      <label class="small">Onde foi detectado: <b>${labels[S.stageAt]}</b></label><input type="range" class="form-range" min="0" max="6" value="${S.stageAt}" id="sa">
      <div class="result ${S.stageAt >= 5 ? 'bad' : S.stageAt >= 3 ? 'neutral' : 'ok'}">Custo da falha: ${money(cost)}<small>${S.stageAt === 0 ? 'Barato: evitado na entrada.' : `${mult[S.stageAt]}× o custo base de ${money(base * f)} (material + horas + máquina + frete).`}</small></div>
      <svg viewBox="0 0 400 130" class="chart">${mult.map((m, i) => { const h = Math.max(3, Math.sqrt(m / 100) * 100), x = 12 + i * 55; return `<rect x="${x}" y="${112 - h}" width="40" height="${h}" rx="4" fill="${i === S.stageAt ? '#c88b55' : '#34423a'}"/><text x="${x + 20}" y="124" text-anchor="middle" font-size="9" fill="#9aa59b">${i < 6 ? 'Q' + (i + 1) : 'Cliente'}</text>`; }).join('')}</svg></div>
      <div class="card-x"><h4>Rendimento de 1ª passagem (FPY)</h4>${[['corte', 'Defeito no corte'], ['fita', 'Defeito na fita'], ['furo', 'Defeito na furação'], ['asm', 'Defeito na montagem']].map(([k, n]) => `<label class="small mb-0">${n}: <b>${S.yield[k]}%</b></label><input type="range" class="form-range" min="0" max="10" step=".5" value="${S.yield[k]}" data-y="${k}">`).join('')}
      <div class="kpis">${kpi('FPY', num(fpy * 100) + '%', 'peças boas sem retrabalho')}${kpi('Retrabalho', num((1 - fpy) * 100) + '%', 'vai para a coluna de custo')}</div></div>`;
  },
  qaBind(r) {
    $$('[data-qk]', r).forEach(c => c.onchange = () => { S.qa[c.dataset.qk] = c.checked; refreshWidget(true); });
    $('#df', r).onchange = e => { S.defect = +e.target.value; refreshWidget(true); }; $('#sa', r).oninput = e => { S.stageAt = +e.target.value; refreshWidget(true); };
    $$('[data-y]', r).forEach(c => c.oninput = () => { S.yield[c.dataset.y] = +c.value; S.params.rework = Math.round((1 - (1 - S.yield.corte / 100) * (1 - S.yield.fita / 100) * (1 - S.yield.furo / 100) * (1 - S.yield.asm / 100)) * 1000) / 10; replan(); refreshWidget(true); });
  },

  gantt() {
    const P = S.plan, sc = P.sched, mk = sc.make;
    const LW = 92, CW = 300, RH = 20, H = sc.lanes.length * RH + 24, x = m => LW + m / mk * CW;
    const svg = `<svg viewBox="0 0 ${LW + CW + 8} ${H}" class="chart" id="gsvg">${sc.lanes.map((l, i) => `<text x="${LW - 6}" y="${i * RH + 14}" text-anchor="end" font-size="9.5" fill="#9aa59b">${l}</text><line x1="${LW}" x2="${LW + CW}" y1="${(i + 1) * RH}" y2="${(i + 1) * RH}" stroke="#25312a"/>`).join('')}
      ${sc.ops.map(o => { const i = sc.lanes.indexOf(o.lane), m = modBy(o.mod); return `${o.setup ? `<rect x="${x(o.s)}" y="${i * RH + 3}" width="${Math.max(1, (o.setup) / mk * CW)}" height="${RH - 6}" fill="#555b57"/>` : ''}<rect x="${x(o.s + (o.setup || 0))}" y="${i * RH + 3}" width="${Math.max(1.5, (o.e - o.s - (o.setup || 0)) / mk * CW)}" height="${RH - 6}" rx="2" fill="${m.col}"><title>${m.n}: ${num(o.e - o.s, 0)} min</title></rect>`; }).join('')}
      ${Array.from({ length: Math.ceil(mk / 480) + 1 }, (_, d) => `<line x1="${x(d * 480)}" x2="${x(d * 480)}" y1="0" y2="${sc.lanes.length * RH}" stroke="#34423a" stroke-dasharray="2 3"/><text x="${x(d * 480) + 2}" y="${H - 8}" font-size="9" fill="#9aa59b">D${d + 1}</text>`).join('')}
      <line id="gcur" x1="${x(S.time)}" x2="${x(S.time)}" y1="0" y2="${sc.lanes.length * RH}" stroke="#efc493" stroke-width="2"/></svg>`;
    const top = sc.lanes.reduce((a, b) => sc.util[a] > sc.util[b] ? a : b);
    const cmp = Object.keys(ORDERS).map(k => `<tr><td>${ORDERS[k].n}</td>${[1, 2, 3, 4].map(n => { const q = buildPlan({ ...S.params, order: k, asm: n }); return `<td class="${k === P.P.order && n === P.P.asm ? 'cell-on' : ''}">${num(q.sched.days, 1)}</td>`; }).join('')}</tr>`).join('');
    return `<div class="card-x"><h4>Recursos e regra de fila</h4><label class="small mb-0">Montadores: <b>${P.P.asm}</b></label><input type="range" class="form-range" min="1" max="4" value="${P.P.asm}" id="nas">
      <label class="small mt-2">Prioridade dos módulos</label><select class="form-select form-select-sm" id="ord">${Object.entries(ORDERS).map(([k, v]) => `<option value="${k}" ${k === P.P.order ? 'selected' : ''}>${v.n}</option>`).join('')}</select></div>
      <div class="card-x"><h4>Gantt · máquinas e pessoas</h4>${svg}
      <div class="d-flex align-items-center gap-2 mt-2"><button class="btn btn-sm ${S.playing ? 'btn-gold' : 'btn-outline-gold'}" data-act="gplay">${S.playing ? '❚❚' : '▶'} Animar tempo</button><input type="range" class="form-range flex-grow-1" min="0" max="${Math.round(mk)}" value="${Math.round(S.time)}" id="gt"></div>
      <div class="result neutral" id="gclock">${clock(S.time)}<small id="gstates"></small></div></div>
      <div class="card-x"><h4>Indicadores</h4><div class="kpis">${kpi('Prazo', num(sc.days, 1) + ' dias', `${num(mk / 60, 1)} h de relógio`)}${kpi('Entrega', clock(mk))}${kpi('Gargalo', top.replace('Montador ', 'Montador '), num(sc.util[top] * 100, 0) + '% ocupado')}</div>
      ${sc.lanes.map(l => `<div class="u-row"><span>${l}</span>${bar(sc.util[l] * 100, sc.util[l] > .7 ? 'var(--internal)' : 'var(--prevention)')}<em>${num(sc.util[l] * 100, 0)}%</em></div>`).join('')}</div>
      <div class="card-x"><h4>Prazo (dias úteis) por regra × montadores</h4><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Regra</th><th>1</th><th>2</th><th>3</th><th>4</th></tr></thead><tbody>${cmp}</tbody></table></div></div>`;
  },
  ganttBind(r) {
    const re = () => { replan(); hsList = stageHS(S.stage); refreshWidget(true); ganttTime(S.time); updateHsUI(); };
    $('#nas', r).oninput = e => { S.params.asm = +e.target.value; S.time = 0; re(); world.setCrew({ monta: S.params.asm }); };
    $('#ord', r).onchange = e => { S.params.order = e.target.value; S.time = 0; re(); };
    $('#gt', r).oninput = e => { S.playing = false; ganttTime(+e.target.value); };
    bindAct(r, { gplay: () => { S.playing = !S.playing; if (S.playing && S.time >= S.plan.sched.make) S.time = 0; refreshWidget(true); ganttTime(S.time); } });
  },

  cost() {
    const P = S.plan, C = P.C, cats = [['Chapas MDF aproveitadas', C.mdf, '#7a9c85'], ['Perda de chapa (sobra)', C.loss, '#c97858'], ['Fita de borda', C.tape, '#bb9a68'], ['Ferragens', C.hw, '#8ea190'], ['Insumos e embalagem', C.ins, '#d9c19a'], ['Pessoas (MO direta)', C.lab, '#c88b55'], ['Máquinas', C.mach, '#efc493'], ['Qualidade (prevenção + avaliação)', C.qa, '#6f9fb3'], ['Indiretos de fábrica', C.ind, '#9a8fb3'], ['Refugo', C.scrap, '#a94d4e'], ['Retrabalho', C.rework, '#8a3a3a']];
    const opt = buildPlan({ ...S.params, rotate: true, kerf: 4, trim: 10 }), man = buildPlan({ ...S.params, rotate: false, kerf: 6, trim: 20 });
    return `<div class="card-x"><h4>Premissas</h4>
      ${[['scrap', 'Refugo de material (%)', 0, 6, .5], ['rework', 'Retrabalho (% da conversão)', 0, 12, .5], ['margin', 'Margem líquida (%)', 5, 40, 1], ['tax', 'Impostos e comissões (%)', 0, 25, 1]].map(([k, n, a, b, s]) => `<label class="small mb-0">${n}: <b>${P.P[k]}</b></label><input type="range" class="form-range" min="${a}" max="${b}" step="${s}" value="${P.P[k]}" data-p="${k}">`).join('')}
      <label class="small mb-0">Custo de pessoas e máquinas: <b>${num(S.scale ?? 1, 2)}×</b></label><input type="range" class="form-range" min=".7" max="1.4" step=".05" value="${S.scale ?? 1}" data-sc="1"></div>
      <div class="card-x"><h4>Resultado</h4><div class="kpis">${kpi('Custo de fabricação', money0(C.total))}${kpi('Preço mínimo', money0(C.price), `margem ${P.P.margin}% + impostos ${P.P.tax}%`)}${kpi('Lucro líquido', money0(C.profit))}${kpi('Por módulo', money0(C.total / 8), 'média')}</div>
      <div class="stack">${cats.map(([n, v, c]) => `<i style="width:${v / C.total * 100}%;background:${c}" title="${n}"></i>`).join('')}</div>
      <table class="tbl mt-2"><tbody>${cats.map(([n, v, c]) => `<tr><td><i class="dot" style="background:${c}"></i>${n}</td><td>${money0(v)}</td><td>${num(v / C.total * 100)}%</td></tr>`).join('')}<tr class="hl"><td><b>Custo total</b></td><td><b>${money0(C.total)}</b></td><td>100%</td></tr></tbody></table></div>
      <div class="card-x"><h4>Impacto do plano de corte</h4><div class="result ${man.C.total > opt.C.total ? 'neutral' : 'ok'}">Otimizado: ${money0(opt.C.total)} · à mão: ${money0(man.C.total)}<small>Diferença de ${money0(man.C.total - opt.C.total)} (${num((man.C.total - opt.C.total) / opt.C.total * 100)}%) só pelo aproveitamento de chapa. Chapas: ${opt.sheetsTotal} × ${man.sheetsTotal}.</small></div></div>
      <div class="card-x"><h4>Custo por módulo (clique para ver no 3D)</h4><table class="tbl"><thead><tr><th>Módulo</th><th>Custo</th><th>%</th></tr></thead><tbody>${P.mods.map((x, i) => `<tr data-m="${i}" style="cursor:pointer"><td><i class="dot" style="background:${x.m.col}"></i>${x.m.n}</td><td>${money0(x.total)}</td><td>${num(x.total / C.total * 100)}%</td></tr>`).join('')}</tbody></table></div>`;
  },
  costBind(r) {
    $$('[data-p]', r).forEach(i => i.oninput = () => { S.params[i.dataset.p] = +i.value; replan(); heat(); hsList = stageHS(S.stage); refreshWidget(true); });
    $$('[data-sc]', r).forEach(i => i.oninput = () => { const k = +i.value, b = S.base ||= { rate: { ...S.plan.P.rate }, mach: { ...S.plan.P.mach } }; S.scale = k; const sc = o => Object.fromEntries(Object.entries(o).map(([a, v]) => [a, v * k])); S.params.rate = sc(b.rate); S.params.mach = sc(b.mach); replan(); heat(); refreshWidget(true); });
    r.addEventListener('click', e => { const tr = e.target.closest('tr[data-m]'); if (tr) { manual(); focusHS(+tr.dataset.m); } });
  },

  close() {
    const P = S.plan, right = Object.entries(S.quiz).filter(([i, k]) => QUIZ[i].a === k).length;
    return `<div class="card-x"><h4>Resumo do projeto</h4><div class="kpis">${kpi('Custo', money0(P.C.total))}${kpi('Preço', money0(P.C.price))}${kpi('Prazo', num(P.sched.days, 1) + ' dias', `${P.P.asm} montadores`)}${kpi('Chapas', P.sheetsTotal, num((P.nests.NOG.util + P.nests.CER.util) / 2 * 100, 0) + '% aprov. 18 mm')}</div></div>
      <div class="card-x"><h4>Documentos da produção</h4>${[['OP', 'Ordem de produção: o que, quanto, quando e para quem.'], ['BOM', 'Lista de materiais por módulo, com peças, fita e ferragens.'], ['Roteiro', 'Sequência de operações, máquinas e tempos padrão.'], ['Plano de corte', 'Mapa de cada chapa com peças e etiquetas.'], ['FIQ', 'Ficha de inspeção por módulo (Q6).'], ['RNC', 'Registro de não conformidade com causa (6M) e ação.']].map(([a, b]) => `<div class="doc-item"><b>${a}</b><span>${b}</span></div>`).join('')}</div>
      <div class="card-x"><h4>Teste rápido</h4>${QUIZ.map((q, i) => `<div class="quiz-q"><p>${i + 1}. ${q.q}</p>${q.o.map((o, k) => `<button type="button" class="quiz-opt ${S.quiz[i] === undefined ? '' : k === q.a ? 'right' : S.quiz[i] === k ? 'wrong' : ''}" data-qi="${i}" data-v="${k}">${o}</button>`).join('')}<div class="quiz-fb">${S.quiz[i] === undefined ? '' : esc(q.f)}</div></div>`).join('')}
      <div class="result ${Object.keys(S.quiz).length === QUIZ.length ? 'ok' : 'neutral'}">Acertos: ${right} / ${QUIZ.length}</div></div>
      <div class="card-x" style="border-color:var(--gold)"><h4>Mensagem final</h4><p class="serif mb-0" style="font-size:20px;color:var(--gold-light)">Planejar a BOM, controlar cada etapa e medir o custo: é assim que o projeto do cliente vira produto sem surpresas.</p></div>`;
  },
  closeBind(r) { r.addEventListener('click', e => { const b = e.target.closest('[data-qi]'); if (!b || S.quiz[b.dataset.qi] !== undefined) return; S.quiz[b.dataset.qi] = +b.dataset.v; refreshWidget(true); }); },
};

/* ───────── Gantt/tempo ───────── */
function ganttTime(t) {
  S.time = Math.max(0, Math.min(S.plan.sched.make, t)); const states = world.setTokens(S.plan.sched, S.time);
  const cur = $('#gcur'); if (cur) { const x = 92 + S.time / S.plan.sched.make * 300; cur.setAttribute('x1', x); cur.setAttribute('x2', x); }
  const gt = $('#gt'); if (gt && !S.playing) gt.value = Math.round(S.time); if (gt && S.playing) gt.value = Math.round(S.time);
  const ck = $('#gclock'); if (ck) { const nm = { work: 'em produção', done: 'pronto' }; const cnt = v => Object.values(states).filter(s => s === v).length; ck.innerHTML = `${clock(S.time)}<small id="gstates">${cnt('work')} em produção · ${cnt('done')} pronto(s) · ${8 - cnt('work') - cnt('done')} aguardando</small>`; }
}
let _lastT = 0;
function ganttTick() { const now = performance.now(), dt = Math.min(100, now - _lastT) / 1000; _lastT = now; if (!S.playing) return; ganttTime(S.time + dt * S.plan.sched.make / 18); if (S.time >= S.plan.sched.make) { S.playing = false; refreshWidget(true); } }

init();
