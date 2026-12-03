from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate, Frame, Image, KeepTogether, PageBreak, PageTemplate,
    Paragraph, Spacer, Table, TableStyle, HRFlowable
)

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs' / 'Manual_LogPlanejados_LOGN35.pdf'
LOGO = ROOT / 'logo.png'

BLACK = colors.HexColor('#0F0F0E')
BLACK_2 = colors.HexColor('#161513')
GRAPHITE = colors.HexColor('#393938')
GOLD = colors.HexColor('#CE9649')
GOLD_LIGHT = colors.HexColor('#EAD384')
BRONZE = colors.HexColor('#90623B')
ICE = colors.HexColor('#F0EFEC')
GRAY = colors.HexColor('#7A7A7A')
GRAY_LIGHT = colors.HexColor('#C7C7C2')
OLIVE = colors.HexColor('#7D8A5B')
RED = colors.HexColor('#B04946')


def register_fonts():
    font_dir = Path('C:/Windows/Fonts')
    files = {
        'Manual': font_dir / 'segoeui.ttf',
        'Manual-Bold': font_dir / 'segoeuib.ttf',
        'Manual-Italic': font_dir / 'segoeuii.ttf',
        'Manual-BoldItalic': font_dir / 'segoeuiz.ttf',
    }
    for name, path in files.items():
        if path.exists():
            pdfmetrics.registerFont(TTFont(name, str(path)))
    if 'Manual' not in pdfmetrics.getRegisteredFontNames():
        return 'Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique'
    return 'Manual', 'Manual-Bold', 'Manual-Italic', 'Manual-BoldItalic'


BODY, BOLD, ITALIC, BOLD_ITALIC = register_fonts()
PAGE_W, PAGE_H = A4

styles = getSampleStyleSheet()
styles.add(ParagraphStyle('ManualBody', fontName=BODY, fontSize=9.2, leading=13.2, textColor=BLACK, spaceAfter=6))
styles.add(ParagraphStyle('ManualSmall', fontName=BODY, fontSize=7.7, leading=10.5, textColor=GRAY, spaceAfter=4))
styles.add(ParagraphStyle('ManualTiny', fontName=BODY, fontSize=6.8, leading=8.8, textColor=GRAY))
styles.add(ParagraphStyle('ManualTitle', fontName=BOLD, fontSize=25, leading=29, textColor=GOLD_LIGHT, alignment=TA_CENTER, spaceAfter=10))
styles.add(ParagraphStyle('ManualSubtitle', fontName=BODY, fontSize=12, leading=17, textColor=ICE, alignment=TA_CENTER, spaceAfter=7))
styles.add(ParagraphStyle('CoverTag', fontName=BOLD, fontSize=8.5, leading=12, textColor=GOLD_LIGHT, alignment=TA_CENTER, tracking=1.5, spaceAfter=16))
styles.add(ParagraphStyle('H1Manual', fontName=BOLD, fontSize=17, leading=21, textColor=BRONZE, spaceBefore=8, spaceAfter=8))
styles.add(ParagraphStyle('H2Manual', fontName=BOLD, fontSize=12.5, leading=16, textColor=BLACK, spaceBefore=8, spaceAfter=5))
styles.add(ParagraphStyle('H3Manual', fontName=BOLD, fontSize=10.2, leading=13, textColor=BRONZE, spaceBefore=5, spaceAfter=3))
styles.add(ParagraphStyle('TableHead', fontName=BOLD, fontSize=7.7, leading=9.5, textColor=ICE, alignment=TA_LEFT))
styles.add(ParagraphStyle('TableCell', fontName=BODY, fontSize=7.5, leading=10, textColor=BLACK))
styles.add(ParagraphStyle('TableCellLight', fontName=BODY, fontSize=7.5, leading=10, textColor=ICE))
styles.add(ParagraphStyle('CoverNote', fontName=BODY, fontSize=8, leading=11, textColor=GRAY_LIGHT, alignment=TA_CENTER))


