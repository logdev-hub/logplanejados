// Fluxo de telas: abertura, calibração, briefing, fases, relatório, ranking e pausa.
import { World } from './scene.js';
import { plan, DEST, money } from './model.js';
import { Input, ACTIONS, LABEL } from './input.js';
import { Audio } from './audio.js';
import { G, $, el, MAX, CAT, Abort, fmtTime } from './game.js';
import { phase1 } from './phase1.js';
import { phase2 } from './phase2.js';
import { phase3 } from './phase3.js';

const TARGET = [180, 120, 180];
const RANK = 'rotareversa.rank.v1';
const input = G.input = new Input();
const audio = G.audio = new Audio();
const world = G.world = new World($('#gl'), $('#stage'));
world.controls.enabled = false; world.controls.enableDamping = false; world.controls.minDistance = .3; world.controls.maxDistance = 120;

input.onGesture = () => { audio.unlock(); $('#sound-hint').classList.add('hide'); };
input.onPadChange = (on, id) => { padStatus(); G.toast(on ? `Controle conectado: ${id.split('(')[0].trim() || 'USB'}` : 'Controle desconectado. O teclado continua ativo.', on ? 'good' : 'bad'); };
const padStatus = () => { const p = input.rawPad(); $('#pad').textContent = p ? '🎮 controle' : '⌨ teclado'; };

/* ───────── laço principal ───────── */
let last = performance.now(), attract = false, resetHold = 0, calibrating = false;
const pauseUI = { i: 0 };
world.onFrame = () => {
  const now = performance.now(), dt = Math.min((now - last) / 1000, .1); last = now;
  input.update();
  if (attract) { const a = now / 14000; world.camera.position.set(Math.cos(a) * 2.2 + 4.2, 3.4, Math.sin(a) * 2.2 + 4.6); world.controls.target.set(0, .8, .2); }
  if (!calibrating) {
    if (G.phase) {
      if (input.held('start') && input.held('select')) { resetHold += dt; if (resetHold > 1.5) { resetHold = 0; return restart(); } } else resetHold = 0;
      if (!G.paused && input.pressed('start')) setPause(true);
      else if (G.paused) pauseTick();
    }
    if (input.pressed('mute')) audio.setMusic(!audio.musicOn);
  }
  if (!G.paused) {
    if (G.phase && G.run && !calibrating) { G.run.time[G.phase - 1] += dt; G.run.clock += dt; const t = G.run.time[G.phase - 1], tg = TARGET[G.phase - 1], c = $('#clock'); c.textContent = `${fmtTime(t)} / ${fmtTime(tg)}`; c.classList.toggle('over', t > tg); }
    G.tick(dt);
  }
  input.consume();
};

/* ───────── pausa ───────── */
const PAUSE = () => [['Continuar', 'go'], [`Música: ${audio.musicOn ? 'ligada' : 'desligada'}`, 'music'], [`Efeitos: ${audio.sfxOn ? 'ligados' : 'desligados'}`, 'sfx'], [`Narração: ${audio.voiceOn ? 'ligada' : 'desligada'}`, 'voice'], ['Reiniciar partida', 'again'], ['Voltar à abertura', 'home']];
function setPause(v) {
  G.paused = v; const p = $('#pause'); p.classList.toggle('show', v); audio.engine(null); world.renderer.domElement.style.filter = v ? 'saturate(.5) brightness(.6)' : '';
  if (v) { pauseUI.i = 0; paintPause(); audio.say(null); } input.consume(); input.lastActivity = performance.now();
}
function paintPause() {
  const box = $('#pause-opts'); box.innerHTML = '';
  PAUSE().forEach(([label, v], i) => { const b = el('button', 'opt' + (i === pauseUI.i ? ' sel' : ''), `<b>${label}</b>`); b.type = 'button'; b.onclick = () => pauseDo(v); box.append(b); });
}
function pauseTick() {
  const n = PAUSE().length;
  if (input.pressed('up')) { pauseUI.i = (pauseUI.i + n - 1) % n; audio.sfx('move'); paintPause(); }
  if (input.pressed('down')) { pauseUI.i = (pauseUI.i + 1) % n; audio.sfx('move'); paintPause(); }
  if (input.pressed('B')) pauseDo(PAUSE()[pauseUI.i][1]);
  else if (input.pressed('start') || input.pressed('A')) setPause(false);
}
function pauseDo(v) {
  audio.sfx('ok');
  if (v === 'go') return setPause(false);
  if (v === 'music') audio.setMusic(!audio.musicOn);
  if (v === 'sfx') audio.sfxOn = !audio.sfxOn;
  if (v === 'voice') { audio.voiceOn = !audio.voiceOn; audio.say(null); }
  if (v === 'again') return restart(true);
  if (v === 'home') return restart();
  paintPause();
}
let pending = null;
function restart(again) { pending = again && G.run ? { short: G.run.short } : null; if (G.paused) setPause(false); G.closeOverlay(); audio.engine(null); audio.say(null); G.abort(); }

