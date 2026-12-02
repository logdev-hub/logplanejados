"""Validação estática do CSV de demonstração da simulação operacional."""
from pathlib import Path
import csv

root=Path(__file__).resolve().parents[1]
with (root/'data/movimentacoes_exemplo.csv').open(encoding='utf-8',newline='') as f:
    rows=list(csv.DictReader(f))

required={'timestamp','entity_id','entity_type','status','x','z','heading','route_id','load','note'}
assert required.issubset(rows[0]), 'Cabeçalho CSV incompleto'
assert len(rows)>=10, 'CSV de exemplo deve conter uma sequência útil'
assert len({row['entity_id'] for row in rows})>=3, 'CSV deve exercitar múltiplas entidades'
for row in rows:
    assert 0<=float(row['x'])<=80 and 0<=float(row['z'])<=90, row
    assert row['timestamp']!='' and row['entity_id']!='', row
print(f'OK — CSV de simulação: {len(rows)} registros, {len({row["entity_id"] for row in rows})} entidades.')

scenario_files={
    'entrada.csv','movimentacao-interna.csv','producao.csv','expedicao.csv','troca-devolucao.csv'
}
scenario_dir=root/'data/simulacoes'
assert {path.name for path in scenario_dir.glob('*.csv')}==scenario_files
for path in sorted(scenario_dir.glob('*.csv')):
    with path.open(encoding='utf-8',newline='') as f:
        scenario_rows=list(csv.DictReader(f))
    assert len(scenario_rows)>=8, path.name
    assert len({row['entity_id'] for row in scenario_rows})>=3, path.name
    for row in scenario_rows:
        assert 0<=float(row['x'])<=80 and 0<=float(row['z'])<=90, (path.name,row)
print(f'OK — cenários separados: {len(scenario_files)} arquivos CSV.')

live=(root/'src/live-operations.js').read_text(encoding='utf-8')
for marker in ('LiveOperations','COLAB-01','MÁQUINA · OPERANDO','samplePath','rotor','setScenario'):
    assert marker in live, marker
simulation=(root/'src/simulation.js').read_text(encoding='utf-8')
for marker in ('LiveOperations','this.live.setEnvironment','this.live.update','colaboradores e máquinas ativos'):
    assert marker in simulation, marker
print('OK — atividade viva: colaboradores em rotas e máquinas com ciclos operacionais.')
