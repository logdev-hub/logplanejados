import { MODS, EXT_PRE, FIN, money, money0, num, clock } from './model.js';
import { ST } from './scene.js';

export const SRC = { p: 'Projeto do cliente', b: 'BOM', r: 'Roteiro', q: 'Qualidade', c: 'Custos', s: 'Sequenciamento' };
const R = (...a) => a;
export const modPre = k => MODS.find(m => m.k === k).pre;
export const allMod = MODS.flatMap(m => m.pre);

export const VIEWS = {
  room: { pos: [4.0, 2.9, 4.8], tgt: [-.25, .95, -.15] },
  show: { pos: [3.9, 2.5, 9.0], tgt: [.3, .85, 4.3] },
  sheet: { pos: [1.9, 5.2, 8.6], tgt: [.3, .5, 4.3] },
  gantt: { pos: [22.5, 19, 17], tgt: [22.5, 0, 1] },
};
export const stView = (k, wide = 0) => ({ pos: [ST[k][0] + 3.6 + wide, 4.4 + wide * .4, 9.6 + wide], tgt: [ST[k][0], 1.0, .3] });

// Operações do chão de fábrica (premissas didáticas editáveis em model.js)
export const OPS = {
  corte: {
    n: 'Corte das chapas', st: 'corte', res: 'saw', maq: 'Seccionadora (ou CNC de corte) com lâmina de 300 mm', crew: 'Operador de seccionadora + auxiliar', rateKeys: ['cut', 'aux'],
    in: ['Chapas MDF 18 mm Nogueira e Cerejeira', 'Chapa de fundo 3 mm', 'Plano de corte impresso', 'Etiquetas de peça'],
    params: [['Largura do corte (kerf)', '4 mm'], ['Tolerância dimensional', '±0,5 mm'], ['Esquadro (diagonais)', '≤ 1 mm de diferença'], ['Lascamento', 'ausente na face visível']],
    steps: ['Conferir a ordem de produção (OP) e o plano de corte da chapa.', 'Selecionar a chapa certa (acabamento e lote) e posicionar no esquadro da máquina.', 'Cortar a primeira peça e parar para a inspeção de 1ª peça (Q2).', 'Cortar o restante da chapa seguindo as passadas do plano.', 'Etiquetar cada peça: módulo, código, bordas a fitar.', 'Separar as sobras úteis (retalho) e identificar para reaproveitamento.'],
    gate: ['Q2 · Primeira peça aprovada', ['Medir comprimento e largura com trena/paquímetro (±0,5 mm).', 'Conferir esquadro pelas diagonais (diferença ≤ 1 mm).', 'Verificar lascamento na face visível.', 'Conferir o sentido do veio conforme o plano.', 'Peça etiquetada com módulo, código e bordas.'], 'Ajustar a máquina, descartar a peça e refazer; registrar o refugo.'],
    why: 'Erro de corte vira peça jogada fora: material, tempo de máquina e de pessoas já consumidos.',
  },
  fita: {
    n: 'Aplicação de fita de borda', st: 'fita', res: 'edge', maq: 'Coladeira de bordas com cola EVA (refilo e raspagem)', crew: 'Operador de coladeira + auxiliar de retirada', rateKeys: ['edge', 'aux'],
    in: ['Fita de borda 0,45 mm (corpos) e ABS 1 mm (portas)', 'Cola EVA', 'Produto de limpeza', 'Peças cortadas e etiquetadas'],
    params: [['Temperatura da cola EVA', 'conforme ficha (≈ 180–200 °C)'], ['Pressão dos roletes', 'uniforme em toda a borda'], ['Sobra de fita no topo', '≤ 0,3 mm após refilo'], ['Cola aparente', 'nenhuma na linha de junta']],
    steps: ['Limpar a coladeira e conferir a temperatura da cola.', 'Carregar a fita do acabamento correto (Nogueira ou Cerejeira).', 'Passar a primeira peça e conferir colagem e refilo (Q3).', 'Fitar as demais peças alternando as bordas conforme a etiqueta.', 'Retocar cantos e remover excesso de cola com produto de limpeza.', 'Empilhar com proteção entre as faces.'],
    gate: ['Q3 · Qualidade da borda', ['Fita colada em todo o comprimento (teste da unha).', 'Sem folga, bolha ou cola aparente.', 'Refilo e raspagem sem queimar a fita.', 'Cantos arredondados de forma uniforme.', 'Fita no acabamento e na borda indicada na etiqueta.'], 'Refazer a borda da peça; registrar quantidade de peças refeitas.'],
    why: 'Fita descolando é o defeito mais visível ao cliente e o mais caro de corrigir depois da montagem.',
  },
  furo: {
    n: 'Furação e usinagem', st: 'furo', res: 'cnc', maq: 'CNC furadeira (Sistema 32) com cabeçote múltiplo', crew: 'Operador de CNC', rateKeys: ['cnc'],
    in: ['Peças fitadas', 'Programa de furação (CAM)', 'Brocas Ø5 e Ø8, fresa de copo Ø35'],
    params: [['Furos do Sistema 32', 'passo de 32 mm'], ['Copa da dobradiça', 'Ø35 mm, profundidade ≈ 12–13 mm'], ['Posição dos furos', '±0,3 mm do desenho'], ['Fundo (rebaixo)', 'sem atravessar a face visível']],
    steps: ['Carregar o programa da OP e conferir o código das peças.', 'Fixar a peça na mesa e zerar a máquina.', 'Furar a primeira peça e conferir com gabarito (Q4).', 'Usinar o restante: laterais, divisórias, prateleiras e portas.', 'Soprar o pó e agrupar o kit do módulo.', 'Registrar o desgaste da broca e a troca preventiva.'],
    gate: ['Q4 · Furação conforme', ['Gabarito encaixa em todos os furos.', 'Copas das dobradiças na profundidade correta.', 'Furos do Sistema 32 alinhados e sem lascamento.', 'Peça espelhada (direita/esquerda) conferida.', 'Kit do módulo completo, sem peça faltando.'], 'Peça com furo fora de posição vai para análise: reparo com cavilha/massa ou refugo.'],
    why: 'Furo errado trava a montagem: porta desalinhada e retrabalho no final da linha.',
  },
  monta: {
    n: 'Pré-montagem e montagem', st: 'monta', res: 'asm', maq: 'Bancada de montagem, parafusadeiras e prensas de esquadro', crew: 'Montador (1 por módulo)', rateKeys: ['asm'],
    in: ['Kit de peças do módulo', 'Cavilhas e cola PVA', 'Parafusos confirmat', 'Dobradiças, puxadores e pés', 'Fundo 3 mm e pregos'],
    params: [['Esquadro da caixa', 'diagonais ≤ 2 mm de diferença'], ['Folga entre portas', '2 a 3 mm uniforme'], ['Alinhamento das portas', '≤ 1 mm no plano'], ['Fixação do fundo', 'esquadra a caixa']],
    steps: ['Conferir o kit do módulo contra a lista (BOM).', 'Montar a caixa: laterais + base + travessas/topo (cavilha + cola + confirmat).', 'Encaixar a divisória, quando houver.', 'Instalar as prateleiras (suportes na altura).', 'Fixar o fundo de 3 mm esquadrejando a caixa.', 'Instalar as portas e regular dobradiças.', 'Fixar puxadores, pés e suportes de parede.', 'Inspeção de esquadro e folgas (Q5).'],
    gate: ['Q5 · Esquadro e folgas', ['Diagonais da caixa com diferença ≤ 2 mm.', 'Folga entre portas de 2 a 3 mm.', 'Portas alinhadas e fechando sem atrito.', 'Pés/regulagem nivelados.', 'Sem sujeira de cola nem marcas de ferramenta.'], 'Regular ferragens; se persistir, desmontar parcialmente e corrigir.'],
    why: 'É a etapa que mais consome horas de pessoas: cada minuto de retrabalho aqui custa mais que no corte.',
  },
};
export const GATES = ['Q1 · Recebimento', 'Q2 · 1ª peça', 'Q3 · Borda', 'Q4 · Furação', 'Q5 · Montagem', 'Q6 · Final (FIQ)', 'Q7 · Expedição'];
export const FAIL_MULT = [1, 2, 5, 10, 20, 40]; // custo relativo de achar o defeito mais tarde (regra didática)

