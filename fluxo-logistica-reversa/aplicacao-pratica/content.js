import { SC, DEST, VEH, money0, num } from './model.js';
import { ZONES, zv, CLIENT_X, DEPOT_X } from './scene.js';

const R = (...a) => a;
export const SRC = { app: 'App Rota Reversa', rma: 'RMA / documentos', op: 'Operação', q: 'Qualidade', env: 'Meio ambiente', c: 'Custos' };
export const VIEWS = {
  room: { pos: [4.4, 3.1, 5.0], tgt: [-.25, .95, -.1] },
  street: { pos: [10, 10.5, 15.5], tgt: [1.5, 0.8, 4.2] },
  route: { pos: [28, 30, 28], tgt: [28, 0, 3] },
  depot: { pos: [42, 17, 22], tgt: [42, 0, 1] },
};
export const STATUS = ['Solicitada', 'Aprovada (RMA)', 'Coleta agendada', 'Motorista a caminho', 'Coletada', 'Em trânsito', 'Recebida no CD', 'Em triagem', 'Destinada', 'Concluída'];
export const QUIZ = [
  { q: 'Qual é a primeira etapa do fluxo reverso neste caso?', o: ['Descarte no aterro', 'Solicitação pelo app Rota Reversa, com fotos e dados do pedido', 'Recebimento na doca'], a: 1, f: 'Tudo começa no gatilho: a solicitação no app gera o protocolo e libera a análise.' },
  { q: 'Para que serve o RMA?', o: ['Para pintar a embalagem', 'Para autorizar e rastrear a devolução, ligando pedido, NF, coleta e destino', 'Só para cobrar o cliente'], a: 1, f: 'O RMA é a autorização que acompanha o item até o fechamento.' },
  { q: 'Por que o item é colocado em quarentena na recepção?', o: ['Para esperar o frete', 'Para impedir que material sem laudo volte ao estoque ou seja descartado antes da decisão', 'Para economizar espaço'], a: 1, f: 'Quarentena segrega o item até o laudo técnico definir o destino.' },
  { q: 'Mesa com tampo e estrutura íntegros, completa e limpa: qual condição e destino?', o: ['A · doação', 'D · aterro', 'C · reciclagem'], a: 0, f: 'Condição A: reutilizável, com destino prioritário à doação, evitando resíduo.' },
  { q: 'Prateleira com empenamento estrutural e sem mau uso: o que se faz?', o: ['Devolver ao cliente sem solução', 'Troca (reposição) e acionar o fornecedor (RNC)', 'Doar sem laudo'], a: 1, f: 'Defeito estrutural de fabricação procedente leva à troca e ao crédito do fornecedor.' },
  { q: 'Qual documento comprova a destinação final de resíduos?', o: ['Só o e-mail do motorista', 'MTR e CDF emitidos por transportador e destinador licenciados', 'A foto da carga'], a: 1, f: 'O manifesto (MTR) e o certificado de destinação final (CDF) fecham a rastreabilidade ambiental.' },
];

const A = S => S.sc === 'mesa';
const sc = S => SC[S.sc];
const pick = (S, a, b) => (A(S) ? a : b);
const itemPos = (S, o = [0, 0, 0]) => { const c = sc(S).c; return R(c[0] + o[0], c[1] + o[1], c[2] + o[2]); };

