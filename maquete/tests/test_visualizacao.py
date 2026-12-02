"""Validação dos modos visuais e da visão aérea."""
from pathlib import Path

root=Path(__file__).resolve().parents[1]
main=(root/'src/main.js').read_text(encoding='utf-8')
modes=(root/'src/view-modes.js').read_text(encoding='utf-8')
html=(root/'index.html').read_text(encoding='utf-8')
for marker in ('overview','updateLabelDensity','setFlowOpacity','viewModes','Visão aérea'):
    assert marker in main, marker
for marker in ('operation','flow','safety','risk','tour','clean','setEntityVisibility','setLiveVisibility'):
    assert marker in modes, marker
assert 'view-preset' in html
assert 'data-view="overview"' in html
assert 'Modos de leitura' in (root/'docs/MODOS_VISUAIS.md').read_text(encoding='utf-8')
print('OK — modos visuais, foco no fluxo, visão aérea e densidade adaptativa presentes.')
