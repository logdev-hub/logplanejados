import * as THREE from 'three';
import { World } from './scene.js';
import { STAGES, VIEWS, MATERIALS, ZONES, lvl, LVL_PROT, PACK_STEPS, MEASURES, CHK10, QUIZ, SRC } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = h => String(h).replace(/<[^>]+>/g, '');

const S = {
  stage: 0, hs: -1, auto: false, type: 'A', speed: 1, narr: false, zone: 0,
  seen: new Set(), visited: new Set(), timer: null, loadNext: 1, nc: {}, chk: new Set(), dano: false, quiz: {}, verified: false,
};
let world, hsList = [], pins = [];

/* ───────── hotspots dinâmicos ───────── */
const PACK_POS = [[.55, 0, 0], [.5, .5, .5], [.5, 0, -.5], [0, .55, 0], [0, .2, .55], [.55, -.3, 0], [.55, .2, -.22], [0, .6, 0]];
const ZONE_POS = { A: { front: [.55, 0, 0], vert: [.5, .5, .5], back: [-.55, 0, 0], side: [0, 0, .55], top: [0, .55, 0] }, B: { front: [.55, 0, 0], edge: [0, 0, .55], tops: [0, .56, 0], vert: [.5, .5, .5], back: [-.55, 0, 0] } };

function stageHS(i) {
  const st = STAGES[i];
  if (st.id === 'matriz') return ZONES[S.type].map(z => {
    const [g, p] = world.zv[S.type][z.id], n = lvl(g * p);
    return { t: z.n, s: z.why, p: ZONE_POS[S.type][z.id], z: .5, zone: z.id, d: [`Gravidade ${g} × Probabilidade ${p} = <b>${g * p}</b> → nível <b>N${n}</b>.`, LVL_PROT[n]], tip: 'Ajuste G e P no simulador ao lado e veja a cor mudar na peça.' };
  });
  if (st.id === 'embalar') return PACK_STEPS.map((p, k) => ({
    t: `${k + 1} · ${p.k}`, s: p.chk, p: PACK_POS[k], z: .5, step: k + 1, mats: p.mat,
    d: p.do, tip: `Verificação: ${p.chk}`,
  }));
  return st.hs;
}

/* ───────── inicialização ───────── */
async function init() {
  world = new World($('#gl'), $('#stage'));
  buildStepper(); bindDock(); bindHud();
  try { await world.load('maquete-quarto.glb'); }
  catch (e) { console.error(e); $('#loading').classList.add('d-none'); $('#load-error').classList.remove('d-none'); return; }
  world.buildPiece(S.type); world.station.visible = false;
  world.onFrame = updatePins;
  $('#loading').classList.add('hide');
  const h = parseInt((location.hash.match(/e(\d+)/) || [])[1]);
  goStage(Number.isInteger(h) && STAGES[h] ? h : 0, -1, true);
}

/* ───────── navegação ───────── */
function goStage(i, h = -1, instant = false) {
  clearTimeout(S.timer); stopSpeech(); S.susp = false;
  S.stage = i; S.hs = -1; S.visited.add(i);
  const st = STAGES[i]; hsList = stageHS(i);
  if (st.show?.station && world.type !== S.type) world.buildPiece(S.type);
  world.bench.visible = !!st.show?.bench; world.station.visible = !!st.show?.station; world.truck.visible = !!st.show?.truck;
  world.setHeat(!!st.heat); world.setStrap(!!st.strap);
  world.setPackStep(st.pack ?? 0, false);
  if (st.heat) world.updateHeat(null);
  world.setLoadStep(0, false); world.highlightBench(null); S.loadNext = 1;
  if (st.id === 'carga') world.setLoadStep(0, false);
  world.setFocus(st.focus);
  const v = VIEWS[st.view]; world.flyTo(v.pos, v.tgt, instant ? .01 : 1.3);
  world.userMoved = false;
  history.replaceState(null, '', '#e' + i);
  renderPanel(); buildPins(); updateChrome();
  if (h >= 0) focusHS(h); else { showCaption(null); scheduleNext(); }
}