def P(text, style='ManualBody'):
    return Paragraph(text, styles[style])


def bullet(text, style='ManualBody'):
    return Paragraph(f'• {text}', styles[style])


def section(title):
    return [Spacer(1, 4), Paragraph(title, styles['H1Manual']), HRFlowable(width='100%', thickness=.7, color=GOLD, spaceAfter=8)]


def subsection(title):
    return Paragraph(title, styles['H2Manual'])


def table(data, widths, header=True, dark=False, repeatRows=1):
    converted = []
    for row_index, row in enumerate(data):
        converted.append([cell if hasattr(cell, 'wrap') else P(str(cell), 'TableHead' if header and row_index == 0 else ('TableCellLight' if dark else 'TableCell')) for cell in row])
    t = Table(converted, colWidths=widths, repeatRows=repeatRows if header else 0, hAlign='LEFT')
    commands = [
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('GRID', (0, 0), (-1, -1), .35, colors.Color(.55, .55, .52, alpha=.35)),
    ]
    if header:
        commands += [('BACKGROUND', (0, 0), (-1, 0), BLACK), ('TEXTCOLOR', (0, 0), (-1, 0), ICE)]
    for i in range(1 if header else 0, len(data)):
        if i % 2 == 0:
            commands.append(('BACKGROUND', (0, i), (-1, i), colors.HexColor('#E5E3DE') if not dark else BLACK_2))
    t.setStyle(TableStyle(commands))
    return t


def callout(title, text, color=GOLD):
    inner = Table([[P(f'<b>{title}</b><br/>{text}', 'ManualBody')]], colWidths=[164 * mm])
    inner.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.Color(color.red, color.green, color.blue, alpha=.12)),
        ('BOX', (0, 0), (-1, -1), .8, color),
        ('LEFTPADDING', (0, 0), (-1, -1), 9), ('RIGHTPADDING', (0, 0), (-1, -1), 9),
        ('TOPPADDING', (0, 0), (-1, -1), 8), ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    return inner


def swatch(hex_value, name, use):
    color = colors.HexColor(hex_value)
    return [Table([['']], colWidths=[21 * mm], rowHeights=[13 * mm], style=TableStyle([('BACKGROUND', (0, 0), (-1, -1), color), ('BOX', (0, 0), (-1, -1), .5, BLACK)])), P(f'<b>{name}</b><br/><font color="#555555">{hex_value}</font><br/>{use}', 'TableCell')]


class ManualDocTemplate(BaseDocTemplate):
    def __init__(self, filename):
        super().__init__(filename, pagesize=A4, leftMargin=23 * mm, rightMargin=20 * mm, topMargin=21 * mm, bottomMargin=18 * mm, title='Manual LogPlanejados LOGN35', author='LogPlanejados')
        frame = Frame(self.leftMargin, self.bottomMargin, self.width, self.height, id='normal')
        self.addPageTemplates([PageTemplate(id='manual', frames=frame, onPage=self.decorate)])

    def decorate(self, canvas, doc):
        canvas.saveState()
        if doc.page == 1:
            canvas.setFillColor(BLACK)
            canvas.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
        else:
            canvas.setFillColor(ICE)
            canvas.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
            canvas.setStrokeColor(GOLD)
            canvas.setLineWidth(.55)
            canvas.line(self.leftMargin, PAGE_H - 15 * mm, PAGE_W - self.rightMargin, PAGE_H - 15 * mm)
            canvas.setFont(BOLD, 7.5)
            canvas.setFillColor(BRONZE)
            canvas.drawString(self.leftMargin, PAGE_H - 11.5 * mm, 'LOGPLANEJADOS · MANUAL DA SOLUÇÃO LOGN35')
            canvas.setFont(BODY, 7.2)
            canvas.setFillColor(GRAY)
            canvas.drawRightString(PAGE_W - self.rightMargin, 10 * mm, f'Página {doc.page}')
            canvas.setStrokeColor(colors.Color(.4, .4, .38, alpha=.4))
            canvas.line(self.leftMargin, 14 * mm, PAGE_W - self.rightMargin, 14 * mm)
        canvas.restoreState()


