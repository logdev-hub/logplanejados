"""Validação estática do mapa de riscos conceitual."""
from pathlib import Path

root=Path(__file__).resolve().parents[1]
source=(root/'src/risk-map.js').read_text(encoding='utf-8')
docs=(root/'docs/MAPA_RISCOS_CONCEITUAL.md').read_text(encoding='utf-8')
for category in ('fisico','quimico','biologico','ergonomico','acidente','psicossocial'):
    assert category in source, category
for operation in ('entrada','interna','producao','expedicao','devolucao'):
    assert operation in source, operation
for marker in ('risk-sector','risk-operation','risk-category','risk-level','risk-hotspots'):
    assert marker in source, marker
assert 'data-layer="risk" checked' in (root/'index.html').read_text(encoding='utf-8')
assert 'NR-01' in docs and 'NR-09' in docs and 'NR-17' in docs
print('OK — mapa de riscos: categorias, operações e filtros presentes.')
