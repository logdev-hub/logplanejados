// Conteúdo unificado das três apresentações (001 = TUT-QLD-003, 002 = explicação prática, 003 = guia operacional)
// Coordenadas "w" estão em metros no espaço da maquete; "p" são frações do volume da peça em embalagem.

export const SRC = {
  t: 'Treinamento TUT-QLD-003',
  p: 'Explicação prática',
  g: 'Guia operacional',
};

export const VIEWS = {
  room:    { pos: [3.9, 2.9, 4.7],  tgt: [-0.25, 0.95, -0.15] },
  bench:   { pos: [0.5, 1.45, 3.45], tgt: [0.45, 0.62, 1.4] },
  station: { pos: [4.0, 2.3, 4.7], tgt: [0.9, 1.0, 1.2] },
  truck:   { pos: [5.3, 2.3, 6.3],  tgt: [5.3, 0.85, -0.05] },
};

// 8 materiais M1–M8
export const MATERIALS = [
  { id: 'M1', n: 'Cantoneira L', f: 'Protege aresta e duas faces', ex: 'Cantoneira de papelão. Aplicada de forma contínua nas arestas e bordas longas. Desvio máximo de posição: ≤ 5 mm.', where: 'Arestas e bordas longas' },
  { id: 'M2', n: 'Canto EPS', f: 'Absorve impacto nos vértices', ex: 'Canto de espuma (EPS) que amortece batidas. Módulo A recebe 8 cantos; painel B recebe 4.', where: 'Vértices (cantos)' },
  { id: 'M3', n: 'Manta PE', f: 'Reduz atrito e pequenos choques', ex: 'Manta de proteção que evita riscos na superfície. Espessura de referência: 3,0 ± 0,5 mm.', where: 'Faces decoradas e laterais' },
  { id: 'M4', n: 'Papelão', f: 'Cobertura e distribuição de esforço', ex: 'Cobre e separa as faces. Também vai entre dois módulos empilhados na carga.', where: 'Faces, entre módulos empilhados' },
  { id: 'M5', n: 'Stretch', f: 'Une as camadas, protege de poeira e umidade', ex: 'Plástico stretch. Sobreposição ≥ 50% em cada volta e ≥ 3 camadas em bordas e vértices.', where: 'Volume inteiro' },
  { id: 'M6', n: 'Fitas', f: 'Fixam sobre filme ou papelão', ex: 'A fita adesiva NUNCA encosta direto no acabamento: sempre sobre filme stretch ou papelão.', where: 'Sobre o stretch / papelão' },
  { id: 'M7', n: 'Calço EPS', f: 'Eleva do piso e evita arrasto', ex: 'Afasta a peça do chão úmido e ajuda no apoio. Todos os volumes seguem sobre calços.', where: 'Base do volume e da carga' },
  { id: 'M8', n: 'Etiquetas', f: 'Identifica volume e orienta manuseio', ex: 'Pedido/OP, item e volume (ex.: 1/3) mais pictogramas: frágil, este lado para cima, não empilhar.', where: 'Face visível do volume' },
];

