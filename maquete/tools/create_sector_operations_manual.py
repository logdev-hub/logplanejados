from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import Image, PageBreak, Paragraph, Spacer, Table, TableStyle

from create_manual_pdf import (
    BLACK, BLACK_2, BODY, BOLD, BRONZE, GOLD, GOLD_LIGHT, GRAY, GRAY_LIGHT,
    ICE, LOGO, ManualDocTemplate, P, PAGE_H, PAGE_W, ROOT, section, subsection,
    table, callout, bullet, styles,
)

OUT = ROOT / 'docs' / 'Manual_Operacao_por_Setor_LogPlanejados.pdf'

styles.add(ParagraphStyle('SectorCoverTitle', fontName=BOLD, fontSize=23, leading=28, textColor=GOLD_LIGHT, alignment=TA_CENTER, spaceAfter=10))
styles.add(ParagraphStyle('SectorIntro', fontName=BODY, fontSize=10, leading=14, textColor=GRAY_LIGHT, alignment=TA_CENTER, spaceAfter=7))


SECTORS = [
    {
        'id': 'ADM-01', 'name': 'Administração e showroom',
        'areas': 'ADM-SHO-01 Showroom; ADM-REC-01 Recepção/atendimento; ADM-PRJ-01 Engenharia e projetos; ADM-PCP-01 PCP / logística / compras.',
        'purpose': 'Converter a necessidade do cliente em uma ordem tecnicamente liberada, economicamente viável e programável, conectando atendimento, engenharia, PCP, compras e logística.',
        'inputs': 'Briefing do cliente, medidas, ambiente, orçamento, prazo, projeto aprovado, catálogo de materiais, capacidade produtiva, estoque e lead time de fornecedores.',
        'outputs': 'Pedido aprovado, desenho técnico, lista de materiais, roteiro de fabricação, ordem de produção, plano de compras, promessa de entrega e histórico de alterações.',
        'operations': [
            ('Atendimento e briefing', 'Capturar necessidades, uso do ambiente, dimensões, acabamentos, restrições de acesso e prazo. Registrar premissas e pendências.'),
            ('Engenharia e projetos', 'Transformar o briefing em desenho, especificações, ferragens, medidas críticas, tolerâncias e lista técnica. Submeter aprovação antes da liberação.'),
            ('PCP', 'Verificar capacidade, sequenciar ordens, definir datas, reservar materiais e comunicar restrições a produção, compras e logística.'),
            ('Compras', 'Gerar necessidades, cotar, aprovar fornecedor, confirmar prazo e garantir que a compra esteja vinculada ao pedido correto.'),
            ('Controle de alterações', 'Bloquear versões obsoletas, registrar mudança de medida/material e avaliar impacto em custo, prazo, estoque e produção.'),
        ],
        'logistics': 'É o ponto de planejamento do fluxo: cria a demanda, define a lista de materiais, agenda recebimentos, coordena prioridades e estabelece a promessa de entrega. A rotina logística deve impedir que uma ordem incompleta avance para produção.',
        'actors': 'Consultor comercial, cliente, projetista, engenharia, PCP, comprador, coordenador logístico e gestor.',
        'controls': ['Pedido com identificação única e versão vigente.', 'Desenho aprovado e medidas críticas conferidas.', 'Lista técnica compatível com o desenho e com o estoque.', 'Datas de compra, recebimento, produção e expedição coerentes.', 'Alterações formalizadas antes de separar ou fabricar.', 'Pendências visíveis com responsável e prazo.'],
        'kpis': [('Lead time de liberação', 'data de ordem liberada − data de briefing', 'reduzir sem liberar pedido incompleto'), ('Completude da ordem', 'ordens sem pendência / ordens liberadas', 'referência inicial ≥ 98%'), ('Alteração pós-liberação', 'ordens alteradas após liberação / ordens liberadas', 'monitorar causa e impacto'), ('Aderência ao plano', 'ordens no prazo / ordens programadas', 'meta calibrada pelo PCP'), ('OTIF de fornecedor', 'entregas completas e no prazo / entregas previstas', 'acompanhar por fornecedor')],
        'check': ['□ Pedido, cliente, ambiente e prazo identificados', '□ Projeto e medidas aprovados', '□ Lista técnica, ferragens e acabamentos conferidos', '□ Materiais disponíveis ou compras emitidas', '□ Roteiro e ordem de produção liberados', '□ Mudanças e pendências registradas'],
    },
    {
        'id': 'REC-01', 'name': 'Recebimento e descarga coberta',
        'areas': 'REC-DOC-01 Baia de recebimento interna; REC-CNF-01 Conferência física e documentos; REC-CH-01 Apoio de chapas recebidas; REC-INS-01 Ponto de inspeção de entrada.',
        'purpose': 'Receber materiais com segurança, conferência, rastreabilidade e direcionamento correto para inspeção, quarentena, estoque ou abastecimento.',
        'inputs': 'Veículo, nota fiscal, pedido de compra, agendamento, volumes, chapas, ferragens, perfis, embalagens e documentos de qualidade.',
        'outputs': 'Recebimento registrado, material identificado, divergência aberta, item liberado para estoque ou material encaminhado à quarentena.',
        'operations': [
            ('Agendamento e acesso', 'Confirmar fornecedor, pedido, veículo, tipo de carga, janela, doca e necessidade de equipamento ou sinaleiro.'),
            ('Descarga', 'Isolar área, posicionar veículo, controlar calços quando aplicável, descarregar por sequência e evitar mistura de pedidos.'),
            ('Conferência documental', 'Comparar nota, pedido, quantidade, unidade, lote, item e condição comercial.'),
            ('Conferência física', 'Verificar volumes, dimensões críticas, avarias, umidade, embalagem, identificação e integridade.'),
            ('Direcionamento', 'Enviar material conforme: estoque, inspeção, quarentena, apoio de chapas ou picking urgente.'),
        ],
        'logistics': 'É a porta de entrada do fluxo de materiais. O controle principal é não transformar descarga em estoque: todo volume deve ter status, endereço temporário, responsável e próxima decisão.',
        'actors': 'Recebedor, conferente, motorista, operador de empilhadeira, qualidade, almoxarifado e compras.',
        'controls': ['Doca liberada e rota de pedestres protegida.', 'Conferência cega ou dupla para itens críticos.', 'Registro fotográfico/autorizado de avaria.', 'Etiqueta de status: recebido, aguardando inspeção, bloqueado ou liberado.', 'Divergência vinculada a pedido e fornecedor.', 'Tempo de doca monitorado.'],
        'kpis': [('Tempo de doca', 'saída do veículo − chegada', 'reduzir filas e espera'), ('Acuracidade de recebimento', 'linhas conferidas sem divergência / linhas recebidas', 'referência inicial ≥ 98%'), ('Avaria na entrada', 'volumes avariados / volumes recebidos', 'tendência decrescente'), ('Tempo até estoque', 'liberação − chegada', 'medir por família de material'), ('OTIF fornecedor', 'recebimentos completos e no prazo / previstos', 'medir por fornecedor')],
        'check': ['□ Agendamento e pedido conferidos', '□ Doca, veículo e área de descarga seguros', '□ Quantidade, lote, item e unidade conferidos', '□ Avarias e divergências registradas', '□ Material identificado com status', '□ Destino definido: estoque, inspeção ou quarentena'],
    },
    {
        'id': 'APO-01', 'name': 'Apoio, vestiários e refeitório',
        'areas': 'APO-VES-01 Vestiários e sanitários; APO-REF-01 Refeitório.',
        'purpose': 'Sustentar a disponibilidade, higiene, recuperação e organização das equipes, reduzindo interrupções e riscos indiretos na operação.',
        'inputs': 'Pessoas, uniformes, EPIs de uso definido, materiais de limpeza, alimentos, água, insumos sanitários e registros de manutenção.',
        'outputs': 'Colaboradores aptos a iniciar o turno, áreas higienizadas, resíduos segregados e ocorrências encaminhadas.',
        'operations': [
            ('Troca e preparação', 'Disponibilizar vestiário, armários, uniformes e orientação de acesso às áreas operacionais.'),
            ('Higiene e abastecimento', 'Inspecionar sanitários, água, sabonete, papel, limpeza e manutenção em frequência definida.'),
            ('Refeição e pausas', 'Controlar capacidade, limpeza, fluxo de pessoas, conservação dos alimentos e retorno ao posto.'),
            ('Resíduos e ocorrências', 'Segregar resíduos, registrar falta de insumo, vazamento, incidente ou necessidade de manutenção.'),
        ],
        'logistics': 'A logística de apoio envolve abastecimento de consumíveis, uniformes, EPIs, refeições e retirada de resíduos. O objetivo é evitar que a falta de recurso básico gere parada, improviso ou circulação indevida.',
        'actors': 'Facilities, limpeza, segurança do trabalho, supervisores, colaboradores, fornecedor de refeições e manutenção predial.',
        'controls': ['Ronda de limpeza e reposição por turno.', 'Capacidade e condições de uso registradas.', 'Separação entre roupa limpa, suja e EPI quando aplicável.', 'Rotas de abastecimento sem cruzamento desnecessário com produção.', 'Canal de chamados e prazo de atendimento.'],
        'kpis': [('Disponibilidade de insumos', 'verificações sem falta / verificações totais', 'referência ≥ 98%'), ('Cumprimento da limpeza', 'rotinas realizadas / rotinas previstas', '100% por turno'), ('Chamados no prazo', 'chamados encerrados no SLA / chamados totais', 'acompanhar por tipo'), ('Ocorrências de apoio', 'número por período', 'analisar causa e repetição')],
        'check': ['□ Vestiários e sanitários limpos e abastecidos', '□ Armários e circulação sem obstrução', '□ Refeitório higienizado e com insumos', '□ Resíduos retirados e segregados', '□ Pendências abertas com responsável', '□ Condições comunicadas ao supervisor'],
    },
    {
        'id': 'QUA-01', 'name': 'Inspeção e quarentena',
        'areas': 'QUA-APP-01 Área aguardando inspeção; QUA-NC-01 Materiais não conformes; QUA-REV-01 Triagem e devolução.',
        'purpose': 'Impedir que material suspeito, divergente ou não conforme entre no estoque liberado ou na produção sem decisão documentada.',
        'inputs': 'Materiais recebidos, resultados de conferência, certificados, amostras, reclamações, devoluções e registros de inspeção.',
        'outputs': 'Material aprovado, bloqueado, devolvido, retrabalhado, sucateado ou liberado com desvio formalmente aprovado.',
        'operations': [
            ('Retenção', 'Identificar lote/volume, bloquear no sistema e separar fisicamente do material liberado.'),
            ('Inspeção', 'Definir amostragem, verificar dimensões, aparência, quantidade, documentação e requisitos da ordem.'),
            ('Decisão', 'Classificar conforme, não conforme, condicional, devolução, retrabalho ou descarte.'),
            ('Tratamento', 'Comunicar compras, fornecedor, qualidade, PCP e almoxarifado; controlar prazo e destino.'),
            ('Fechamento', 'Atualizar status, liberar endereço, registrar causa e alimentar ações corretivas.')
        ],
        'logistics': 'É o pulmão de decisão entre recebimento e estoque. O risco logístico é a contaminação do estoque por itens sem status claro ou o envelhecimento da quarentena sem responsável.',
        'actors': 'Qualidade, recebimento, compras, almoxarifado, fornecedor, PCP e produção quando houver impacto.',
        'controls': ['Barreira física e sistêmica entre liberado e bloqueado.', 'Etiqueta com lote, data, motivo e responsável.', 'Prazo máximo de permanência definido.', 'Decisão baseada em critério aprovado.', 'Rastreabilidade de devolução, retrabalho ou descarte.', 'Revisão de reincidências por fornecedor.'],
        'kpis': [('Lead time de inspeção', 'decisão − entrada em quarentena', 'acompanhar por família'), ('Aging de quarentena', 'idade média e itens acima do prazo', 'reduzir envelhecimento'), ('Taxa de não conformidade', 'lotes NC / lotes recebidos', 'por fornecedor/material'), ('Recuperação por retrabalho', 'itens recuperados / itens NC', 'medir custo e prazo'), ('Devolução no prazo', 'devoluções concluídas no SLA / devoluções totais', 'meta interna')],
        'check': ['□ Material bloqueado fisicamente e no registro', '□ Lote, pedido, motivo e data identificados', '□ Critério de inspeção definido', '□ Resultado e evidência anexados', '□ Decisão aprovada e comunicada', '□ Status e endereço atualizados'],
    },
    {
        'id': 'ARM-01', 'name': 'Chapas / ferragens — estoque 1',
        'areas': 'ARM-CH-01/02/03 Racks horizontais MDF/MDP; ARM-FE-01/02/03 Estantes de ferragens.',
        'purpose': 'Armazenar chapas, MDF/MDP e ferragens com endereço, preservação, acuracidade e disponibilidade para picking e produção.',
        'inputs': 'Materiais liberados pelo recebimento, endereços, etiquetas, ordens de produção, reposições e inventários.',
        'outputs': 'Material armazenado, separado, reposto, inventariado ou bloqueado quando houver divergência/dano.',
        'operations': [
            ('Put-away', 'Receber material liberado, conferir endereço, acomodar por família, dimensão, lote e frequência de consumo.'),
            ('Armazenagem', 'Preservar chapas contra empeno/umidade e ferragens contra mistura, perda, corrosão e retirada sem registro.'),
            ('Picking', 'Separar por ordem, kit ou rota, seguindo identificação e sequência de produção.'),
            ('Reabastecimento', 'Mover material dos racks para picking/pulmão antes da ruptura, evitando urgência e viagem extra.'),
            ('Inventário', 'Executar contagem cíclica, tratar divergências e bloquear localização quando a causa não for conhecida.')
        ],
        'logistics': 'É o estoque de alta interação com recebimento, picking e produção. O desenho do endereçamento deve reduzir deslocamento, evitar mistura de itens semelhantes e proteger materiais volumosos.',
        'actors': 'Almoxarife, operador de empilhadeira, separador, PCP, compras e produção.',
        'controls': ['Endereço visível e único.', 'FIFO/critério de lote quando aplicável.', 'Separação de chapas por tipo, espessura e dimensão.', 'Ferragens em caixas identificadas e com unidade de medida.', 'Inspeção de integridade dos racks e corredores.', 'Contagem cíclica baseada em criticidade.'],
        'kpis': [('Acuracidade de estoque', 'saldo correto / itens contados', 'referência ≥ 98%'), ('Acuracidade de picking', 'linhas sem erro / linhas separadas', 'referência ≥ 99%'), ('Ruptura de material', 'ordens impactadas por falta / ordens', 'reduzir'), ('Tempo de picking', 'fim da separação − início', 'por família e pedido'), ('Ocupação', 'posição ou área ocupada / capacidade', 'manter faixa operacional'), ('Avaria de armazenagem', 'itens danificados / itens movimentados', 'tendência decrescente')],
        'check': ['□ Endereços, etiquetas e unidades legíveis', '□ Racks, apoios e corredores íntegros', '□ Chapas estáveis e protegidas', '□ Ferragens sem mistura e com saldo confiável', '□ Picking vinculado à ordem/kit', '□ Divergências e avarias tratadas'],
    },
    {
        'id': 'PIC-01', 'name': 'Picking e kitting',
        'areas': 'PIC-KIT-01/02 Bancadas de kitting; PIC-BUF-01/02 Pulmões de abastecimento.',
        'purpose': 'Transformar materiais armazenados em kits completos, identificados e prontos para abastecer a ordem correta no momento correto.',
        'inputs': 'Ordem de produção, lista técnica, materiais separados, ferragens, acessórios, etiquetas e prioridades do PCP.',
        'outputs': 'Kit completo, kit parcial sinalizado, material devolvido ao estoque, falta registrada ou abastecimento programado.',
        'operations': [
            ('Liberar onda de picking', 'Agrupar ordens compatíveis, definir prioridade e verificar disponibilidade antes de iniciar.'),
            ('Separar e conferir', 'Coletar itens, conferir código, quantidade, lote, acabamento e unidade de medida.'),
            ('Montar kit', 'Organizar componentes por ordem, etapa, ambiente e sequência de consumo; incluir ferragens e instruções.'),
            ('Validar kit', 'Executar conferência independente ou leitura de código e identificar kit completo/parcial.'),
            ('Abastecer pulmão', 'Posicionar no endereço de consumo, comunicar produção e retirar sobras ou embalagens.')
        ],
        'logistics': 'O picking e o kitting são a última barreira antes da produção. Um kit incompleto cria parada, busca emergencial, mistura de pedidos e perda de rastreabilidade.',
        'actors': 'Separador, kitter, almoxarife, PCP, abastecedor e líder de produção.',
        'controls': ['Ordem e versão corretas na bancada.', 'Conferência por código/quantidade.', 'Identificação de kit e status.', 'Área separada para kit completo, parcial e devolução.', 'FIFO e tratamento de sobras.', 'Registro de falta que permita atacar a causa.'],
        'kpis': [('Acuracidade do kit', 'kits sem falta/erro / kits preparados', 'referência ≥ 98%'), ('Kit completo na primeira passagem', 'kits completos sem retrabalho / kits', 'medir por família'), ('Tempo de kitting', 'kit pronto − início da separação', 'por pedido'), ('Parada por falta', 'horas de produção paradas por material', 'reduzir'), ('Aderência ao abastecimento', 'entregas na janela / entregas programadas', 'meta interna')],
        'check': ['□ Ordem, versão e prioridade conferidas', '□ Itens e quantidades separados', '□ Ferragens e acessórios incluídos', '□ Kit identificado e protegido', '□ Kit parcial bloqueado e pendência aberta', '□ Entrega no pulmão registrada'],
    },
    {
        'id': 'ARM-02', 'name': 'Perfis, frágeis e embalagens',
        'areas': 'ARM-LO-01 Cantilever de perfis longos; ARM-FR-01 Cavalete de vidros e espelhos; ARM-EM-01 Embalagens; ARM-QUI-01 Insumos químicos segregados — condicional.',
        'purpose': 'Armazenar famílias especiais que exigem preservação, segregação, acesso controlado e disponibilidade sincronizada com produção e embalagem.',
        'inputs': 'Perfis, vidros, espelhos, papelão, cantoneiras, fitas, insumos de embalagem e químicos autorizados.',
        'outputs': 'Material protegido e disponível, embalagem abastecida, item frágil separado e químico controlado conforme necessidade.',
        'operations': [
            ('Receber e classificar', 'Confirmar comprimento, fragilidade, lote, validade, embalagem original e requisitos de manuseio.'),
            ('Armazenar perfis', 'Usar cantilever, apoios, travas e identificação para evitar queda, empeno e mistura.'),
            ('Armazenar frágeis', 'Usar cavalete, proteção, separação por tipo e inspeção de trincas antes e depois da movimentação.'),
            ('Abastecer embalagens', 'Controlar consumo de papelão, cantoneiras e materiais de proteção por pedido/turno.'),
            ('Controlar químicos', 'Manter somente materiais autorizados, identificados, segregados, com ficha e controle de validade/quantidade.')
        ],
        'logistics': 'É uma área de alta sensibilidade: ocupa menos volume que chapas, mas concentra risco de avaria, perda de validade, falta de embalagem e incompatibilidade química.',
        'actors': 'Almoxarife, embalagem, produção, qualidade, HSE, manutenção e fornecedor.',
        'controls': ['Proteção contra queda, impacto, umidade e calor.', 'Cavaletes e cantilevers inspecionados.', 'Frágeis com identificação e limite de capacidade.', 'Embalagens com estoque mínimo e máximo.', 'Químicos apenas se aprovados e segregados.', 'FISPQ/SDS e validade disponíveis quando aplicável.'],
        'kpis': [('Avaria de frágeis', 'itens danificados / itens movimentados', 'reduzir'), ('Disponibilidade de embalagem', 'ordens sem falta / ordens', 'referência ≥ 98%'), ('Perda por validade', 'valor vencido / valor armazenado', 'zero como objetivo'), ('Acuracidade', 'saldo correto / itens contados', 'referência ≥ 98%'), ('Incidentes de armazenamento', 'ocorrências por período', 'investigar todos')],
        'check': ['□ Estruturas e cavaletes íntegros', '□ Perfis apoiados e travados', '□ Vidros/espelhos protegidos e identificados', '□ Embalagens abastecidas por consumo', '□ Químicos segregados e documentados', '□ Avarias e vencimentos tratados'],
    },
    {
        'id': 'UTI-01', 'name': 'Manutenção e utilidades',
        'areas': 'UTI-MAN-01 Oficina e ferramentas; UTI-ELT-01 Sala elétrica; UTI-EXA-01 Área técnica de exaustão; UTI-RES-01 Resíduos segregados — estudo.',
        'purpose': 'Manter máquinas, instalações, energia, exaustão, ferramentas e resíduos em condição de disponibilidade, segurança e rastreabilidade.',
        'inputs': 'Chamados, planos preventivos, peças, ferramentas, energia, ar, exaustão, resíduos e permissões de trabalho.',
        'outputs': 'Ativo disponível, intervenção registrada, peça consumida, resíduo segregado e risco técnico controlado.',
        'operations': [
            ('Planejar manutenção', 'Classificar chamado, prioridade, recurso, peça, janela e impacto no plano de produção.'),
            ('Executar intervenção', 'Isolar energia, controlar acesso, realizar serviço, testar e devolver o ativo com registro.'),
            ('Gerir ferramentas e peças', 'Controlar retirada, calibração, estoque mínimo, devolução e condição das ferramentas.'),
            ('Monitorar utilidades', 'Acompanhar energia, exaustão, iluminação, ar e condições que alteram qualidade ou segurança.'),
            ('Segregar resíduos', 'Separar cavacos, pó, embalagens contaminadas, óleo, sucata e resíduos comuns com rastreabilidade.')
        ],
        'logistics': 'A logística de manutenção é interna: peças e ferramentas precisam chegar à intervenção, o ativo precisa voltar ao processo e os resíduos precisam sair sem contaminar áreas ou misturar destinações.',
        'actors': 'Manutenção, elétrica, facilities, HSE, produção, almoxarifado e prestadores autorizados.',
        'controls': ['Ordem de serviço e prioridade definidas.', 'Bloqueio/etiquetagem e autorização de intervenção.', 'Ferramentas calibradas quando aplicável.', 'Teste funcional e liberação formal.', 'Inspeção de exaustão e utilidades.', 'Resíduos identificados e retirados.'],
        'kpis': [('Disponibilidade de ativo', 'tempo disponível / tempo programado', 'por máquina crítica'), ('MTBF', 'tempo operacional / número de falhas', 'aumentar'), ('MTTR', 'tempo de reparo / número de reparos', 'reduzir'), ('Preventiva no prazo', 'OS preventivas no prazo / OS previstas', 'referência ≥ 95%'), ('Reincidência', 'falhas repetidas / falhas totais', 'reduzir'), ('Segregação de resíduos', 'volumes conformes / volumes gerados', 'meta interna')],
        'check': ['□ Chamado/OS e prioridade registrados', '□ Energia e acesso controlados', '□ Ferramentas e peças disponíveis', '□ Serviço executado por pessoa autorizada', '□ Teste e liberação registrados', '□ Resíduos e documentação encerrados'],
    },
    {
        'id': 'EXP-01', 'name': 'Expedição e staging',
        'areas': 'EXP-DOC-01/02 Baias de expedição; EXP-DOC-03 Reserva de ampliação; EXP-PLA-01 Roteirização e conferência documental; EXP-STG-01/02 Staging de veículos; EXP-REV-01 Retornos e logística reversa.',
        'purpose': 'Transformar produtos liberados em cargas corretas, roteirizadas, documentadas e entregues no prazo, incluindo o tratamento dos retornos.',
        'inputs': 'Produto aprovado, pedido, embalagem, romaneio, rota, veículo, janela, documentos e ocorrências de entrega.',
        'outputs': 'Carga conferida e expedida, documento emitido, veículo liberado, retorno registrado ou ocorrência aberta.',
        'operations': [
            ('Receber produto liberado', 'Conferir status de qualidade, pedido, identificação, volume, dimensões e condição da embalagem.'),
            ('Staging por rota', 'Agrupar pedidos por cliente, região, janela e veículo, evitando mistura e bloqueio de circulação.'),
            ('Roteirizar e documentar', 'Definir sequência, conferir endereço, contato, restrições de acesso, romaneio e documentos.'),
            ('Carregar e liberar', 'Inspecionar veículo, orientar manobra, usar sinaleiro/calço quando aplicável, carregar por sequência e conferir lacre.'),
            ('Tratar retornos', 'Receber devolução, identificar motivo, separar de produto conforme e encaminhar à qualidade/logística reversa.')
        ],
        'logistics': 'É o ponto final do fluxo direto e o início do fluxo reverso. O principal controle é a integridade pedido–produto–documento–veículo–cliente.',
        'actors': 'Expedição, conferente, logística, motorista, sinaleiro, atendimento, qualidade e cliente.',
        'controls': ['Produto somente com status liberado.', 'Staging identificado por rota/pedido.', 'Conferência dupla de volumes e acessórios.', 'Veículo, doca e sequência de carga controlados.', 'Documentos e contatos conferidos.', 'Retornos com quarentena e motivo.'],
        'kpis': [('OTIF ao cliente', 'entregas no prazo e completas / entregas', 'meta definida pelo negócio'), ('Acuracidade de carga', 'cargas sem divergência / cargas', 'referência ≥ 99%'), ('Tempo de doca', 'liberação − chegada do veículo', 'reduzir'), ('Ocupação de staging', 'pedidos em espera / capacidade', 'evitar saturação'), ('Índice de retorno', 'entregas retornadas / entregas', 'por causa'), ('Avaria na expedição', 'volumes avariados / volumes expedidos', 'reduzir')],
        'check': ['□ Produto liberado e pedido identificado', '□ Volumes, acessórios e documentos conferidos', '□ Staging separado por rota/cliente', '□ Veículo e doca preparados', '□ Carga sequenciada e protegida', '□ Romaneio, liberação e retorno registrados'],
    },
    {
        'id': 'PRA-01', 'name': 'Produtos acabados e kits',
        'areas': 'PRA-KIT-01/02 Racks de módulos embalados.',
        'purpose': 'Armazenar temporariamente módulos e kits acabados preservando integridade, identificação e disponibilidade para expedição.',
        'inputs': 'Módulos montados, aprovados, embalados, identificados e direcionados pela embalagem/qualidade.',
        'outputs': 'Produto reservado para pedido, separado para staging, devolvido para correção ou inventariado.',
        'operations': [
            ('Receber produto acabado', 'Conferir liberação, pedido, volume, etiqueta, embalagem e condição física.'),
            ('Endereçar', 'Guardar por pedido, rota, data ou prioridade, evitando empilhamento inadequado e mistura.'),
            ('Reservar e separar', 'Alocar para expedição, confirmar kit completo e retirar pelo critério definido.'),
            ('Repor staging', 'Transferir no horário de corte para EXP-01, mantendo rastreabilidade de quem moveu e por quê.'),
            ('Inventariar', 'Contar módulos, conferir idade de estoque e investigar avarias ou pedidos parados.')
        ],
        'logistics': 'Funciona como pulmão entre produção/qualidade e expedição. Deve ser pequeno, organizado e orientado por janela de entrega; estoque acabado envelhecido representa capital parado e risco de avaria.',
        'actors': 'Almoxarifado de acabados, embalagem, qualidade, expedição, PCP e logística.',
        'controls': ['Status de qualidade visível.', 'Identificação por pedido e volume.', 'Endereço e capacidade de rack respeitados.', 'FIFO ou sequência de expedição aplicada.', 'Avarias e envelhecimento monitorados.', 'Reabastecimento de staging por janela.'],
        'kpis': [('Acuracidade de acabados', 'unidades corretas / unidades contadas', 'referência ≥ 99%'), ('Idade média', 'dias desde entrada no rack', 'reduzir'), ('Tempo acabado–staging', 'entrada no staging − liberação', 'por rota'), ('Avaria em estoque', 'unidades avariadas / unidades armazenadas', 'reduzir'), ('Pedido parado', 'pedidos acima da janela / pedidos armazenados', 'zero como objetivo')],
        'check': ['□ Produto liberado, embalado e identificado', '□ Pedido e volume conferidos', '□ Rack e endereço corretos', '□ Sequência de expedição definida', '□ Avarias e idade verificadas', '□ Transferência para staging registrada'],
    },
    {
        'id': 'EMB-01', 'name': 'Embalagem final e etiquetagem',
        'areas': 'EMB-MES-01/02 Mesas de embalagem.',
        'purpose': 'Proteger o móvel planejado, consolidar componentes, identificar volumes e preparar a unidade para armazenamento e transporte sem perda de rastreabilidade.',
        'inputs': 'Módulos aprovados, acessórios, ferragens, manual, materiais de proteção, etiquetas e pedido.',
        'outputs': 'Volume embalado, identificado, conferido, registrado e encaminhado a produtos acabados/staging.',
        'operations': [
            ('Preparar embalagem', 'Selecionar papelão, cantoneira, manta, fita, etiqueta e proteção conforme módulo e rota.'),
            ('Consolidar', 'Agrupar peças do mesmo pedido, incluir ferragens e acessórios e evitar mistura de ambientes.'),
            ('Identificar', 'Aplicar etiqueta com pedido, volume, cliente, posição, peso/dimensão quando exigido e orientação de manuseio.'),
            ('Conferir', 'Executar checklist de conteúdo, acabamento, embalagem, etiqueta e quantidade de volumes.'),
            ('Transferir', 'Enviar para PRA-01 ou EXP-01 pelo fluxo definido, registrando horário e responsável.')
        ],
        'logistics': 'É a interface entre qualidade/produto e expedição. A embalagem deve reduzir avaria e, ao mesmo tempo, permitir localizar rapidamente cada volume do conjunto final.',
        'actors': 'Embalador, conferente, qualidade, expedição, produção e logística.',
        'controls': ['Padrão de embalagem por família de produto.', 'Etiqueta legível e vinculada ao pedido.', 'Acessórios e ferragens conferidos.', 'Volume protegido em quinas e faces críticas.', 'Balança/medição quando necessário.', 'Registro de reembalagem e causa.'],
        'kpis': [('Acuracidade de embalagem', 'volumes sem erro / volumes embalados', 'referência ≥ 99%'), ('Tempo de embalagem', 'volume pronto − início', 'por família'), ('Índice de reembalagem', 'volumes reembalados / volumes', 'reduzir'), ('Avaria no transporte', 'avarias atribuídas à embalagem / entregas', 'reduzir'), ('Consumo de embalagem', 'material usado / unidade expedida', 'acompanhar desperdício')],
        'check': ['□ Produto e pedido conferidos', '□ Proteções aplicadas conforme padrão', '□ Ferragens, acessórios e manual incluídos', '□ Etiqueta completa e legível', '□ Quantidade de volumes validada', '□ Transferência registrada'],
    },
    {
        'id': 'PRO-01', 'name': 'Corte, CNC, borda e furação',
        'areas': 'COR-01 Seccionadora; CNC-01 Router CNC; BOR-01 Coladeira de borda; FUR-01 Furação/gabaritos; LIX-01 Lixamento com captura de pó; PRO-BUF-01 Pulmão de peças usinadas.',
        'purpose': 'Transformar chapas e componentes em peças usinadas conforme desenho, programa, acabamento e rastreabilidade da ordem.',
        'inputs': 'Chapas liberadas, lista técnica, programas CNC, planos de corte, fitas de borda, ferramentas, ordem e parâmetros.',
        'outputs': 'Peças cortadas/usinadas, peças em processo, refugo identificado, registros de produção e pulmão abastecido para montagem.',
        'operations': [
            ('Preparar ordem', 'Conferir versão do programa, material, espessura, acabamento, ferramenta e sequência.'),
            ('Cortar', 'Executar plano de corte, identificar peças, separar retalhos e registrar perdas.'),
            ('Usinar', 'Rodar CNC, borda e furação conforme parâmetros, mantendo proteção, inspeção de primeira peça e controle de troca.'),
            ('Lixar e capturar pó', 'Executar acabamento previsto e verificar exaustão/captura antes de liberar o posto.'),
            ('Consolidar WIP', 'Separar peças por ordem/ambiente, proteger, identificar e enviar ao pulmão sem criar estoque oculto.')
        ],
        'logistics': 'O fluxo interno deve ser puxado pela ordem: chapa → corte → CNC/borda/furação → lixamento → pulmão → montagem. O controle crítico é não perder a identidade das peças nem empurrar excesso de WIP para a próxima etapa.',
        'actors': 'Operador de seccionadora, CNC, borda, furação, lixamento, líder, manutenção, qualidade e PCP.',
        'controls': ['Programa e desenho na versão vigente.', 'Primeira peça aprovada antes de lote.', 'Proteções e parada de emergência funcionais.', 'Identificação por ordem, peça e ambiente.', 'Refugo e retrabalho classificados.', 'Exaustão/captura e limpeza controladas.'],
        'kpis': [('OEE', 'disponibilidade × performance × qualidade', 'acompanhar por ativo'), ('Throughput', 'peças boas / hora', 'por família'), ('Refugo', 'peças refugadas / peças produzidas', 'reduzir'), ('FPY', 'peças aprovadas sem retrabalho / produzidas', 'aumentar'), ('Setup', 'tempo entre última boa e primeira boa', 'reduzir'), ('WIP aging', 'idade das peças no pulmão', 'evitar acúmulo')],
        'check': ['□ Ordem, desenho e programa corretos', '□ Material, ferramenta e parâmetro conferidos', '□ Proteções, emergência e exaustão verificadas', '□ Primeira peça aprovada', '□ Peças identificadas por ordem/ambiente', '□ Refugo, WIP e transferência registrados'],
    },
    {
        'id': 'PRO-02', 'name': 'Montagem e acabamento seco',
        'areas': 'MON-01 Montagem e pré-montagem; MON-02 Projetos especiais e retrabalho.',
        'purpose': 'Montar módulos e componentes, executar acabamento seco, tratar projetos especiais e entregar conjuntos prontos para qualidade.',
        'inputs': 'Kits, peças usinadas, ferragens, instruções, ferramentas, ordem de produção e itens de retrabalho.',
        'outputs': 'Módulo montado, pré-montagem concluída, projeto especial tratado, retrabalho documentado e produto encaminhado à qualidade.',
        'operations': [
            ('Abastecer célula', 'Receber kit completo, conferir ordem, peças, ferragens e prioridade.'),
            ('Montar', 'Executar sequência padronizada, torque/ajuste quando aplicável e proteção da superfície.'),
            ('Tratar especiais', 'Segregar projeto fora do padrão, validar desenho e evitar improviso de componente.'),
            ('Retrabalhar', 'Registrar defeito, causa, ação, tempo e nova inspeção.'),
            ('Preparar para qualidade', 'Limpar, identificar, consolidar volumes e solicitar inspeção.')
        ],
        'logistics': 'A célula deve receber kits completos e devolver conjuntos com status claro. A logística interna controla abastecimento, retorno de sobras, movimentação de WIP e priorização de especiais sem contaminar a linha padrão.',
        'actors': 'Montador, líder de célula, engenharia, qualidade, abastecedor, PCP e manutenção.',
        'controls': ['Kit completo e versão correta.', 'Ferramenta adequada e calibrada quando necessário.', 'Sequência de montagem padronizada.', 'Separação física de especial, retrabalho e conforme.', 'Proteção de superfícies e identificação.', 'Tempo de retrabalho registrado.'],
        'kpis': [('Lead time de montagem', 'produto pronto − início', 'por família'), ('FPY de montagem', 'unidades sem retrabalho / unidades', 'aumentar'), ('Horas de retrabalho', 'horas de retrabalho / horas produtivas', 'reduzir'), ('Paradas por kit', 'ocorrências por falta / ordens', 'reduzir'), ('Aderência ao plano', 'ordens concluídas no prazo / ordens', 'meta do PCP')],
        'check': ['□ Kit, ordem e desenho conferidos', '□ Peças e ferragens completas', '□ Sequência e ferramentas disponíveis', '□ Especial/retrabalho segregado', '□ Acabamento e identificação verificados', '□ Solicitação de qualidade registrada'],
    },
    {
        'id': 'QLD-01', 'name': 'Qualidade e retrabalho',
        'areas': 'QLD-INS-01 Controle dimensional e funcional; QLD-NC-01 Quarentena final / retrabalho.',
        'purpose': 'Verificar se o conjunto fabricado atende ao projeto, aos requisitos funcionais e ao padrão de acabamento antes de embalar e expedir.',
        'inputs': 'Produto montado, desenho, ordem, critérios de aceitação, instrumentos, registros de processo e histórico de não conformidade.',
        'outputs': 'Produto liberado, não conformidade, retrabalho, quarentena final, causa registrada e feedback para processo/engenharia.',
        'operations': [
            ('Planejar inspeção', 'Definir pontos críticos, amostragem, instrumentos, sequência e responsável.'),
            ('Inspecionar', 'Verificar dimensões, esquadro, encaixe, acabamento, ferragens, funcionalidade, identificação e integridade.'),
            ('Classificar', 'Liberar, bloquear, retrabalhar ou rejeitar com registro objetivo e evidência.'),
            ('Retrabalhar', 'Enviar à célula responsável, controlar versão, reexaminar e encerrar a ocorrência.'),
            ('Retroalimentar', 'Consolidar causas, recorrências, fornecedor, máquina, método e oportunidade de melhoria.')
        ],
        'logistics': 'A qualidade controla o portão de saída do processo. Nenhum produto deve migrar para embalagem ou acabado sem status de liberação; o fluxo de não conformidade deve ser separado, rastreável e com prazo.',
        'actors': 'Inspetor, qualidade, montador, produção, engenharia, PCP, embalagem e expedição.',
        'controls': ['Critério de aceitação disponível.', 'Instrumentos identificados e válidos.', 'Amostra e lote rastreáveis.', 'Status físico e sistêmico coerentes.', 'Não conformidade com causa, disposição e prazo.', 'Reinspeção após retrabalho.'],
        'kpis': [('FPY final', 'produtos liberados sem retrabalho / produtos inspecionados', 'aumentar'), ('Defeitos por unidade', 'defeitos encontrados / unidades', 'reduzir'), ('Lead time da inspeção', 'liberação ou bloqueio − chegada', 'reduzir'), ('Fechamento de NC', 'NC encerradas no prazo / NC totais', 'referência ≥ 95%'), ('Retorno de cliente', 'pedidos com reclamação / pedidos entregues', 'reduzir'), ('Custo da não qualidade', 'retrabalho + refugo + retorno', 'acompanhar tendência')],
        'check': ['□ Desenho e critérios de aceitação vigentes', '□ Instrumentos e amostra identificados', '□ Dimensões, função e acabamento conferidos', '□ Status liberado/bloqueado aplicado', '□ NC/retrabalho com causa e prazo', '□ Reinspeção e feedback concluídos'],
    },
]


