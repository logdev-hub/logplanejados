// Gera as músicas originais do jogo em arquivos .mid (formato 1). Uso: node tools/gerar-midi.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'audio');
const PPQ = 480;
const vlq = n => { const b = [n & 127]; while ((n >>= 7)) b.unshift((n & 127) | 128); return b; };
const str = s => [...Buffer.from(s, 'latin1')];
const u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
const u16 = n => [n >> 8 & 255, n & 255];

function track(events) {
  events.sort((a, b) => a.t - b.t || a.o - b.o);
  let last = 0; const data = [];
  for (const e of events) { data.push(...vlq(e.t - last), ...e.d); last = e.t; }
  data.push(0, 0xff, 0x2f, 0);
  return [...str('MTrk'), ...u32(data.length), ...data];
}
// notas: [batida, duração em batidas, nota, intensidade]
function part(ch, program, notes) {
  const ev = ch === 9 ? [] : [{ t: 0, o: 0, d: [0xc0 | ch, program] }];
  for (const [b, len, n, v] of notes) {
    ev.push({ t: Math.round(b * PPQ), o: 2, d: [0x90 | ch, n, v] });
    ev.push({ t: Math.round((b + len) * PPQ) - 4, o: 1, d: [0x80 | ch, n, 0] });
  }
  return track(ev);
}
function save(name, title, bpm, beats, parts) {
  const us = Math.round(60e6 / bpm);
  const meta = track([
    { t: 0, o: 0, d: [0xff, 0x03, title.length, ...str(title)] },
    { t: 0, o: 0, d: [0xff, 0x51, 3, us >> 16 & 255, us >> 8 & 255, us & 255] },
    { t: 0, o: 0, d: [0xff, 0x58, 4, 4, 2, 24, 8] },
    { t: beats * PPQ, o: 3, d: [0xff, 0x01, 3, ...str('fim')] },
  ]);
  const tracks = [meta, ...parts];
  writeFileSync(join(OUT, name), Buffer.from([...str('MThd'), ...u32(6), ...u16(1), ...u16(tracks.length), ...u16(PPQ), ...tracks.flat()]));
  console.log(name, `${(beats * 60 / bpm).toFixed(1)} s`);
}

const CH = { C: [48, 52, 55], Am: [45, 48, 52], F: [41, 45, 48], G: [43, 47, 50], Dm: [50, 53, 57], Em: [52, 55, 59], Bb: [46, 50, 53], E: [40, 44, 47], Gm: [43, 46, 50] };
const pad = (prog, v) => (ch, vel = v) => ch.flatMap((c, i) => CH[c].map(n => [i * 4, 3.9, n + 12, vel]));
const bass = (prog, pattern, vel = 80) => ch => ch.flatMap((c, i) => pattern.map(([b, len, deg]) => [i * 4 + b, len, CH[c][0] - 12 + [0, 7, 12, CH[c][1] - CH[c][0]][deg], vel]));
const arp = (order, step, vel = 55) => ch => ch.flatMap((c, i) => Array.from({ length: 4 / step }, (_, k) => { const n = order[k % order.length]; return [i * 4 + k * step, step * .9, CH[c][n % 3] + 24 + (n > 2 ? 12 : 0), vel - (k % 2) * 8]; }));
// melodia: uma string por compasso, "nota:batidas" (0 = pausa)
const melody = (bars, vel = 82) => { let t = 0; const out = []; for (const bar of bars) for (const tok of bar.split(' ')) { const [n, l] = tok.split(':').map(Number); if (n) out.push([t, l * .92, n, vel]); t += l; } return out; };
const drums = (bars, { kick = [0, 2], snare = [1, 3], hat = .5, vk = 90, vs = 62, vh = 34 } = {}) => {
  const out = [];
  for (let i = 0; i < bars; i++) { const o = i * 4; kick.forEach(b => out.push([o + b, .2, 36, vk])); snare.forEach(b => out.push([o + b, .2, 38, vs])); for (let b = 0; b < 4; b += hat) out.push([o + b, .1, 42, b % 1 ? vh - 10 : vh]); }
  return out;
};

mkdirSync(OUT, { recursive: true });