// Matriz de risco (valores G e P ilustrativos; os limiares N1/N2/N3 vêm do treinamento)
export const ZONES = {
  A: [
    { id: 'front', n: 'Frente (portas e ferragens)', g: 5, p: 4, why: 'É a face que o cliente vê: portas, puxadores e acabamento.' },
    { id: 'vert',  n: '8 vértices (cantos)', g: 5, p: 3, why: 'Cantos lascam com qualquer batida de quina.' },
    { id: 'back',  n: 'Traseira (fundo de 3 mm)', g: 3, p: 3, why: 'O fundo fino de 3 mm fura ou amassa, mas fica escondido.' },
    { id: 'side',  n: 'Laterais', g: 3, p: 3, why: 'Ficam expostas ao atrito lateral na carga.' },
    { id: 'top',   n: 'Topo e base', g: 4, p: 3, why: 'Recebem empilhamento (topo) e apoio no piso (base).' },
  ],
  B: [
    { id: 'front', n: 'Face decorada', g: 5, p: 4, why: 'Superfície visível da porta/painel: risco aqui é defeito de aparência.' },
    { id: 'edge',  n: 'Bordas longas (fita de borda)', g: 5, p: 3, why: 'A fita de borda descola ou lasca com facilidade.' },
    { id: 'tops',  n: 'Topos finos', g: 4, p: 4, why: 'Topos finos quebram e esborcinam em qualquer impacto.' },
    { id: 'vert',  n: 'Vértices', g: 5, p: 3, why: 'Cantos de peça fina lascam com facilidade.' },
    { id: 'back',  n: 'Verso', g: 3, p: 3, why: 'Face não decorada: menor gravidade.' },
  ],
};
export const lvl = r => (r >= 15 ? 3 : r >= 8 ? 2 : 1);
export const LVL_COLOR = { 1: 0x7a9c85, 2: 0xbb9a68, 3: 0xa94d4e };
export const LVL_PROT = {
  1: 'Proteção básica: stretch e identificação.',
  2: 'Proteção intermediária: manta M3 ou papelão M4 + stretch.',
  3: 'Proteção máxima: canto M2, aresta M1, manta M3 + papelão M4 e 3 camadas de stretch.',
};

// Passos de embalagem (unificação dos 3 documentos)
export const PACK_STEPS = [
  { k: 'Preparar e limpar', mat: [], src: 'Passo 1', do: ['Retire pó, cavacos e resíduos da peça.', 'Apoie sobre bancada limpa, plana e forrada.', 'Confira a ficha (FIQ) e retire itens soltos.'], chk: 'Peça limpa, seca e conferida com a ficha.' },
  { k: 'Cantos e calços', mat: ['M2', 'M7'], src: 'Passo 2', do: ['Módulo A: 8 cantos de EPS (M2) em todos os vértices.', 'Painel B: 4 cantos de EPS + 2 calços (M7) para tirar do piso.'], chk: 'Nenhum vértice descoberto.' },
  { k: 'Cantoneiras', mat: ['M1'], src: 'Passo 3', do: ['Encaixe as cantoneiras (M1) nas arestas.', 'Em painéis, proteja as bordas longas de forma contínua.'], chk: 'Desvio de posição da cantoneira ≤ 5 mm.' },
  { k: 'Cobrir faces', mat: ['M3', 'M4'], src: 'Passo 4', do: ['Aplique a manta (M3) e o papelão (M4) conforme a matriz de risco.', 'A cobertura precisa ser completa: sem face exposta.'], chk: 'Manta M3 com 3,0 ± 0,5 mm; nenhuma face descoberta.' },
  { k: 'Fixar componentes', mat: ['M6'], src: 'Passo 5', do: ['Portas fechadas, ferragens e peças soltas presas sobre o papelão.', 'Use fita sobre papelão: nunca sobre o acabamento.'], chk: 'Nada se move ao balançar a peça.' },
  { k: 'Envolver com stretch', mat: ['M5'], src: 'Passo 6', do: ['Dê voltas com sobreposição ≥ 50%.', 'Faça 3 camadas nas bordas e nos vértices.'], chk: 'Sobreposição ≥ 50%; ≥ 3 camadas em bordas e vértices.' },
  { k: 'Fita e etiqueta', mat: ['M6', 'M8'], src: 'Passo 7', do: ['Feche com fita sobre o filme/papelão.', 'Etiqueta: pedido/OP, item, volume (1/3) e pictogramas.'], chk: 'Quem recebe identifica pedido e volume sem abrir.' },
  { k: 'Verificar', mat: [], src: 'Passo 8', do: ['Preencha a ficha FIQ do volume.', 'Teste de suspensão de 5 segundos: nada pode se deslocar.'], chk: 'Sem deslocamento em 5 s → volume pronto.' },
];