def cover():
    logo = Image(str(LOGO), width=64 * mm, height=61 * mm)
    logo.hAlign = 'CENTER'
    return [Spacer(1, 21 * mm), logo, Spacer(1, 9 * mm), P('MANUAL DE OPERAÇÃO POR SETOR', 'CoverTag'), P('LogPlanejados<br/><font size="14">Rotinas, logística e controles do móvel planejado</font>', 'SectorCoverTitle'), P('Descrição funcional dos 14 setores da estrutura operacional', 'SectorIntro'), Spacer(1, 19 * mm), P('Documento independente da maquete 3D', 'CoverNote'), P('Versão 1.0 · Novembro de 2026 · Material conceitual', 'CoverNote'), PageBreak()]


def sector_story(s):
    story = [Paragraph(f"{s['id']} · {s['name']}", styles['H1Manual']), Table([[P('<b>Subáreas e pontos de operação</b><br/>' + s['areas'], 'ManualBody')]], colWidths=[164 * mm], style=TableStyle([('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#E5E3DE')), ('BOX', (0, 0), (-1, -1), .5, BRONZE), ('LEFTPADDING', (0, 0), (-1, -1), 8), ('RIGHTPADDING', (0, 0), (-1, -1), 8), ('TOPPADDING', (0, 0), (-1, -1), 7), ('BOTTOMPADDING', (0, 0), (-1, -1), 7)])), Spacer(1, 5)]
    story += [P(f"<b>Propósito:</b> {s['purpose']}"), P(f"<b>Entradas:</b> {s['inputs']}<br/><b>Saídas:</b> {s['outputs']}"), subsection('Rotina operacional')]
    story.append(table([['Etapa', 'O que acontece']]+[[a, b] for a, b in s['operations']], [43 * mm, 121 * mm]))
    story += [subsection('Operações logísticas presentes'), P(s['logistics']), P(f"<b>Quem atua:</b> {s['actors']}"), subsection('Controles críticos')]
    story.extend([bullet(item) for item in s['controls']])
    story += [subsection('Indicadores e métricas')]
    story.append(table([['Indicador', 'Fórmula ou leitura', 'Uso gerencial']]+[[a, b, c] for a, b, c in s['kpis']], [39 * mm, 65 * mm, 60 * mm]))
    story += [subsection('Checklist de validação do setor')]
    story.append(table([['Verificação', 'Resultado / evidência / responsável / prazo']] + [[item, ''] for item in s['check']], [74 * mm, 90 * mm], header=True))
    story += [Spacer(1, 5), callout('Critério de eficiência', 'O setor é eficiente quando entrega sua saída correta, completa, identificada e no prazo para o próximo processo, sem gerar retrabalho, espera oculta, risco ou perda de rastreabilidade.', GOLD)]
    return story


