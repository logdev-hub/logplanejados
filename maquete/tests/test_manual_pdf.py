"""Validação estrutural do manual PDF gerado."""
from pathlib import Path

from pypdf import PdfReader

root=Path(__file__).resolve().parents[1]
pdf=root/'docs/Manual_LogPlanejados_LOGN35.pdf'
assert pdf.exists() and pdf.stat().st_size>100_000
reader=PdfReader(str(pdf))
assert len(reader.pages)>=8
text='\n'.join(page.extract_text() or '' for page in reader.pages)
for marker in ('LogPlanejados','Identidade visual','F01','F07','Simulação operacional','Mapa de riscos','Roteiro de visita técnica','Matriz de responsabilidades'):
    assert marker in text, marker
print(f'OK — manual PDF: {len(reader.pages)} páginas, {pdf.stat().st_size} bytes.')