export const MEASURES = [
  { id: 'stretch', t: 'Stretch: sobreposição', v: '≥ 50%', d: 'Cada volta cobre pelo menos metade da anterior.' },
  { id: 'layers', t: 'Bordas e vértices', v: '≥ 3 camadas', d: 'Reforço de stretch onde a quina é mais exposta.' },
  { id: 'manta', t: 'Manta M3', v: '3,0 ± 0,5 mm', d: 'Espessura dentro da faixa de tolerância.' },
  { id: 'cant', t: 'Cantoneira', v: 'desvio ≤ 5 mm', d: 'Posição correta na aresta, sem folga nem torção.' },
  { id: 'cinta', t: 'Afundamento sob cinta', v: '≤ 2 mm', d: 'A cinta não pode marcar nem deformar a embalagem.' },
  { id: 'susp', t: 'Suspensão 5 s', v: 'sem deslocar', d: 'Ao levantar, nada se solta ou escorrega.' },
];

export const CHK10 = [
  'Pedido / OP identificado corretamente',
  'Quantidade de volumes confere com a relação do pedido',
  'Embalagem íntegra, seca e sem aberturas',
  'Quinas e superfícies protegidas',
  'Componentes e ferragens fixados e identificados',
  'Peso distribuído e volumes estáveis',
  'Amarração firme, sem pressionar as peças',
  'Documentação acompanha o pedido',
  'Fotos registradas antes da saída',
  'Responsável conferiu e assinou',
];

export const QUIZ = [
  { q: 'Qual a ordem correta de carga no veículo?', o: ['Painéis B primeiro, módulos A por último', 'Módulos A primeiro (entrega por último), depois painéis B e ferragens', 'Ferragens primeiro, para ficarem no fundo'], a: 1, f: 'A carga segue a ordem inversa da entrega; ferragens ficam junto à porta para sair primeiro.' },
  { q: 'Onde a fita adesiva pode encostar?', o: ['Direto no acabamento, se for fita de baixa aderência', 'Somente sobre filme stretch ou papelão', 'Em qualquer ponto, desde que seja removida rápido'], a: 1, f: 'Fita nunca encosta direto no acabamento: sempre sobre filme ou papelão.' },
  { q: 'Qual a sobreposição mínima do stretch?', o: ['10%', '25%', '50% (e 3 camadas em bordas e vértices)'], a: 2, f: 'Sobreposição ≥ 50% e ≥ 3 camadas nas bordas e vértices.' },
  { q: 'Risco = G × P = 16. Qual o nível?', o: ['N1', 'N2', 'N3'], a: 2, f: 'N1: < 8 · N2: 8–14 · N3: ≥ 15. Com 16, é N3: proteção máxima.' },
  { q: 'Durante a conferência surge 1 não conformidade. O que fazer?', o: ['Liberar e avisar o motorista', 'Refazer e reinspecionar; se houver dano ou reincidência, abrir RNC', 'Amostrar outro volume'], a: 1, f: '1+ NC → refazer e reinspecionar. Dano ou reincidência → RNC + causa (6M) + ação. A conferência é 100% dos volumes.' },
];

const R = (...a) => a; // atalho