function focusHS(h) {
  clearTimeout(S.timer);
  const st = STAGES[S.stage], it = hsList[h]; if (!it) return;
  S.hs = h; S.seen.add(S.stage + ':' + h);
  world.setFocus(it.focus || st.focus);
  if (st.id === 'materiais') world.highlightBench(it.mat);
  if (it.step !== undefined) world.setPackStep(it.step, true);
  if (it.load !== undefined) { world.setLoadStep(it.load, true); S.loadNext = Math.min(5, it.load + 1); refreshWidget(); }
  if (it.zone) { S.zone = ZONES[S.type].findIndex(z => z.id === it.zone); world.updateHeat(it.zone); refreshWidget(); }
  const pos = hsWorld(it), v = VIEWS[st.view], z = (it.z ?? .5) * ({ station: .55, truck: .55, bench: .8 }[st.view] ?? 1);
  const base = new THREE.Vector3(...v.pos), tg = new THREE.Vector3(...v.tgt), nt = tg.clone().lerp(pos, z);
  const cp = nt.clone().add(base.sub(tg).multiplyScalar(1 - z * .5));
  world.flyTo(cp.toArray(), nt.toArray(), 1.1);
  updateHsUI(); showCaption(it); updateChrome();
  if (it.test && S.auto) runSuspension();
  S.speaking = false; speak(it, () => { if (S.auto) scheduleNext(900); });
  scheduleNext();
}

function hsWorld(it) {
  if (it.w) return world.truck.visible || it.load !== undefined ? new THREE.Vector3(...it.w) : new THREE.Vector3(...it.w);
  if (it.p) return world.packWorld(it.p);
  if (it.bench !== undefined) return world.benchPos(it.bench);
  return new THREE.Vector3();
}