export const STAGES = [
  /* 0 */ {
    id: 'inicio', short: 'Caso e visão', kicker: 'Etapa 0 · Visão geral', view: 'room', widget: 'start', src: ['app', 'op'],
    title: S => pick(S, 'Substituir a mesa: coletar e destinar corretamente', 'Prateleiras com defeito: coletar, avaliar e trocar'),
    intro: S => pick(S, 'O cliente vai trocar a <b>mesa de escritório</b> e quer dar o destino certo à antiga (pós-consumo). A empresa oferece o app <b>Rota Reversa</b>: pede a coleta, a equipe retira, o item chega ao centro de logística reversa e é <b>doado, reciclado ou descartado</b> com comprovação.', 'Duas <b>estantes</b> chegaram com defeito. Pelo app <b>Rota Reversa</b> o cliente pede a coleta; a empresa recolhe, recebe, faz o <b>laudo</b> e decide: <b>troca</b>, reparo, crédito ou devolução ao fornecedor.'),
    focus: S => sc(S).focus,
    hs: S => [
      { t: pick(S, 'O item: mesa com gaveteiro', 'O item: 2 estantes com defeito'), s: pick(S, `${sc(S).item} · ${sc(S).kg} kg · ${sc(S).ped}`, `${sc(S).item} · ${sc(S).kg} kg · ${sc(S).ped}`), room: [0, 0.6, 0], focus: sc(S).focus, z: .45,
        d: pick(S, ['Mesa em MDF Nogueira com tampo, pernas de aço e gaveteiro de 3 gavetas.', 'Fim de vida para o cliente: precisa de <b>coleta</b>, <b>desmontagem</b> e <b>destinação</b> adequada.'], ['Estantes A e B de 2,10 m com 6 prateleiras cada, em MDF Nogueira.', 'O defeito relatado deve ser <b>comprovado em laudo</b> antes da troca.']) },
      { t: 'App Rota Reversa', s: 'Canal único para pedir, acompanhar e comprovar a coleta.', w: R(0, 3.8, 0), focus: ['__none__'], z: .3,
        d: ['O cliente informa pedido, motivo, fotos, endereço e janela de coleta.', 'O app gera o <b>protocolo/RMA</b>, avisa o status e recebe a assinatura do termo.'], tip: 'Na etapa 1 você usa o app de verdade (simulado).' },
      { t: 'Centro de logística reversa (CD)', s: 'Recebe, segrega, avalia e encaminha cada item.', w: R(33, 3.2, 4), view: 'route', z: .4, focus: ['__none__'],
        d: ['Doca, recepção, quarentena, triagem e áreas de destino.', 'Cada zona tem pessoas, instrumentos e registros próprios.'] },
      { t: 'Objetivo e prazos', s: S => `Ciclo completo estimado: ${num(S.P.days, 0)} dias úteis do pedido ao fechamento.`, w: R(18, 2.5, ROAD()), view: 'route', z: .35, focus: ['__none__'],
        d: S => [`Aprovação ${S.P.sla.aprov} dia · agendamento ${S.P.sla.agenda} · coleta ${S.P.sla.coleta} · recebimento ${S.P.sla.receb} · laudo ${S.P.sla.laudo} · destino ${S.P.sla.destino} dias úteis.`, 'Prazos são premissas didáticas; ajuste ao contrato real.'] },
    ],
  },
  /* 1 */ {
    id: 'app', short: 'Pedido no app', kicker: 'Etapa 1 · Gatilho', view: 'room', widget: 'app', src: ['app'], pin: true,
    title: S => 'Solicitar a coleta pelo app Rota Reversa',
    intro: S => pick(S, 'O gatilho é o fim de vida da mesa. Use o <b>celular simulado</b> abaixo: escolha o item, o motivo, anexe fotos, informe acesso e horário e confirme. Seus dados alimentam o resto do processo.', 'O gatilho é o defeito encontrado nas estantes. Use o <b>celular simulado</b>: informe motivo, anexe <b>fotos do defeito</b>, acesso e horário e confirme. Seus dados alimentam o resto do processo.'),
    focus: S => sc(S).focus,
    hs: S => [
      { t: 'Gatilho do fluxo reverso', s: pick(S, 'Pós-consumo: o cliente quer descartar com responsabilidade.', 'Pós-venda: produto com vício de fabricação.'), room: [0, .6, 0], z: .5, focus: sc(S).focus,
        d: pick(S, ['Pós-consumo: o produto chegou ao fim da vida útil para este cliente.', 'A empresa oferece coleta para <b>evitar descarte irregular</b> e recuperar materiais.'], ['Pós-venda/garantia: o produto não atende ao esperado.', 'O cliente tem direito a análise; a empresa tem direito a verificar o defeito.']) },
      { t: 'Elegibilidade', s: pick(S, 'Qualquer cliente com pedido ativo pode solicitar.', 'Prazos legais e de garantia definem o direito.'), w: R(0, 3.3, 0), focus: ['__none__'], z: .3,
        d: pick(S, ['Pós-consumo é <b>serviço voluntário</b> da empresa: sem prazo legal de garantia.', 'Itens com contaminação podem ter condições especiais.'], ['Arrependimento: 7 dias da entrega (compra fora da loja). Vício aparente: 90 dias para bem durável. Garantia contratual conforme termo.', 'O app calcula o prazo a partir da data de entrega do pedido.']), tip: 'Prazos usados aqui são didáticos; confira a legislação e os termos da empresa.' },
      { t: 'Dados exigidos pelo app', s: 'Pedido, motivo, fotos, endereço, acesso e janela.', w: R(0, 2.6, 2.2), focus: ['__none__'], z: .3,
        d: ['<b>Pedido/NF</b>: identifica o produto e o preço.', pick(S, '<b>Fotos</b> do estado geral (opcional).', '<b>2 ou mais fotos</b> do defeito (obrigatório).'), '<b>Acesso</b>: elevador, andar e distância até a calçada definem equipe e tempo.'] },
      { t: 'Protocolo gerado', s: 'O app devolve o número do RMA e acompanha o status.', w: R(2.5, 2.6, 2), focus: ['__none__'], z: .3,
        d: ['O protocolo liga pedido, coleta, laudo e destino.', 'O cliente recebe notificações a cada mudança de status.'] },
    ],
  },
  /* 2 */ {
    id: 'rma', short: 'Aprovação e RMA', kicker: 'Etapa 2 · Análise e autorização', view: 'room', widget: 'rma', src: ['rma', 'app'], pin: true,
    title: S => 'Análise do pedido e emissão do RMA',
    intro: S => 'A central analisa a solicitação: prazo, motivo e fotos. Se estiver tudo certo, <b>aprova</b>, gera o <b>RMA</b>, define a documentação fiscal e agenda a coleta. Ajuste os dados e veja a decisão.',
    focus: S => sc(S).focus,
    hs: S => [
      { t: 'Triagem remota por fotos', s: 'Antes de enviar equipe, a central valida a solicitação.', w: R(0, 3.3, 0), focus: ['__none__'], z: .3, d: ['Fotos legíveis, item correto e relato coerente com o defeito.', 'Pendências voltam ao cliente pelo próprio app.'] },
      { t: 'RMA: autorização de retorno', s: 'Identificador único que acompanha todo o fluxo.', w: R(2, 2.6, 1.8), focus: ['__none__'], z: .3, d: ['RMA = Return Merchandise Authorization.', 'Aparece na etiqueta dos volumes, no laudo, na NF e no destino.'] },
      { t: 'Documento fiscal', s: pick(S, 'Remessa para destinação/doação conforme operação.', 'NF de devolução/retorno do cliente à empresa.'), w: R(-2, 2.6, 1.8), focus: ['__none__'], z: .3, d: pick(S, ['A natureza fiscal depende do destino (doação, descarte, reciclagem).', 'A contabilidade define o documento; o app registra o número.'], ['Para pessoa física, a empresa emite o documento de entrada/retorno.', 'O número é impresso no termo de coleta e na etiqueta.']), tip: 'Regras fiscais variam; valide com a contabilidade.' },
      { t: 'Agendamento da coleta', s: 'Janela escolhida pelo cliente, confirmada pela logística.', w: R(0, 1.6, 3), focus: ['__none__'], z: .3, d: ['A logística encaixa a visita numa rota com outras coletas.', 'O cliente recebe a confirmação e o aviso de “a caminho”.'] },
    ],
  },
  /* 3 */ {
    id: 'plano', short: 'Planejamento', kicker: 'Etapa 3 · Recursos e rota', view: 'route', widget: 'plan', src: ['op', 'c'], truck: 0,
    title: S => 'Planejar a coleta: veículo, equipe, materiais e rota',
    intro: S => 'A logística escolhe o <b>veículo</b> pelo volume e peso, define a <b>equipe</b> pelo acesso ao local, separa <b>ferramentas e proteção</b> e monta a rota. Mexa nos recursos e veja capacidade, tempo e custo.',
    focus: S => ['__none__'],
    hs: S => [
      { t: 'Veículo certo', s: S => `${S.P.veh.n}: ${num(S.P.vol, 1)} m³ de carga para ${S.P.veh.cap} m³ de capacidade.`, truckP: [-1.1, 1.6, 0], z: .12, view: 'depot2',
        d: S => [`Carga: ${S.P.nv} volumes · ${S.P.kg} kg · ${num(S.P.vol, 2)} m³ com embalagem.`, S.P.fits ? 'Cabe com folga: ✔' : '<b>Não cabe com segurança:</b> escolha veículo maior.'] },
      { t: 'Equipe', s: S => `Motorista + ${S.P.P.helpers} ajudante(s).`, truckP: [1.7, 2.2, 0], z: .12, view: 'depot2', d: S => ['Motorista com habilitação adequada; ajudante treinado em desmontagem e movimentação.', S.P.P.helpers < 2 ? 'Com 1 só pessoa, desmontagem e carga levam ~50% mais tempo.' : 'Dois ajudantes reduzem o tempo e o risco ergonômico.'] },
      { t: 'Ferramentas e proteção', s: 'Kit de desmontagem, EPI e materiais de embalagem.', truckP: [-2.6, 1.8, 0], z: .12, view: 'depot2', d: ['Chaves Allen/phillips, parafusadeira, alicate, fita de marcação.', 'Manta, cantoneiras, stretch, cintas, etiquetas RMA, sacos para parafusos.', 'EPIs: luvas, calçado de segurança, óculos; cinta lombar quando indicado.'] },
      { t: 'Rota e distância', s: S => `${S.P.P.km} km até o cliente · ${S.P.P.stops} paradas na rota.`, w: R(18, 2.0, 8), z: .3, d: S => [`Tempo de deslocamento: ${num(S.P.t.drive, 0)} min por trecho.`, 'Rota com mais paradas divide o custo do veículo e da equipe entre as coletas.'], tip: 'O app otimiza a ordem das paradas por janela e proximidade.' },
      { t: 'Janela de coleta', s: 'Chegada informada ao cliente com margem de tolerância.', w: R(CLIENT_X, 2.4, 6), z: .3, d: ['Janela de 4 horas (manhã ou tarde).', 'O motorista confirma a chegada 30 min antes.'] },
    ],
  },
  /* 4 */ {
    id: 'visita', short: 'Chegada e conferência', kicker: 'Etapa 4 · Atendimento no cliente', view: 'street', widget: 'visit', src: ['op', 'rma', 'q'], truck: 1,
    title: S => 'Chegada ao cliente: identificar, conferir e assinar o termo',
    intro: S => 'A equipe chega no horário, <b>identifica o pedido</b>, confere o <b>item físico</b> com o RMA, registra <b>fotos de antes</b> e colhe a assinatura do <b>termo de coleta</b> no app.',
    focus: S => sc(S).focus,
    hs: S => [
      { t: 'Chegada e identificação', s: 'Estacionar com segurança e apresentar o protocolo.', w: R(CLIENT_X + .5, 2.4, 8), view: 'street', z: .35, focus: ['__none__'], d: ['Uniforme e crachá; apresentar o RMA no app.', 'Isolar a área de carga/descarga com cones quando necessário.'] },
      { t: 'Acesso e condições do local', s: S => `Elevador: ${S.P.P.elev ? 'sim' : 'não'} · andar ${S.P.P.andar}.`, room: [0, 1.6, 2.2], z: .4, focus: ['__none__'], d: ['Verifique corredores, portas, escada e elevador antes de movimentar.', 'Proteja pisos e batentes no caminho.'] },
      { t: 'Conferência do item', s: 'O que o app diz é o que está no local?', room: [0, .8, 0], z: .5, focus: sc(S).focus, d: pick(S, ['Mesa com gaveteiro: compare com o pedido e fotografe o estado atual.', 'Retire documentos e pertences do cliente das gavetas.'], ['Estantes A e B: confira modelo, lote e o defeito relatado.', 'Fotografe o defeito com régua de referência.']) },
      { t: 'Fotos “antes”', s: 'Registro de estado para proteger cliente e empresa.', room: [.5, 1.6, .6], z: .4, focus: sc(S).focus, d: ['Fotos gerais e de detalhes: arranhões, umidade, defeito.', 'As imagens ficam vinculadas ao RMA.'] },
      { t: 'Termo de coleta', s: 'Assinatura digital no app Rota Reversa.', w: R(1.5, 1.6, 6.8), focus: ['__none__'], view: 'street', z: .35, d: ['O termo registra data, itens, estado e responsável.', 'A empresa assume a guarda do item a partir da assinatura.'] },
    ],
  },
  /* 5 */ {
    id: 'prep', short: 'Desmontagem e embalagem', kicker: 'Etapa 5 · Preparação para carregamento', view: 'room', widget: 'prep', src: ['op', 'q'],
    title: S => 'Desmontar e embalar com proteção',
    intro: S => 'Os itens são <b>esvaziados</b>, <b>desmontados na ordem inversa da montagem</b>, <b>protegidos</b> e transformados em <b>volumes identificados</b>. Avance os passos e veja a maquete se desmontar de verdade.',
    focus: S => sc(S).focus,
    hs: S => [
      { t: 'Esvaziar e liberar', s: pick(S, 'Retirar monitor, teclado, luminária, papéis e gavetas.', 'Retirar livros e objetos das estantes.'), room: [0, 1.3, 0], z: .5, focus: sc(S).focus, d: ['O cliente retira o que é pessoal; o que sobrar é fotografado e devolvido.', 'Superfície livre reduz risco de queda e dano.'], prep: 1 },
      { t: 'Desmontagem em ordem', s: 'Tampo/prateleiras primeiro; estrutura por último.', room: [0, .8, 0], z: .55, focus: sc(S).focus, d: pick(S, ['Retirar gaveteiro; soltar o tampo dos parafusos; desmontar pernas e travessa.', 'Parafusos e ferragens vão em saco identificado, preso ao volume.'], ['Retirar as 6 prateleiras de cada estante; soltar laterais do fundo.', 'Parafusos e suportes em saco identificado por estante.']), prep: 2 },
      { t: 'Proteção e embalagem', s: 'Cantoneiras, manta e stretch, como no treinamento de proteção.', room: [0, .3, 2.2], z: .5, focus: ['__none__'], d: ['Cantoneira nas arestas; manta nas faces; stretch para unir.', 'Fita nunca diretamente sobre o acabamento.'], prep: 3 },
      { t: 'Etiqueta RMA e peso', s: 'Cada volume recebe etiqueta com RMA, item, nº do volume e peso.', room: [0, .5, 2.6], z: .5, focus: ['__none__'], d: S => [`${S.P.nv} volumes para ${S.P.kg} kg no total.`, 'Etiqueta legível em duas faces; pictogramas de manuseio.'], prep: 3 },
      { t: 'Check de segurança', s: 'Postura, apoio e movimentação com 2 pessoas em peças longas.', room: [1.2, 1.2, 1.4], z: .5, focus: ['__none__'], d: ['Levantar com 2 pessoas acima de 25 kg ou peças longas.', 'Nunca arrastar; usar carrinho ou mantas deslizantes.'], prep: 3 },
    ],
  },
  /* 6 */ {
    id: 'transp', short: 'Carga e transporte', kicker: 'Etapa 6 · Carregamento e rota', view: 'street', widget: 'ship', src: ['op', 'q'], truck: 1,
    title: S => 'Carregar, travar e transportar até o CD',
    intro: S => 'Os volumes sobem no veículo na ordem certa, são <b>travados e lacrados</b> e seguem pela rota com <b>rastreamento</b>. Use os botões para carregar e iniciar a viagem.',
    focus: S => ['__none__'],
    hs: S => [
      { t: 'Ordem de carga', s: 'Pesados e longos no fundo e embaixo; frágeis por último.', truckP: [-1.1, 1.6, 0], z: .5, view: 'street', d: S => [`${S.P.nv} volumes: ${S.P.sc.vols.map(v => v.n).join(', ')}.`, 'Distribua o peso e deixe o que sai primeiro mais perto da porta.'], ship: 1 },
      { t: 'Calços e cintas', s: 'Nada se move durante a viagem.', truckP: [-1.1, 1.0, 0], z: .5, view: 'street', d: ['Cintas sobre cantoneiras, nunca sobre o acabamento.', 'Calços e mantas nos vãos; piso do baú seco.'], ship: 1 },
      { t: 'Conferência e lacre', s: 'Leitura das etiquetas e lacre numerado na porta.', truckP: [.85, 1.6, 0], z: .5, view: 'street', d: ['O app lê os QR das etiquetas e confere RMA × volumes carregados.', 'Lacre numerado registra a cadeia de custódia.'], ship: 2 },
      { t: 'Rastreamento e ETA', s: 'O cliente e o CD acompanham a viagem em tempo real.', w: R(17, 2.8, 8), z: .3, d: S => [`Percurso de ${S.P.P.km} km com previsão de ${num(S.P.t.drive, 0)} min.`, 'Eventos de desvio ou parada longa geram alerta.'], ship: 3 },
      { t: 'Cadeia de custódia', s: 'Quem guardou o item, quando e em que estado.', w: R(CLIENT_X, 3, 6), z: .3, view: 'street', d: ['Cliente → motorista → CD → triagem → destino: cada passagem assina no app.', 'Se houver avaria, o registro mostra onde ocorreu.'], ship: 2 },
    ],
  },
  /* 7 */ {
    id: 'recep', short: 'Recepção no CD', kicker: 'Etapa 7 · Chegada à empresa', view: 'zone:doca', widget: 'recv', src: ['op', 'rma', 'q'], truck: 0, zone: 'doca',
    title: S => 'Recepção: doca, conferência e quarentena',
    intro: S => 'O veículo chega à <b>doca</b>, os volumes são descarregados, <b>conferidos contra o RMA</b> e levados à <b>quarentena</b> até o laudo. Inconsistências viram ocorrência.',
    focus: S => ['__none__'],
    hs: S => [
      { t: 'Agendamento de doca', s: 'Janela de descarga evita fila e espera.', zone: R('doca', 0, 2.4, 0), z: .4, d: ['O CD recebe o ETA do app e reserva a doca.', 'Equipe de recebimento já com carrinho e leitor de código.'] },
      { t: 'Descarga segura', s: 'Retirar volumes sem arrastar, com apoio de 2 pessoas.', zone: R('doca', 0, 1.2, 1.2), z: .4, d: ['Verifique lacre e integridade antes de abrir.', 'Registre fotos do baú aberto antes de mexer na carga.'] },
      { t: 'Conferência NF/RMA × físico', s: 'Lê etiquetas, conta volumes e pesa.', zone: R('recep', 0, 1.4, 0), z: .45, d: S => [`Esperado: ${S.P.nv} volumes e ${S.P.kg} kg.`, 'Divergência de volumes, peso ou etiqueta abre ocorrência.'] },
      { t: 'Avarias de transporte', s: 'Fotografar e anotar antes de assinar o recebimento.', zone: R('recep', 1.2, 1.0, 1.2), z: .4, d: ['Embalagem rasgada, amassados e umidade são registrados.', 'Se houve avaria na viagem, aciona-se seguro/transportadora.'] },
      { t: 'Quarentena', s: 'Área segregada até o laudo técnico.', zone: R('quar', 0, 1.6, 0), z: .45, d: ['Evita que item sem laudo volte ao estoque ou seja descartado.', 'Etiqueta vermelha “aguardando laudo” e prazo máximo definido.'] },
    ],
  },
  /* 8 */ {
    id: 'laudo', short: 'Triagem e laudo', kicker: 'Etapa 8 · Avaliação técnica', view: 'zone:triagem', widget: 'laudo', src: ['q', 'rma'], zone: 'triagem', volLoc: 'triagem',
    title: S => pick(S, 'Triagem: qual a condição da mesa?', 'Laudo técnico: o defeito é procedente?'),
    intro: S => pick(S, 'O técnico avalia a mesa e a classifica em <b>A, B, C ou D</b>. A condição define o destino: <b>doação</b>, reciclagem ou descarte adequado. Marque os achados.', 'O técnico inspeciona as estantes, identifica a <b>causa do defeito</b> e emite o <b>laudo</b>: procedente (fabricação), avaria de transporte ou improcedente (uso/instalação). Marque os achados.'),
    focus: S => ['__none__'],
    hs: S => [
      { t: 'Inspeção visual', s: 'Luz, bancada limpa e checklist padronizado.', zone: R('triagem', 0, 1.5, -.4), z: .45, d: ['Inspeção sistemática: estrutura, superfícies, ferragens, odores e pragas.', 'Fotos de cada achado vinculadas ao RMA.'] },
      { t: 'Instrumentos', s: pick(S, 'Trena, higrômetro e verificação de firmeza.', 'Régua de aço, esquadro, calibre e higrômetro.'), zone: R('triagem', -1.2, 1.2, .4), z: .45, d: pick(S, ['Umidade e mofo definem se é doável ou resíduo.', 'Teste de firmeza das pernas e do tampo.'], ['Empenamento medido com régua de aço (>3 mm/m é defeito).', 'Esquadro e calibre para furação e fita; higrômetro para umidade.']) },
      { t: 'Registro e evidências', s: 'Laudo assinado, com fotos e medições.', zone: R('triagem', 1.3, 1.5, 1.0), z: .45, d: ['O laudo é o documento que justifica a decisão.', 'Fica disponível ao cliente no app.'] },
      { t: 'Classificação A/B/C/D', s: 'Condição do item define as opções de destino.', zone: R('triagem', 0, 2.3, -.4), z: .4, d: ['A: íntegro · B: recuperável · C: sem uso, material aproveitável · D: não aproveitável/contaminado.', 'O destino segue a matriz do widget ao lado.'] },
      { t: 'Decisão e comunicação', s: 'Cliente e áreas internas recebem o resultado.', zone: R('triagem', 0, 1.0, 1.4), z: .4, d: ['Aprovação do laudo por responsável técnico.', 'O app atualiza o status e dispara o destino escolhido.'] },
    ],
  },
  /* 9 */ {
    id: 'dest', short: 'Destinação', kicker: S => 'Etapa 9 · ' + pick(S, 'Doação, reciclagem ou descarte', 'Troca, reparo ou devolução'), view: 'zone:troca', widget: 'dest', src: ['op', 'env', 'rma'], zone: 'troca', volLoc: 'dest',
    title: S => pick(S, 'Destinar o item com comprovação', 'Concluir: troca, reparo, crédito ou devolução'),
    intro: S => 'Escolha o destino. A cena leva os volumes à área correspondente e o painel mostra <b>passo a passo, documentos e custos</b> daquela rota.',
    focus: S => ['__none__'],
    hs: S => destHS(S),
  },
  /* 10 */ {
    id: 'custo', short: 'Custos e valor', kicker: 'Etapa 10 · Custo reverso', view: 'route', widget: 'cost', src: ['c'], truck: 0,
    title: S => 'Quanto custa o ciclo reverso e quanto se recupera?',
    intro: S => 'Somamos <b>veículo, equipe, materiais, recepção, triagem e destinação</b> e subtraímos o <b>valor recuperado</b>. Compare destinos e mude os recursos.',
    focus: S => ['__none__'],
    hs: S => [
      { t: 'Veículo e equipe', s: S => money0(S.P.c.veiculo + S.P.c.equipe) + ' por coleta (rateado).', w: R(17, 2.5, 8), z: .3, d: S => [`Veículo ${money0(S.P.c.veiculo)} · equipe ${money0(S.P.c.equipe)} · ${S.P.P.stops} paradas na rota.`, 'Mais coletas por rota baixam o custo unitário.'] },
      { t: 'Recepção e triagem', s: S => money0(S.P.c.recepcao + S.P.c.triagem) + ' no CD.', zone: R('triagem', 0, 2.2, 0), z: .35, d: S => [`Descarga/recepção ${money0(S.P.c.recepcao)} · triagem e laudo ${money0(S.P.c.triagem)}.`, 'Laudo bem feito evita destinação errada, que custa mais.'] },
      { t: 'Destinação', s: S => `${DEST[S.P.d].n}: ${money0(S.P.dest)}.`, zone: R(DEST_ZONE(), 0, 2.2, 0), z: .35, d: S => S.P.det.map(([n, v]) => `${n}: <b>${money0(v)}</b>`) },
      { t: 'Valor recuperado', s: S => money0(S.P.rec) + ' recuperados.', zone: R('fornec', 0, 2, 0), z: .35, d: ['Crédito do fornecedor (RNC) e venda de frações recicláveis reduzem o custo líquido.', 'Doação e devolução ao cliente não geram receita, mas evitam descarte e reclamação.'] },
    ],
  },
  /* 11 */ {
    id: 'fim', short: 'Fechamento', kicker: 'Etapa 11 · Encerramento', view: 'room', widget: 'close', src: ['rma', 'env', 'q'],
    title: S => 'Ciclo fechado: do pedido no app ao comprovante final',
    intro: S => 'O fluxo termina com <b>documentos, status “Concluído” e indicadores</b>. Veja o resumo do caso, confira os comprovantes e teste o que aprendeu.',
    focus: S => [],
    hs: S => [
      { t: 'Cliente informado', s: 'Status “Concluído” e comprovante no app.', w: R(0, 3.6, 0), z: .3, d: ['O cliente vê laudo, destino e documentos.', 'Pesquisa de satisfação (NPS) fecha o atendimento.'] },
      { t: 'Rastreabilidade ponta a ponta', s: 'Pedido → RMA → coleta → laudo → destino.', w: R(18, 3, 8), view: 'route', z: .3, d: ['Cada etapa deixou evidência.', 'Dados alimentam indicadores e contratos com parceiros.'] },
      { t: 'Melhoria contínua', s: 'Motivos de devolução voltam para engenharia e qualidade.', zone: R('triagem', 0, 2.2, 0), z: .35, d: ['Análise de causas dos defeitos alimenta RNC e ações no fornecedor/fábrica.', 'Indicadores: taxa de procedência, tempo de ciclo, custo por coleta, % recuperado.'] },
    ],
  },
];
function ROAD() { return 8; }
function DEST_ZONE() { return 'troca'; }

