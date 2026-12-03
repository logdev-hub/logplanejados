"""Auditoria estrutural da geometria V2 utilizada pela visualização V3.
Executar: python tests/test_integridade.py
"""
from pathlib import Path
from collections import Counter
import json, hashlib
base=Path(__file__).resolve().parents[1]
p=base/'data/LOGN35_v2_geometria_threejs.json'
d=json.loads(p.read_text(encoding='utf-8'))
assert d['versao']=='2.0'
assert d['terreno']['largura']==80 and d['terreno']['profundidade']==90
assert len(d['setores'])==14 and len(d['objetos'])==52
assert len(d['corredores'])==3 and len(d['fluxos'])==7
assert len(d['elementos_externos'])==5
collections=['setores','objetos','corredores','fluxos','elementos_externos']
all_ids=[r['id'] for k in collections for r in d[k]]
assert len(all_ids)==len(set(all_ids)), 'Há IDs duplicados'
sector_by_id={s['id']:s for s in d['setores']}
def in_box(a,b):
    return a['x']>=b['x']-1e-9 and a['z']>=b['z']-1e-9 and a['x']+a['largura']<=b['x']+b['largura']+1e-9 and a['z']+a['profundidade']<=b['z']+b['profundidade']+1e-9
for o in d['objetos']:
    assert o['setor'] in sector_by_id, o['id']
    assert o['largura']>0 and o['profundidade']>0 and o['altura']>0, o['id']
    assert in_box(o,sector_by_id[o['setor']]),f'{o["id"]} fora do seu setor'
for s in d['setores']: assert in_box(s,d['edificacao']),s['id']
for f in d['fluxos']:
    assert len(f['vertices_xz'])>=2
    for x,z in f['vertices_xz']:assert 0<=x<=80 and 0<=z<=90,(f['id'],x,z)
a=sum(s['largura']*s['profundidade'] for s in d['setores'])
assert a==d['edificacao']['area_setorial_m2'],(a,d['edificacao']['area_setorial_m2'])
assert abs(a+d['edificacao']['area_corredores_exclusivos_m2']-4200)<.0001
orig=base.parent/'LOGN35_Projeto_Industrial_v2/LOGN35_v2_geometria_threejs.json'
if orig.exists():
    assert hashlib.sha256(orig.read_bytes()).digest()==hashlib.sha256(p.read_bytes()).digest(),'JSON V2 modificado'
print('OK — V2 preservada: 14 setores, 52 objetos, 3 corredores, 7 fluxos.')
print('Área setorial:',a,'m²; corredores exclusivos:',d['edificacao']['area_corredores_exclusivos_m2'],'m²')
print('SHA-256 JSON:',hashlib.sha256(p.read_bytes()).hexdigest())