/* ───────── calibração do controle ───────── */
async function calibrate() {
  const first = Input.prototype.snapshot.call(input);
  if (!first) { await G.info('Controle USB', 'Nenhum controle detectado', '<p>Conecte o controle de Super Nintendo e <b>aperte qualquer botão dele</b>; o navegador só o reconhece depois disso. O teclado já funciona sem calibrar.</p>', 'Voltar', ''); return; }
  calibrating = true; G.closeOverlay(); const ov = $('#overlay'); ov.classList.add('show');
  const map = {}; let i = 0, base = null, release = true;
  const paint = () => { ov.innerHTML = `<div class="card-g"><div class="kicker">Calibração ${i + 1} de ${ACTIONS.length}</div><h2 class="serif">Aperte <span class="text-gold">${LABEL[ACTIONS[i]]}</span> no controle</h2><div class="cal">${ACTIONS.map((a, k) => `<span class="${k < i ? 'done' : k === i ? 'now' : ''}">${LABEL[a]}</span>`).join('')}</div><div class="card-hint">Tecla Esc cancela e mantém a configuração anterior.</div></div>`; };
  paint();
  try {
    await G.until(() => {
      if (input.keys.has('Escape')) return false;
      const cur = input.snapshot(); if (!cur) return false;
      if (!base) { base = cur; return; }
      if (release) { if (cur.b.every(v => !v) && Input.neutral(base, cur)) release = false; return; }
      const hit = Input.diff(base, cur); if (!hit || Object.values(map).some(m => JSON.stringify(m) === JSON.stringify(hit))) return;
      map[ACTIONS[i]] = hit; audio.sfx('ok'); i++; release = true;
      if (i === ACTIONS.length) { input.saveMap(cur.id, map); G.toast('Controle calibrado e salvo neste computador.', 'good'); return true; }
      paint();
    });
  } finally { calibrating = false; G.closeOverlay(); input.padNow = new Set(ACTIONS); input.keys.clear(); }
}

/* ───────── ranking ───────── */
const today = () => new Date().toLocaleDateString('sv-SE');
const ranking = () => { try { return JSON.parse(localStorage.getItem(RANK)).filter(r => r.d === today()); } catch { return []; } };
const rankHtml = (hl) => { const r = ranking(); return r.length ? `<ol class="rank">${r.slice(0, 6).map(x => `<li class="${x.id === hl ? 'me' : ''}"><b>${x.n}</b><span>${x.short ? 'curto · ' : ''}${x.s} pts</span></li>`).join('')}</ol>` : '<p>Ainda não há partidas hoje.</p>'; };
async function initials() {
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; const v = [0, 0, 0]; let p = 0; const ov = $('#overlay'); ov.classList.add('show');
  const paint = () => { ov.innerHTML = `<div class="card-g"><div class="kicker">Ranking do dia</div><h2 class="serif">Seu apelido</h2><div class="initials">${v.map((c, i) => `<span class="${i === p ? 'on' : ''}">${ABC[c]}</span>`).join('')}</div><div class="card-hint">${G.key('up')} ${G.key('down')} trocar letra · ${G.key('left')} ${G.key('right')} posição · ${G.key('B')} confirmar</div></div>`; };
  paint();
  await G.until(() => {
    const I = input; let c = false;
    if (I.pressed('up')) { v[p] = (v[p] + 1) % ABC.length; c = true; } if (I.pressed('down')) { v[p] = (v[p] + ABC.length - 1) % ABC.length; c = true; }
    if (I.pressed('left')) { p = (p + 2) % 3; c = true; } if (I.pressed('right')) { p = (p + 1) % 3; c = true; }
    if (c) { audio.sfx('move'); paint(); }
    if (I.pressed('B')) { if (p < 2) { p++; audio.sfx('ok'); paint(); } else return true; }
    if (I.pressed('start')) return true;
  });
  G.closeOverlay(); return v.map(c => ABC[c]).join('');
}