export const QUIZ = [
  { q: 'O que transforma o projeto do cliente em lista de compras e peças a cortar?', o: ['A ordem de entrega', 'A BOM (lista de materiais) explodida por módulo', 'O orçamento comercial'], a: 1, f: 'A BOM detalha peças, ferragens, fita e insumos de cada módulo; dela saem a compra, o plano de corte e o roteiro.' },
  { q: 'Subir a utilização da chapa de 70% para 80% reduz principalmente…', o: ['O custo de MDF perdido na sobra', 'O tempo de montagem', 'A margem do cliente'], a: 0, f: 'Menos sobra de chapa significa menos MDF comprado para a mesma quantidade de peças.' },
  { q: 'Em qual etapa o controle da primeira peça é feito?', o: ['Na montagem', 'No corte (Q2) e antes de seguir com o lote', 'Só na inspeção final'], a: 1, f: 'Inspecionar a 1ª peça antes do lote evita produzir várias peças erradas.' },
  { q: 'Qual a lógica do sequenciamento com recursos finitos?', o: ['Máquinas e pessoas não podem atender duas ordens ao mesmo tempo', 'Todas as ordens começam juntas', 'A fila é aleatória'], a: 0, f: 'A mesma seccionadora (ou montador) só atende um módulo por vez: isso cria fila e define o gargalo.' },
  { q: 'Um defeito de fita encontrado só no cliente custa, em relação ao encontrado na coladeira…', o: ['O mesmo', 'Algumas dezenas de vezes mais', 'Menos, pois está montado'], a: 1, f: 'Quanto mais tarde o defeito é detectado, maior o custo: material, mão de obra, frete e imagem.' },
  { q: 'Para formar o preço de venda a partir do custo, usamos…', o: ['Custo × (1 + margem)', 'Custo ÷ (1 − margem − impostos)', 'Custo + 10%'], a: 1, f: 'Margem e impostos incidem sobre o preço de venda, por isso dividimos por (1 − percentuais).' },
];