def cover_story():
    logo = Image(str(LOGO), width=69 * mm, height=65 * mm)
    logo.hAlign = 'CENTER'
    return [Spacer(1, 24 * mm), logo, Spacer(1, 8 * mm), P('MANUAL DA SOLUÇÃO', 'CoverTag'), P('LogPlanejados<br/><font size="15">Fábrica digital LOGN35</font>', 'ManualTitle'), P('Paleta, áreas funcionais, fluxos operacionais, atores e controles de uso', 'ManualSubtitle'), Spacer(1, 20 * mm), P('Documento técnico de orientação e demonstração', 'CoverNote'), P('Versão 1.0 · Novembro de 2026 · Material conceitual', 'CoverNote'), PageBreak()]


def build_story():
    story = cover_story()
    story += section('1. Objetivo e escopo')
    story += [P('Este manual apresenta como utilizar a solução digital LogPlanejados / LOGN35 para estudar uma fábrica de móveis planejados, seus setores, equipamentos, armazenagem, movimentações, riscos e rotas operacionais. O documento traduz a interface para uma linguagem de operação: o que cada área mostra, quem utiliza, quais etapas são representadas e quais controles devem ser verificados.'), callout('Importante — caráter conceitual', 'A planta, os modelos 3D, as dimensões, os riscos e os controles são referências didáticas. Eles não substituem projeto aprovado, inventário físico, PGR, análise ergonômica, plano de tráfego, validação de máquinas, procedimentos internos ou responsabilidade técnica.')]

    story += section('2. Identidade visual e leitura dos sinais')
    story += [P('A solução adota a identidade visual observada no painel público LogPlanejados: base escura de alta concentração, superfícies grafite, dourado como ação e prioridade, bronze como apoio, creme para leitura e cinzas para informação secundária. O logo oficial é utilizado no cabeçalho e na capa deste manual.'), Spacer(1, 3)]
    palette = [
        ['Amostra', 'Cor', 'Uso na solução'],
        swatch('#0F0F0E', 'Preto', 'fundo principal, cabeçalho e camadas de maior contraste'),
        swatch('#161513', 'Preto secundário', 'sidebar, áreas profundas e gradientes'),
        swatch('#393938', 'Grafite', 'painéis, botões, campos e superfícies elevadas'),
        swatch('#CE9649', 'Dourado', 'ações, seleção, progresso e prioridade operacional'),
        swatch('#EAD384', 'Dourado claro', 'títulos, ícones, foco e leitura de destaque'),
        swatch('#90623B', 'Bronze', 'bordas, apoio visual e estados de transição'),
        swatch('#F0EFEC', 'Creme', 'texto principal e contraste sobre fundos escuros'),
        swatch('#C7C7C2', 'Cinza claro', 'descrições, instruções e metadados'),
        swatch('#7D8A5B', 'Oliva', 'estado operacional positivo e atividade normal'),
        swatch('#B04946', 'Vermelho', 'alertas, avarias e atenção requerida'),
    ]
    story.append(table(palette, [35 * mm, 38 * mm, 91 * mm], header=True))
    story += [Spacer(1, 6), P('Regra de leitura: dourado indica onde agir ou o que está selecionado; creme indica informação primária; cinza indica contexto; vermelho indica exceção; oliva indica operação dentro do estado esperado.', 'ManualSmall')]

    story += section('3. Como iniciar uma análise')
    story += [subsection('3.1 Preparação'), bullet('Abra a aplicação por servidor HTTP local para permitir o carregamento dos módulos, JSON e CSV.'), bullet('Confirme no cabeçalho o nome LogPlanejados e o selo de simulação conceitual.'), bullet('Escolha o modo de leitura antes de ligar camadas adicionais. O modo Operação é o ponto de partida recomendado.'), bullet('Para uma análise comparável, registre o cenário, a velocidade, o fluxo selecionado e a data da observação.')]
    story += [subsection('3.2 Sequência de navegação'), table([
        ['Etapa', 'Ação', 'Resultado esperado'],
        ['1', 'Escolher o modo de leitura', 'Reduz a poluição e apresenta somente as camadas relevantes.'],
        ['2', 'Escolher a câmera', 'Isométrica para contexto, Aérea / todo para visão global, Superior para leitura de layout, Frontal para fachada e Visita livre para inspeção.'],
        ['3', 'Selecionar um fluxo', 'Mostra origem, destino, setas, rota destacada e demais fluxos atenuados quando o modo Foco no fluxo está ativo.'],
        ['4', 'Selecionar o cenário CSV', 'Carrega uma sequência operacional separada de entrada, movimentação, produção, expedição ou devolução.'],
        ['5', 'Iniciar e observar', 'Veículos, empilhadeiras, colaboradores e máquinas evoluem com a linha do tempo.'],
        ['6', 'Registrar controles', 'Anotações podem ser comparadas entre cenários e discutidas com as áreas responsáveis.'],
    ], [14 * mm, 57 * mm, 93 * mm])]

    story += section('4. Áreas da solução e funcionalidades')
    areas = [
        ['Área', 'Quem utiliza', 'Funcionalidade e controle principal'],
        ['Cabeçalho e marca', 'Todos os usuários', 'Identifica a solução, a empresa e o caráter conceitual. Confirmar versão e identidade antes de capturar evidências.'],
        ['Viewport 3D', 'Operação, engenharia e direção', 'Representa planta, setores, máquinas, armazenagem, pátio, sinalizações e fluxos. Conferir se a camada e o modo de leitura estão adequados ao objetivo.'],
        ['Modo de leitura', 'Analista, supervisão e HSE', 'Opera, Foco no fluxo, Segurança, Mapa de riscos, Visita técnica e Visual limpo. Usar um modo por pergunta para evitar interpretações conflitantes.'],
        ['Câmeras', 'Analista e visitante técnico', 'Isométrica, Aérea / todo, Superior, Frontal e Visita livre. A visão aérea apoia decisões de layout e conexões entre setores.'],
        ['Camadas', 'HSE, logística, manutenção e processo', 'Liga ou desliga arquitetura, equipamentos, armazenagem, rótulos, segurança, riscos, logística, fluxos, percurso e cobertura. Registrar quais camadas estavam ativas.'],
        ['Fluxos logísticos', 'Logística, PCP e supervisão', 'Seleciona F01 a F07 e evidencia o caminho do material. Validar origem, destino, cruzamentos, espera e destino final.'],
        ['Simulação operacional', 'Logística, produção e treinamento', 'Executa cinco presets CSV, controla play/pause, velocidade, linha do tempo, trilhas e importação. Conferir registros e status antes de concluir.'],
        ['Vida operacional', 'Todos em treinamento', 'Colaboradores percorrem rotas e máquinas sinalizam standby/operação. Serve para percepção de simultaneidade, não para dimensionar capacidade.'],
        ['Roteiro de visita técnica', 'Auditoria, engenharia e treinamento', 'Percorre a rota ponta a ponta, faz cortes de câmera, abre modal por etapa e permite tela cheia. Confirmar cada etapa com o responsável do processo.'],
        ['Segurança e rotas de fuga', 'HSE, brigada e operação', 'Exibe faixas, travessias, extintores, saídas, ponto de encontro e áreas livres. Validar em campo e com documentação oficial.'],
        ['Mapa de riscos', 'CIPA, HSE e gestores', 'Filtra por setor, operação, categoria, nível e hotspot. Usar para priorização qualitativa e abertura de ações, não como laudo.'],
        ['Operação logística', 'Logística e almoxarifado', 'Mostra staging, ABC, Kanban, milk run, zonas de recebimento/expedição e KPIs. Verificar endereçamento, fluxo e filas.'],
        ['Inspector de objetos', 'Engenharia e manutenção', 'Apresenta ID, setor, dimensões V2, tipo, status e observações. Comparar com cadastro e levantamento físico antes de usar como decisão.'],
    ]
    story.append(table(areas, [30 * mm, 34 * mm, 100 * mm]))

    story += section('5. Modos de leitura recomendados')
    modes = [
        ['Modo', 'Quando usar', 'O que deve ser controlado'],
        ['Operação', 'Acompanhar a fábrica viva e os cenários CSV.', 'Fluxo de pessoas, veículos, empilhadeiras, máquinas e pontos de espera.'],
        ['Foco no fluxo', 'Investigar um material específico.', 'Origem, destino, cruzamentos, trechos sem visibilidade, espera e retorno.'],
        ['Segurança', 'Revisar sinalização e circulação.', 'Faixas, saídas, áreas livres, travessias, extintores, EPI e segregação.'],
        ['Mapa de riscos', 'Priorizar riscos por setor/operação.', 'Categoria, gravidade, probabilidade, hotspot, responsável e prazo de ação.'],
        ['Visita técnica', 'Treinar ou apresentar o processo.', 'Etapas, evidências, perguntas ao responsável e aderência ao procedimento real.'],
        ['Visual limpo', 'Apresentar layout ou capturar imagem.', 'Somente elementos necessários; evitar interpretar ausência visual como ausência física.'],
    ]
    story.append(table(modes, [32 * mm, 63 * mm, 69 * mm]))
    story += [callout('Boa prática', 'Comece no modo Visual limpo ou Operação, escolha a pergunta, ligue apenas uma camada temática e só depois aproxime a câmera. A informação deve entrar por intenção, não por acumulação.')]

    story += section('6. Roteiros operacionais ponta a ponta')
    story += [P('Os fluxos abaixo são representações de estudo baseadas nos vértices preservados da geometria V2. Cada roteiro pode ser observado em visão aérea, simulação operacional ou visita técnica com modal explicativo.')]
    flows = [
        ('F01 · Entrada de materiais', 'Recebimento, inspeção e estoque', 'Motorista, conferente, operador de empilhadeira, almoxarife e qualidade', [('Aproximação ao recebimento', 'Controlar acesso, documentação, doca, sinalização, calços e posicionamento sem bloquear a rota de pedestres.'), ('Recebimento e inspeção', 'Conferir quantidade, integridade, lote, nota, identificação e condição de embalagem. Segregar material suspeito.'), ('Transferência pelo eixo logístico', 'Usar rota definida, estabilidade da carga, visibilidade, prioridade de pedestres e velocidade compatível.'), ('Entrada no estoque', 'Validar endereço, classificação ABC, etiqueta, atualização do estoque e condição do material.')]),
        ('F02 · Abastecimento para produção', 'Saída do estoque até ponto de consumo', 'Almoxarife, abastecedor milk run, operador de empilhadeira, PCP e líder de produção', [('Saída do estoque', 'Separar por ordem, conferir item, quantidade, lote e prioridade. Confirmar baixa ou reserva.'), ('Abastecimento da produção', 'Cumprir janela, rota, Kanban, carga estável e comunicação com a célula.'), ('Conversão no corredor produtivo', 'Reduzir velocidade, garantir visibilidade, respeitar cruzamentos e aguardar pessoas.'), ('Entrega na produção', 'Entregar no ponto de uso, retirar embalagem quando aplicável, confirmar consumo e atualizar sinal.')]),
        ('F03 · Processamento e qualidade', 'Usinagem, montagem e liberação', 'Operador de máquina, montador, qualidade, manutenção e líder de produção', [('Entrada na usinagem', 'Conferir ordem, matéria-prima, proteção coletiva, condição da máquina e autorização de operação.'), ('Processamento e montagem', 'Seguir trabalho padronizado, proteção de máquina, parâmetros, ferramentas e organização do posto.'), ('Controle de qualidade', 'Inspecionar medidas, acabamento, rastreabilidade e decidir por liberação, retrabalho ou quarentena.'), ('Entrega para expedição', 'Liberar somente produto identificado, embalado ou encaminhado ao staging previsto.')]),
        ('F04 · Expedição', 'Produto acabado até saída pelo portão', 'Expedição, embalagem, conferente, motorista, sinaleiro e logística', [('Saída da produção', 'Conferir pedido, item, quantidade, identificação e rota livre.'), ('Embalagem e staging', 'Agrupar por pedido, proteger carga, identificar endereço temporário e evitar mistura de clientes.'), ('Alinhamento da expedição', 'Controlar doca, manobra, sinaleiro, calços, transferência e integridade do carregamento.'), ('Saída pelo portão', 'Conferir romaneio, documentos, liberação, portão, pedestres e registro de saída.')]),
        ('F05 · Pessoas', 'Circulação de pedestres', 'Colaboradores, visitantes, supervisão e segurança patrimonial', [('Entrada de pedestres', 'Usar acesso dedicado, identificação, EPI requerido e rota segregada.'), ('Travessia controlada', 'Respeitar faixa, contato visual, prioridade definida e visibilidade nos cruzamentos.'), ('Corredor transversal', 'Manter rota livre, não caminhar em área de manobra e comunicar desvios.'), ('Chegada ao posto', 'Registrar acesso quando requerido, receber orientação e manter organização do posto.')]),
        ('F06 · Resíduos', 'Ponto de geração até coleta central', 'Operador, meio ambiente, limpeza industrial e transportador interno', [('Coleta de resíduos', 'Segregar na origem, identificar recipiente, conferir compatibilidade e evitar transbordo.'), ('Corredor produtivo', 'Usar rota definida, carga estável, recipiente fechado quando necessário e acesso controlado.'), ('Acesso à coleta central', 'Consolidar, conferir, conter vazamentos e registrar quantidade ou tipo.'), ('Destino de resíduos', 'Encaminhar à área/destino previsto, manter rastreabilidade e não retornar ao estoque liberado.')]),
        ('F07 · Troca e devolução', 'Devolução, triagem e destino', 'Atendimento, recebimento, qualidade, produção, estoque e logística reversa', [('Ponto de devolução', 'Receber separado do material conforme, identificar ocorrência, lote e pedido.'), ('Triagem e retrabalho', 'Inspecionar, decidir retrabalho, reaproveitamento, descarte ou quarentena e documentar a decisão.'), ('Retorno pelo eixo central', 'Usar rota segura, atualizar identificação e evitar mistura com material liberado.'), ('Encerramento do fluxo', 'Executar baixa, reentrada ou ação corretiva; comunicar áreas e atualizar estoque.')]),
    ]
    for title, purpose, actors, stages in flows:
        story += [subsection(title), P(f'<b>Finalidade:</b> {purpose}<br/><b>Atuam:</b> {actors}')]
        stage_rows = [['Etapa', 'O que acontece e controle recomendado']]
        stage_rows.extend([[name, control] for name, control in stages])
        story.append(table(stage_rows, [49 * mm, 115 * mm]))
        story.append(Spacer(1, 5))

    story += section('7. Simulação operacional e empresa viva')
    story += [P('A simulação usa registros CSV com tempo, entidade, posição, orientação, status, rota, carga e observação. O motor interpola os registros, planeja manobras ortogonais e curvas, orienta o veículo pelo sentido real e aplica verificações de colisão entre entidades e obstáculos cadastrados.'), subsection('Presets disponíveis')]
    story.append(table([
        ['Preset', 'Objetivo', 'Entidades e leitura'],
        ['1 · Entrada de materiais', 'Receber, inspecionar e armazenar.', 'Caminhão, empilhadeira, palete e operador; observar doca, inspeção e endereçamento.'],
        ['2 · Movimentação interna', 'Abastecer produção.', 'Empilhadeiras e operadores; observar milk run, prioridades e cruzamentos.'],
        ['3 · Produção', 'Processar, montar e controlar qualidade.', 'Materiais, operadores e máquinas; observar sequência, espera e liberação.'],
        ['4 · Expedição', 'Embalar, sequenciar e expedir.', 'Produto, caminhão, conferente e rota de saída; observar staging e manobra.'],
        ['5 · Troca / devolução', 'Segregar, avaliar e decidir destino.', 'Material devolvido, operador e logística reversa; observar quarentena e rastreabilidade.'],
    ], [39 * mm, 58 * mm, 67 * mm]))
    story += [subsection('Controles durante a simulação'), bullet('Confirmar se o cenário selecionado corresponde à pergunta de análise.'), bullet('Observar a linha do tempo e registrar o instante de espera, bloqueio, cruzamento ou mudança de status.'), bullet('Diferenciar entidades do CSV dos colaboradores ambientais e indicadores de máquinas: a vida operacional é didática e não altera os registros.'), bullet('Usar pausa, velocidade e trilhas para revisar um trecho sem confundir velocidade visual com tempo real.'), bullet('Se importar um CSV próprio, conferir cabeçalho, unidades, coordenadas, orientação, timestamps e IDs únicos.')]

    story += section('8. Segurança, riscos e controles de campo')
    story += [P('As camadas de segurança e risco são instrumentos para discussão. Elas ajudam a localizar temas, mas a decisão deve considerar inspeção física, documentação, treinamento, manutenção, procedimentos e requisitos legais aplicáveis.')]
    story.append(table([
        ['Tema', 'O que a solução sinaliza', 'Controle que deve ser confirmado em campo'],
        ['Circulação', 'Faixas, travessias, corredores, setas e áreas livres.', 'Largura, piso, iluminação, obstruções, visibilidade, prioridade e disciplina de rota.'],
        ['Emergência', 'Saídas, direção de fuga, extintores, primeiros socorros e ponto de encontro.', 'Acesso livre, sinalização, validade, inspeção, iluminação de emergência, treinamento e plano.'],
        ['Máquinas', 'Áreas de máquina, indicadores e riscos associados às operações.', 'Proteções, parada de emergência, bloqueio, manutenção, capacitação, procedimento e autorização.'],
        ['Mapa de riscos', 'Categorias física, química, biológica, ergonômica, acidente e psicossocial.', 'Fonte do perigo, exposição, controles existentes, severidade, probabilidade, responsáveis e prazo.'],
        ['Pessoas', 'Colaboradores, rotas de pedestre e cruzamentos.', 'EPI/EPC, treinamento, comportamento seguro, segregação e investigação de quase acidentes.'],
    ], [31 * mm, 59 * mm, 74 * mm]))
    story += [Spacer(1, 6), callout('Critério de encerramento', 'Uma observação só deve ser considerada controlada quando houver evidência: registro, foto autorizada, checklist, medição, procedimento, responsável e prazo. A cor verde ou a ausência de marcador na tela não comprova conformidade.', RED)]

    story += section('9. Matriz de responsabilidades')
    story.append(table([
        ['Papel', 'Antes da análise', 'Durante', 'Depois'],
        ['Logística / almoxarifado', 'Validar cenário, rotas, endereços e cargas.', 'Observar filas, manobras, staging, estoque e cruzamentos.', 'Registrar ação para rota, slotting, Kanban ou doca.'],
        ['Produção / PCP', 'Confirmar ordem, sequência e pontos de consumo.', 'Observar abastecimento, espera, máquina, qualidade e retrabalho.', 'Atualizar padrão, janela, lote e capacidade necessários.'],
        ['HSE / CIPA', 'Selecionar camada de segurança ou risco e critério de avaliação.', 'Observar segregação, EPI, saídas, riscos e comportamentos.', 'Abrir ação, definir responsável, prazo e evidência de verificação.'],
        ['Manutenção', 'Confirmar ativos e identificação das máquinas.', 'Observar estado, parada, proteção, acesso e interferências.', 'Programar inspeção, correção, bloqueio ou atualização cadastral.'],
        ['Qualidade', 'Definir lote, inspeção, quarentena e critérios de liberação.', 'Observar entradas, retrabalho, devoluções e rastreabilidade.', 'Registrar decisão, causa, disposição e lição aprendida.'],
        ['Gestão / direção', 'Definir objetivo e decisão esperada.', 'Comparar cenários e priorizar gargalos.', 'Aprovar plano de ação e acompanhar indicadores.'],
    ], [32 * mm, 45 * mm, 45 * mm, 42 * mm]))

    story += section('10. Roteiro de visita técnica')
    story += [P('Para conduzir uma visita técnica digital, selecione um fluxo, escolha a perspectiva Drone lateral, Drone superior ou Acompanhamento, entre em tela cheia e inicie o roteiro. A câmera percorre a rota ponta a ponta; nas mudanças de etapa, o modal pausa o deslocamento e apresenta objetivo, contexto e pontos de observação.'), subsection('Script recomendado para o facilitador')]
    story += [bullet('Apresente o setor e a finalidade do fluxo antes de iniciar.'), bullet('Peça ao grupo para identificar origem, destino, atores, controles e possíveis esperas.'), bullet('Pause em cada modal e compare a narrativa com o procedimento real.'), bullet('Use visão aérea para o contexto e a câmera de acompanhamento para discutir manobras e interações.'), bullet('Finalize registrando divergências entre modelo e campo, sem alterar a geometria original para mascarar a diferença.')]

    story += section('11. Registros, evidências e melhoria contínua')
    story.append(table([
        ['Registro', 'Exemplo de conteúdo', 'Responsável sugerido'],
        ['Observação de fluxo', 'F02, 00:18, cruzamento no corredor, espera de pedestre.', 'Logística / supervisão'],
        ['Risco', 'Setor, categoria, operação, nível, controle existente e ação.', 'HSE / CIPA'],
        ['Desvio de processo', 'Etapa, condição observada, impacto, causa provável e contenção.', 'Produção / qualidade'],
        ['Ação de layout', 'Origem, destino, distância, conflito e proposta de mudança.', 'Engenharia / logística'],
        ['Treinamento', 'Fluxo demonstrado, público, dúvidas, presença e avaliação.', 'Gestão / HSE'],
    ], [39 * mm, 83 * mm, 42 * mm]))
    story += [P('A melhoria deve seguir um ciclo simples: observar → registrar → priorizar → agir → verificar → atualizar o padrão. A solução serve como ambiente de visualização e alinhamento; a fonte de verdade operacional continua sendo o processo validado pela empresa.', 'ManualBody')]

    story += section('12. Glossário rápido')
    story.append(table([
        ['Termo', 'Definição no projeto'],
        ['Fluxo', 'Sequência de vértices que representa o percurso didático de material, pessoas, resíduos ou devoluções.'],
        ['Preset', 'Cenário operacional pronto para seleção, baseado em um arquivo CSV.'],
        ['Staging', 'Área temporária organizada para recebimento, expedição ou produto acabado.'],
        ['Milk run', 'Abastecimento periódico por rota definida entre estoque e pontos de consumo.'],
        ['Kanban', 'Sinal de reposição/abastecimento usado na simulação logística.'],
        ['Hotspot', 'Ponto ou operação classificado como destaque no mapa de riscos.'],
        ['Camada', 'Grupo visual que pode ser ligado ou desligado sem alterar os dados.'],
        ['V2', 'Base geométrica preservada, com setores, objetos, corredores e fluxos originais.'],
    ], [38 * mm, 126 * mm]))

    story += [Spacer(1, 12), callout('Encerramento', 'Use o manual como roteiro de análise e treinamento. Para transformar uma hipótese da tela em decisão operacional, envolva os responsáveis, valide no local, registre evidências e submeta a aprovação interna adequada.', GOLD)]
    return story


if __name__ == '__main__':
    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc = ManualDocTemplate(str(OUT))
    doc.build(build_story())
    print(f'PDF criado: {OUT}')