/* ───────── relatório ───────── */
async function report() {
  const run = G.run;
  const target = run.short ? TARGET[0] + TARGET[2] : TARGET.reduce((a, b) => a + b);
  const over = Math.max(0, run.clock - target); if (over > 3) G.penalty('pra', Math.min(100, Math.round(over / 3)), `Ciclo ${fmtTime(over)} acima da meta de ${fmtTime(target)}.`, true);
  const P = plan('prat', { veh: run.veh, dest: run.dest, helpers: 1 });
  const damage = run.damaged ? 180 : 0, total = P.base + P.dest + damage, rec = Math.max(0, P.rec);
  const s = G.score(), medal = s >= 850 ? ['🥇', 'Ouro'] : s >= 700 ? ['🥈', 'Prata'] : s >= 500 ? ['🥉', 'Bronze'] : ['📋', 'Participação'];
  audio.play('relatorio'); audio.sfx('medal'); G.setPhase(4); G.phase = 0; G.checklist([]); $('#clock').textContent = fmtTime(run.clock);
  G.objective('Relatório', 'Ciclo reverso encerrado', 'Do pedido ao comprovante final.', false); G.legend([['B', 'Continuar'], ['dpad', 'Escolher']]);
  const top = [...run.errors].sort((a, b) => b.pts - a.pts).slice(0, 3);
  const rows = Object.keys(MAX).map(k => { const v = MAX[k] - run.lost[k]; return `<tr><td>${CAT[k]}</td><td class="bar"><i style="width:${v / MAX[k] * 100}%"></i></td><td>${v} / ${MAX[k]}</td></tr>`; }).join('');
  await G.menu({ wide: true, kicker: `Laudo correto: ${({ fab: 'fabricação', transp: 'transporte', improc: 'improcedente', sem: 'sem defeito' })[run.proc]} · destino escolhido: ${DEST[run.dest].n}`, title: `${medal[0]} ${medal[1]} · ${s} pontos`,
    html: `<div class="rep"><div><table class="tbl">${rows}</table><div class="money"><div><small>Custo do ciclo</small><b>${money(total)}</b></div><div><small>Valor recuperado</small><b>${money(rec)}</b></div><div><small>Tempo</small><b>${fmtTime(run.clock)}</b></div></div><p class="fine">Custos e prazos são premissas didáticas do simulador do projeto${damage ? '; inclui R$ 180 pela avaria na carga' : ''}.</p></div><div><h3>${top.length ? 'O que corrigir' : 'Sem erros registrados'}</h3><ol class="errs">${top.map(e => `<li><b>−${e.pts} ${CAT[e.cat]}</b>${e.msg}</li>`).join('')}</ol></div></div>`,
    options: [{ label: 'Registrar no ranking', value: 1, primary: true }], say: `${medal[1]}. ${s} pontos.` });
  const name = await initials(), id = Date.now();
  const list = [...ranking(), { id, n: name, s, short: run.short, d: today() }].sort((a, b) => b.s - a.s).slice(0, 20); try { localStorage.setItem(RANK, JSON.stringify(list)); } catch { }
  await G.menu({ kicker: 'Ranking do dia', title: 'Melhores ciclos', html: rankHtml(id) + '<p>Retire o manual ESG/ODS impresso na banca.</p>', options: [{ label: 'Voltar à abertura', value: 1, primary: true }] });
}

/* ───────── partida ───────── */
async function briefing(short) {
  await G.info('Briefing do pedido', 'Devolução com defeito · PED-48377', `<p>O cliente comprou <b>2 estantes de 900 × 2100 mm</b> e relata defeito. Pelo app Rota Reversa pediu a coleta: <b>RMA-2026-0457</b>, 4 volumes, 76 kg.</p><p>Sua missão: coletar com segurança${short ? '' : ', transportar íntegro'}, inspecionar e dar o destino certo.</p>`, 'Iniciar a coleta');
}
async function play(short) {
  attract = false; G.newRun(short); $('#clock').textContent = '0:00';
  audio.play('fase1-coleta'); await briefing(short);
  G.setPhase(1); await phase1(); G.phase = 0;
  if (!short) {
    await G.info('Fase 1 concluída', 'Volumes prontos para a viagem', `<p>Pontuação parcial: <b>${G.score()}</b>. Agora: veículo, carga, rota e doca.</p>`, 'Ir para a fase 2');
    audio.play('fase2-rota'); G.setPhase(2); await phase2(); G.phase = 0;
    await G.info('Fase 2 concluída', 'Carga em quarentena', `<p>Pontuação parcial: <b>${G.score()}</b>. Hora do laudo.</p>`, 'Ir para a fase 3');
  } else await G.info('Modo curto', 'A bancada já está pronta', '<p>Os volumes chegaram ao CD e estão em quarentena. Hora do laudo.</p>', 'Ir para a fase 3');
  audio.play('fase3-laudo'); G.setPhase(3); await phase3(); G.phase = 0;
  await report();
}

