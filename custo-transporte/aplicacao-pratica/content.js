import { ORDER, VEH, money0, num } from './model.js';
import { ZONES, CLIENT_X, DEPOT_X, STOP_X, RACK_C } from './scene.js';

const R = (...a) => a;
export const SRC = { ped: 'Pedido / ERP', op: 'Operação', fisc: 'Documentos fiscais', q: 'Qualidade', c: 'Custos', cli: 'Cliente' };
export const VIEWS = {
  room: { pos: [4.4, 3.1, 5.0], tgt: [-.9, .95, .2] },
  street: { pos: [10, 10.5, 15.5], tgt: [1.5, 0.8, 4.2] },
  route: { pos: [26, 38, 38], tgt: [26, 0, 3] },
  factory: { pos: [42, 17, 22], tgt: [42, 0, 1] },
};
export const STATUS = ['Pedido recebido', 'Pagamento aprovado', 'Em separação', 'Embalado', 'Carregado', 'Saiu para entrega', 'Em rota', 'Chegou ao endereço', 'Entregue e montado'];
export const QUIZ = [
  { q: 'Por que o pedido deste cliente é carregado ANTES das outras entregas da rota?', o: ['Porque é o mais pesado', 'Porque será entregue por último: carga na ordem inversa da entrega', 'Por ordem alfabética'], a: 1, f: 'LIFO da carga: quem desce por último entra primeiro, sem precisar remover volumes de outros clientes.' },
  { q: 'Qual documento acompanha a mercadoria e comprova a venda durante o transporte?', o: ['Somente o romaneio', 'DANFE/NF-e (e MDF-e quando aplicável)', 'Apenas o pedido interno'], a: 1, f: 'A NF-e (DANFE) é o documento fiscal; o MDF-e entra quando há transporte interestadual conforme a regra fiscal.' },
  { q: 'O que significa OTIF?', o: ['On Time In Full: entrega no prazo e completa', 'Order To Invoice Fast', 'Only Transport Is Free'], a: 0, f: 'OTIF mede entregas no prazo e com todos os itens corretos.' },
  { q: 'Cliente ausente na janela combinada: qual o impacto?', o: ['Nenhum', 'Segunda tentativa: custo extra de frete e atraso', 'A empresa cancela o pedido'], a: 1, f: 'Reentrega gera custo de veículo e equipe; por isso confirma-se a janela e avisa-se o cliente.' },
  { q: 'Avaria constatada na entrega: o que fazer?', o: ['Ignorar para não atrasar', 'Registrar com fotos no termo, abrir ocorrência e repor o item', 'Descontar do motorista'], a: 1, f: 'Registro com evidência no ato do aceite protege cliente e empresa e dispara a reposição.' },
  { q: 'Qual a ordem lógica da montagem do rack no cliente?', o: ['Quadros → TV → corpo', 'Corpo e pernas → portas → prateleira → quadros → TV', 'TV → portas → corpo'], a: 1, f: 'Estrutura primeiro, acabamentos e itens leves depois, TV por último com o suporte fixado.' },
];

const rackPos = (o = [0, 0, 0]) => R(RACK_C[0] + o[0], RACK_C[1] + o[1], RACK_C[2] + o[2]);
const RACK = ['aparador', 'tv_', 'prateleira_alta', 'quadro'];