export function destHS(S) {
  const d = S.dest, z = DEST[d].zone, P = S.P;
  const L = {
    troca: [['Pedido de reposição', 'Gera ordem de venda a custo zero e reserva produto no estoque.'], ['Separação e embalagem', 'Produto novo conferido e protegido como no treinamento de proteção.'], ['Expedição e entrega', 'Entrega da reposição; opcionalmente coleta simultânea do item defeituoso.'], ['Baixa e RNC', 'Item defeituoso é baixado e segue ao fornecedor/recicla; abre-se RNC.'], ['Fechamento financeiro', 'Crédito do fornecedor lançado quando aplicável.']],
    reparo: [['Orçamento interno', 'Define peças e horas para reparar.'], ['Reparo na oficina', 'Substituição de fita/ferragens ou retrabalho de furação.'], ['Inspeção de saída', 'Mesmo padrão de qualidade da fábrica.'], ['Reentrega ao cliente', 'Embalagem protegida e entrega agendada.']],
    credito: [['Aprovação do laudo', 'Responsável técnico autoriza o estorno.'], ['Estorno financeiro', 'Valor devolvido pelo meio de pagamento original.'], ['Baixa do item', 'Item vai ao fornecedor (RNC) ou à reciclagem.'], ['Comunicação', 'Cliente notificado no app e por e-mail.']],
    devolver: [['Laudo improcedente', 'Explica a causa (uso/instalação) com fotos.'], ['Orientação ao cliente', 'Alternativas: reparo pago ou descarte.'], ['Reenvio', 'Item volta ao cliente com embalagem protegida.'], ['Fechamento', 'Protocolo encerrado como improcedente.']],
    fornec: [['Abertura de RNC', 'Registro de não conformidade com causa e evidências.'], ['NF de devolução ao fornecedor', 'Documento fiscal conforme contrato.'], ['Expedição ao fornecedor', 'Volumes etiquetados e lacrados.'], ['Crédito ou reposição', 'Fornecedor compensa conforme acordo.']],
    doacao: [['Seleção da instituição', 'ONG/escola cadastrada, com necessidade compatível.'], ['Termo e recibo de doação', 'Documento assinado, com descrição do bem.'], ['Higienização e embalagem', 'Limpeza leve e reposição de ferragens.'], ['Entrega e comprovante', 'Transporte ao donatário, foto e recibo.']],
    recicla: [['Segregação por fração', 'MDF, metal, plástico e rejeito em caçambas distintas.'], ['Pesagem e registro', 'Balança do CD gera o balanço de massa.'], ['MTR', 'Manifesto de transporte de resíduos com parceiro licenciado.'], ['Recebimento e CDF', 'Recicladora devolve o certificado de destinação final.']],
    descarte: [['Segregação do rejeito', 'Material contaminado isolado e pesado.'], ['MTR', 'Manifesto para transportador licenciado.'], ['Disposição final', 'Destinador licenciado (aterro/coprocessamento).'], ['CDF', 'Certificado de destinação final arquivado.']],
  }[d];
  const poss = { troca: [0, 1.4, 0], reparo: [0, 1.4, 0], credito: [0, 1.4, 0], devolver: [0, 1.4, 0], fornec: [0, 1.4, 0], doacao: [0, 1.4, 0], recicla: [-1.2, 1.4, 0], descarte: [1.2, 1.4, 0] }[d];
  const deliv = ['troca', 'reparo', 'devolver'].includes(d);
  const base = L.map(([t, s], i) => ({ t: `${i + 1} · ${t}`, s, zone: R(z, poss[0] + (i - 2) * .55, 1.4 + (i % 2) * .6, poss[2] + .6), z: .4, d: [s, i === L.length - 1 ? 'Documento arquivado e status atualizado no app.' : 'Responsável registra a conclusão no sistema.'] }));
  return deliv ? [...base, delivHS(S, d, base.length + 1)] : base;
}
function delivHS(S, d, n) {
  const novo = d === 'troca';
  return { t: `${n} · Entrega ao cliente`, s: novo ? 'O caminhão leva o produto NOVO e o cliente confere e aceita.' : d === 'reparo' ? 'O caminhão devolve o produto REPARADO, inspecionado.' : 'O caminhão devolve o item ao cliente com o laudo.', w: R(CLIENT_X + 1.5, 2.6, 7.3), view: 'street', z: .35, deliver: true,
    d: [novo ? 'Produto novo conferido e embalado como no treinamento de proteção; entrega com montagem, se contratada.' : d === 'reparo' ? 'Item reparado passa por inspeção de saída e é reentregue na mesma janela combinada.' : 'Item volta embalado, com laudo explicando a improcedência.', 'O cliente assina o aceite no app; na troca, o item defeituoso fica no CD (já recolhido).', 'Depois da entrega o caminhão faz o retorno em U na via e volta ao CD.'] };
}
