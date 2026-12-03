"""Verifica a presença da camada visual de fundamentos de segurança."""
from pathlib import Path

root=Path(__file__).resolve().parents[1]
source=(root/'src/safety.js').read_text(encoding='utf-8')
docs=(root/'docs/SEGURANCA_NR_CONCEITUAL.md').read_text(encoding='utf-8')
for reference in ('NR-01','NR-06','NR-11','NR-12','NR-23','NR-26'):
    assert reference in source and reference in docs, reference
for marker in ('Extintor','Primeiros socorros','Estação de EPI','SAÍDA','PONTO DE ENCONTRO','ROTA DE FUGA','escapePath','keepClear'):
    assert marker in source, marker
assert 'data-layer="safety" checked' in (root/'index.html').read_text(encoding='utf-8')
print('OK — camada de segurança NR: referências, sinalização e objetos didáticos presentes.')
