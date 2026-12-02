"""Validação estática da camada de aperfeiçoamento logístico."""
from pathlib import Path

root=Path(__file__).resolve().parents[1]
source=(root/'src/logistics.js').read_text(encoding='utf-8')
html=(root/'index.html').read_text(encoding='utf-8')
for marker in ('STG-REC','STG-EXP','QRT-01','DEV-01','MILK_RUN','ABC','KANBAN','Operação logística'):
    assert marker in source or marker in html, marker
for asset in ('src/logistics.js','src/logistics.css','docs/OPERACAO_LOGISTICA.md'):
    assert (root/asset).exists(), asset
assert 'data-layer="logistics" checked' in html
print('OK — operação logística: staging, ABC, Kanban, milk run, KPIs e documentação presentes.')