def build_story():
    story = cover()
    story += section('1. Como ler este manual')
    story += [P('Este documento descreve a operação dos setores da estrutura LogPlanejados como um sistema de produção e logística de móveis planejados. A maquete 3D não é necessária para entender o conteúdo. Os códigos ADM-01, REC-01 e demais identificam áreas e podem ser usados em ordens, checklists, indicadores e registros.'), callout('Princípio do conjunto final', 'O produto não é concluído em uma única área. Cada setor deve entregar uma saída íntegra e rastreável para o próximo, até que o móvel planejado esteja aprovado, embalado, expedido e entregue ao cliente.', GOLD)]
    story += section('2. Fluxo macro do móvel planejado')
    story += [P('A cadeia deve ser administrada como um fluxo conectado. A qualidade final depende da qualidade das transições entre setores.'), table([
        ['Macroetapa', 'Setores envolvidos', 'Saída de controle'],
        ['Demanda e definição', 'ADM-01', 'Pedido, projeto e versão aprovados.'],
        ['Entrada e decisão', 'REC-01 → QUA-01', 'Material conferido, liberado ou bloqueado.'],
        ['Disponibilidade de materiais', 'ARM-01 / ARM-02', 'Estoque endereçado, íntegro e confiável.'],
        ['Separação e abastecimento', 'PIC-01 → PRO-01/PRO-02', 'Kit completo no ponto de consumo.'],
        ['Transformação', 'PRO-01 → PRO-02', 'Peças e módulos conforme roteiro.'],
        ['Verificação', 'QLD-01', 'Produto liberado ou não conformidade tratada.'],
        ['Proteção e consolidação', 'EMB-01 → PRA-01', 'Volumes identificados e preservados.'],
        ['Entrega', 'EXP-01', 'Carga correta, documentada e expedida.'],
        ['Sustentação', 'APO-01 / UTI-01', 'Pessoas, ativos, utilidades e resíduos disponíveis/controlados.'],
    ], [39 * mm, 68 * mm, 57 * mm]), Spacer(1, 6), P('Regra de passagem: nenhum setor deve empurrar uma pendência sem status para o próximo. Toda falta, divergência, dano, retrabalho ou atraso precisa ser visível, classificado e atribuído.')]
    story += section('3. Cadência de gestão e indicadores corporativos')
    story += [P('Os indicadores abaixo consolidam o desempenho do conjunto e devem ser desdobrados por setor, pedido, família de material, máquina, fornecedor e turno quando necessário.'), table([
        ['Dimensão', 'Métrica', 'Fórmula', 'Cadência'],
        ['Prazo', 'OTIF do pedido', 'pedidos entregues completos e no prazo / pedidos entregues', 'semanal/mensal'],
        ['Fluxo', 'Lead time total', 'data de entrega − data de liberação', 'por pedido'],
        ['Qualidade', 'FPY final', 'produtos sem retrabalho / produtos produzidos', 'diário/semanal'],
        ['Estoque', 'Acuracidade', 'itens sem divergência / itens contados', 'cíclico/mensal'],
        ['Produtividade', 'Throughput', 'unidades boas / hora produtiva', 'turno/dia'],
        ['Capacidade', 'Utilização', 'tempo utilizado / tempo disponível', 'diário/semanal'],
        ['Perdas', 'Custo da não qualidade', 'refugo + retrabalho + retorno + concessões', 'mensal'],
        ['Segurança', 'Incidentes e quase acidentes', 'ocorrências por horas/pessoas expostas', 'imediato/mensal'],
    ], [31 * mm, 39 * mm, 66 * mm, 28 * mm]), callout('Metas', 'Os valores de referência apresentados nos setores são pontos de partida para gestão. Devem ser calibrados com histórico, mix de produtos, capacidade, nível de serviço contratado e riscos reais da empresa.', BRONZE)]
    story += section('4. Matriz de responsabilidades')
    story += [P('A matriz abaixo define a responsabilidade mínima de cada função para que o fluxo entre setores não dependa de acordos informais. A empresa pode transformar cada linha em uma rotina de reunião, checklist ou indicador.'), table([
        ['Função', 'Responsável por', 'Entregas e controles'],
        ['Comercial / atendimento', 'Entender necessidade, prazo e restrições do cliente.', 'Briefing completo, expectativa registrada e mudança comunicada.'],
        ['Engenharia / projetos', 'Converter necessidade em solução fabricável.', 'Desenho, medidas, lista técnica, versão e aprovação.'],
        ['PCP', 'Conectar demanda, materiais, capacidade e datas.', 'Ordem, sequência, prioridades, restrições e promessa realista.'],
        ['Compras', 'Garantir suprimento conforme especificação e prazo.', 'Pedido ao fornecedor, confirmação, follow-up e divergência.'],
        ['Recebimento / almoxarifado', 'Conferir, identificar, endereçar e abastecer.', 'Status, saldo, lote, endereço, picking e inventário.'],
        ['Produção', 'Transformar materiais em peças e módulos conformes.', 'Roteiro, parâmetros, identificação, produtividade e WIP.'],
        ['Qualidade', 'Definir e verificar critérios de aceitação.', 'Liberação, NC, retrabalho, causa e feedback.'],
        ['Embalagem / expedição', 'Proteger, consolidar, documentar e entregar.', 'Etiqueta, volumes, staging, carga, romaneio e retorno.'],
        ['HSE / CIPA', 'Prevenir riscos e verificar controles.', 'Inspeções, treinamentos, ações e evidências.'],
        ['Manutenção / facilities', 'Manter ativos e utilidades disponíveis.', 'Preventiva, corretiva, bloqueio, teste e liberação.'],
        ['Gestão', 'Priorizar decisões e remover restrições.', 'Metas, recursos, plano de ação e verificação de eficácia.'],
    ], [36 * mm, 57 * mm, 71 * mm])]

    for index, sector in enumerate(SECTORS):
        story.append(PageBreak())
        story.extend(sector_story(sector))

    story += [PageBreak()]
    story += section('18. Checklist transversal do pedido completo')
    story += [P('Use esta lista para validar se o conjunto final percorreu o sistema sem lacunas. Ela não substitui os checklists específicos de cada setor; funciona como verificação de ponta a ponta.')]
    story.append(table([
        ['Fase', 'Pergunta de validação', 'Evidência esperada'],
        ['Pedido', 'Existe uma versão única, aprovada e identificada?', 'Pedido, projeto e histórico de alteração.'],
        ['Materiais', 'Todos os materiais críticos estão disponíveis e liberados?', 'Saldo, lote, status e endereço.'],
        ['Produção', 'Peças e módulos foram feitos conforme roteiro?', 'Ordem, registros de processo e identificação.'],
        ['Qualidade', 'O móvel foi inspecionado e liberado?', 'Checklist, resultado e tratamento de NC.'],
        ['Embalagem', 'Todos os volumes e acessórios estão protegidos e identificados?', 'Etiqueta, conferência e quantidade de volumes.'],
        ['Expedição', 'O pedido foi roteirizado, carregado e documentado corretamente?', 'Romaneio, conferência, veículo e liberação.'],
        ['Cliente', 'A entrega ocorreu no prazo e sem avaria?', 'Comprovante, ocorrência e pesquisa/retorno.'],
        ['Melhoria', 'Desvios foram tratados e incorporados ao padrão?', 'Ação, responsável, prazo e verificação de eficácia.'],
    ], [31 * mm, 74 * mm, 59 * mm]))
    story += section('19. Modelo de reunião diária de operação')
    story += [bullet('Segurança: houve incidente, quase acidente, condição insegura ou rota bloqueada?'), bullet('Entrega: quais pedidos estão em risco hoje e por qual setor?'), bullet('Qualidade: quais não conformidades, retrabalhos ou devoluções estão abertos?'), bullet('Materiais: quais faltas, divergências, atrasos de fornecedor ou kits incompletos?'), bullet('Capacidade: quais máquinas, pessoas, docas ou áreas são restrição?'), bullet('Ações: quem fará o quê, até quando e como será verificado?')]
    story += [Spacer(1, 8), callout('Conclusão', 'A eficiência do móvel planejado é sistêmica: o melhor setor isolado não compensa uma transição ruim. O conjunto final só é eficiente quando o pedido correto vira material correto, peça correta, montagem correta, embalagem correta e entrega correta.', GOLD)]
    return story


if __name__ == '__main__':
    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc = ManualDocTemplate(str(OUT))
    doc.build(build_story())
    print(f'PDF criado: {OUT}')