export const STAGES = [
  /* 0 */ {
    id: 'brief', short: 'Projeto do cliente', kicker: 'Etapa 0 · Briefing', title: 'O cliente pediu esta cozinha: como a fábrica a transforma em produto?',
    src: ['p'], view: 'room', focus: [], widget: 'brief',
    intro: 'A maquete é o <b>projeto solicitado pelo cliente</b>: uma cozinha com 8 módulos de MDF e itens comprados (eletros, granito, cuba). Vamos percorrer a produção completa: <b>BOM → matéria-prima → plano de corte → corte → fitagem → furação → montagem → inspeção → sequenciamento → custo</b>.',
    hs: [
      { t: 'Escopo: 8 módulos fabricados', s: 'Bases, ilha, aéreos e despensa: são os itens que a fábrica produz.', mod: 'ilha', o: [0, .5, 0], focus: allMod, z: .35,
        d: ['<b>4 bases/ilha</b> em MDF Nogueira e <b>4 aéreos/torre</b> em MDF Cerejeira.', 'Cada módulo vira um <b>kit de peças</b> (laterais, base, prateleiras, fundo, portas) mais ferragens.'] },
      { t: 'Itens de terceiros e comprados', s: 'Geladeira, fogão, coifa, cuba, granito, janela e banquetas não entram na BOM de fabricação.', w: R(-.75, .95, -1.5), focus: EXT_PRE, z: .45,
        d: ['São <b>itens do projeto</b> com compra ou terceirização próprias (pedra, eletros).', 'A fábrica precisa apenas <b>deixar os vãos corretos</b> para recebê-los: medidas de nicho e recortes.'], tip: 'A conferência de vãos com o projeto evita retrabalho na obra.' },
      { t: 'Acabamento Nogueira', s: 'Bases e ilha: caixa e portas em MDF Nogueira.', mod: 'base_c', o: [0, .5, 0], focus: ['base_pia', 'base_c_', 'base_esq', 'ilha_corpo', 'ilha_porta', 'ilha_puxador'], z: .45,
        d: ['Chapa de 18 mm para caixa e portas; fundo de 3 mm branco.', 'Fita Nogueira: 0,45 mm nos corpos e ABS 1 mm nas portas.'] },
      { t: 'Acabamento Cerejeira', s: 'Aéreos e despensa: caixa e portas em MDF Cerejeira.', mod: 'aereo_b', o: [0, 0, 0], focus: ['aereo_', 'despensa'], z: .45,
        d: ['Chapa de 18 mm Cerejeira; fita correspondente.', 'Aéreos levam suporte de fixação na parede; a despensa é uma torre de 2.100 mm.'] },
      { t: 'Da obra ao cliente', s: 'O pedido vira ordem de produção, passa pela fábrica e volta como móvel entregue.', w: R(-.2, .05, 1.0), focus: ['piso'], z: .35,
        d: ['Fluxo: <b>projeto → BOM → compras → corte → fita → furação → montagem → inspeção → embalagem → entrega</b>.', 'Em cada etapa existe um <b>ponto de controle de qualidade</b> (Q1 a Q7).'] },
    ],
  },
  /* 1 */ {
    id: 'bom', short: 'BOM', kicker: 'Etapa 1 · Lista de materiais', title: 'Do projeto à BOM: cada módulo explodido em peças',
    src: ['b', 'p'], view: 'show', focus: ['__none__'], widget: 'bom', exp: true,
    intro: 'A <b>BOM</b> (Bill of Materials) lista tudo que compõe cada módulo: peças de MDF com medidas, fita de borda, ferragens e insumos. Escolha um módulo, arraste o controle de <b>explosão</b> e toque nas peças.',
    hs: [], // dinâmico
  },
  /* 2 */ {
    id: 'mp', short: 'Matéria-prima', kicker: 'Etapa 2 · Compras e recebimento', title: 'Matéria-prima e insumos: o que comprar e como receber',
    src: ['b', 'q'], view: 'st:almox', focus: ['__none__'], widget: 'mp', station: 'almox',
    intro: 'Da BOM sai a <b>necessidade de materiais</b>. Compare com o estoque, gere a lista de compra e, ao receber, faça a <b>inspeção de entrada (Q1)</b>: material fora do padrão não entra na produção.',
    hs: [
      { t: 'Chapas de MDF 18 mm', s: 'Nogueira e Cerejeira: a maior parte do custo de material.', st: 'almox', o: [-.4, .6, -1.9], z: .55, d: (P) => [`Necessidade com plano de corte: <b>${P.nests.NOG.sheets.length} chapas Nogueira</b> e <b>${P.nests.CER.sheets.length} Cerejeira</b> (2.750 × 1.840 mm).`, 'Armazene na horizontal, sobre estrado, em local seco e coberto.'], tip: 'Chapa úmida empena e incha: o recebimento confere umidade e planicidade.' },
      { t: 'Chapa de fundo 3 mm', s: 'Branco, para fundos de todos os módulos.', st: 'almox', o: [-.4, .5, .9], z: .55, d: (P) => [`<b>${P.nests.BR.sheets.length} chapas</b> de 3 mm cobrem os 8 fundos.`, 'O fundo esquadreja a caixa: espessura e planicidade importam.'] },
      { t: 'Fitas de borda', s: 'Rolos por acabamento e espessura.', st: 'almox', o: [1.2, 1.3, 0], z: .55, d: (P) => [`Consumo estimado de fita: <b>${num(P.totTape)} m</b> já com 5% de perda.`, 'Confira largura, espessura e cor do lote contra a chapa.'] },
      { t: 'Ferragens e insumos', s: 'Dobradiças, puxadores, pés, parafusos, cavilhas, cola.', st: 'almox', o: [1.6, 2.35, 0], z: .55, d: (P) => [`Ferragens: <b>${money0(P.mods.reduce((t, x) => t + x.hwCost, 0))}</b> no projeto.`, 'Dobradiças com amortecedor, 2 a 5 por porta conforme a altura.'] },
      { t: 'Q1 · Inspeção de recebimento', s: 'Mede espessura, umidade e empenamento antes de liberar.', st: 'almox', o: [1.3, .95, 2.4], z: .6, d: ['Instrumentos: <b>paquímetro, higrômetro e régua de aço</b>.', 'Use o simulador ao lado para decidir: <b>aceita</b> ou <b>devolve ao fornecedor</b>.'], tip: 'O lote reprovado gera RNC ao fornecedor e é segregado.' },
    ],
  },
  /* 3 */ {
    id: 'nest', short: 'Plano de corte', kicker: 'Etapa 3 · Otimização', title: 'Plano de corte: quantas chapas e quanto sobra?',
    src: ['b', 'r', 'c'], view: 'sheet', focus: ['__none__'], widget: 'nest', sheet: true,
    intro: 'As peças de todos os módulos são <b>encaixadas nas chapas</b> para gastar o mínimo. O plano define quantas chapas comprar e quanto vira <b>sobra</b>. Mude o kerf e a regra de veio e veja o resultado.',
    hs: [
      { t: 'Chapa 2.750 × 1.840 mm', s: 'Cada chapa tem área útil menor por causa do refilo.', show: [-1.1, .3, -.9], z: .5, d: ['Refilo de 10 mm por lado antes do primeiro corte.', 'A chapa é a unidade de compra: pagamos pela chapa inteira, não pelas peças.'] },
      { t: 'Kerf: o corte também consome material', s: 'A lâmina remove ~4 mm a cada passada.', show: [0, .3, 0], z: .5, d: ['O plano deixa espaço de corte (kerf) entre as peças.', 'Mais peças por chapa significa mais cortes e mais material virando pó.'] },
      { t: 'Aproveitamento', s: 'Percentual da chapa que vira peça.', show: [1.0, .3, .8], z: .5, d: (P, S) => [`Chapa em exibição: <b>${num((P.nests[S.nestMat].util) * 100)}%</b> de aproveitamento médio no material.`, 'O restante é sobra: custo que o cliente paga se não for reaproveitada.'], tip: 'Meta didática: ≥ 75% de aproveitamento em MDF 18 mm.' },
      { t: 'Veio e rotação', s: 'Peças com veio visível não podem girar.', show: [-.5, .3, .5], z: .5, d: ['Quando o acabamento tem veio, as peças visíveis seguem o sentido da chapa.', 'Liberar a rotação melhora o aproveitamento, mas só vale para peças sem veio.'] },
      { t: 'Etiqueta de cada peça', s: 'Módulo + código ligam a peça ao BOM.', show: [-.9, .3, .1], z: .55, d: ['Cada peça cortada recebe etiqueta com módulo, código, dimensões e bordas a fitar.', 'É a rastreabilidade que permite montar o kit correto do módulo.'] },
    ],
  },
  /* 4 */ { id: 'corte', short: 'Corte', kicker: 'Etapa 4 · Operação 1', title: 'Corte: do plano de corte às peças', src: ['r', 'q', 'c'], view: 'st:corte', focus: ['__none__'], widget: 'op', op: 'corte', station: 'corte',
    intro: 'A seccionadora executa o plano chapa a chapa. Pessoas, máquina, insumos e tempo estão no cartão da operação; execute a <b>primeira peça (Q2)</b> antes do lote.',
    hs: [
      { t: 'Operador e auxiliar', s: '2 pessoas: uma opera, outra apoia e etiqueta.', st: 'corte', o: [2.2, 1.7, .9], z: .55, d: ['O operador posiciona a chapa e executa as passadas do plano.', 'O auxiliar retira as peças, etiqueta e separa por módulo.'] },
      { t: 'Seccionadora', s: 'Lâmina de 300 mm com régua e esquadro.', st: 'corte', o: [0, 1.6, 0], z: .5, d: (P) => [`Tempo total no projeto: <b>${num(P.mods.reduce((t, x) => t + x.t.saw, 0), 0)} min</b>.`, 'Custo de máquina: depreciação, energia e manutenção por hora.'] },
      { t: 'Peças etiquetadas', s: 'Cada peça sai identificada e vai para a fila da fitagem.', st: 'corte', o: [-1.2, 1.2, -.5], z: .5, d: ['A etiqueta indica módulo e bordas a fitar.', 'Peças de módulos diferentes nunca se misturam no carrinho.'] },
      { t: 'Q2 · Primeira peça', s: 'Mede e aprova antes de cortar o lote.', st: 'corte', o: [1.9, 2.2, 1.5], z: .55, d: ['Esquadro e dimensões dentro de ±0,5 mm.', 'Se reprovar, ajuste e refaça antes de continuar.'], tip: 'O CEP de dimensões (carta X̄-R) nasce destes dados.' },
      { t: 'Sobras e retalhos', s: 'Sobras úteis voltam ao estoque com etiqueta.', st: 'corte', o: [-1.5, .8, 1.3], z: .5, d: (P) => [`Sobra total de MDF: <b>${num((1 - (P.nests.NOG.util * P.nests.NOG.sheets.length + P.nests.CER.util * P.nests.CER.sheets.length) / (P.nests.NOG.sheets.length + P.nests.CER.sheets.length)) * 100)}%</b> das chapas 18 mm.`, 'Retalhos grandes viram peças pequenas de outros projetos.'] },
    ] },
  /* 5 */ { id: 'fita', short: 'Fitagem', kicker: 'Etapa 5 · Operação 2', title: 'Fitagem: acabamento das bordas', src: ['r', 'q', 'c'], view: 'st:fita', focus: ['__none__'], widget: 'op', op: 'fita', station: 'fita',
    intro: 'A coladeira aplica a fita nas bordas visíveis, refila e raspa. Bordas ruins são o defeito mais percebido pelo cliente.',
    hs: [
      { t: 'Coladeira de bordas', s: 'Cola, pressiona, refila e raspa em uma passada.', st: 'fita', o: [0, 1.4, 0], z: .5, d: (P) => [`Tempo total: <b>${num(P.mods.reduce((t, x) => t + x.t.edge, 0), 0)} min</b> para <b>${num(P.totTape)} m</b> de fita.`, 'A velocidade da esteira define quantas peças saem por hora.'] },
      { t: 'Cola EVA', s: 'Temperatura estável garante colagem sem manchas.', st: 'fita', o: [-1.2, 2.0, 0], z: .55, d: ['Cola muito fria não adere; muito quente queima a fita.', 'Limpeza diária do reservatório evita pontos escuros na junta.'] },
      { t: 'Rolos de fita', s: 'Nogueira e Cerejeira, em 0,45 mm e ABS 1 mm.', st: 'fita', o: [1.9, 1.6, .9], z: .55, d: ['Troque o rolo sempre que mudar de módulo/acabamento.', 'Portas usam fita mais espessa (ABS 1 mm) pela exposição.'] },
      { t: 'Peças fitadas', s: 'A borda frontal recebe fita; os cortes ocultos, não.', st: 'fita', o: [.8, 1.4, 0], z: .5, d: ['Só as bordas visíveis recebem fita, o que economiza material.', 'As peças seguem em fila para a furação.'] },
      { t: 'Q3 · Borda', s: 'Teste da unha, luz rasante e conferência da fita certa.', st: 'fita', o: [0, 2.7, 1.6], z: .55, d: ['Checklist visual de colagem, refilo e cantos.', 'Reprovou? Refaça a borda antes de seguir.'] },
    ] },
  /* 6 */ { id: 'furo', short: 'Furação', kicker: 'Etapa 6 · Operação 3', title: 'Furação e usinagem: Sistema 32', src: ['r', 'q', 'c'], view: 'st:furo', focus: ['__none__'], widget: 'op', op: 'furo', station: 'furo',
    intro: 'A CNC fura as peças para cavilhas, prateleiras e dobradiças. A precisão aqui define se as portas vão alinhar na montagem.',
    hs: [
      { t: 'CNC de furação', s: 'Cabeçote múltiplo executa o programa da OP.', st: 'furo', o: [0, 1.9, 0], z: .5, d: (P) => [`Tempo total: <b>${num(P.mods.reduce((t, x) => t + x.t.cnc, 0), 0)} min</b> em <b>${P.mods.reduce((t, x) => t + x.drilled, 0)} peças</b> furadas.`, 'Setup inclui carregar o programa e fixar a primeira peça.'] },
      { t: 'Sistema 32', s: 'Furos a cada 32 mm para prateleiras e ferragens.', st: 'furo', o: [-.5, 1.0, -.25], z: .55, d: ['Padroniza posição de suportes e dobradiças.', 'Erro de 1 mm aqui vira porta desalinhada.'] },
      { t: 'Copa da dobradiça Ø35', s: 'Profundidade controlada para não atravessar a porta.', st: 'furo', o: [.5, 1.0, .25], z: .55, d: ['Profundidade em torno de 12–13 mm numa porta de 18 mm.', 'Fresa afiada evita lascamento da face.'] },
      { t: 'Gabarito de conferência', s: 'Encaixa em todos os furos da primeira peça.', st: 'furo', o: [1.6, 1.2, 1.4], z: .55, d: ['Gabarito de acrílico/metal marca posição dos furos.', 'Se encaixa, libera o lote.'] },
      { t: 'Q4 · Furação conforme', s: 'Primeira peça e amostras ao longo do lote.', st: 'furo', o: [0, 3.0, 1.8], z: .55, d: ['Conferência de posição, profundidade e espelhamento.', 'Registre troca de broca e desgaste.'] },
    ] },
  /* 7 */ { id: 'monta', short: 'Montagem', kicker: 'Etapa 7 · Operação 4', title: 'Montagem: o módulo ganha forma', src: ['r', 'q', 'c'], view: 'st:monta', focus: ['__none__'], widget: 'op', op: 'monta', station: 'monta', asm: true, zoomK: 1.6,
    intro: 'O montador recebe o <b>kit do módulo</b> e monta passo a passo. A peça 3D à direita é montada <b>na ordem real</b>: avance os passos e veja cada peça entrar.',
    hs: [], // dinâmico por passo
  },
  /* 8 */ { id: 'qa', short: 'Inspeção final', kicker: 'Etapa 8 · Qualidade e expedição', title: 'Inspeção final (FIQ): só sai se estiver conforme', src: ['q', 'c'], view: 'st:qa', focus: ['__none__'], widget: 'qa', station: 'qa', qaMod: true, zoomK: 1.6,
    intro: 'Todo módulo passa pela <b>Ficha de Inspeção da Qualidade (FIQ)</b>. Quanto mais cedo um defeito é achado, mais barato: simule o custo de falha por etapa.',
    hs: [
      { t: 'Esquadro e dimensões', s: 'Diagonais e medidas externas do módulo.', qa: [0, .5, .35], z: .5, d: ['Meça as duas diagonais: diferença máxima 2 mm.', 'Compare largura, altura e profundidade com o projeto.'] },
      { t: 'Folgas e alinhamento das portas', s: 'Folga uniforme de 2 a 3 mm entre portas.', qa: [0, .55, .35], z: .5, d: ['Use calibre de folga (lâmina) em três pontos.', 'Portas devem fechar sem atrito e sem bater.'] },
      { t: 'Acabamento visual', s: 'Luz rasante: riscos, manchas de cola, bordas.', qa: [.4, .75, .35], z: .5, d: ['Inspecione com luz inclinada a 45°.', 'Defeitos críticos e maiores reprovam o módulo.'] },
      { t: 'Funcionamento das ferragens', s: 'Abrir e fechar as portas 20 vezes.', qa: [-.4, .6, .35], z: .5, d: ['Dobradiças com amortecedor devem fechar suave.', 'Verifique puxadores firmes e pés regulados.'] },
      { t: 'Registro na FIQ', s: 'Evidência: medições, fotos e decisão.', st: 'qa', o: [1.0, 1.9, -.7], z: .55, d: ['A FIQ guarda o histórico por módulo e lote.', 'Aprovado vira etiqueta e vai para embalagem.'] },
      { t: 'Embalagem e expedição', s: 'Cantoneiras, manta, stretch e etiqueta de volume.', st: 'qa', o: [2.1, 1.1, 2.2], z: .55, d: ['Segue o procedimento de proteção do treinamento TUT-QLD-003: canto EPS, cantoneira, manta, stretch e etiqueta.', 'Q7 confere volumes contra a ordem antes do carregamento.'] },
    ] },
  /* 9 */ { id: 'seq', short: 'Sequenciamento', kicker: 'Etapa 9 · Tempo e recursos', title: 'Sequenciamento: pessoas e máquinas finitas', src: ['s', 'r', 'c'], view: 'gantt', focus: ['__none__'], widget: 'gantt', tokens: true,
    intro: 'Com <b>máquinas e pessoas limitadas</b>, os módulos formam fila. Mude a ordem e o número de montadores e veja prazo, gargalo e ocupação. Os blocos coloridos na fábrica são os módulos em andamento.',
    hs: [
      { t: 'Corte, fita e furação em série', s: 'Cada máquina atende um módulo por vez.', st: 'corte', o: [0, 2.2, 0], z: .1, d: (P) => [`Seccionadora ocupada <b>${num(P.sched.util['Seccionadora'] * 100, 0)}%</b> do prazo; coladeira ${num(P.sched.util['Coladeira de bordas'] * 100, 0)}%; CNC ${num(P.sched.util['CNC furadeira'] * 100, 0)}%.`, 'Máquinas ficam ociosas esperando a montagem, que é o gargalo.'] },
      { t: 'Montagem: o gargalo', s: 'Mais tempo de pessoas por módulo.', st: 'monta', o: [0, 2.2, 0], z: .1, d: (P) => [`Com <b>${P.P.asm} montador(es)</b>, ocupação média de ${num(P.sched.lanes.filter(l => l.startsWith('Montador')).reduce((t, l) => t + P.sched.util[l], 0) / P.P.asm * 100, 0)}%.`, 'Adicionar montadores reduz o prazo até o limite das máquinas anteriores.'] },
      { t: 'Inspeção e embalagem', s: 'Etapas finais, em série.', st: 'qa', o: [0, 2.2, 0], z: .1, d: (P) => [`Prazo total do projeto: <b>${num(P.sched.days, 1)} dias úteis</b> (${clock(P.sched.make)}).`, 'Módulos prontos aguardam consolidação para entrega única.'] },
    ] },
  /* 10 */ { id: 'cost', short: 'Custos', kicker: 'Etapa 10 · Custo e preço', title: 'Custo do projeto: da chapa ao preço de venda', src: ['c', 'b'], view: 'room', focus: [], widget: 'cost', heat: true,
    intro: 'Somamos <b>materiais, pessoas, máquinas, indiretos, qualidade, perdas e retrabalho</b>. Os módulos da cozinha estão coloridos pelo custo. Altere premissas e veja o preço mínimo.',
    hs: [], // dinâmico (por módulo)
  },
  /* 11 */ { id: 'close', short: 'Fechamento', kicker: 'Etapa 11 · Resumo', title: 'Do pedido ao produto acabado: a fábrica em uma frase', src: ['p', 'b', 'r', 'q', 'c', 's'], view: 'room', focus: [], widget: 'close',
    intro: 'Projeto → BOM → compra e recebimento → plano de corte → corte → fita → furação → montagem → inspeção → embalagem. Cada passo com <b>pessoas, máquina, insumo, tempo e controle de qualidade</b>. Teste o que aprendeu.',
    hs: [
      { t: 'Produto acabado', s: '8 módulos aprovados e prontos para entrega.', mod: 'ilha', o: [0, .5, 0], z: .35, d: (P) => [`Custo de fabricação: <b>${money0(P.C.total)}</b> · preço sugerido: <b>${money0(P.C.price)}</b>.`, `Prazo de produção: <b>${num(P.sched.days, 1)} dias úteis</b> com ${P.P.asm} montadores.`] },
      { t: 'Qualidade em cada etapa', s: 'Sete pontos de controle, da chapa à expedição.', mod: 'despensa', o: [0, 0, 0], z: .4, d: ['Q1 recebimento · Q2 1ª peça · Q3 borda · Q4 furação · Q5 montagem · Q6 FIQ · Q7 expedição.', 'Prevenir custa menos que corrigir.'] },
      { t: 'Melhoria contínua', s: 'Indicadores alimentam o próximo projeto.', mod: 'aereo_b', o: [0, 0, 0], z: .4, d: ['Aproveitamento de chapa, rendimento de 1ª passagem (FPY), prazo e custo por módulo.', 'Compare previsto × realizado e atualize premissas.'] },
    ] },
];
