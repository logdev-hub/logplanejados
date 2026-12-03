"""Validação estática do roteiro cinematográfico de visita técnica."""
from pathlib import Path

root=Path(__file__).resolve().parents[1]
source=(root/'src/tour.js').read_text(encoding='utf-8')
docs=(root/'docs/ROTEIRO_VISITA_TECNICA.md').read_text(encoding='utf-8')
for flow in ('F01','F02','F03','F04','F05','F06','F07'):
    assert flow in source, flow
for mode in ('lateral','superior','acompanhamento'):
    assert mode in source, mode
for marker in ('tour-start','tour-stop','tour-overlay','tour-modal','buildSegments','extendRoute','camera.lookAt','toggleFullscreen','tour-modal-fragments'):
    assert marker in source, marker
route=(root/'src/route-highlight.js').read_text(encoding='utf-8')
for marker in ('RouteHighlight','setFlow','ORIGEM','DESTINO','Pulso de movimentação','ConeGeometry','sample'):
    assert marker in route, marker
assert 'Roteiro de visita técnica' in docs
print('OK — roteiro técnico: fluxos, perspectivas, etapas e cortes presentes.')