export const STAGES = [
  /* ───────────────────────── 0 ───────────────────────── */
  {
    id: 'visao', short: 'Visão geral', kicker: 'Etapa 0 · Missão', title: 'O móvel pronto precisa chegar inteiro',
    src: ['t', 'p', 'g'], view: 'room', focus: [], pack: null,
    intro: 'Esta maquete de quarto planejado é o nosso <b>pedido</b>. Cada armário, porta e painel vira um ou mais <b>volumes</b> que passam pelo mesmo caminho: <b>proteger → fechar e identificar → carregar e conferir</b>. Toque nos pontos numerados da maquete (ou use o modo automático) para percorrer tudo.',
    widget: 'overview',
    hs: [
      { t: 'O pedido: um quarto planejado inteiro', s: 'Cada peça da maquete vira volume. Todos seguem o mesmo método.', w: R(0.1, 1.05, -1.18), focus: ['armario_6_portas'], z: .45,
        d: ['O armário de 6 portas, as colunas, o armário de ponte sobre a cama e o painel lateral são exemplos do que será expedido.', 'Cada item tem riscos diferentes: por isso a proteção não é igual para tudo.'] },
      { t: 'Método em três movimentos', s: 'Proteger por face → fechar e identificar → carregar e conferir.', w: R(-1.43, 1.8, -0.1), focus: ['armario_ponte', 'cabeceira'], z: .45,
        d: ['<b>1 · Proteger por face:</b> cantos, arestas, faces e filme.', '<b>2 · Fechar e identificar:</b> fita, etiqueta e ficha do volume.', '<b>3 · Carregar e conferir:</b> carga travada e verificação final de todos os volumes.'],
        tip: 'A proteção só funciona se a carga também estiver bem organizada.' },
      { t: 'Objetivo: entregar como saiu da fábrica', s: 'Sem riscos, lascamentos, amassados ou empenos.', w: R(-0.25, 0.75, 0), focus: ['cama', 'colchao', 'podio'], z: .4,
        d: ['O objetivo é o cliente receber o móvel nas <b>mesmas condições</b> em que saiu da fábrica.', 'Proteger é evitar prejuízo, retrabalho e reclamações.'] },
      { t: 'Como navegar', s: 'Clique nos pontos, gire a maquete e use o modo automático.', w: R(1.2, 0.05, 1.0), focus: ['piso'], z: .2,
        d: ['Arraste para girar, role para aproximar.', 'No rodapé, <b>Automático</b> narra a apresentação inteira; <kbd>←</kbd> <kbd>→</kbd> navegam.', 'Cada etapa tem um simulador ou checklist para praticar.'] },
    ],
  },
  /* ───────────────────────── 1 ───────────────────────── */
  {
    id: 'riscos', short: 'Riscos', kicker: 'Etapa 1 · Por que proteger', title: 'O que precisamos evitar?',
    src: ['t', 'p', 'g'], view: 'room', focus: [], pack: null,
    intro: 'Antes de embalar, pense nos danos que podem acontecer durante o <b>manuseio, armazenamento e transporte</b>. Cada ponto da maquete mostra um tipo de dano e onde ele aparece.',
    widget: 'risks',
    hs: [
      { t: 'Umidade', s: 'Inchaço, manchas e danos ao MDF.', w: R(0.3, 0.03, 0.95), focus: ['piso'], z: .45,
        d: ['MDF absorve água e incha, principalmente nos topos e bordas.', 'Piso úmido ou molhado do galpão ou do veículo estraga a base da peça.'],
        tip: 'Regra: não apoie diretamente em piso úmido. Use calços e confira o piso do veículo.' },
      { t: 'Arranhões', s: 'Atrito entre peças, ferramentas ou superfícies sujas.', w: R(0.35, 1.05, -1.17), focus: ['armario_6_portas_porta', 'armario_6_portas_puxador'], z: .5,
        d: ['Portas riscadas são o dano mais visível para o cliente.', 'Poeira e cavacos sobre a peça viram lixa durante o transporte.'],
        tip: 'Limpe a peça antes de cobrir e separe as faces com manta ou papelão.' },
      { t: 'Queda e impacto', s: 'Quebra de quinas, lascas e peças amassadas.', w: R(-1.4, 2.1, -1.25), focus: ['armario_canto'], z: .55,
        d: ['Os 8 vértices de um módulo são os pontos mais sensíveis a lascamento.', 'Um tombo curto já quebra a quina de uma peça pronta.'],
        warn: 'Cantos lascados exigem conserto ou troca da peça: atraso e custo extra.' },
      { t: 'Compressão', s: 'Peso excessivo deformando portas e painéis.', w: R(1.8, 1.0, -1.6), focus: ['coluna_c'], z: .55,
        d: ['Colunas e nichos com fundo fino (3 mm) furam ou empenam sob peso.', 'Empilhar sem papelão de distribuição concentra o esforço em poucos pontos.'],
        tip: 'Nunca coloque peso sobre superfícies frágeis. Entre dois módulos empilhados: papelão M4.' },
      { t: 'Movimentação incorreta', s: 'Arrastar, tombar ou apoiar de forma instável.', w: R(-1.38, 1.05, 1.0), focus: ['armario_2_portas'], z: .5,
        d: ['Arrastar uma peça sobre outra risca as duas.', 'Apoios instáveis fazem a peça tombar ou empenar pelo peso próprio.'],
        tip: 'Regra simples: não arraste as peças. Levante e apoie em bancada forrada.' },
      { t: 'Bordas descoladas', s: 'Fita de borda soltando em peças longas.', w: R(-1.43, 1.47, 0.35), focus: ['armario_ponte'], z: .55,
        d: ['A fita de borda de peças longas e finas é vulnerável a bater e a atritar.', 'Por isso as bordas longas recebem cantoneira contínua (M1).'] },
    ],
  },
  /* ───────────────────────── 2 ───────────────────────── */
  {
    id: 'tipos', short: 'Tipo A × B', kicker: 'Etapa 2 · Conheça a peça', title: 'Dois tipos de móvel, duas proteções',
    src: ['t', 'p'], view: 'room', focus: [], pack: null,
    intro: 'Não use a mesma embalagem para tudo. O <b>Módulo A</b> é uma caixa montada; o <b>Painel B</b> é uma peça longa e fina. Avalie o risco de cada face antes de embalar.',
    widget: 'types',
    hs: [
      { t: 'Tipo A · Módulo / balcão', s: 'Uma caixa montada: 8 vértices, arestas, portas e ferragens.', w: R(-1.38, 1.9, 1.0), focus: ['armario_2_portas'], z: .55,
        d: ['Peça simulada: <b>800 × 720 × 550 mm · 32 kg</b>.', 'Proteja os <b>8 cantos</b>, as arestas, as portas e as ferragens.', 'A frente (portas) e os 8 vértices são as áreas críticas (N3).'] },
      { t: 'Fundo fino de 3 mm', s: 'A traseira do módulo é frágil e fica escondida.', w: R(1.8, 1.4, -1.78), focus: ['coluna_c_fundo'], z: .55,
        d: ['O fundo de 3 mm fura com facilidade se algo apoiar ou bater nele.', 'Ele fica na traseira (N2), mas exige cobertura completa com manta/papelão.'] },
      { t: 'Tipo B · Porta alta / painel', s: 'Longa e fina: bordas, topos e flexão pelo peso próprio.', w: R(-1.13, 1.05, -1.17), focus: ['armario_6_portas_porta_1'], z: .55,
        d: ['Peça simulada: <b>2100 × 600 × 18 mm · 16 kg</b>.', 'Tem fita de borda e topos finos.', 'Pode <b>flexionar pelo peso próprio</b> se apoiada errado: apoie em calços e transporte em pé.'] },
      { t: 'Painel lateral', s: 'Outro exemplo de tipo B: grande face e bordas longas.', w: R(-1.7, 1.2, -0.86), focus: ['lateral_escura'], z: .55,
        d: ['A face decorada e as bordas longas são o ponto crítico.', 'Aplique cantoneira contínua nas bordas e manta/papelão nas faces.'],
        tip: 'Pergunta de campo: onde esta peça pode bater, riscar ou quebrar? Proteja ali.' },
    ],
  },
  /* ───────────────────────── 3 ───────────────────────── */
  {
    id: 'materiais', short: 'Materiais', kicker: 'Etapa 3 · Materiais M1–M8', title: 'Cada material tem uma função',
    src: ['t', 'p'], view: 'bench', focus: ['__none__'], pack: null, show: { bench: true },
    intro: 'Na bancada estão os oito materiais do kit de proteção. Toque em cada um para ver <b>para que serve</b>, <b>onde aplicar</b> e <b>qual a medida de controle</b>.',
    widget: 'materials',
    hs: MATERIALS.map((m, i) => ({
      t: `${m.id} · ${m.n}`, s: m.f, bench: i, mat: i, z: .5,
      d: [m.ex, `<b>Onde:</b> ${m.where}.`],
    })),
  },
  /* ───────────────────────── 4 ───────────────────────── */
  {
    id: 'matriz', short: 'Matriz de risco', kicker: 'Etapa 4 · Priorize', title: 'Matriz de risco: priorize as áreas críticas',
    src: ['t'], view: 'station', focus: ['__none__'], pack: 0, heat: true, show: { station: true },
    intro: 'O risco de cada área é <b>Gravidade (G) × Probabilidade (P)</b>. Quanto maior o resultado, mais proteção. Escolha o tipo de peça e ajuste G e P: as áreas mudam de cor em tempo real.',
    widget: 'matrix',
    hs: [], // gerado conforme o tipo de peça (ver app.js)
  },
  /* ───────────────────────── 5 ───────────────────────── */
  {
    id: 'embalar', short: 'Embalar', kicker: 'Etapa 5 · Aplicação da proteção', title: 'Embale em 8 passos, sem pular nenhum',
    src: ['t', 'p', 'g'], view: 'station', focus: ['__none__'], pack: 0, show: { station: true },
    intro: 'Siga a ordem para não deixar faces ou cantos descobertos. A cada passo, a proteção é <b>construída sobre a peça 3D</b>. Escolha o tipo de peça e avance.',
    widget: 'pack',
    hs: [], // gerado a partir de PACK_STEPS
  },
  /* ───────────────────────── 6 ───────────────────────── */
  {
    id: 'carga', short: 'Carregar', kicker: 'Etapa 6 · Carregamento e travamento', title: 'Carga na ordem inversa da entrega',
    src: ['t', 'p', 'g'], view: 'truck', focus: ['__none__'], pack: null, show: { truck: true },
    intro: 'Quem entra primeiro no baú sai por último. Observe a carga sendo montada e use o simulador para praticar a ordem correta.',
    widget: 'load',
    hs: [
      { t: '1 · Módulos A primeiro', s: 'Entram primeiro (entregues por último). Máximo 2 níveis, com M4 entre eles.', w: R(6.75, 1.0, 0), load: 1, z: .55,
        d: ['Posicione os módulos no fundo do baú, bem apoiados sobre calços.', 'Empilhe no <b>máximo 2 níveis</b> e coloque <b>papelão M4</b> entre eles.', 'Distribua o peso: pesados embaixo.'] },
      { t: '2 · Painéis B em pé', s: 'Encostados na lateral, sobre calços e travados.', w: R(5.05, 1.2, -0.8), load: 2, z: .55,
        d: ['Painéis e portas altas vão <b>em pé</b>, encostados na lateral do baú.', 'Apoie sobre calços e trave para não tombar nem flexionar.'] },
      { t: '3 · Ferragens junto à porta', s: 'Volumes pequenos perto da saída: saem primeiro.', w: R(3.75, 0.3, 0.55), load: 3, z: .55,
        d: ['Caixas de ferragens e peças pequenas ficam perto da porta do baú.', 'Todas identificadas por etiqueta (pedido / volume).'] },
      { t: '4 · Cintas sobre protetores', s: 'Cinta de 50 mm sobre cantoneiras, nunca sobre o acabamento.', w: R(6.6, 1.56, 0), load: 4, z: .5,
        d: ['Cintas de <b>50 mm</b> passam sobre cantoneiras ou protetores.', 'Afundamento máximo sob a cinta: <b>≤ 2 mm</b>.'],
        warn: 'Nunca passe cinta sobre porta ou acabamento.' },
      { t: '5 · Teste de empurrar', s: 'Piso seco, tudo sobre calços, vãos preenchidos, nada se move.', w: R(5.3, 1.1, 0.9), load: 5, z: .45,
        d: ['Confira: <b>piso seco</b> · todos os volumes <b>sobre calços</b> · <b>vãos preenchidos</b>.', 'Empurre a carga: se algo se mexe, trave de novo antes de sair.'] },
    ],
  },
  /* ───────────────────────── 7 ───────────────────────── */
  {
    id: 'conferencia', short: 'Conferir', kicker: 'Etapa 7 · Conferência final', title: 'Só libera se estiver conforme',
    src: ['t', 'g'], view: 'station', focus: ['__none__'], pack: 8, strap: true, show: { station: true },
    intro: 'Todos os volumes são verificados, <b>sem amostragem</b>. Meça cada ponto-chave na peça 3D e use o simulador para decidir: aprovado para a doca ou refazer.',
    widget: 'inspect',
    hs: [
      { t: 'Stretch: sobreposição ≥ 50%', s: 'Cada volta cobre ao menos metade da anterior.', p: R(.55, .15, 0), z: .6, m: 'stretch', d: ['Verifique visualmente as emendas do filme.', 'Voltas muito espaçadas deixam faixas expostas à umidade e ao atrito.'] },
      { t: 'Bordas e vértices: ≥ 3 camadas', s: 'Reforço de stretch onde as quinas são mais expostas.', p: R(.52, .5, .5), z: .65, m: 'layers', d: ['Conte as camadas no vértice: mínimo de 3.'] },
      { t: 'Manta M3: 3,0 ± 0,5 mm', s: 'Espessura dentro da faixa.', p: R(.55, -.1, .1), z: .6, m: 'manta', d: ['Meça a espessura sob a face frontal: de 2,5 a 3,5 mm.'] },
      { t: 'Cantoneira: desvio ≤ 5 mm', s: 'Posição correta na aresta.', p: R(.5, .0, -.5), z: .65, m: 'cant', d: ['A cantoneira deve cobrir a aresta, sem folga nem torção.'] },
      { t: 'Afundamento sob cinta ≤ 2 mm', s: 'A cinta não pode marcar a embalagem.', p: R(.55, .3, 0), z: .6, m: 'cinta', d: ['Cinta de 50 mm sobre cantoneira; meça o afundamento sob a cinta.'] },
      { t: 'Suspensão de 5 segundos', s: 'Levante o volume: nada pode se deslocar.', p: R(0, .5, 0), z: .5, m: 'susp', test: true, d: ['Levante o volume por 5 segundos.', 'Se algo escorregar, soltar ou mover: não conforme.'], tip: 'Use o botão “Teste de suspensão” no painel para ver a simulação.' },
    ],
  },
  /* ───────────────────────── 8 ───────────────────────── */
  {
    id: 'falhas', short: 'Falhou? Registre', kicker: 'Etapa 8 · Não conformidade e fechamento', title: 'Encontrou um problema? Não libere ainda',
    src: ['t', 'g'], view: 'station', focus: ['__none__'], pack: 8, show: { station: true },
    intro: 'A conferência só termina quando <b>todos os itens estão corretos</b>. Se algo falhar: <b>pare, registre, avise e corrija</b>. No fim, teste o que aprendeu.',
    widget: 'close',
    hs: [
      { t: '1 · PARE', s: 'Interrompa a liberação.', p: R(.5, .35, .5), z: .5, d: ['Pare se houver dano, falta de identificação, embalagem aberta ou carga instável.', 'Volume instável, mal apoiado ou com embalagem danificada <b>não segue</b>.'] },
      { t: '2 · REGISTRE', s: 'Fotografe e anote pedido, volume e item.', p: R(.55, .25, .1), z: .55, d: ['Fotografe o problema.', 'Anote pedido, volume e item afetado.', 'Dano ou reincidência: abra a <b>RNC</b> com causa (6M) e ação.'] },
      { t: '3 · AVISE E CORRIJA', s: 'Comunique, refaça e confira de novo.', p: R(0, -.3, .55), z: .5, d: ['Comunique o responsável.', 'Refaça a proteção ou a amarração e <b>reinspecione</b> o volume.'] },
      { t: 'Lembre-se', s: 'Quem recebe precisa identificar, reconhecer e perceber se chegou íntegro.', p: R(.55, .0, -.3), z: .5, d: ['Quem recebe o volume precisa conseguir <b>identificar o pedido</b>, <b>reconhecer cada embalagem</b> e <b>perceber se ela chegou íntegra</b>.', 'Mensagem final: <b>proteger corretamente, travar e conferir antes de sair</b>.'] },
    ],
  },
];