export const STAGES = [
  /* 0 */ {
    id: 'visao', short: 'Visão geral', kicker: 'Etapa 0 · Do pedido à entrega', view: 'room', widget: 'start', src: ['ped', 'op'], rack: 5,
    title: S => 'O cliente comprou a sala: como o rack chega até ele?',
    intro: S => `O pedido <b>${ORDER.id}</b> tem 3 linhas (rack com painel de TV, estante com armário e mesas). O <b>rack</b> é o fio condutor: vamos acompanhá-lo do <b>pedido na fábrica</b> até a <b>montagem na sala</b>, passando por picking, embalagem, carga, rota e aceite.`,
    focus: S => RACK,
    hs: S => [
      { t: 'O rack no destino', s: 'Aparador com 4 portas, prateleira alta, quadros e suporte de TV.', rack: [0, .1, 0], focus: RACK, z: .5, d: ['Como ficará instalado na sala do cliente.', 'Os mesmos módulos viajam em volumes protegidos e são montados no local.'] },
      { t: 'Fábrica / CD', s: 'Onde o pedido é separado, embalado e carregado.', w: R(DEPOT_X - 8, 3.2, 4), view: 'factory', z: .35, focus: ['__none__'], d: ['Pedido → estoque → picking → embalagem → doca.', 'Cada zona tem pessoas, sistemas e controles próprios.'] },
      { t: 'Rota até o cliente', s: S => `${S.P.P.km} km com paradas intermediárias.`, w: R(26, 2.6, 8), view: 'route', z: .3, focus: ['__none__'], d: ['A rota do dia agrupa várias entregas.', 'Nosso cliente é a <b>última parada</b>.'] },
      { t: 'Prazo e serviço', s: S => `Prazo estimado: ${S.P.days} dias úteis ${S.P.P.montagem ? 'com montagem' : 'sem montagem'}.`, w: R(-1.8, 3.4, 0), z: .3, focus: ['__none__'], d: S => [`Pedido ${S.P.sla.pedido}d · separação ${S.P.sla.sep}d · expedição ${S.P.sla.exped}d · transporte ${S.P.sla.transit}d · entrega ${S.P.sla.entrega}d${S.P.prod ? ' · produção ' + S.P.prod + 'd' : ''}.`, 'Ajuste o serviço no simulador.'] },
    ],
  },
  /* 1 */ {
    id: 'pedido', short: 'Pedido e aprovação', kicker: 'Etapa 1 · Processamento do pedido', view: 'zone:pedidos', widget: 'order', src: ['ped', 'fisc'], zone: 'pedidos', rack: 0,
    title: S => 'Pedido: validar, aprovar e prometer a data',
    intro: S => 'O pedido entra pelo canal de venda e passa por validações automáticas e humanas: <b>cadastro e endereço, pagamento, disponibilidade de estoque</b> e <b>viabilidade de entrega</b>. Só então o prazo é prometido.',
    focus: S => ['__none__'],
    hs: S => [
      { t: 'Canal e ERP', s: 'Pedido registrado com itens, valores e condições.', zone: R('pedidos', 0, 1.9, -1.0), z: .45, d: ['Loja, site ou representante geram o mesmo pedido no ERP.', `${ORDER.id}: 3 linhas · ${money0(ORDER.valor)}.`] },
      { t: 'Pagamento e crédito', s: 'Aprovação financeira antes de liberar a separação.', zone: R('pedidos', -1, 1.3, -.7), z: .45, d: ['Cartão/Pix/crédito analisados; pendências seguram o pedido.', 'Reserva de estoque só se confirma após aprovação.'] },
      { t: 'Estoque e produção', s: 'Pronta-entrega ou sob medida?', zone: R('pedidos', 1.4, 1.3, -.7), z: .45, d: ['ATP (disponível para prometer) consulta saldo do estoque.', 'Item sob medida entra em produção antes da expedição.'] },
      { t: 'Endereço, acesso e janela', s: 'Elevador, escada, horário e contato do cliente.', zone: R('pedidos', 0, 1.0, 1.3), z: .45, d: ['Dados de acesso definem equipe, tempo e veículo.', 'Janela de entrega confirmada com o cliente.'] },
      { t: 'Prazo prometido', s: S => `Entrega prometida em ${S.P.days} dias úteis.`, zone: R('pedidos', 0, 2.4, -1.7), z: .4, d: ['Prazo = processamento + separação + expedição + transporte + entrega (+ produção/montagem).', 'Promessa realista protege o OTIF.'] },
    ],
  },
  /* 2 */ {
    id: 'plano', short: 'Planejamento', kicker: 'Etapa 2 · Planejamento da entrega', view: 'zone:doca', widget: 'plan', src: ['op', 'c'], zone: 'doca', rack: 0, truck: 0,
    title: S => 'Planejar a entrega: veículo, equipe e rota',
    intro: S => 'A logística escolhe o <b>veículo</b> pelo volume e peso, define a <b>equipe</b> conforme o acesso, agrupa o pedido numa <b>rota</b> com outras entregas e reserva a <b>janela</b>. Mexa nos recursos e veja capacidade, tempo e custo.',
    focus: S => ['__none__'],
    hs: S => [
      { t: 'Veículo adequado', s: S => `${S.P.veh.n}: ${num(S.P.vol, 1)} m³ para ${S.P.veh.cap} m³.`, truckP: [-1.1, 1.6, 0], z: .12, d: S => [`Carga: ${S.P.nv} volumes · ${S.P.kg} kg · ${num(S.P.vol, 1)} m³ com embalagem.`, S.P.fits ? 'Cabe com folga: ✔' : '<b>Não cabe com segurança:</b> escolha outro veículo.'] },
      { t: 'Equipe', s: S => `Motorista + ${S.P.P.helpers} ajudante(s)${S.P.P.montagem ? ' + 2 montadores' : ''}.`, truckP: [1.7, 2.2, 0], z: .12, d: ['O ajudante descarrega e leva ao local; o montador instala o rack.', 'Com 1 ajudante, descarga e carga levam ~50% mais tempo.'] },
      { t: 'Rota e paradas', s: S => `${S.P.P.km} km · ${S.P.P.stops} paradas.`, w: R(STOP_X, 3.2, 6), view: 'route', z: .25, d: S => ['Roteirização ordena as paradas por janela e proximidade.', 'Nosso cliente é a última parada: isso define a ordem de carga.'] },
      { t: 'Janela de entrega', s: 'Chegada informada ao cliente com tolerância.', w: R(CLIENT_X, 2.4, 6), view: 'street', z: .3, d: ['Janela de 4 horas confirmada por mensagem.', 'O app avisa “a caminho” quando faltam ~30 min.'] },
      { t: 'Documentos e custo', s: S => `Frete rateado: ${money0(S.P.freteDoPedido)}.`, zone: R('doca', 0, 2.0, -1.5), z: .4, d: ['Veículo e equipe divididos entre as paradas da rota.', 'Seguro de carga e documentos fiscais somam-se ao custo logístico.'] },
    ],
  },
  /* 3 */ {
    id: 'picking', short: 'Separação', kicker: 'Etapa 3 · Estoque e picking', view: 'zone:estoque', widget: 'pick', src: ['op', 'q'], zone: 'picking', rack: 0,
    title: S => 'Separação: buscar cada volume no endereço certo',
    intro: S => 'O coletor RF lista os <b>endereços de estoque</b>. O separador percorre o <b>caminho otimizado</b>, bipa cada volume e leva ao picking. Bipe os volumes na ordem sugerida.',
    focus: S => ['__none__'],
    hs: S => [
      { t: 'Estoque de produto acabado', s: 'Porta-paletes com endereços rua-coluna-nível.', zone: R('estoque', 0, 2.2, -.6), z: .4, d: ['Cada volume tem endereço único e etiqueta.', 'FIFO/FEFO e controle por lote evitam produto parado.'] },
      { t: 'Lista de picking no coletor', s: 'Rota de separação do menor caminho.', zone: R('picking', 1.0, 1.7, .4), z: .4, d: ['O sistema ordena os endereços para minimizar deslocamento.', 'Cada bipagem confirma item, quantidade e endereço.'] },
      { t: 'Carrinho de separação', s: 'Volumes agrupados por pedido.', zone: R('picking', -1.1, 1.0, 1.0), z: .4, d: ['Um carrinho por pedido evita mistura.', 'Volumes pesados embaixo, frágeis no topo.'] },
      { t: 'Conferência', s: 'Contagem e leitura das etiquetas antes da embalagem.', zone: R('picking', 0, 1.5, -.5), z: .4, d: ['Divergência de item ou quantidade volta ao estoque para ajuste.', 'Erro corrigido aqui custa muito menos que no cliente.'] },
    ],
  },
  /* 4 */ {
    id: 'embal', short: 'Embalagem', kicker: 'Etapa 4 · Embalagem e identificação', view: 'zone:embal', widget: 'pack', src: ['op', 'q'], zone: 'embal', rack: 0,
    title: S => 'Embalar o rack: proteger, fechar e identificar',
    intro: S => 'O rack é protegido <b>por face</b>: cantos, cantoneiras, manta, stretch e <b>etiqueta de volume</b> com QR. Avance os passos e veja a embalagem se formar sobre a peça; ao final surgem os volumes do pedido.',
    focus: S => ['__none__'],
    hs: S => [
      { t: 'Cantos e calços', s: 'EPS nos vértices e calços sob a base.', pack: [.55, 1.0, 0], pk: 1, z: .55, d: ['Cantos de espuma absorvem impacto nos 8 vértices.', 'Calços evitam apoio direto no piso.'] },
      { t: 'Cantoneiras', s: 'Proteção contínua das arestas.', pack: [.55, .5, .5], pk: 2, z: .55, d: ['Cantoneira de papelão nas arestas e bordas longas.', 'Desvio máximo de posição de 5 mm.'] },
      { t: 'Manta de proteção', s: 'Reduz atrito nas faces decoradas.', pack: [.55, 0, 0], pk: 3, z: .55, d: ['Manta de 3 mm cobre todas as faces visíveis.', 'Papelão distribui esforço em portas e frentes.'] },
      { t: 'Filme stretch', s: 'Une as camadas e protege de poeira e umidade.', pack: [.55, -.3, 0], pk: 4, z: .55, d: ['Sobreposição ≥ 50% e 3 camadas nas bordas.', 'Fita sobre filme ou papelão, nunca no acabamento.'] },
      { t: 'Etiqueta e volumes', s: 'QR liga o volume ao pedido, peso e destino.', pack: [.55, .1, .3], pk: 5, z: .55, d: S => [`${S.P.nv} volumes: ${ORDER.vols.map(v => v.n).join('; ')}.`, 'Cada etiqueta traz pedido, item, volume e pictogramas.'] },
    ],
  },
  /* 5 */ {
    id: 'carga', short: 'Carregamento', kicker: 'Etapa 5 · Plano de carga', view: 'zone:doca', widget: 'load', src: ['op', 'q'], zone: 'doca', rack: 0, truck: 0,
    title: S => 'Carregar: ordem inversa da entrega, travada e conferida',
    intro: S => 'Nosso cliente é a <b>última parada</b>, então seu pedido entra <b>primeiro</b> e fica no fundo; a carga da Parada 1 fica perto da porta. Monte o plano de carga na ordem certa.',
    focus: S => ['__none__'],
    hs: S => [
      { t: 'Posição dos volumes', s: 'Pedido do cliente no fundo do baú.', truckP: [-.05, 1.2, 0], z: .12, load: 1, d: ['Volumes longos deitados no sentido do comprimento, pesados no piso.', 'Distribuição de peso evita tombar ou arrastar a carga.'] },
      { t: 'Outras entregas na porta', s: 'Parada 1 sai primeiro: fica junto à porta.', truckP: [-2.45, 1.2, 0], z: .12, load: 2, d: ['Quem sai primeiro entra por último.', 'Nunca precisar mexer em pedido de outro cliente.'] },
      { t: 'Calços, mantas e cintas', s: 'Nada se move durante a viagem.', truckP: [-1.1, 2.2, 0], z: .12, load: 3, d: ['Cintas sobre cantoneiras, nunca sobre o acabamento.', 'Vãos preenchidos e piso do baú seco.'] },
      { t: 'Conferência QR', s: 'Leitura das etiquetas na saída da doca.', zone: R('doca', 0, 1.8, 1.0), z: .4, load: 4, d: ['Todos os volumes lidos: nenhum a mais, nenhum a menos.', 'O romaneio de carga fecha com a nota fiscal.'] },
      { t: 'Equipe de expedição', s: 'Dois operadores com paleteira e checklist.', zone: R('doca', -1, 1.7, 1.3), z: .4, d: ['Ergonomia: até 25 kg por pessoa; acima, em dupla ou equipamento.', 'Registro de data/hora de carregamento.'] },
    ],
  },
  /* 6 */ {
    id: 'despacho', short: 'Documentos e saída', kicker: 'Etapa 6 · Liberação do veículo', view: 'zone:doca', widget: 'dispatch', src: ['fisc', 'op'], zone: 'doca', rack: 0, truck: 0,
    title: S => 'Documentos e checklist de saída',
    intro: S => 'Antes de liberar o veículo: <b>nota fiscal</b>, <b>romaneio</b>, documentos de transporte e <b>checklist do veículo</b>. O cliente recebe o aviso de saída pelo app.',
    focus: S => ['__none__'],
    hs: S => [
      { t: 'NF-e e DANFE', s: 'Documento fiscal da venda acompanha a carga.', zone: R('doca', -1.2, 1.9, -1.6), z: .4, d: ['Emitida após a separação confirmada.', 'O DANFE impresso (ou chave) viaja com o motorista.'] },
      { t: 'Romaneio de carga', s: 'Lista dos volumes por parada.', zone: R('doca', 0, 1.9, -1.6), z: .4, d: ['Controla o que sai e a ordem de entrega.', 'Assinado pelo expedidor e pelo motorista.'] },
      { t: 'MDF-e / CT-e', s: 'Documentos de transporte conforme o caso.', zone: R('doca', 1.2, 1.9, -1.6), z: .4, d: ['MDF-e em viagem interestadual; CT-e quando o transporte é terceirizado.', 'Regras fiscais variam: valide com a contabilidade.'] },
      { t: 'Checklist do veículo', s: 'Pneus, freios, carga travada, documentos.', truckP: [1.7, 1.6, 0], z: .12, d: ['Inspeção antes da saída reduz quebra em rota.', 'Motorista com habilitação e documentos em dia.'] },
      { t: 'Aviso ao cliente', s: 'App/WhatsApp com previsão e rastreio.', w: R(CLIENT_X, 3.2, 5.6), view: 'street', z: .25, d: ['Link de rastreamento enviado na liberação.', 'Cliente confirma presença na janela.'] },
    ],
  },
  /* 7 */ {
    id: 'transito', short: 'Transporte', kicker: 'Etapa 7 · Rota e rastreamento', view: 'route', widget: 'transit', src: ['op', 'cli'], truck: 0, rack: 0,
    title: S => 'Em rota: acompanhar, reagir a ocorrências e chegar no prazo',
    intro: S => 'O veículo percorre a rota, <b>entrega a Parada 1</b> e segue ao nosso cliente. O rastreamento mostra posição e ETA; <b>ocorrências</b> (trânsito, avaria) exigem decisão. Use o controle de viagem.',
    focus: S => ['__none__'],
    hs: S => [
      { t: 'Saída da fábrica', s: 'GPS ativo e primeira posição enviada.', w: R(DEPOT_X - 4, 2.8, 8), z: .25, d: ['Início da viagem registrado com data/hora.', 'O cliente passa a ver o caminhão no mapa.'] },
      { t: 'Parada 1', s: 'Entrega de outro cliente: o nosso pedido continua travado.', w: R(STOP_X, 3.0, 7), z: .3, d: ['Só os volumes da Parada 1 são descarregados.', 'Tempo de parada impacta o ETA do nosso cliente.'] },
      { t: 'Trecho urbano', s: 'Trânsito e janelas de restrição de caminhões.', w: R(14, 2.8, 8), z: .25, d: ['Roteirização considera restrições de circulação (VUC/ZMRC).', 'Desvios geram recálculo de ETA e aviso.'] },
      { t: 'Aviso “a caminho”', s: 'Mensagem ao cliente com ~30 min de antecedência.', w: R(CLIENT_X + 6, 3.0, 7), z: .25, d: ['Reduz entrega falha por ausência.', 'Contato direto do motorista disponível no app.'] },
    ],
  },
  /* 8 */ {
    id: 'chegada', short: 'Chegada e descarga', kicker: 'Etapa 8 · Última milha', view: 'street', widget: 'arrive', src: ['op', 'cli'], truck: 1, rack: 0,
    title: S => 'Chegar ao endereço, descarregar e levar até a sala',
    intro: S => 'A equipe se identifica, confere o <b>acesso</b>, descarrega os volumes na calçada e <b>leva até a sala</b>, protegendo pisos e batentes. O cliente acompanha e confirma o recebimento dos volumes.',
    focus: S => RACK,
    hs: S => [
      { t: 'Chegada e identificação', s: 'Apresentação, pedido e janela confirmada.', w: R(CLIENT_X + .5, 2.6, 7.3), view: 'street', z: .3, d: ['Crachá, uniforme e confirmação de identidade do recebedor.', 'Cone e área isolada na calçada para descarga.'] },
      { t: 'Descarga na calçada', s: 'Volumes retirados na ordem do nosso pedido.', w: R(CLIENT_X - .8, 1.2, 5.0), view: 'street', z: .35, d: ['Descarga com apoio em dupla; nada de arrastar.', 'Conferência visual de embalagens ao tirar do baú.'] },
      { t: 'Acesso até a sala', s: S => S.P.P.elev ? 'Elevador reservado e piso protegido.' : `Escada: andar ${S.P.P.andar}, sem elevador.`, w: R(-.2, 1.2, 2.4), view: 'room', z: .35, d: ['Proteção de piso e batentes no caminho.', 'Peças longas inclinadas e conduzidas por duas pessoas.'] },
      { t: 'Conferência de volumes', s: 'Conferir quantidade e integridade com o cliente.', rack: [1.0, .7, 0], view: 'room', z: .4, d: S => [`${S.P.nv} volumes conferidos pelo QR; embalagens inspecionadas.`, 'Avarias aparentes são fotografadas antes de abrir.'] },
    ],
  },
  /* 9 */ {
    id: 'instal', short: 'Montagem do rack', kicker: 'Etapa 9 · Instalação no cliente', view: 'room', widget: 'install', src: ['op', 'q'], rack: 0,
    title: S => 'Montar o rack na parede da sala',
    intro: S => 'Os montadores abrem os volumes e instalam <b>na ordem certa</b>: corpo e pernas, portas, prateleira alta, quadros e, por fim, o suporte de TV. A maquete é montada de verdade a cada passo.',
    focus: S => RACK,
    hs: S => [
      { t: '1 · Corpo e pernas', s: 'Posicionar, nivelar e fixar na parede.', rack: [0, -.2, 0], inst: 1, z: .5, focus: RACK, d: ['Marcar a altura, usar nível e fixar o aparador na parede.', 'Pés reguláveis garantem o nivelamento.'] },
      { t: '2 · Portas', s: 'Dobradiças com amortecedor e regulagem.', rack: [.2, -.1, .1], inst: 2, z: .5, focus: RACK, d: ['Encaixar 4 portas e regular altura, profundidade e lateral.', 'Folga uniforme de 2 a 3 mm.'] },
      { t: '3 · Prateleira alta', s: 'Suportes ocultos fixados na parede.', rack: [.2, 1.0, 0], inst: 3, z: .5, focus: RACK, d: ['Furar com gabarito e usar buchas conforme a parede.', 'Conferir esquadro e carga máxima.'] },
      { t: '4 · Quadros', s: 'Posicionamento final e proteção.', rack: [.2, 1.3, 0], inst: 4, z: .5, focus: RACK, d: ['Fixação segura e alinhamento visual com o rack.'] },
      { t: '5 · Suporte e TV', s: 'TV do cliente instalada por último.', rack: [.2, .5, 0], inst: 5, z: .5, focus: RACK, d: ['Suporte alinhado ao ponto de energia e antena.', 'Cabos organizados; peso da TV dentro do limite do suporte.'] },
    ],
  },
  /* 10 */ {
    id: 'aceite', short: 'Aceite e ocorrências', kicker: 'Etapa 10 · Conferência final', view: 'room', widget: 'accept', src: ['q', 'cli'], rack: 5, truck: 1,
    title: S => 'Aceite do cliente: conferir, assinar e tratar ocorrências',
    intro: S => 'O cliente <b>confere o produto montado</b>, registra qualquer problema e assina o <b>termo de entrega</b>. Havendo avaria, abre-se a ocorrência e a reposição. Depois o caminhão retorna.',
    focus: S => RACK,
    hs: S => [
      { t: 'Inspeção com o cliente', s: 'Frentes, ferragens e funcionamento.', rack: [.2, .2, 0], z: .5, focus: RACK, d: ['Abrir e fechar as portas; conferir riscos e folgas.', 'Verificar fixação e estabilidade.'] },
      { t: 'Termo de entrega', s: 'Assinatura digital com ressalvas, se houver.', rack: [.2, 1.0, 0], z: .5, focus: RACK, d: ['O aceite fecha a responsabilidade do transporte.', 'Fotos e observações ficam anexadas ao pedido.'] },
      { t: 'Ocorrência', s: 'Avaria ou falta gera RNC e reposição.', w: R(0, 2.6, 2), z: .3, focus: RACK, d: ['Registro com evidência no ato.', 'A reposição é programada e o custo rateado ao responsável.'] },
      { t: 'Pesquisa de satisfação', s: 'NPS e avaliação da entrega.', w: R(-1.2, 2.8, 1.4), z: .3, focus: RACK, d: ['Resposta alimenta indicadores de serviço.', 'Notas baixas disparam contato proativo.'] },
    ],
  },
  /* 11 */ {
    id: 'custo', short: 'Custos e OTIF', kicker: 'Etapa 11 · Custo logístico', view: 'route', widget: 'cost', src: ['c'], truck: 0, rack: 5,
    title: S => 'Quanto custa a entrega e como medir o serviço?',
    intro: S => 'Somamos <b>processamento, separação, embalagem, carga, documentos, frete, entrega, montagem e risco</b>. Compare com o valor do pedido e acompanhe o <b>OTIF</b>.',
    focus: S => ['__none__'],
    hs: S => [
      { t: 'Custo interno', s: S => money0(S.P.c.pedido + S.P.c.picking + S.P.c.embal + S.P.c.carga + S.P.c.docs) + ' antes da estrada.', zone: R('picking', 0, 2.2, 0), z: .3, d: S => [`Pedido ${money0(S.P.c.pedido)} · picking ${money0(S.P.c.picking)} · embalagem ${money0(S.P.c.embal)} · carga ${money0(S.P.c.carga)} · documentos ${money0(S.P.c.docs)}.`] },
      { t: 'Frete e entrega', s: S => money0(S.P.c.veiculo + S.P.c.equipe) + ' rateados.', w: R(26, 2.6, 8), view: 'route', z: .3, d: S => [`Veículo ${money0(S.P.c.veiculo)} · equipe ${money0(S.P.c.equipe)} · ${S.P.P.stops} paradas.`, 'Mais paradas por rota reduzem o custo por pedido.'] },
      { t: 'Montagem e risco', s: S => money0(S.P.c.montagem + S.P.c.risco + S.P.c.seguro) + '.', rack: [0, .6, 0], view: 'room', z: .4, d: S => [`Montagem ${money0(S.P.c.montagem)} · seguro ${money0(S.P.c.seguro)} · risco esperado (avaria e reentrega) ${money0(S.P.c.risco)}.`] },
    ],
  },
  /* 12 */ {
    id: 'fim', short: 'Fechamento', kicker: 'Etapa 12 · Encerramento', view: 'room', widget: 'close', src: ['ped', 'fisc', 'cli'], rack: 5,
    title: S => 'Pedido entregue: o ciclo fechado',
    intro: S => 'O ciclo termina com <b>pedido entregue e montado, documentos arquivados e indicadores atualizados</b>. Confira o resumo e teste o que aprendeu.',
    focus: S => [],
    hs: S => [
      { t: 'Cliente satisfeito', s: 'Rack instalado, aceite assinado.', rack: [.3, .5, 0], z: .4, d: ['Status “Entregue e montado” no app.', 'Documentos disponíveis ao cliente.'] },
      { t: 'Rastreabilidade ponta a ponta', s: 'Pedido → separação → carga → rota → aceite.', w: R(26, 2.8, 8), view: 'route', z: .25, d: ['Cada etapa gerou registro com data, hora e responsável.', 'Isso sustenta indicadores e resolução de reclamações.'] },
      { t: 'Melhoria contínua', s: 'OTIF, custo por entrega e causas de falha.', zone: R('pedidos', 0, 2.2, 0), view: 'factory', z: .3, d: ['Falhas de entrega são analisadas na origem (estoque, embalagem, rota).', 'Metas e premissas são revisadas a cada período.'] },
    ],
  },
];
