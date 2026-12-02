"""Validação estrutural do manual operacional por setor."""
from pathlib import Path

from pypdf import PdfReader

root=Path(__file__).resolve().parents[1]
pdf=root/'docs/Manual_Operacao_por_Setor_LogPlanejados.pdf'
assert pdf.exists() and pdf.stat().st_size>500_000
reader=PdfReader(str(pdf))
assert len(reader.pages)>=25
text='\n'.join(page.extract_text() or '' for page in reader.pages)
for marker in ('Fluxo macro do móvel planejado','Cadência de gestão','Checklist transversal','Matriz de responsabilidades'):
    assert marker in text, marker
for sector in ('ADM-01','REC-01','APO-01','QUA-01','ARM-01','PIC-01','ARM-02','UTI-01','EXP-01','PRA-01','EMB-01','PRO-01','PRO-02','QLD-01'):
    assert sector in text, sector
for marker in ('Operações logísticas presentes','Indicadores e métricas','Checklist de validação do setor','móvel planejado'):
    assert marker in text, marker
print(f'OK — manual operacional por setor: {len(reader.pages)} páginas, {pdf.stat().st_size} bytes.')