const dwell = it => (it ? 3800 + strip((it.d || []).join(' ') + it.s).length * 38 : 4200) * S.speed;
function scheduleNext(extra = 0) {
  clearTimeout(S.timer); const bar = $('#track-dwell'); bar.style.transition = 'none'; bar.style.width = '0';
  if (!S.auto || (S.narr && S.speaking)) return;
  const it = hsList[S.hs], ms = dwell(it) + extra;
  requestAnimationFrame(() => { bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%'; });
  S.timer = setTimeout(() => next(true), ms);
}
function seq() { const a = []; STAGES.forEach((st, i) => { a.push([i, -1]); stageHS(i).forEach((_, k) => a.push([i, k])); }); return a; }
function pos() { return seq().findIndex(([i, k]) => i === S.stage && k === S.hs); }
function next(fromAuto) {
  const a = seq(), p = pos();
  if (p >= a.length - 1) { if (S.auto) setAuto(false); return; }
  const [i, k] = a[p + 1]; (i === S.stage) ? focusHS(k) : goStage(i, k);
}
function prev() {
  const a = seq(), p = pos(); if (p <= 0) return;
  const [i, k] = a[p - 1];
  if (i === S.stage) { k < 0 ? goStage(i, -1) : focusHS(k); } else goStage(i, k);
}
function setAuto(v) {
  S.auto = v; $('#btn-play').setAttribute('aria-pressed', v); $('#play-ico').textContent = v ? '❚❚' : '▶'; $('#play-txt').textContent = v ? 'Pausar' : 'Automático';
  if (!v) { clearTimeout(S.timer); stopSpeech(); $('#track-dwell').style.width = '0'; return; }
  if (S.hs < 0 && pos() === seq().length - 1) goStage(0);
  if (S.hs < 0) scheduleNext(); else focusHS(S.hs);
}

/* ───────── narração ───────── */
function stopSpeech() { S.speaking = false; try { speechSynthesis.cancel(); } catch { } }
function speak(it, done) {
  if (!S.narr || !('speechSynthesis' in window)) return;
  stopSpeech(); S.speaking = true;
  const u = new SpeechSynthesisUtterance(`${it.t}. ${strip(it.s)} ${strip((it.d || []).join('. '))}`);
  u.lang = 'pt-BR'; u.rate = 1.02 / S.speed ** .3; let fin = false; const f = () => { if (!fin) { fin = true; done?.(); } };
  u.onend = () => { S.speaking = false; f(); }; u.onerror = u.onend; speechSynthesis.speak(u);
}

/* ───────── pinos ───────── */
function buildPins() {
  const box = $('#pins'); box.innerHTML = ''; pins = [];
  hsList.forEach((it, i) => {
    const b = document.createElement('button'); b.className = 'pin'; b.type = 'button'; b.setAttribute('aria-label', it.t);
    b.innerHTML = `${i + 1}<span class="pin-label">${esc(it.t)}</span>`;
    b.addEventListener('click', () => { if (S.auto) setAuto(false); focusHS(i); });
    box.appendChild(b); pins.push({ el: b, it });
  });
}
const _v = new THREE.Vector3();
function updatePins(frame) {
  const w = $('#stage').clientWidth, h = $('#stage').clientHeight;
  pins.forEach((p, i) => {
    _v.copy(hsWorld(p.it)).project(world.camera);
    const vis = _v.z < 1 && Math.abs(_v.x) < 1.15 && Math.abs(_v.y) < 1.15;
    p.el.style.display = vis ? '' : 'none'; if (!vis) return;
    const x = (_v.x * .5 + .5) * w, y = (-_v.y * .5 + .5) * h;
    p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    p.el.classList.toggle('flip', x > w - 240);
    if ((frame + i * 3) % 10 === 0) p.el.classList.toggle('occluded', world.isOccluded(hsWorld(p.it)));
  });
}
function updateHsUI() {
  pins.forEach((p, i) => { p.el.classList.toggle('active', i === S.hs); p.el.classList.toggle('seen', S.seen.has(S.stage + ':' + i)); });
  $$('.hs-chip').forEach((c, i) => { c.classList.toggle('active', i === S.hs); c.classList.toggle('seen', S.seen.has(S.stage + ':' + i)); });
  const card = $('#hs-card'), it = hsList[S.hs];
  if (card) {
    if (!it) card.classList.add('d-none');
    else {
      card.classList.remove('d-none'); card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
      const mats = (it.mats || []).map(id => MATERIALS.find(m => m.id === id)).filter(Boolean);
      card.innerHTML = `<h3><span class="hs-num">${S.hs + 1}</span>${esc(it.t)}</h3><div class="short">${it.s}</div>
        <ul>${(it.d || []).map(d => `<li>${d}</li>`).join('')}</ul>
        ${mats.length ? `<div class="mb-2">${mats.map(m => `<span class="badge text-bg-warning me-1">${m.id} ${m.n}</span>`).join('')}</div>` : ''}
        ${it.tip ? `<div class="tip">💡 ${it.tip}</div>` : ''}${it.warn ? `<div class="tip warn">⚠ ${it.warn}</div>` : ''}`;
      card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }
}
function showCaption(it) {
  const c = $('#caption'); if (!it) { c.classList.add('hidden'); return; }
  c.innerHTML = `<h3>${esc(it.t)}</h3><p>${it.s}</p>`; c.classList.remove('hidden');
}

/* ───────── chrome (stepper, dock, hud) ───────── */
function buildStepper() {
  $('#stepper').innerHTML = STAGES.map((s, i) => `<button class="step-pill" type="button" data-i="${i}"><b>${i}</b>${esc(s.short)}</button>`).join('');
  $('#stepper').addEventListener('click', e => { const b = e.target.closest('.step-pill'); if (b) { if (S.auto) setAuto(false); goStage(+b.dataset.i); } });
}
function updateChrome() {
  $$('.step-pill').forEach((b, i) => { b.classList.toggle('active', i === S.stage); b.classList.toggle('done', i !== S.stage && S.visited.has(i)); });
  $('.step-pill.active')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  const st = STAGES[S.stage], a = seq(), p = pos();
  $('#hud-stage').innerHTML = `<span class="chip-stage"><b>${S.stage}</b>${esc(st.title)}</span>`;
  $('#dock-title').textContent = S.hs >= 0 ? `${st.short} · ${hsList[S.hs].t}` : `${st.short} · introdução`;
  $('#dock-count').textContent = `${p + 1} / ${a.length}`;
  $('#track-total').style.width = ((p + 1) / a.length * 100) + '%';
  const lg = $('#legend');
  lg.innerHTML = st.id === 'matriz' ? `<span><i style="background:#7a9c85"></i>N1 · risco &lt; 8</span><span><i style="background:#bb9a68"></i>N2 · 8–14</span><span><i style="background:#a94d4e"></i>N3 · ≥ 15</span>` : '';
}
function bindDock() {
  $('#btn-next').onclick = () => { if (S.auto) setAuto(false); next(); };
  $('#btn-prev').onclick = () => { if (S.auto) setAuto(false); prev(); };
  $('#btn-play').onclick = () => setAuto(!S.auto);
  $('#speed').onchange = e => { S.speed = +e.target.value; if (S.auto) scheduleNext(); };
  $('#narrate').onchange = e => { S.narr = e.target.checked; if (!S.narr) stopSpeech(); if (S.hs >= 0) focusHS(S.hs); };
  $('#btn-help').onclick = () => bootstrap.Modal.getOrCreateInstance('#helpModal').show();
  document.querySelector('[data-act=home]').onclick = e => { e.preventDefault(); goStage(0); };
  addEventListener('keydown', e => {
    if (e.target.matches('input,select,textarea')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); if (S.auto) setAuto(false); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); if (S.auto) setAuto(false); prev(); }
    else if (e.key === ' ') { e.preventDefault(); setAuto(!S.auto); }
    else if (e.key.toLowerCase() === 'r') resetCam();
    else if (e.key.toLowerCase() === 'x') $('#btn-xray').click();
    else if (e.key.toLowerCase() === 'g') $('#btn-rotate').click();
    else if (e.key.toLowerCase() === 'f') $('#btn-full').click();
  });
}
function resetCam() { const v = VIEWS[STAGES[S.stage].view]; world.flyTo(v.pos, v.tgt, .9); if (S.hs >= 0) setTimeout(() => focusHS(S.hs), 950); }
function bindHud() {
  $('#btn-reset').onclick = resetCam;
  $('#btn-rotate').onclick = e => { const on = !world.controls.autoRotate; world.controls.autoRotate = on; e.currentTarget.setAttribute('aria-pressed', on); };
  $('#btn-xray').onclick = e => { const on = !world.isolate; world.setIsolate(on); e.currentTarget.setAttribute('aria-pressed', on); };
  $('#btn-full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); };
}

/* ───────── painel ───────── */
function renderPanel() {
  const st = STAGES[S.stage], panel = $('#panel');
  const hasChips = st.id !== 'embalar';
  panel.innerHTML = `
    <div class="kicker">${esc(st.kicker)}</div>
    <h1 class="serif">${esc(st.title)}</h1>
    <div class="src-row">${st.src.map(k => `<span class="src">${esc(SRC[k])}</span>`).join('')}</div>
    <p class="lead-p">${st.intro}</p>
    ${hasChips && hsList.length ? `<div class="card-x"><h4>Pontos na maquete</h4><div class="hs-list">${hsList.map((h, i) => `<button class="hs-chip" type="button" data-i="${i}"><b>${i + 1}</b>${esc(h.t.replace(/^\d+ · /, ''))}</button>`).join('')}</div></div>` : ''}
    <div class="card-x hs-card d-none" id="hs-card" aria-live="polite"></div>
    <div id="widget"></div>
    <div class="nav-btns"><button class="btn btn-outline-gold btn-sm" data-nav="prev">‹ Anterior</button><button class="btn btn-gold btn-sm ms-auto" data-nav="next">${S.stage === STAGES.length - 1 ? 'Concluir' : 'Próximo'} ›</button></div>`;
  panel.scrollTop = 0;
  panel.onclick = e => {
    const c = e.target.closest('.hs-chip'); if (c) { if (S.auto) setAuto(false); focusHS(+c.dataset.i); return; }
    const n = e.target.closest('[data-nav]'); if (n) { if (S.auto) setAuto(false); n.dataset.nav === 'next' ? (S.stage === STAGES.length - 1 && S.hs === hsList.length - 1 ? goStage(0) : next()) : prev(); }
  };
  refreshWidget();
}
function refreshWidget() {
  const st = STAGES[S.stage], el = $('#widget'); if (!el) return;
  const fn = W[st.widget], n = el.cloneNode(false); n.innerHTML = fn ? fn() : ''; el.replaceWith(n); fn && W[st.widget + 'Bind']?.(n);
  updateHsUI();
}
const seg = (opts, cur, act) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" class="${v === cur ? 'on' : ''}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
const bindAct = (root, map) => root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && map[b.dataset.act]) map[b.dataset.act](b.dataset.v, b, e); });

