# Aperfeiçoamento operacional logístico

## Camada visual

A camada **Operação logística** pode ser ativada ou ocultada em **Camadas**. Ela representa:

- staging separado para recebimento e expedição;
- quarentena e área de devoluções/retrabalho;
- área de produto acabado;
- slotting ABC para materiais de maior, médio e menor giro;
- rota milk run entre estoque, abastecimento e produção;
- pontos Kanban junto aos setores de abastecimento;
- sequências de trabalho para receber, armazenar, separar, embalar, expedir e tratar devoluções.

## Empresa viva durante a simulação

Enquanto o cenário CSV está em execução, a camada de vida operacional acrescenta seis colaboradores em rotas de pedestres, abastecimento, produção, expedição e logística reversa. Eles caminham com orientação no sentido do percurso e ficam congelados quando a simulação é pausada.

As máquinas COR-01, CNC-01, BOR-01, FUR-01 e LIX-01 recebem indicadores visuais de **STANDBY** ou **OPERANDO**, beacon verde/âmbar, aro de atividade e rotor animado. A produção mantém as máquinas em ciclo contínuo; nos demais cenários, elas alternam ciclos para representar uma fábrica em operação, sem alterar os dados geométricos V2.

## Indicadores exibidos

O painel calcula, a partir dos CSVs dos cinco cenários:

- distância aproximada entre waypoints;
- quantidade de entidades;
- quantidade de registros de movimentação;
- quantidade de zonas logísticas representadas;
- cenário atualmente selecionado.

A distância é uma métrica de triagem baseada nos waypoints do CSV. Para uma medição operacional real, devem ser usados tempos, trajetórias efetivas, viagens vazias, paradas, carga transportada e dados de telemetria.

## Melhorias que a camada permite estudar

- redução de viagens vazias;
- reposicionamento de itens A próximos dos pontos de consumo;
- abastecimento periódico por milk run;
- redução do tempo de permanência em docas;
- separação entre material recebido, liberado, bloqueado e devolvido;
- redução de cruzamentos entre recebimento e expedição;
- comparação dos cenários antes e depois de uma alteração de layout.

O catálogo é uma hipótese operacional para estudo. Não substitui dimensionamento de estoque, WMS, plano de tráfego, análise de capacidade, inventário físico ou validação de segurança.