async function title() {
  attract = true; G.run = null; G.updateScore(); G.setPhase(0); $('#clock').textContent = '0:00'; world.truck.visible = false; world.vols.forEach(v => v.visible = false); world.resetItem(); world.setFocus([]); world.setZoneActive(null);
  audio.play('abertura'); G.belt(null); G.prompt(''); G.checklist([]);
  G.objective('Logística reversa na prática', 'Rota Reversa: o jogo', 'Devolva duas estantes com defeito: da casa do cliente até a destinação correta. Três fases, cerca de oito minutos.', false);
  G.legend([['dpad', 'Escolher'], ['B', 'Confirmar'], ['start', 'Iniciar / pausa']]);
  for (;;) {
    const v = await G.menu({ kicker: 'LOGPLANEJADOS · Rota Reversa', title: 'Aperte START para jogar', html: '<p>Controle de Super Nintendo USB ou teclado.</p>',
      options: [{ label: 'Jogar', sub: '3 fases · cerca de 8 min', value: 'full', primary: true }, { label: 'Modo curto', sub: 'coleta e laudo · para quando houver fila', value: 'short' }, { label: 'Calibrar controle', value: 'cal' }, { label: 'Comandos', value: 'help' }, { label: 'Ranking do dia', value: 'rank' }, { label: `Música: ${audio.musicOn ? 'ligada' : 'desligada'} · Narração: ${audio.voiceOn ? 'ligada' : 'desligada'}`, value: 'snd' }, { label: `Qualidade 3D: ${G.low ? 'leve' : 'alta'}`, value: 'q' }, { label: 'Tela cheia', value: 'fs' }] });
    if (v === 'full' || v === 'short') return play(v === 'short');
    if (v === 'cal') await calibrate();
    if (v === 'help') await G.info('Comandos', 'Controle SNES e teclado', `<table class="tbl keys">${[['dpad', 'Andar, virar, escolher'], ['B', 'Confirmar, aplicar, acelerar'], ['Y', 'Fotografar, frear e ré'], ['A', 'Voltar, pisca-alerta'], ['X', 'Prancheta, rota, emitir laudo'], ['L', 'Ferramenta anterior, retrovisor'], ['R', 'Próxima ferramenta, retrovisor'], ['select', 'Dica, trocar câmera'], ['start', 'Pausa (com SELECT por 1,5 s: reinicia)']].map(([a, t]) => `<tr><td>${a === 'dpad' ? '<kbd class="k">✚</kbd><i class="kt">Setas / WASD</i>' : G.key(a)}</td><td>${t}</td></tr>`).join('')}</table>`, 'Voltar', '');
    if (v === 'rank') await G.info('Ranking do dia', 'Melhores ciclos', rankHtml(), 'Voltar', '');
    if (v === 'snd') { if (audio.musicOn && audio.voiceOn) audio.voiceOn = false; else if (audio.musicOn) audio.setMusic(false); else { audio.setMusic(true); audio.voiceOn = true; } audio.say(null); }
    if (v === 'q') setQuality(!G.low);
    if (v === 'fs') { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch { G.toast('Use a tecla F11 ou clique nesta opção com o mouse.', 'info'); } }
  }
}
function setQuality(low) { G.low = low; world.renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio, 2)); world.sun.castShadow = !low; world.resize(); }

async function loop() {
  for (;;) {
    try {
      if (pending) { const p = pending; pending = null; await play(p.short); } else await title();
    } catch (e) {
      if (!(e instanceof Abort)) { console.error(e); G.toast('Algo falhou. Voltando à abertura.', 'bad'); }
      G.phase = 0; G.closeOverlay(); $('#fade').classList.remove('show'); world.tweens = []; world.truck.visible = false;
    }
  }
}

(async () => {
  try { await Promise.all([world.load('assets/maquete-escritorio.glb'), audio.preload(['abertura', 'fase1-coleta', 'fase2-rota', 'fase3-laudo', 'relatorio']), document.fonts?.ready]); }
  catch (e) { console.error(e); $('#loading').innerHTML = '<p><strong>Não foi possível carregar o jogo.</strong></p><p>Abra pelo arquivo <code>jogar.bat</code>; o navegador bloqueia o 3D quando a página é aberta com duplo clique.</p>'; return; }
  $('#loading').classList.add('hide'); padStatus(); setInterval(padStatus, 2000); loop();
  window.__rr = { G, world, input, audio };
})();
