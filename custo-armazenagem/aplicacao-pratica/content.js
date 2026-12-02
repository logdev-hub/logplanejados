import { ORDER, VOLS, addr, money0, num, hm } from './model.js';
import { ZONES, zv, ROWS, bayX, lvlY, DOCK_X, GATE_X } from './scene.js';

const R = (...a) => a;
export const SRC = { inf: 'Fluxo de informação', fis: 'Fluxo físico', seg: 'Segurança', q: 'Qualidade', fisc: 'Documentos', c: 'Custos e tempo' };
export const VIEWS = {
  varanda: { pos: [4.3, 3.2, 5.2], tgt: [-.1, .8, -.1] },
  geral: { pos: [27, 21, 24], tgt: [19.5, 0, 0] },
  racks: { pos: [22.5, 8.5, 11.5], tgt: [13, 1.7, -3] },
  doca: { pos: [37, 7.5, 18], tgt: [28.5, 1.2, 6] },
  emb: { pos: [29.5, 9, 13.5], tgt: [24.6, .4, -.6] },
  patio: { pos: [39, 13, 25], tgt: [33, 0, 6.5] },
};
export const STATUS = ['Pedido liberado', 'Ordem de separação emitida', 'Em separação', 'Separado', 'Conferido', 'Embalado e unitizado', 'Em pré-expedição', 'Carregado', 'Liberado na portaria'];
export const QUIZ = [
  { q: 'O que o WMS entrega ao separador para iniciar a coleta?', o: ['Apenas o nome do cliente', 'Lista de separação com endereço, código, quantidade e rota sugerida', 'A nota fiscal já assinada'], a: 1, f: 'A ordem de separação leva o separador ao endereço certo, com o código a bipar.' },
  { q: 'Por que usar a empilhadeira nos níveis altos e a transpaleteira no nível 0?', o: ['Por cor do equipamento', 'Pelo alcance de elevação e custo: cada tarefa com o recurso adequado', 'Porque a transpaleteira é mais rápida para subir'], a: 1, f: 'A transpaleteira não eleva até os níveis do porta-paletes; usar o recurso certo poupa custo e risco.' },
  { q: 'Na conferência, um volume tem medida fora da tolerância. O que fazer?', o: ['Carregar e avisar depois', 'Bloquear o volume, registrar a não conformidade e tratar antes de liberar', 'Trocar a etiqueta'], a: 1, f: 'Produto sob medida fora de tolerância não segue: bloqueio, registro e solução.' },
  { q: 'Qual a lógica do carregamento?', o: ['O mais pesado e base primeiro, itens apoiados por cima, travados', 'Itens leves embaixo', 'Ordem alfabética'], a: 0, f: 'Base pesada no piso, itens leves ou frágeis apoiados e tudo travado com cintas.' },
  { q: 'O que impede a liberação do veículo na portaria?', o: ['Checklist com item crítico reprovado, documentos ou lacre pendentes', 'A cor do caminhão', 'O horário de almoço'], a: 0, f: 'Liberação exige veículo conforme, carga conferida, documentos e lacre.' },
  { q: 'O que o indicador “acuracidade de separação” mede?', o: ['Percentual de linhas separadas sem erro', 'Velocidade da empilhadeira', 'Número de paletes no estoque'], a: 0, f: 'Separação correta de primeira evita retrabalho, atraso e devolução.' },
];

const bin = (v, o = [0, 0, 0]) => R(bayX(v.mod) + o[0], lvlY(v.lvl) + .5 + o[1], ROWS[v.row] + .5 + o[2]);
const zone = (k, dx = 0, y = 1.5, dz = 0) => R(ZONES[k].p[0] + dx, y, ZONES[k].p[1] + dz);
const allPre = VOLS.flatMap(v => v.pre);