// Abertura: tema calmo e confiante
{ const ch = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G'];
  save('abertura.mid', 'Rota Reversa - Abertura', 96, 32, [
    part(0, 89, pad(89, 40)(ch)), part(1, 33, bass(33, [[0, 1.5, 0], [2, 1, 1], [3, 1, 2]])(ch)), part(2, 11, arp([0, 1, 2, 3, 2, 1], .5, 46)(ch)),
    part(3, 80, melody(['76:1.5 74:.5 72:1 67:1', '69:2 72:1 76:1', '77:1.5 76:.5 72:2', '74:3 0:1', '76:1.5 79:.5 76:1 72:1', '71:2 74:1 76:1', '72:1 69:1 65:1 69:1', '67:3 0:1'], 70)),
    part(9, 0, drums(8, { snare: [2], vk: 70, vs: 40, hat: 1 }))]); }

// Fase 1: coleta, ritmo de trabalho
{ const ch = ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E'];
  save('fase1-coleta.mid', 'Rota Reversa - Coleta', 108, 32, [
    part(0, 89, pad(89, 32)(ch)), part(1, 33, bass(33, [[0, .5, 0], [.5, .5, 0], [1.5, .5, 2], [2, .5, 0], [3, .5, 1], [3.5, .5, 2]])(ch)), part(2, 12, arp([0, 2, 1, 2], .5, 44)(ch)),
    part(3, 80, melody(['69:1 72:.5 76:.5 74:1 72:1', '69:1.5 65:.5 69:2', '67:1 72:.5 76:.5 79:1 76:1', '74:3 0:1', '81:1 79:.5 76:.5 74:1 72:1', '69:1 72:1 77:2', '74:1 77:1 81:1 77:1', '76:2 80:1 0:1'], 58)),
    part(9, 0, drums(8, { kick: [0, 1.5, 2], vk: 78, vs: 48 }))]); }

// Fase 2: estrada, mais rápida
{ const ch = ['C', 'Bb', 'F', 'C', 'Am', 'F', 'G', 'G'];
  save('fase2-rota.mid', 'Rota Reversa - Rota', 132, 32, [
    part(0, 89, pad(89, 30)(ch)), part(1, 38, bass(38, [[0, .4, 0], [.5, .4, 0], [1, .4, 2], [1.5, .4, 0], [2, .4, 0], [2.5, .4, 1], [3, .4, 2], [3.5, .4, 1]], 74)(ch)), part(2, 12, arp([0, 1, 2, 3, 4, 3, 2, 1], .5, 40)(ch)),
    part(3, 80, melody(['72:.5 76:.5 79:1 76:.5 72:.5 79:1', '77:1.5 74:.5 70:2', '69:.5 72:.5 77:1 81:1 77:1', '79:3 0:1', '76:.5 81:.5 84:1 81:.5 76:.5 81:1', '77:1.5 81:.5 84:2', '83:1 79:1 74:1 79:1', '83:1 86:1 0:2'], 56)),
    part(9, 0, drums(8, { kick: [0, 1, 2, 3], vk: 80, vs: 55, hat: .5, vh: 38 }))]); }

// Fase 3: laudo, concentração
{ const ch = ['Dm', 'Bb', 'Gm', 'Am', 'Dm', 'Bb', 'Gm', 'E'];
  save('fase3-laudo.mid', 'Rota Reversa - Laudo', 84, 32, [
    part(0, 89, pad(89, 38)(ch)), part(1, 33, bass(33, [[0, 2, 0], [2.5, 1.5, 1]], 66)(ch)), part(2, 11, arp([0, 2, 3, 2], 1, 42)(ch)),
    part(3, 11, melody(['0:2 81:1 77:1', '82:3 0:1', '0:2 79:1 74:1', '76:3 0:1', '0:2 81:1 86:1', '82:2 77:2', '0:1 79:1 82:1 79:1', '80:3 0:1'], 52)),
    part(9, 0, drums(8, { kick: [0], snare: [], hat: 1, vk: 54, vh: 24 }))]); }

// Relatório: fanfarra de fechamento
{ const ch = ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'C'];
  save('relatorio.mid', 'Rota Reversa - Relatorio', 112, 32, [
    part(0, 89, pad(89, 42)(ch)), part(1, 33, bass(33, [[0, 1, 0], [1, 1, 1], [2, 1, 2], [3, 1, 1]])(ch)), part(2, 12, arp([0, 1, 2, 3], .5, 40)(ch)),
    part(3, 80, melody(['72:.5 72:.5 76:1 79:1 84:1', '81:2 77:2', '79:1 83:1 86:1 83:1', '84:3 0:1', '76:1 81:1 84:2', '81:1 77:1 72:2', '74:1 79:1 83:1 86:1', '84:4'], 72)),
    part(9, 0, drums(8, { vk: 74, vs: 52 }))]); }
