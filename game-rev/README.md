# Rota Reversa: o jogo

Jogo 3D de logística reversa em 3 fases, para controle USB de Super Nintendo ou teclado.

## Abrir
Duplo clique em `jogar.bat` (usa Python) e acesse http://localhost:8010. Manual: `manual/manual-rota-reversa.pdf`.

## Estrutura
- `js/` — fases (`phase1.js`, `phase2.js`, `phase3.js`), entrada (`input.js`), áudio MIDI (`audio.js`), núcleo (`game.js`, `main.js`)
- `js/scene.js` e `js/model.js` — copiados da aplicação prática de logística reversa (cenário e regras)
- `audio/*.mid` — músicas originais; para gerar de novo: `node tools/gerar-midi.mjs`
- `vendor/three/` — three.js 0.160.0 local (licença MIT), para rodar sem internet
- `assets/` — maquete 3D e logo
- `manual/` — fonte e PDF do manual