export const STAGES = [
  /* 0 */ {
    id: 'proj', short: 'Projeto e pedido', kicker: 'Etapa 0 · A varanda sob medida', view: 'varanda', widget: 'start', src: ['inf'], focus: S => allPre,
    title: S => 'A varanda do cliente: o que precisa sair do estoque',
    intro: S => `A maquete é o projeto <b>sob medida</b> do cliente. Os móveis já foram produzidos e estão no <b>estoque de produto acabado</b>. O pedido <b>${ORDER.id}</b> vira <b>${VOLS.length} volumes</b> que precisam ser separados, conferidos, embalados, carregados e liberados.`,
    hs: S => [
      { t: 'Banco-sofá com assentos', s: '2 volumes: estrutura e kit de assentos/almofadas.', w: R(.9, 1.1, -1.2), focus: VOLS[0].pre.concat(VOLS[1].pre), z: .45, d: ['Estrutura 1900 × 850 × 450 mm; assentos embalados à parte.', 'Cada volume tem código, endereço no estoque e etiqueta.'] },
      { t: 'Duas poltronas', s: 'Poltronas A e B, um volume cada.', w: R(-.7, 1.2, 1.2), focus: ['poltrona_'], z: .45, d: ['Endereçadas na Rua B, nível 1.', 'Volumosas e leves: manuseio em dupla.'] },
      { t: 'Mesa de centro e baú', s: 'Mesa no nível 3; baú no nível 0.', w: R(.9, .9, .2), focus: ['mesa_tampo', 'mesa_pe', 'bau_'], z: .45, d: ['O nível define o equipamento: empilhadeira no alto, transpaleteira no chão.'] },
      { t: 'Estante de plantas', s: 'Peça sob medida para o canto da varanda.', w: R(-1.7, 1.3, -.6), focus: ['estante_'], z: .5, d: ['Medidas conferidas contra o projeto na etapa de conferência.'] },
      { t: 'Painéis ripados', s: 'Dois painéis sob medida em um volume.', w: R(-1.55, 1.9, -1.7), focus: ['ripado_'], z: .45, d: ['Volume longo e fino: armazenado no topo da Rua A.'] },
    ],
  },
  /* 1 */ {
    id: 'estoque', short: 'Estoque PA', kicker: 'Etapa 1 · Armazenagem de produto acabado', view: 'racks', widget: 'stock', src: ['fis', 'inf', 'c'], focus: S => ['__none__'],
    title: S => 'O estoque: endereçamento, estrutura e status',
    intro: S => 'O armazém usa <b>porta-paletes</b> com endereços <b>rua-módulo-nível</b>. Os volumes do pedido brilham nas posições. Toque num endereço no mapa para localizar no 3D.',
    hs: S => [
      { t: 'Porta-paletes', s: '3 ruas, 4 módulos e 4 níveis: 48 posições.', w: R(bayX(2), 4.7, ROWS.A), z: .4, d: ['Montantes, longarinas e protetores de coluna.', 'Carga máxima por nível sinalizada na estrutura.'] },
      { t: 'Endereço do volume', s: `Ex.: ${addr(VOLS[0])} = Rua A, módulo 1, nível 0.`, w: bin(VOLS[0]), bin: addr(VOLS[0]), z: .55, d: ['Etiqueta de endereço em cada posição.', 'O WMS sabe o que há em cada endereço.'] },
      { t: 'Níveis altos', s: 'Painéis ripados no nível 3.', w: bin(VOLS[7]), bin: addr(VOLS[7]), z: .5, d: ['Acesso só com empilhadeira e operador habilitado (NR-11).', 'Peças longas apoiadas em toda a base.'] },
      { t: 'Corredores e pedestres', s: 'Faixas amarelas separam máquinas e pessoas.', w: R(13, .6, 3.55), z: .4, d: ['Faixa de pedestres e sentido de circulação.', 'Buzina e velocidade reduzida nos cruzamentos.'] },
      { t: 'Status do estoque', s: 'Disponível, reservado, bloqueado.', w: R(bayX(4) + .5, 3.2, ROWS.C + .5), z: .4, d: S => ['Pedido aprovado <b>reserva</b> o saldo.', `Custo de permanência: ${S.P.P.dias} dias × ${VOLS.length} posições = ${money0(S.P.storage)}.`] },
    ],
  },
  /* 2 */ {
    id: 'ordem', short: 'Ordem de separação', kicker: 'Etapa 2 · Procedimentos de informação', view: 'zone:wms', widget: 'order', src: ['inf'], zone: 'wms', focus: S => ['__none__'],
    title: S => 'Do pedido à ordem de separação no WMS',
    intro: S => 'Antes de qualquer movimento físico vem a <b>informação</b>: pedido liberado, saldo reservado, rota otimizada, etiquetas impressas e tarefa atribuída. Execute o fluxo passo a passo.',
    hs: S => [
      { t: 'Pedido liberado', s: `${ORDER.id} · ${ORDER.op} aprovado para expedição.`, w: zone('wms', 0, 2.0, -1.6), z: .45, d: ['Financeiro e produção confirmam: itens prontos e pagos.', 'Data de coleta e doca definidas.'] },
      { t: 'Reserva de saldo', s: 'Endereços bloqueados para este pedido.', w: zone('wms', -.9, 1.2, -.3), z: .5, d: ['Evita que outro pedido use o mesmo volume.', 'Status muda de “disponível” para “reservado”.'] },
      { t: 'Roteirização da coleta', s: 'Ordem dos endereços para andar menos.', w: zone('wms', .6, 1.2, -.3), z: .5, d: S => [`Distância estimada: ${num(S.P.dist, 0)} m.`, S.P.P.optimized ? 'Rota otimizada ativada.' : 'Sem otimização: mais deslocamento e tempo.'] },
      { t: 'Etiquetas e lista no coletor', s: 'Informação chega ao separador.', w: zone('wms', 0, 1.0, 1.4), z: .45, d: ['Coletor RF recebe a tarefa com endereço e código.', 'Etiquetas de volume impressas para conferência.'] },
    ],
  },
  /* 3 */ {
    id: 'prep', short: 'Recursos e segurança', kicker: 'Etapa 3 · Preparação operacional', view: 'zone:equip', widget: 'prep', src: ['seg', 'fis'], zone: 'equip', focus: S => ['__none__'],
    title: S => 'Pessoas, equipamentos e checklist pré-uso',
    intro: S => 'Nada se move sem <b>equipamento inspecionado</b>, <b>operador habilitado</b> e <b>EPIs</b>. Faça o checklist para liberar a operação.',
    hs: S => [
      { t: 'Empilhadeira retrátil', s: 'Para os níveis 1 a 3.', eq: 'fork', z: .55, d: ['Checklist diário: garfos, mastro, freios, buzina, luz e bateria.', 'Operador com treinamento e autorização (NR-11).'] },
      { t: 'Transpaleteira elétrica', s: 'Para o nível 0 e a movimentação à expedição.', eq: 'jack', z: .55, d: ['Verificar timão, freio, rodas e carga da bateria.'] },
      { t: 'Coletores RF', s: 'Informação em tempo real.', w: zone('equip', 1.2, 1.2, 1.0), z: .55, d: ['Bateria carregada e login do operador.', 'Cada leitura registra quem, quando e onde.'] },
      { t: 'EPIs', s: 'Colete, capacete, calçado e luvas.', w: zone('equip', -1.0, 1.4, .9), z: .55, d: ['Uso obrigatório na área de movimentação.'] },
      { t: 'Equipe', s: S => `${S.P.P.pickers} separador(es), operador, conferente, 2 embaladores, expedidor, líder e motorista.`, w: R(18.2, 1.8, 3.2), z: .45, d: ['Papéis e responsabilidades definidos antes de começar.'] },
    ],
  },
  /* 4 */ {
    id: 'pick', short: 'Separação', kicker: 'Etapa 4 · Coleta física no estoque', view: 'racks', widget: 'pick', src: ['fis', 'inf', 'seg'], focus: S => ['__none__'],
    title: S => 'Separação: bipar o endereço, retirar e levar à conferência',
    intro: S => 'Para cada volume: <b>deslocar ao endereço</b>, <b>ler o endereço e o código</b>, <b>elevar e retirar</b>, <b>transportar</b> até a conferência. Assista ao equipamento trabalhar de verdade.',
    hs: S => [
      { t: 'Endereço de origem', s: S => S.picked < VOLS.length ? `Próximo: ${addr(VOLS[S.picked])} · ${VOLS[S.picked].n}` : 'Todos os volumes coletados.', w: R(bayX(2), 3.0, ROWS.B + .6), z: .35, d: ['Ler a etiqueta do endereço confirma que se está no lugar certo.'] },
      { t: 'Retirada segura', s: 'Garfos centralizados, mastro em nível, sem pessoas embaixo.', eq: 'fork', z: .4, d: ['Elevar sob o palete, recuar, baixar a carga antes de andar.'] },
      { t: 'Transporte', s: 'Carga baixa e velocidade controlada.', w: R(19, .8, -2), z: .35, d: ['Corredor transversal liga as ruas à conferência.'] },
      { t: 'Entrega na conferência', s: 'Volume depositado e registrado.', w: zone('conf', -.7, 1.4, 0), z: .45, d: ['O WMS atualiza o status para “em conferência”.'] },
    ],
  },
  /* 5 */ {
    id: 'conf', short: 'Conferência', kicker: 'Etapa 5 · Separação × pedido', view: 'zone:conf', widget: 'conf', src: ['q', 'inf'], zone: 'conf', focus: S => ['__none__'],
    title: S => 'A separação confere com o pedido do cliente?',
    intro: S => 'Conferência <b>100%</b>: código, quantidade, <b>medidas sob medida</b> (±3 mm), acabamento, integridade e etiqueta. Simule uma divergência e veja o tratamento.',
    hs: S => [
      { t: 'Leitura de código', s: 'Coletor compara volume × linha do pedido.', w: zone('conf', 1.65, 1.2, .95), z: .5, d: ['Código errado: alerta imediato.'] },
      { t: 'Medidas sob medida', s: 'Trena contra o projeto da varanda.', w: zone('conf', -.75, 1.6, -1.55), z: .5, d: ['Tolerância de ±3 mm; fora disso, bloqueia.'] },
      { t: 'Peso e volumes', s: 'Balança de piso confirma o peso.', w: zone('conf', 1.2, .5, .6), z: .5, d: S => [`Peso total esperado: ${S.P.kg} kg em ${VOLS.length} volumes.`] },
      { t: 'Sistema', s: 'Resultado registrado no WMS.', w: zone('conf', 1.2, 1.5, -1.7), z: .5, d: ['Aprovado segue à embalagem; reprovado vai para bloqueio com RNC.'] },
    ],
  },
  /* 6 */ {
    id: 'emb', short: 'Embalagem', kicker: 'Etapa 6 · Proteção, etiqueta e unitização', view: 'emb', widget: 'pack', src: ['fis', 'q'], zone: 'emb', focus: S => ['__none__'],
    title: S => 'Embalar, etiquetar e unitizar em paletes',
    intro: S => 'Os volumes conferidos recebem <b>proteção final</b>, <b>etiqueta logística</b> e são <b>unitizados</b> em paletes na pré-expedição.',
    hs: S => [
      { t: 'Proteção final', s: 'Manta, cantoneiras e stretch.', w: zone('emb', -.75, 1.4, -.5), z: .5, d: ['Cantoneiras nas arestas e manta nas faces.', 'Fita nunca direto no acabamento.'] },
      { t: 'Etiqueta logística', s: 'Pedido, volume, peso, destino.', w: zone('emb', 1.15, 1.2, -1.4), z: .5, d: [`${ORDER.id} · ${ORDER.rota} · volume n/${VOLS.length}.`] },
      { t: 'Enfardadora e filme', s: 'Voltas sobrepostas estabilizam a carga.', w: zone('emb', -.3, 1.2, .8), z: .5, d: ['Sobreposição mínima de 50%.'] },
      { t: 'Paletes', s: 'Unitização reduz toques e avarias.', w: zone('staging', -1.05, .6, -.1), z: .45, d: ['Pesados embaixo, sem ultrapassar a borda do palete.'] },
    ],
  },
  /* 7 */ {
    id: 'mov', short: 'Para expedição', kicker: 'Etapa 7 · Movimentação interna', view: 'zone:staging', widget: 'move', src: ['fis', 'seg'], zone: 'staging', focus: S => ['__none__'],
    title: S => 'Levar os paletes da pré-expedição até a doca',
    intro: S => 'Com a transpaleteira, os paletes saem da <b>faixa de pré-expedição</b> (por rota) para a <b>Doca 1</b>, onde aguardam o veículo em área demarcada.',
    hs: S => [
      { t: 'Faixa de pré-expedição', s: `Rota ${ORDER.rota}.`, w: zone('staging', 0, .6, 1.6), z: .45, d: ['Uma faixa por rota/doca evita mistura de cargas.'] },
      { t: 'Transpaleteira', s: 'Carga baixa, visibilidade e caminho livre.', eq: 'jack', z: .45, d: ['Nunca empurrar a carga sem visão do caminho.'] },
      { t: 'Doca 1', s: 'Porta, niveladora, calços e sinal.', w: zone('doca', 0, 2.2, 1.6), z: .45, d: ['Luz vermelha: não carregar. Verde: doca liberada.'] },
      { t: 'Área de espera', s: 'Volumes prontos, conferidos e fotografados.', w: zone('doca', 0, 1.6, -.4), z: .45, d: ['Foto antes do carregamento comprova o estado.'] },
    ],
  },
  /* 8 */ {
    id: 'veic', short: 'Checagem do veículo', kicker: 'Etapa 8 · Chegada e inspeção', view: 'doca', widget: 'vehicle', src: ['seg', 'q', 'fisc'], zone: 'doca', focus: S => ['__none__'],
    title: S => 'O veículo chegou: só carrega se estiver conforme',
    intro: S => 'Agendamento confirmado, o veículo encosta na doca e passa por <b>inspeção</b>: documentos, condições do baú, segurança e capacidade. Item crítico reprovado bloqueia o carregamento.',
    hs: S => [
      { t: 'Agendamento e identificação', s: 'Placa, motorista e janela.', w: R(DOCK_X - 2.6, 2.6, 7.9), z: .35, d: ['Conferir CNH, documento do veículo e agendamento.'] },
      { t: 'Baú', s: 'Piso seco, limpo, sem pregos ou odores.', truckP: [-1.1, 1.2, 1.1], z: .35, d: ['Umidade danifica MDF e madeira.'] },
      { t: 'Capacidade', s: S => `${S.P.veh.n}: ${num(S.P.vol, 1)} m³ de ${S.P.veh.cap} m³.`, truckP: [-1.1, 2.8, 0], z: .35, d: S => [S.P.fits ? 'Carga cabe com folga.' : '<b>Veículo insuficiente.</b>'] },
      { t: 'Calços e doca', s: 'Rodas calçadas, veículo imobilizado.', truckP: [-2.4, .4, 1.15], z: .4, d: ['Sem calço, o veículo pode se afastar da doca.'] },
      { t: 'Itens de segurança', s: 'Cintas, extintor, pneus e luzes.', truckP: [1.7, 1.5, 1.1], z: .35, d: ['Cintas íntegras em quantidade suficiente.'] },
    ],
  },
  /* 9 */ {
    id: 'carga', short: 'Carregamento', kicker: 'Etapa 9 · Plano de carga', view: 'doca', widget: 'load', src: ['fis', 'seg', 'q'], zone: 'doca', focus: S => ['__none__'],
    title: S => 'Carregar na ordem certa, travar e conferir',
    intro: S => 'Base pesada primeiro, itens apoiados depois, <b>cintas</b> sobre protetores e <b>leitura QR</b> de cada volume ao entrar no baú.',
    hs: S => [
      { t: 'Base da carga', s: 'Estrutura do sofá e painéis no piso, ao fundo.', truckP: [-.15, 1.2, -.5], z: .4, d: ['Peso distribuído junto à cabine e ao centro.'] },
      { t: 'Empilhamento controlado', s: 'Leves por cima, com separação de papelão.', truckP: [-.15, 1.9, .2], z: .4, d: ['Nunca apoiar peso em tampo ou almofada.'] },
      { t: 'Cintas e calços', s: 'Nada se move.', truckP: [-2.2, 2.4, 0], z: .4, d: ['Cinta sobre cantoneira, sem pressionar o acabamento.'] },
      { t: 'Leitura na porta', s: 'Cada volume bipado ao entrar.', truckP: [-3.1, 1.6, 0], z: .4, d: ['Romaneio só fecha com 100% lido.'] },
    ],
  },
  /* 10 */ {
    id: 'lib', short: 'Liberação', kicker: 'Etapa 10 · Documentos, lacre e portaria', view: 'patio', widget: 'release', src: ['fisc', 'seg'], zone: 'portaria', focus: S => ['__none__'],
    title: S => 'Liberar o veículo para a entrega',
    intro: S => 'Com a carga travada e conferida: <b>documentos</b>, <b>lacre</b>, assinaturas e <b>portaria</b>. O caminhão faz o retorno em U e sai pela cancela.',
    hs: S => [
      { t: 'Documentos', s: 'NF-e/DANFE e romaneio assinados.', w: zone('doca', -1.5, 2.0, .2), z: .35, d: ['Documento de transporte conforme a operação.'] },
      { t: 'Lacre', s: 'Número registrado no sistema.', truckP: [-3.15, 1.2, 0], z: .4, d: ['Lacre garante que o baú não foi aberto no caminho.'] },
      { t: 'Portaria', s: 'Confere placa, lacre e documentos.', w: zone('portaria', 0, 2.4, 0), z: .45, d: ['Registra data e hora de saída.'] },
      { t: 'Saída para entrega', s: 'Cliente avisado, rastreio ativo.', w: R(GATE_X + 2, 1.6, 9.4), z: .35, d: ['O pedido muda para “liberado / em rota”.'] },
    ],
  },
  /* 11 */ {
    id: 'custo', short: 'Custos e tempo', kicker: 'Etapa 11 · Recursos, tempo e custos', view: 'geral', widget: 'cost', src: ['c'], focus: S => ['__none__'],
    title: S => 'Quanto tempo, quantos recursos e quanto custou?',
    intro: S => 'Do pedido liberado à saída na portaria: cada atividade consome <b>pessoas, equipamentos, materiais e tempo</b>. Mude as premissas e veja o efeito.',
    hs: S => [
      { t: 'Separação', s: S => `${num(S.P.pickMin, 0)} min · ${num(S.P.lph, 1)} volumes/h.`, w: R(bayX(2), 4.6, ROWS.B), z: .3, d: S => [`Empilhadeira ${num(S.P.forkMin, 0)} min · transpaleteira ${num(S.P.jackMin, 0)} min.`, `Distância: ${num(S.P.dist, 0)} m.`] },
      { t: 'Conferência e embalagem', s: S => money0(S.P.acts[3].cost + S.P.acts[4].cost), w: zone('emb', 0, 2.2, 0), z: .35, d: S => [`Conferência ${money0(S.P.acts[3].cost)} · embalagem ${money0(S.P.acts[4].cost)}.`] },
      { t: 'Doca e carregamento', s: S => money0(S.P.acts[6].cost + S.P.acts[7].cost), w: zone('doca', 0, 2.6, .6), z: .35, d: S => [`Inspeção ${money0(S.P.acts[6].cost)} · carregamento ${money0(S.P.acts[7].cost)}.`] },
      { t: 'Armazenagem', s: S => money0(S.P.storage) + ' de permanência.', w: R(bayX(4), 4.6, ROWS.C), z: .3, d: S => [`${S.P.P.dias} dias em estoque × ${VOLS.length} posições.`] },
    ],
  },
  /* 12 */ {
    id: 'fim', short: 'Fechamento', kicker: 'Etapa 12 · Encerramento', view: 'varanda', widget: 'close', src: ['inf', 'q'], focus: S => allPre,
    title: S => 'Pedido expedido: da prateleira à estrada',
    intro: S => 'Os móveis da varanda saíram do estoque <b>conferidos, protegidos e liberados</b>. Revise o dossiê e teste o que aprendeu.',
    hs: S => [
      { t: 'Varanda a caminho', s: 'Todos os volumes expedidos.', w: R(0, 2.6, 0), z: .3, d: S => [`Tempo total interno: ${hm(S.P.minutes)} · custo ${money0(S.P.total)}.`] },
      { t: 'Rastreabilidade', s: 'Cada leitura registrada.', w: zone('wms', 0, 2.2, -1.6), view: 'geral', z: .35, d: ['Do endereço de origem ao lacre do baú.'] },
      { t: 'Melhoria contínua', s: 'Tempo, acuracidade e custo por pedido.', w: R(bayX(2), 4.6, ROWS.B), view: 'racks', z: .3, d: ['Endereçar itens do mesmo projeto próximos reduz deslocamento.'] },
    ],
  },
];