function changeType(t) {
  S.type = t; world.buildPiece(t);
  const st = STAGES[S.stage]; world.setHeat(!!st.heat); world.setStrap(!!st.strap); world.setPackStep(st.pack ?? 0, false);
  if (st.heat) world.updateHeat(null);
  hsList = stageHS(S.stage); S.hs = -1; S.zone = 0; renderPanel(); buildPins(); showCaption(null); updateChrome();
  world.setFocus(st.focus);
}

/* ───────── widgets ───────── */
const W = {
  overview() {
    return `<div class="card-x"><h4>Mapa da apresentação</h4>
      <div class="d-grid gap-2">${STAGES.slice(1).map((s, i) => `<button type="button" class="hs-chip" data-act="go" data-v="${i + 1}" style="border-radius:10px;padding:7px 10px"><b>${i + 1}</b>${esc(s.title)}</button>`).join('')}</div></div>
      <div class="card-x"><h4>Três documentos, uma só sequência</h4>
        <dl class="kv"><dt>TUT-QLD-003</dt><dd>Treinamento de Expedição e Qualidade: especificações (M1–M8, matriz de risco, medições).</dd>
        <dt>Explicação prática</dt><dd>Versão simples, em linguagem de chão de fábrica.</dd>
        <dt>Guia operacional</dt><dd>Passo a passo, checklist de liberação e protocolo de não conformidade.</dd></dl></div>`;
  },
  overviewBind(root) { bindAct(root, { go: v => { if (S.auto) setAuto(false); goStage(+v); } }); },

  risks() {
    return `<div class="card-x"><h4>Quando algo é danificado</h4>
      <div class="flow"><span>Dano no móvel</span><em>→</em><span>Conserto ou troca</span><em>→</em><span>Atraso</span><em>→</em><span>Custo extra</span><em>→</em><span>Cliente insatisfeito</span></div></div>
      <div class="card-x"><h4>Regra simples</h4><ul class="mb-0 ps-3" style="color:var(--paper-2)"><li>Não arraste as peças.</li><li>Não apoie diretamente em piso úmido.</li><li>Não coloque peso sobre superfícies frágeis.</li></ul></div>`;
  },

  types() {
    const A = S.type === 'A';
    return `<div class="card-x"><h4>Compare os dois tipos</h4>${seg([['A', 'Tipo A · Módulo'], ['B', 'Tipo B · Painel']], S.type, 'type')}
      <table class="tbl mt-3"><thead><tr><th></th><th>Tipo A</th><th>Tipo B</th></tr></thead><tbody>
      <tr class="${A ? 'hl' : ''}"><td>Dimensões</td><td>800 × 720 × 550 mm</td><td>2100 × 600 × 18 mm</td></tr>
      <tr><td>Peso</td><td>32 kg</td><td>16 kg</td></tr>
      <tr><td>Pontos frágeis</td><td>8 vértices, arestas, portas, ferragens, fundo de 3 mm</td><td>Fita de borda, topos finos, flexão pelo peso</td></tr>
      <tr><td>Críticas (N3)</td><td>Frente e 8 vértices</td><td>Face decorada, bordas longas, topos e vértices</td></tr>
      <tr><td>Proteção</td><td>Cantos M2 · Arestas M1 · Faces M3/M4</td><td>Bordas M1 · Faces M3/M4 · Cantos M2</td></tr>
      </tbody></table>
      <div class="tip mt-3" style="font-size:12.5px;color:var(--sage)">As dimensões são das peças simuladas do treinamento; a maquete 3D é ilustrativa.</div></div>`;
  },
  typesBind(root) { bindAct(root, { type: v => { S.type = v; refreshWidget(); focusHS(v === 'A' ? 0 : 2); } }); },

  materials() {
    return `<div class="card-x"><h4>Kit de proteção · toque para ver</h4><div class="mat-grid">${MATERIALS.map((m, i) => `<button type="button" class="mat ${S.hs === i ? 'active' : ''}" data-act="mat" data-v="${i}"><b>${m.id} · ${m.n}</b><small>${m.f}</small></button>`).join('')}</div></div>
      <div class="card-x"><h4>Kit por tipo de peça</h4><table class="tbl"><tbody>
      <tr><td>Tipo A</td><td>8 × M2 · M1 nas arestas · M3/M4 nas faces · M5 · M6 · M8</td></tr>
      <tr><td>Tipo B</td><td>4 × M2 + 2 × M7 · M1 nas bordas longas · M3/M4 · M5 · M6 · M8</td></tr></tbody></table></div>`;
  },
  materialsBind(root) { bindAct(root, { mat: v => { if (S.auto) setAuto(false); focusHS(+v); } }); },

  matrix() {
    const zones = ZONES[S.type], z = zones[S.zone] || zones[0], [g, p] = world.zv[S.type][z.id], r = g * p, n = lvl(r);
    return `<div class="card-x"><h4>Simulador · Risco = G × P</h4>${seg([['A', 'Tipo A · Módulo'], ['B', 'Tipo B · Painel']], S.type, 'type')}
      <div class="mt-3 d-grid gap-1">${zones.map((q, i) => { const [a, b] = world.zv[S.type][q.id], l = lvl(a * b); return `<button type="button" class="hs-chip ${i === S.zone ? 'active' : ''}" data-act="zone" data-v="${i}" style="border-radius:10px;justify-content:space-between"><span><b style="display:inline-grid;margin-right:7px">${i + 1}</b>${esc(q.n)}</span><span class="badge-n n${l}">N${l} · ${a * b}</span></button>`; }).join('')}</div>
      <div class="mt-3"><label class="form-label small mb-0">Gravidade (G): <b id="gv">${g}</b></label><input type="range" class="form-range" min="1" max="5" value="${g}" id="rg">
      <label class="form-label small mb-0">Probabilidade (P): <b id="pv">${p}</b></label><input type="range" class="form-range" min="1" max="5" value="${p}" id="rp"></div>
      <div class="result ${n === 3 ? 'bad' : n === 2 ? 'neutral' : 'ok'}" id="rres">${esc(z.n)}: ${g} × ${p} = ${r} → N${n}<small>${LVL_PROT[n]}</small></div>
      <p class="small mt-3 mb-0" style="color:var(--sage)">Limiares do treinamento: N1 &lt; 8 · N2 8–14 · N3 ≥ 15. Os valores de G e P iniciais são ilustrativos.</p></div>`;
  },
  matrixBind(root) {
    const upd = () => {
      const z = ZONES[S.type][S.zone], g = +$('#rg', root).value, p = +$('#rp', root).value; world.zv[S.type][z.id] = [g, p];
      world.updateHeat(z.id); const r = g * p, n = lvl(r);
      $('#gv', root).textContent = g; $('#pv', root).textContent = p;
      const res = $('#rres', root); res.className = 'result ' + (n === 3 ? 'bad' : n === 2 ? 'neutral' : 'ok'); res.innerHTML = `${esc(z.n)}: ${g} × ${p} = ${r} → N${n}<small>${LVL_PROT[n]}</small>`;
      $$('[data-act=zone]', root)[S.zone].querySelector('.badge-n').outerHTML = `<span class="badge-n n${n}">N${n} · ${r}</span>`;
      hsList = stageHS(S.stage); const it = hsList[S.zone]; if (it && S.hs === S.zone) { updateHsUI(); showCaption(it); }
    };
    $('#rg', root).oninput = upd; $('#rp', root).oninput = upd;
    bindAct(root, { type: v => { if (v !== S.type) changeType(v); }, zone: v => { if (S.auto) setAuto(false); focusHS(+v); } });
  },

  pack() {
    const cur = world.packStep, step = PACK_STEPS[cur - 1];
    return `<div class="card-x"><h4>Peça a embalar</h4>${seg([['A', 'Tipo A · Módulo'], ['B', 'Tipo B · Painel']], S.type, 'type')}
      <h4 class="mt-3">Sequência (clique ou use ‹ ›)</h4>
      <div class="sub-steps">${PACK_STEPS.map((p, i) => `<button type="button" data-act="step" data-v="${i}" class="${S.hs === i ? 'on' : S.seen.has('5:' + i) ? 'done' : ''}"><b>${i + 1}</b>${esc(p.k)}</button>`).join('')}</div>
      <div class="d-flex gap-2 mt-3"><button class="btn btn-sm btn-outline-gold" data-act="restart">↺ Recomeçar</button><button class="btn btn-sm btn-outline-gold" data-act="all">Mostrar embalagem completa</button></div>
      <p class="small mt-3 mb-0" style="color:var(--sage)">${step ? `Fonte: ${step.src} · materiais: ${step.mat.join(', ') || '—'}` : 'Escolha um passo para construir a proteção sobre a peça.'}</p></div>
      <div class="card-x"><h4>Cuidados que valem em todos os passos</h4><ul class="mb-0 ps-3" style="color:var(--paper-2)"><li>A fita adesiva <b>nunca</b> encosta direto no acabamento.</li><li>Não arraste uma peça sobre a outra: use bancada forrada.</li><li>Faça a sequência para <b>cada volume</b> do pedido.</li></ul></div>`;
  },
  packBind(root) {
    bindAct(root, {
      type: v => { if (v !== S.type) changeType(v); },
      step: v => { if (S.auto) setAuto(false); focusHS(+v); },
      restart: () => { if (S.auto) setAuto(false); S.hs = -1; world.setPackStep(0, false); world.setFocus(STAGES[S.stage].focus); const vw = VIEWS.station; world.flyTo(vw.pos, vw.tgt); showCaption(null); refreshWidget(); updateChrome(); },
      all: () => { if (S.auto) setAuto(false); focusHS(7); },
    });
  },

  load() {
    const order = [['1', 'Módulos A'], ['2', 'Painéis B'], ['3', 'Ferragens'], ['4', 'Cintas'], ['5', 'Teste de empurrar']];
    return `<div class="card-x"><h4>Simulador · monte a carga na ordem certa</h4>
      <p class="small" style="color:var(--paper-2)">Regra: carga na <b>ordem inversa da entrega</b>. Toque no que entra agora no baú.</p>
      <div class="d-flex flex-wrap gap-2">${[['3', 'Ferragens'], ['1', 'Módulos A'], ['5', 'Teste de empurrar'], ['2', 'Painéis B'], ['4', 'Cintas']].map(([k, l]) => `<button type="button" class="hs-chip ${S.loadNext > +k ? 'seen' : ''}" data-act="ld" data-v="${k}" style="padding:6px 12px">${l}</button>`).join('')}</div>
      <div class="result neutral" id="ld-msg">${S.loadNext > 5 ? 'Carga completa e travada ✔' : `Próximo: <b>${order[S.loadNext - 1][1]}</b>?<small>Dica: quem sai por último entra primeiro.</small>`}</div>
      <button class="btn btn-sm btn-outline-gold mt-2" data-act="ldreset">↺ Esvaziar baú</button></div>
      <div class="card-x"><h4>Antes de fechar o baú</h4>
        <label class="chk"><input type="checkbox"> Piso seco</label><label class="chk"><input type="checkbox"> Todos os volumes sobre calços</label><label class="chk"><input type="checkbox"> Vãos preenchidos</label><label class="chk"><input type="checkbox"> Nada se move ao empurrar</label></div>
      <div class="card-x"><h4>Nunca fazer</h4><ul class="mb-0 ps-3" style="color:var(--paper-2)"><li>Cinta sobre a porta ou acabamento.</li><li>Peça solta no baú.</li><li>Móvel direto no piso.</li></ul></div>`;
  },
  loadBind(root) {
    bindAct(root, {
      ld: v => {
        const k = +v, msg = $('#ld-msg', root);
        if (k === S.loadNext) { world.setLoadStep(k, true); S.loadNext++; const it = hsList.findIndex(h => h.load === k); if (it >= 0) { S.hs = it; updateHsUI(); showCaption(hsList[it]); const p = hsWorld(hsList[it]); } refreshWidget(); }
        else { msg.className = 'result bad'; msg.innerHTML = `Ainda não! <small>${k < S.loadNext ? 'Esse item já está no baú.' : 'Lembre-se: módulos A entram primeiro, depois painéis B, ferragens, cintas e, por fim, o teste.'}</small>`; }
      },
      ldreset: () => { S.loadNext = 1; world.setLoadStep(0, false); refreshWidget(); },
    });
  },

  inspect() {
    const ncs = MEASURES.filter(m => S.nc[m.id]).length, done = CHK10.filter((_, i) => S.chk.has(i)).length;
    const res = S.dano || ncs > 1 ? ['bad', 'RNC: registre a não conformidade', 'Dano ou reincidência: abra RNC com causa (6M) e ação corretiva; refaça e reinspecione o volume.']
      : ncs ? ['neutral', 'Refazer e reinspecionar', `${ncs} não conformidade: refaça a proteção e confira o volume novamente.`]
        : ['ok', '0 NC · aprovado para a doca', 'Todas as medições dentro do limite: volume liberado.'];
    return `<div class="card-x"><h4>Inspeção do volume · 100% sem amostragem</h4>
      ${MEASURES.map(m => `<label class="chk ${S.nc[m.id] ? 'nc' : ''}"><input type="checkbox" data-act="nc" data-v="${m.id}" ${S.nc[m.id] ? 'checked' : ''}><span><b>${m.t}</b> · ${m.v}<br><small style="color:var(--sage)">Marque se estiver <b>não conforme</b>. ${m.d}</small></span></label>`).join('')}
      <label class="chk"><input type="checkbox" data-act="dano" ${S.dano ? 'checked' : ''}><span><b>Houve dano ou é reincidência?</b></span></label>
      <div class="result ${res[0]}" id="insp-res">${res[1]}<small>${res[2]}</small></div>
      <div class="d-flex align-items-center gap-3 mt-3"><button class="btn btn-sm btn-gold" data-act="susp">⏱ Teste de suspensão (5 s)</button><span class="timer-ring" id="susp-count">—</span></div></div>
      <div class="card-x"><h4>Checklist de liberação (CHK) · <span id="chk-n">${done}</span>/10</h4>
      <div class="progress mb-2" style="height:6px;background:var(--ink)"><div class="progress-bar" id="chk-bar" style="width:${done * 10}%;background:var(--prevention)"></div></div>
      ${CHK10.map((c, i) => `<label class="chk"><input type="checkbox" data-act="chk" data-v="${i}" ${S.chk.has(i) ? 'checked' : ''}> ${c}</label>`).join('')}
      <div class="row g-2 mt-2"><div class="col-12"><input class="form-control form-control-sm" placeholder="Responsável pela conferência"></div><div class="col-6"><input class="form-control form-control-sm" type="datetime-local"></div><div class="col-6"><input class="form-control form-control-sm" placeholder="Assinatura"></div></div>
      <button class="btn btn-gold w-100 mt-3" data-act="release">Liberar pedido para o transporte</button>
      <div class="result d-none" id="rel-res"></div></div>`;
  },
  inspectBind(root) {
    const upd = () => { const st = STAGES[S.stage]; const w = $('#widget'); const y = $('#panel').scrollTop; refreshWidget(); $('#panel').scrollTop = y; };
    root.addEventListener('change', e => {
      const t = e.target, a = t.dataset.act; if (!a) return;
      if (a === 'nc') { S.nc[t.dataset.v] = t.checked; upd(); }
      if (a === 'dano') { S.dano = t.checked; upd(); }
      if (a === 'chk') { const i = +t.dataset.v; t.checked ? S.chk.add(i) : S.chk.delete(i); const n = S.chk.size; $('#chk-n', root).textContent = n; $('#chk-bar', root).style.width = n * 10 + '%'; }
    });
    bindAct(root, { susp: () => runSuspension(), release: () => {
      const ncs = MEASURES.filter(m => S.nc[m.id]).length, r = $('#rel-res', root); r.classList.remove('d-none');
      if (ncs || S.dano) { r.className = 'result bad'; r.innerHTML = 'Não libere ainda.<small>Há não conformidade registrada: pare, registre, avise e corrija.</small>'; }
      else if (S.chk.size < 10) { r.className = 'result neutral'; r.innerHTML = `Faltam ${10 - S.chk.size} itens do checklist.<small>A conferência só termina quando todos os itens estão corretos.</small>`; }
      else { r.className = 'result ok'; r.innerHTML = 'Pedido liberado para o transporte ✔<small>Lembre-se das fotos antes da saída e da assinatura do responsável.</small>'; }
    } });
  },

  close() {
    return `<div class="card-x"><h4>Documentos de apoio</h4>
      <div class="doc-item"><b>POP-QLD-001</b><span>Procedimento operacional: inspeção e cuidados com portas.</span></div>
      <div class="doc-item"><b>FIQ-QLD-001</b><span>Ficha de inspeção da qualidade: <b>por volume</b>.</span></div>
      <div class="doc-item"><b>CHK-QLD-001</b><span>Checklist de liberação: <b>por carga</b>.</span></div>
      <div class="doc-item"><b>RNC</b><span>Registro de não conformidade: falha, dano ou reincidência, com causa (6M) e ação.</span></div>
      <div class="doc-item"><b>TUT-QLD-003</b><span>Treinamento de Expedição e Qualidade: esta apresentação.</span></div></div>
      <div class="card-x"><h4>Decisão em 10 segundos</h4><div class="flow"><span>0 NC</span><em>→</em><span>Aprovado para doca</span></div><div class="flow mt-2"><span>1+ NC</span><em>→</em><span>Refazer e reinspecionar</span></div><div class="flow mt-2"><span>Dano / reincidência</span><em>→</em><span>RNC + causa (6M) + ação</span></div></div>
      <div class="card-x"><h4>Teste rápido</h4>${QUIZ.map((q, i) => `<div class="quiz-q"><p>${i + 1}. ${q.q}</p>${q.o.map((o, k) => `<button type="button" class="quiz-opt ${S.quiz[i] === undefined ? '' : k === q.a ? 'right' : S.quiz[i] === k ? 'wrong' : ''}" data-act="q" data-q="${i}" data-v="${k}">${o}</button>`).join('')}<div class="quiz-fb">${S.quiz[i] === undefined ? '' : esc(q.f)}</div></div>`).join('')}
      <div class="result ${Object.keys(S.quiz).length === QUIZ.length ? 'ok' : 'neutral'}">Acertos: ${Object.entries(S.quiz).filter(([i, k]) => QUIZ[i].a === k).length} / ${QUIZ.length}</div></div>
      <div class="card-x" style="border-color:var(--gold)"><h4>Mensagem final</h4><p class="serif mb-0" style="font-size:20px;color:var(--gold-light)">Proteger corretamente, travar e conferir antes de sair.</p></div>`;
  },
  closeBind(root) { root.addEventListener('click', e => { const b = e.target.closest('[data-act=q]'); if (!b || S.quiz[b.dataset.q] !== undefined) return; S.quiz[b.dataset.q] = +b.dataset.v; const y = $('#panel').scrollTop; refreshWidget(); $('#panel').scrollTop = y; }); },
};

function runSuspension() {
  if (S.susp) return; S.susp = true; const el = () => $('#susp-count'); let n = 5;
  world.suspend(true);
  const tick = () => { if (el()) el().textContent = n + ' s'; if (n-- > 0) setTimeout(tick, 1000); else { if (el()) el().textContent = 'OK ✔'; world.suspend(false, () => { S.susp = false; }); } };
  tick();
}

init();
