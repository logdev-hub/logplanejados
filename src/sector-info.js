// Conteúdo dos pop-ups por área. Base: tools/create_sector_operations_manual.py; siglas, armazenagem e recursos são premissas didáticas.
export const SIGLAS={"SHO": "Showroom", "REC": "Recepção ou recebimento", "PRJ": "Projetos", "PCP": "Planejamento e Controle da Produção", "DOC": "Doca / baia", "CNF": "Conferência", "CH": "Chapas", "INS": "Inspeção", "VES": "Vestiário", "REF": "Refeitório", "APP": "Aguardando aprovação", "NC": "Não conforme", "REV": "Reversa (devoluções)", "FE": "Ferragens", "KIT": "Kit (montagem de kits)", "BUF": "Buffer (pulmão)", "LO": "Perfis longos", "FR": "Frágeis", "EM": "Embalagens", "QUI": "Químicos", "MAN": "Manutenção", "ELT": "Elétrica", "EXA": "Exaustão", "RES": "Resíduos", "PLA": "Planejamento de rotas", "STG": "Staging (pré-carregamento)", "MES": "Mesa", "COR": "Corte", "CNC": "Comando Numérico Computadorizado", "BOR": "Borda", "FUR": "Furação", "LIX": "Lixamento", "MON": "Montagem", "ADM": "Administração", "APO": "Apoio", "QUA": "Qualidade / quarentena", "ARM": "Armazenagem", "PIC": "Picking (separação)", "UTI": "Utilidades", "EXP": "Expedição", "PRA": "Produtos acabados", "EMB": "Embalagem", "PRO": "Produção", "QLD": "Qualidade final"};
export const SETORES={
 "ADM-01": {
  "sigla": "ADM = Administração",
  "funcao": "Converter a necessidade do cliente em uma ordem tecnicamente liberada, economicamente viável e programável, conectando atendimento, engenharia, PCP, compras e logística.",
  "logistica": "É o ponto de planejamento do fluxo: cria a demanda, define a lista de materiais, agenda recebimentos, coordena prioridades e estabelece a promessa de entrega. A rotina logística deve impedir que uma ordem incompleta avance para produção.",
  "entradas": "Briefing do cliente, medidas, ambiente, orçamento, prazo, projeto aprovado, catálogo de materiais, capacidade produtiva, estoque e lead time de fornecedores.",
  "saidas": "Pedido aprovado, desenho técnico, lista de materiais, roteiro de fabricação, ordem de produção, plano de compras, promessa de entrega e histórico de alterações.",
  "operacoes": [
   [
    "Atendimento e briefing",
    "Capturar necessidades, uso do ambiente, dimensões, acabamentos, restrições de acesso e prazo. Registrar premissas e pendências."
   ],
   [
    "Engenharia e projetos",
    "Transformar o briefing em desenho, especificações, ferragens, medidas críticas, tolerâncias e lista técnica. Submeter aprovação antes da liberação."
   ],
   [
    "PCP",
    "Verificar capacidade, sequenciar ordens, definir datas, reservar materiais e comunicar restrições a produção, compras e logística."
   ],
   [
    "Compras",
    "Gerar necessidades, cotar, aprovar fornecedor, confirmar prazo e garantir que a compra esteja vinculada ao pedido correto."
   ],
   [
    "Controle de alterações",
    "Bloquear versões obsoletas, registrar mudança de medida/material e avaliar impacto em custo, prazo, estoque e produção."
   ]
  ],
  "equipe": [
   "Consultor comercial",
   "cliente",
   "projetista",
   "engenharia",
   "PCP",
   "comprador",
   "coordenador logístico",
   "gestor"
  ],
  "armazenagem": [
   "Sem estoque de materiais: guarda pedidos, desenhos e versões aprovadas (arquivo físico e digital).",
   "O showroom expõe a cozinha e o guarda-roupas de demonstração."
  ],
  "recursos": [
   "Computadores e software de projeto",
   "Sistema de pedidos e PCP",
   "Catálogo e amostras de acabamento",
   "Mesas de atendimento"
  ],
  "controles": [
   "Pedido com identificação única e versão vigente.",
   "Desenho aprovado e medidas críticas conferidas.",
   "Lista técnica compatível com o desenho e com o estoque.",
   "Datas de compra, recebimento, produção e expedição coerentes.",
   "Alterações formalizadas antes de separar ou fabricar.",
   "Pendências visíveis com responsável e prazo."
  ],
  "indicadores": [
   [
    "Lead time de liberação",
    "data de ordem liberada − data de briefing",
    "reduzir sem liberar pedido incompleto"
   ],
   [
    "Completude da ordem",
    "ordens sem pendência / ordens liberadas",
    "referência inicial ≥ 98%"
   ],
   [
    "Alteração pós-liberação",
    "ordens alteradas após liberação / ordens liberadas",
    "monitorar causa e impacto"
   ],
   [
    "Aderência ao plano",
    "ordens no prazo / ordens programadas",
    "meta calibrada pelo PCP"
   ],
   [
    "OTIF de fornecedor",
    "entregas completas e no prazo / entregas previstas",
    "acompanhar por fornecedor"
   ]
  ]
 },
 "REC-01": {
  "sigla": "REC = Recebimento",
  "funcao": "Receber materiais com segurança, conferência, rastreabilidade e direcionamento correto para inspeção, quarentena, estoque ou abastecimento.",
  "logistica": "É a porta de entrada do fluxo de materiais. O controle principal é não transformar descarga em estoque: todo volume deve ter status, endereço temporário, responsável e próxima decisão.",
  "entradas": "Veículo, nota fiscal, pedido de compra, agendamento, volumes, chapas, ferragens, perfis, embalagens e documentos de qualidade.",
  "saidas": "Recebimento registrado, material identificado, divergência aberta, item liberado para estoque ou material encaminhado à quarentena.",
  "operacoes": [
   [
    "Agendamento e acesso",
    "Confirmar fornecedor, pedido, veículo, tipo de carga, janela, doca e necessidade de equipamento ou sinaleiro."
   ],
   [
    "Descarga",
    "Isolar área, posicionar veículo, controlar calços quando aplicável, descarregar por sequência e evitar mistura de pedidos."
   ],
   [
    "Conferência documental",
    "Comparar nota, pedido, quantidade, unidade, lote, item e condição comercial."
   ],
   [
    "Conferência física",
    "Verificar volumes, dimensões críticas, avarias, umidade, embalagem, identificação e integridade."
   ],
   [
    "Direcionamento",
    "Enviar material conforme: estoque, inspeção, quarentena, apoio de chapas ou picking urgente."
   ]
  ],
  "equipe": [
   "Recebedor",
   "conferente",
   "motorista",
   "operador de empilhadeira",
   "qualidade",
   "almoxarifado",
   "compras"
  ],
  "armazenagem": [
   "Armazenagem apenas temporária: nada fica aqui como estoque.",
   "Apoio de chapas recebidas (REC-CH-01) e baia interna (REC-DOC-01), com material identificado por status."
  ],
  "recursos": [
   "Empilhadeira ou paleteira",
   "Instrumentos de medição",
   "Leitor e etiquetas de status",
   "Documentos: nota fiscal e pedido de compra"
  ],
  "controles": [
   "Doca liberada e rota de pedestres protegida.",
   "Conferência cega ou dupla para itens críticos.",
   "Registro fotográfico/autorizado de avaria.",
   "Etiqueta de status: recebido, aguardando inspeção, bloqueado ou liberado.",
   "Divergência vinculada a pedido e fornecedor.",
   "Tempo de doca monitorado."
  ],
  "indicadores": [
   [
    "Tempo de doca",
    "saída do veículo − chegada",
    "reduzir filas e espera"
   ],
   [
    "Acuracidade de recebimento",
    "linhas conferidas sem divergência / linhas recebidas",
    "referência inicial ≥ 98%"
   ],
   [
    "Avaria na entrada",
    "volumes avariados / volumes recebidos",
    "tendência decrescente"
   ],
   [
    "Tempo até estoque",
    "liberação − chegada",
    "medir por família de material"
   ],
   [
    "OTIF fornecedor",
    "recebimentos completos e no prazo / previstos",
    "medir por fornecedor"
   ]
  ]
 },
 "APO-01": {
  "sigla": "APO = Apoio",
  "funcao": "Sustentar a disponibilidade, higiene, recuperação e organização das equipes, reduzindo interrupções e riscos indiretos na operação.",
  "logistica": "A logística de apoio envolve abastecimento de consumíveis, uniformes, EPIs, refeições e retirada de resíduos. O objetivo é evitar que a falta de recurso básico gere parada, improviso ou circulação indevida.",
  "entradas": "Pessoas, uniformes, EPIs de uso definido, materiais de limpeza, alimentos, água, insumos sanitários e registros de manutenção.",
  "saidas": "Colaboradores aptos a iniciar o turno, áreas higienizadas, resíduos segregados e ocorrências encaminhadas.",
  "operacoes": [
   [
    "Troca e preparação",
    "Disponibilizar vestiário, armários, uniformes e orientação de acesso às áreas operacionais."
   ],
   [
    "Higiene e abastecimento",
    "Inspecionar sanitários, água, sabonete, papel, limpeza e manutenção em frequência definida."
   ],
   [
    "Refeição e pausas",
    "Controlar capacidade, limpeza, fluxo de pessoas, conservação dos alimentos e retorno ao posto."
   ],
   [
    "Resíduos e ocorrências",
    "Segregar resíduos, registrar falta de insumo, vazamento, incidente ou necessidade de manutenção."
   ]
  ],
  "equipe": [
   "Facilities",
   "limpeza",
   "segurança do trabalho",
   "supervisores",
   "colaboradores",
   "fornecedor de refeições",
   "manutenção predial"
  ],
  "armazenagem": [
   "Sem armazenagem produtiva: armários de vestiário e guarda de alimentos separada das áreas com pó e produtos químicos."
  ],
  "recursos": [
   "Armários e bancos",
   "Sanitários",
   "Refeitório com mesas e equipamentos de aquecimento",
   "Material de limpeza e higiene"
  ],
  "controles": [
   "Ronda de limpeza e reposição por turno.",
   "Capacidade e condições de uso registradas.",
   "Separação entre roupa limpa, suja e EPI quando aplicável.",
   "Rotas de abastecimento sem cruzamento desnecessário com produção.",
   "Canal de chamados e prazo de atendimento."
  ],
  "indicadores": [
   [
    "Disponibilidade de insumos",
    "verificações sem falta / verificações totais",
    "referência ≥ 98%"
   ],
   [
    "Cumprimento da limpeza",
    "rotinas realizadas / rotinas previstas",
    "100% por turno"
   ],
   [
    "Chamados no prazo",
    "chamados encerrados no SLA / chamados totais",
    "acompanhar por tipo"
   ],
   [
    "Ocorrências de apoio",
    "número por período",
    "analisar causa e repetição"
   ]
  ]
 },
 "QUA-01": {
  "sigla": "QUA = Qualidade de entrada / quarentena",
  "funcao": "Impedir que material suspeito, divergente ou não conforme entre no estoque liberado ou na produção sem decisão documentada.",
  "logistica": "É o pulmão de decisão entre recebimento e estoque. O risco logístico é a contaminação do estoque por itens sem status claro ou o envelhecimento da quarentena sem responsável.",
  "entradas": "Materiais recebidos, resultados de conferência, certificados, amostras, reclamações, devoluções e registros de inspeção.",
  "saidas": "Material aprovado, bloqueado, devolvido, retrabalhado, sucateado ou liberado com desvio formalmente aprovado.",
  "operacoes": [
   [
    "Retenção",
    "Identificar lote/volume, bloquear no sistema e separar fisicamente do material liberado."
   ],
   [
    "Inspeção",
    "Definir amostragem, verificar dimensões, aparência, quantidade, documentação e requisitos da ordem."
   ],
   [
    "Decisão",
    "Classificar conforme, não conforme, condicional, devolução, retrabalho ou descarte."
   ],
   [
    "Tratamento",
    "Comunicar compras, fornecedor, qualidade, PCP e almoxarifado; controlar prazo e destino."
   ],
   [
    "Fechamento",
    "Atualizar status, liberar endereço, registrar causa e alimentar ações corretivas."
   ]
  ],
  "equipe": [
   "Qualidade",
   "recebimento",
   "compras",
   "almoxarifado",
   "fornecedor",
   "PCP",
   "produção quando houver impacto"
  ],
  "armazenagem": [
   "Três zonas no piso, sem mistura: aguardando inspeção, não conforme e triagem/devolução.",
   "Material bloqueado fica fisicamente separado até a decisão."
  ],
  "recursos": [
   "Instrumentos de medição",
   "Etiquetas de bloqueio e liberação",
   "Registro de não conformidade",
   "Boa iluminação para inspeção visual"
  ],
  "controles": [
   "Barreira física e sistêmica entre liberado e bloqueado.",
   "Etiqueta com lote, data, motivo e responsável.",
   "Prazo máximo de permanência definido.",
   "Decisão baseada em critério aprovado.",
   "Rastreabilidade de devolução, retrabalho ou descarte.",
   "Revisão de reincidências por fornecedor."
  ],
  "indicadores": [
   [
    "Lead time de inspeção",
    "decisão − entrada em quarentena",
    "acompanhar por família"
   ],
   [
    "Aging de quarentena",
    "idade média e itens acima do prazo",
    "reduzir envelhecimento"
   ],
   [
    "Taxa de não conformidade",
    "lotes NC / lotes recebidos",
    "por fornecedor/material"
   ],
   [
    "Recuperação por retrabalho",
    "itens recuperados / itens NC",
    "medir custo e prazo"
   ],
   [
    "Devolução no prazo",
    "devoluções concluídas no SLA / devoluções totais",
    "meta interna"
   ]
  ]
 },
 "ARM-01": {
  "sigla": "ARM = Armazenagem (estoque 1)",
  "funcao": "Armazenar chapas, MDF/MDP e ferragens com endereço, preservação, acuracidade e disponibilidade para picking e produção.",
  "logistica": "É o estoque de alta interação com recebimento, picking e produção. O desenho do endereçamento deve reduzir deslocamento, evitar mistura de itens semelhantes e proteger materiais volumosos.",
  "entradas": "Materiais liberados pelo recebimento, endereços, etiquetas, ordens de produção, reposições e inventários.",
  "saidas": "Material armazenado, separado, reposto, inventariado ou bloqueado quando houver divergência/dano.",
  "operacoes": [
   [
    "Put-away",
    "Receber material liberado, conferir endereço, acomodar por família, dimensão, lote e frequência de consumo."
   ],
   [
    "Armazenagem",
    "Preservar chapas contra empeno/umidade e ferragens contra mistura, perda, corrosão e retirada sem registro."
   ],
   [
    "Picking",
    "Separar por ordem, kit ou rota, seguindo identificação e sequência de produção."
   ],
   [
    "Reabastecimento",
    "Mover material dos racks para picking/pulmão antes da ruptura, evitando urgência e viagem extra."
   ],
   [
    "Inventário",
    "Executar contagem cíclica, tratar divergências e bloquear localização quando a causa não for conhecida."
   ]
  ],
  "equipe": [
   "Almoxarife",
   "operador de empilhadeira",
   "separador",
   "PCP",
   "compras",
   "produção"
  ],
  "armazenagem": [
   "Três racks horizontais para chapas MDF/MDP (ARM-CH-01 a 03), cada um com 4,5 × 8 m e 2,1 m de altura.",
   "Três estantes de ferragens (ARM-FE-01 a 03) com 2,3 m de altura.",
   "Endereçamento, saldo e lote por posição; atenção ao risco de tombamento e à capacidade de carga."
  ],
  "recursos": [
   "Empilhadeira e carrinhos de chapas",
   "Caixas organizadoras de ferragens",
   "Etiquetas de endereço",
   "Controle de saldo e inventário"
  ],
  "controles": [
   "Endereço visível e único.",
   "FIFO/critério de lote quando aplicável.",
   "Separação de chapas por tipo, espessura e dimensão.",
   "Ferragens em caixas identificadas e com unidade de medida.",
   "Inspeção de integridade dos racks e corredores.",
   "Contagem cíclica baseada em criticidade."
  ],
  "indicadores": [
   [
    "Acuracidade de estoque",
    "saldo correto / itens contados",
    "referência ≥ 98%"
   ],
   [
    "Acuracidade de picking",
    "linhas sem erro / linhas separadas",
    "referência ≥ 99%"
   ],
   [
    "Ruptura de material",
    "ordens impactadas por falta / ordens",
    "reduzir"
   ],
   [
    "Tempo de picking",
    "fim da separação − início",
    "por família e pedido"
   ],
   [
    "Ocupação",
    "posição ou área ocupada / capacidade",
    "manter faixa operacional"
   ],
   [
    "Avaria de armazenagem",
    "itens danificados / itens movimentados",
    "tendência decrescente"
   ]
  ]
 },
 "PIC-01": {
  "sigla": "PIC = Picking (separação) e kitting (montagem de kits)",
  "funcao": "Transformar materiais armazenados em kits completos, identificados e prontos para abastecer a ordem correta no momento correto.",
  "logistica": "O picking e o kitting são a última barreira antes da produção. Um kit incompleto cria parada, busca emergencial, mistura de pedidos e perda de rastreabilidade.",
  "entradas": "Ordem de produção, lista técnica, materiais separados, ferragens, acessórios, etiquetas e prioridades do PCP.",
  "saidas": "Kit completo, kit parcial sinalizado, material devolvido ao estoque, falta registrada ou abastecimento programado.",
  "operacoes": [
   [
    "Liberar onda de picking",
    "Agrupar ordens compatíveis, definir prioridade e verificar disponibilidade antes de iniciar."
   ],
   [
    "Separar e conferir",
    "Coletar itens, conferir código, quantidade, lote, acabamento e unidade de medida."
   ],
   [
    "Montar kit",
    "Organizar componentes por ordem, etapa, ambiente e sequência de consumo; incluir ferragens e instruções."
   ],
   [
    "Validar kit",
    "Executar conferência independente ou leitura de código e identificar kit completo/parcial."
   ],
   [
    "Abastecer pulmão",
    "Posicionar no endereço de consumo, comunicar produção e retirar sobras ou embalagens."
   ]
  ],
  "equipe": [
   "Separador",
   "kitter",
   "almoxarife",
   "PCP",
   "abastecedor",
   "líder de produção"
  ],
  "armazenagem": [
   "Dois pulmões de abastecimento (PIC-BUF-01 e 02) guardam kits prontos até o consumo.",
   "Armazenagem de curta duração, organizada por ordem de produção."
  ],
  "recursos": [
   "Duas bancadas de kitting",
   "Carrinhos de abastecimento",
   "Lista de separação",
   "Cartões ou sinais Kanban"
  ],
  "controles": [
   "Ordem e versão corretas na bancada.",
   "Conferência por código/quantidade.",
   "Identificação de kit e status.",
   "Área separada para kit completo, parcial e devolução.",
   "FIFO e tratamento de sobras.",
   "Registro de falta que permita atacar a causa."
  ],
  "indicadores": [
   [
    "Acuracidade do kit",
    "kits sem falta/erro / kits preparados",
    "referência ≥ 98%"
   ],
   [
    "Kit completo na primeira passagem",
    "kits completos sem retrabalho / kits",
    "medir por família"
   ],
   [
    "Tempo de kitting",
    "kit pronto − início da separação",
    "por pedido"
   ],
   [
    "Parada por falta",
    "horas de produção paradas por material",
    "reduzir"
   ],
   [
    "Aderência ao abastecimento",
    "entregas na janela / entregas programadas",
    "meta interna"
   ]
  ]
 },
 "ARM-02": {
  "sigla": "ARM = Armazenagem (estoque 2)",
  "funcao": "Armazenar famílias especiais que exigem preservação, segregação, acesso controlado e disponibilidade sincronizada com produção e embalagem.",
  "logistica": "É uma área de alta sensibilidade: ocupa menos volume que chapas, mas concentra risco de avaria, perda de validade, falta de embalagem e incompatibilidade química.",
  "entradas": "Perfis, vidros, espelhos, papelão, cantoneiras, fitas, insumos de embalagem e químicos autorizados.",
  "saidas": "Material protegido e disponível, embalagem abastecida, item frágil separado e químico controlado conforme necessidade.",
  "operacoes": [
   [
    "Receber e classificar",
    "Confirmar comprimento, fragilidade, lote, validade, embalagem original e requisitos de manuseio."
   ],
   [
    "Armazenar perfis",
    "Usar cantilever, apoios, travas e identificação para evitar queda, empeno e mistura."
   ],
   [
    "Armazenar frágeis",
    "Usar cavalete, proteção, separação por tipo e inspeção de trincas antes e depois da movimentação."
   ],
   [
    "Abastecer embalagens",
    "Controlar consumo de papelão, cantoneiras e materiais de proteção por pedido/turno."
   ],
   [
    "Controlar químicos",
    "Manter somente materiais autorizados, identificados, segregados, com ficha e controle de validade/quantidade."
   ]
  ],
  "equipe": [
   "Almoxarife",
   "embalagem",
   "produção",
   "qualidade",
   "HSE (saúde, segurança e meio ambiente)",
   "manutenção",
   "fornecedor"
  ],
  "armazenagem": [
   "Cantilever para perfis longos (ARM-LO-01).",
   "Cavalete apropriado para vidros e espelhos (ARM-FR-01).",
   "Área de embalagens: papelão e cantoneiras (ARM-EM-01).",
   "Insumos químicos segregados, em caráter condicional (ARM-QUI-01)."
  ],
  "recursos": [
   "Carrinhos para peças longas",
   "Ventosas e suportes para vidro",
   "Etiquetas de fragilidade",
   "Contenção e fichas de segurança para químicos"
  ],
  "controles": [
   "Proteção contra queda, impacto, umidade e calor.",
   "Cavaletes e cantilevers inspecionados.",
   "Frágeis com identificação e limite de capacidade.",
   "Embalagens com estoque mínimo e máximo.",
   "Químicos apenas se aprovados e segregados.",
   "FISPQ/SDS e validade disponíveis quando aplicável."
  ],
  "indicadores": [
   [
    "Avaria de frágeis",
    "itens danificados / itens movimentados",
    "reduzir"
   ],
   [
    "Disponibilidade de embalagem",
    "ordens sem falta / ordens",
    "referência ≥ 98%"
   ],
   [
    "Perda por validade",
    "valor vencido / valor armazenado",
    "zero como objetivo"
   ],
   [
    "Acuracidade",
    "saldo correto / itens contados",
    "referência ≥ 98%"
   ],
   [
    "Incidentes de armazenamento",
    "ocorrências por período",
    "investigar todos"
   ]
  ]
 },
 "UTI-01": {
  "sigla": "UTI = Utilidades e manutenção",
  "funcao": "Manter máquinas, instalações, energia, exaustão, ferramentas e resíduos em condição de disponibilidade, segurança e rastreabilidade.",
  "logistica": "A logística de manutenção é interna: peças e ferramentas precisam chegar à intervenção, o ativo precisa voltar ao processo e os resíduos precisam sair sem contaminar áreas ou misturar destinações.",
  "entradas": "Chamados, planos preventivos, peças, ferramentas, energia, ar, exaustão, resíduos e permissões de trabalho.",
  "saidas": "Ativo disponível, intervenção registrada, peça consumida, resíduo segregado e risco técnico controlado.",
  "operacoes": [
   [
    "Planejar manutenção",
    "Classificar chamado, prioridade, recurso, peça, janela e impacto no plano de produção."
   ],
   [
    "Executar intervenção",
    "Isolar energia, controlar acesso, realizar serviço, testar e devolver o ativo com registro."
   ],
   [
    "Gerir ferramentas e peças",
    "Controlar retirada, calibração, estoque mínimo, devolução e condição das ferramentas."
   ],
   [
    "Monitorar utilidades",
    "Acompanhar energia, exaustão, iluminação, ar e condições que alteram qualidade ou segurança."
   ],
   [
    "Segregar resíduos",
    "Separar cavacos, pó, embalagens contaminadas, óleo, sucata e resíduos comuns com rastreabilidade."
   ]
  ],
  "equipe": [
   "Manutenção",
   "elétrica",
   "facilities",
   "HSE (saúde, segurança e meio ambiente)",
   "produção",
   "almoxarifado",
   "prestadores autorizados"
  ],
  "armazenagem": [
   "Ferramentas e peças de reposição na oficina (UTI-MAN-01).",
   "Resíduos segregados (UTI-RES-01), em estudo."
  ],
  "recursos": [
   "Ferramental de manutenção",
   "Painéis e quadros elétricos",
   "Sistema de exaustão e captação de pó",
   "Bloqueio e etiquetagem de máquinas"
  ],
  "controles": [
   "Ordem de serviço e prioridade definidas.",
   "Bloqueio/etiquetagem e autorização de intervenção.",
   "Ferramentas calibradas quando aplicável.",
   "Teste funcional e liberação formal.",
   "Inspeção de exaustão e utilidades.",
   "Resíduos identificados e retirados."
  ],
  "indicadores": [
   [
    "Disponibilidade de ativo",
    "tempo disponível / tempo programado",
    "por máquina crítica"
   ],
   [
    "MTBF",
    "tempo operacional / número de falhas",
    "aumentar"
   ],
   [
    "MTTR",
    "tempo de reparo / número de reparos",
    "reduzir"
   ],
   [
    "Preventiva no prazo",
    "OS preventivas no prazo / OS previstas",
    "referência ≥ 95%"
   ],
   [
    "Reincidência",
    "falhas repetidas / falhas totais",
    "reduzir"
   ],
   [
    "Segregação de resíduos",
    "volumes conformes / volumes gerados",
    "meta interna"
   ]
  ]
 },
 "EXP-01": {
  "sigla": "EXP = Expedição",
  "funcao": "Transformar produtos liberados em cargas corretas, roteirizadas, documentadas e entregues no prazo, incluindo o tratamento dos retornos.",
  "logistica": "É o ponto final do fluxo direto e o início do fluxo reverso. O principal controle é a integridade pedido–produto–documento–veículo–cliente.",
  "entradas": "Produto aprovado, pedido, embalagem, romaneio, rota, veículo, janela, documentos e ocorrências de entrega.",
  "saidas": "Carga conferida e expedida, documento emitido, veículo liberado, retorno registrado ou ocorrência aberta.",
  "operacoes": [
   [
    "Receber produto liberado",
    "Conferir status de qualidade, pedido, identificação, volume, dimensões e condição da embalagem."
   ],
   [
    "Staging por rota",
    "Agrupar pedidos por cliente, região, janela e veículo, evitando mistura e bloqueio de circulação."
   ],
   [
    "Roteirizar e documentar",
    "Definir sequência, conferir endereço, contato, restrições de acesso, romaneio e documentos."
   ],
   [
    "Carregar e liberar",
    "Inspecionar veículo, orientar manobra, usar sinaleiro/calço quando aplicável, carregar por sequência e conferir lacre."
   ],
   [
    "Tratar retornos",
    "Receber devolução, identificar motivo, separar de produto conforme e encaminhar à qualidade/logística reversa."
   ]
  ],
  "equipe": [
   "Expedição",
   "conferente",
   "logística",
   "motorista",
   "sinaleiro",
   "atendimento",
   "qualidade",
   "cliente"
  ],
  "armazenagem": [
   "Staging (área de pré-carregamento) para dois veículos (EXP-STG-01 e 02).",
   "Baias de expedição 01 e 02, reserva de ampliação e zona de retornos (EXP-REV-01).",
   "Volumes agrupados por rota e cliente; permanência curta."
  ],
  "recursos": [
   "Dois veículos de 10 m³ (premissa da frota)",
   "Carrinhos e paleteira",
   "Romaneio, nota fiscal e roteiro",
   "Cintas, mantas e cantoneiras de proteção"
  ],
  "controles": [
   "Produto somente com status liberado.",
   "Staging identificado por rota/pedido.",
   "Conferência dupla de volumes e acessórios.",
   "Veículo, doca e sequência de carga controlados.",
   "Documentos e contatos conferidos.",
   "Retornos com quarentena e motivo."
  ],
  "indicadores": [
   [
    "OTIF ao cliente",
    "entregas no prazo e completas / entregas",
    "meta definida pelo negócio"
   ],
   [
    "Acuracidade de carga",
    "cargas sem divergência / cargas",
    "referência ≥ 99%"
   ],
   [
    "Tempo de doca",
    "liberação − chegada do veículo",
    "reduzir"
   ],
   [
    "Ocupação de staging",
    "pedidos em espera / capacidade",
    "evitar saturação"
   ],
   [
    "Índice de retorno",
    "entregas retornadas / entregas",
    "por causa"
   ],
   [
    "Avaria na expedição",
    "volumes avariados / volumes expedidos",
    "reduzir"
   ]
  ]
 },
 "PRA-01": {
  "sigla": "PRA = Produtos Acabados",
  "funcao": "Armazenar temporariamente módulos e kits acabados preservando integridade, identificação e disponibilidade para expedição.",
  "logistica": "Funciona como pulmão entre produção/qualidade e expedição. Deve ser pequeno, organizado e orientado por janela de entrega; estoque acabado envelhecido representa capital parado e risco de avaria.",
  "entradas": "Módulos montados, aprovados, embalados, identificados e direcionados pela embalagem/qualidade.",
  "saidas": "Produto reservado para pedido, separado para staging, devolvido para correção ou inventariado.",
  "operacoes": [
   [
    "Receber produto acabado",
    "Conferir liberação, pedido, volume, etiqueta, embalagem e condição física."
   ],
   [
    "Endereçar",
    "Guardar por pedido, rota, data ou prioridade, evitando empilhamento inadequado e mistura."
   ],
   [
    "Reservar e separar",
    "Alocar para expedição, confirmar kit completo e retirar pelo critério definido."
   ],
   [
    "Repor staging",
    "Transferir no horário de corte para EXP-01, mantendo rastreabilidade de quem moveu e por quê."
   ],
   [
    "Inventariar",
    "Contar módulos, conferir idade de estoque e investigar avarias ou pedidos parados."
   ]
  ],
  "equipe": [
   "Almoxarifado de acabados",
   "embalagem",
   "qualidade",
   "expedição",
   "PCP",
   "logística"
  ],
  "armazenagem": [
   "Dois racks de módulos embalados (PRA-KIT-01 e 02), 7 × 7 m e 2,3 m de altura.",
   "Armazenagem temporária por pedido, preservando embalagem e etiqueta."
  ],
  "recursos": [
   "Carrinhos de movimentação",
   "Etiquetas por volume e pedido",
   "Controle de endereço e saldo",
   "Proteções contra impacto e umidade"
  ],
  "controles": [
   "Status de qualidade visível.",
   "Identificação por pedido e volume.",
   "Endereço e capacidade de rack respeitados.",
   "FIFO ou sequência de expedição aplicada.",
   "Avarias e envelhecimento monitorados.",
   "Reabastecimento de staging por janela."
  ],
  "indicadores": [
   [
    "Acuracidade de acabados",
    "unidades corretas / unidades contadas",
    "referência ≥ 99%"
   ],
   [
    "Idade média",
    "dias desde entrada no rack",
    "reduzir"
   ],
   [
    "Tempo acabado–staging",
    "entrada no staging − liberação",
    "por rota"
   ],
   [
    "Avaria em estoque",
    "unidades avariadas / unidades armazenadas",
    "reduzir"
   ],
   [
    "Pedido parado",
    "pedidos acima da janela / pedidos armazenados",
    "zero como objetivo"
   ]
  ]
 },
 "EMB-01": {
  "sigla": "EMB = Embalagem final",
  "funcao": "Proteger o móvel planejado, consolidar componentes, identificar volumes e preparar a unidade para armazenamento e transporte sem perda de rastreabilidade.",
  "logistica": "É a interface entre qualidade/produto e expedição. A embalagem deve reduzir avaria e, ao mesmo tempo, permitir localizar rapidamente cada volume do conjunto final.",
  "entradas": "Módulos aprovados, acessórios, ferragens, manual, materiais de proteção, etiquetas e pedido.",
  "saidas": "Volume embalado, identificado, conferido, registrado e encaminhado a produtos acabados/staging.",
  "operacoes": [
   [
    "Preparar embalagem",
    "Selecionar papelão, cantoneira, manta, fita, etiqueta e proteção conforme módulo e rota."
   ],
   [
    "Consolidar",
    "Agrupar peças do mesmo pedido, incluir ferragens e acessórios e evitar mistura de ambientes."
   ],
   [
    "Identificar",
    "Aplicar etiqueta com pedido, volume, cliente, posição, peso/dimensão quando exigido e orientação de manuseio."
   ],
   [
    "Conferir",
    "Executar checklist de conteúdo, acabamento, embalagem, etiqueta e quantidade de volumes."
   ],
   [
    "Transferir",
    "Enviar para PRA-01 ou EXP-01 pelo fluxo definido, registrando horário e responsável."
   ]
  ],
  "equipe": [
   "Embalador",
   "conferente",
   "qualidade",
   "expedição",
   "produção",
   "logística"
  ],
  "armazenagem": [
   "Sem estoque próprio: insumos vêm do ARM-02 e o volume pronto segue para o PRA-01.",
   "Pulmão mínimo de material de embalagem junto às mesas."
  ],
  "recursos": [
   "Duas mesas de embalagem",
   "Papelão, filme e cantoneiras",
   "Impressora de etiquetas",
   "Checklist de volumes"
  ],
  "controles": [
   "Padrão de embalagem por família de produto.",
   "Etiqueta legível e vinculada ao pedido.",
   "Acessórios e ferragens conferidos.",
   "Volume protegido em quinas e faces críticas.",
   "Balança/medição quando necessário.",
   "Registro de reembalagem e causa."
  ],
  "indicadores": [
   [
    "Acuracidade de embalagem",
    "volumes sem erro / volumes embalados",
    "referência ≥ 99%"
   ],
   [
    "Tempo de embalagem",
    "volume pronto − início",
    "por família"
   ],
   [
    "Índice de reembalagem",
    "volumes reembalados / volumes",
    "reduzir"
   ],
   [
    "Avaria no transporte",
    "avarias atribuídas à embalagem / entregas",
    "reduzir"
   ],
   [
    "Consumo de embalagem",
    "material usado / unidade expedida",
    "acompanhar desperdício"
   ]
  ]
 },
 "PRO-01": {
  "sigla": "PRO = Produção (usinagem)",
  "funcao": "Transformar chapas e componentes em peças usinadas conforme desenho, programa, acabamento e rastreabilidade da ordem.",
  "logistica": "O fluxo interno deve ser puxado pela ordem: chapa → corte → CNC/borda/furação → lixamento → pulmão → montagem. O controle crítico é não perder a identidade das peças nem empurrar excesso de WIP para a próxima etapa.",
  "entradas": "Chapas liberadas, lista técnica, programas CNC, planos de corte, fitas de borda, ferramentas, ordem e parâmetros.",
  "saidas": "Peças cortadas/usinadas, peças em processo, refugo identificado, registros de produção e pulmão abastecido para montagem.",
  "operacoes": [
   [
    "Preparar ordem",
    "Conferir versão do programa, material, espessura, acabamento, ferramenta e sequência."
   ],
   [
    "Cortar",
    "Executar plano de corte, identificar peças, separar retalhos e registrar perdas."
   ],
   [
    "Usinar",
    "Rodar CNC, borda e furação conforme parâmetros, mantendo proteção, inspeção de primeira peça e controle de troca."
   ],
   [
    "Lixar e capturar pó",
    "Executar acabamento previsto e verificar exaustão/captura antes de liberar o posto."
   ],
   [
    "Consolidar WIP",
    "Separar peças por ordem/ambiente, proteger, identificar e enviar ao pulmão sem criar estoque oculto."
   ]
  ],
  "equipe": [
   "Operadores de seccionadora, CNC, borda, furação e lixamento",
   "líder",
   "manutenção",
   "qualidade",
   "PCP"
  ],
  "armazenagem": [
   "Pulmão de peças usinadas (PRO-BUF-01) entre as máquinas e a montagem.",
   "Peças identificadas por ordem; sobras separadas para reaproveitamento."
  ],
  "recursos": [
   "Seccionadora (COR-01)",
   "Router CNC (CNC-01)",
   "Coladeira de borda (BOR-01)",
   "Furadeira e gabaritos (FUR-01)",
   "Lixadeira com captação de pó (LIX-01)"
  ],
  "controles": [
   "Programa e desenho na versão vigente.",
   "Primeira peça aprovada antes de lote.",
   "Proteções e parada de emergência funcionais.",
   "Identificação por ordem, peça e ambiente.",
   "Refugo e retrabalho classificados.",
   "Exaustão/captura e limpeza controladas."
  ],
  "indicadores": [
   [
    "OEE",
    "disponibilidade × performance × qualidade",
    "acompanhar por ativo"
   ],
   [
    "Throughput",
    "peças boas / hora",
    "por família"
   ],
   [
    "Refugo",
    "peças refugadas / peças produzidas",
    "reduzir"
   ],
   [
    "FPY",
    "peças aprovadas sem retrabalho / produzidas",
    "aumentar"
   ],
   [
    "Setup",
    "tempo entre última boa e primeira boa",
    "reduzir"
   ],
   [
    "WIP aging",
    "idade das peças no pulmão",
    "evitar acúmulo"
   ]
  ]
 },
 "PRO-02": {
  "sigla": "PRO = Produção (montagem)",
  "funcao": "Montar módulos e componentes, executar acabamento seco, tratar projetos especiais e entregar conjuntos prontos para qualidade.",
  "logistica": "A célula deve receber kits completos e devolver conjuntos com status claro. A logística interna controla abastecimento, retorno de sobras, movimentação de WIP e priorização de especiais sem contaminar a linha padrão.",
  "entradas": "Kits, peças usinadas, ferragens, instruções, ferramentas, ordem de produção e itens de retrabalho.",
  "saidas": "Módulo montado, pré-montagem concluída, projeto especial tratado, retrabalho documentado e produto encaminhado à qualidade.",
  "operacoes": [
   [
    "Abastecer célula",
    "Receber kit completo, conferir ordem, peças, ferragens e prioridade."
   ],
   [
    "Montar",
    "Executar sequência padronizada, torque/ajuste quando aplicável e proteção da superfície."
   ],
   [
    "Tratar especiais",
    "Segregar projeto fora do padrão, validar desenho e evitar improviso de componente."
   ],
   [
    "Retrabalhar",
    "Registrar defeito, causa, ação, tempo e nova inspeção."
   ],
   [
    "Preparar para qualidade",
    "Limpar, identificar, consolidar volumes e solicitar inspeção."
   ]
  ],
  "equipe": [
   "Montador",
   "líder de célula",
   "engenharia",
   "qualidade",
   "abastecedor",
   "PCP",
   "manutenção"
  ],
  "armazenagem": [
   "Sem rack dedicado: mantém apenas as peças da ordem em montagem nas células."
  ],
  "recursos": [
   "Célula de montagem e pré-montagem (MON-01)",
   "Célula de projetos especiais e retrabalho (MON-02)",
   "Parafusadeiras e ferramentas manuais",
   "Gabaritos e desenhos de montagem"
  ],
  "controles": [
   "Kit completo e versão correta.",
   "Ferramenta adequada e calibrada quando necessário.",
   "Sequência de montagem padronizada.",
   "Separação física de especial, retrabalho e conforme.",
   "Proteção de superfícies e identificação.",
   "Tempo de retrabalho registrado."
  ],
  "indicadores": [
   [
    "Lead time de montagem",
    "produto pronto − início",
    "por família"
   ],
   [
    "FPY de montagem",
    "unidades sem retrabalho / unidades",
    "aumentar"
   ],
   [
    "Horas de retrabalho",
    "horas de retrabalho / horas produtivas",
    "reduzir"
   ],
   [
    "Paradas por kit",
    "ocorrências por falta / ordens",
    "reduzir"
   ],
   [
    "Aderência ao plano",
    "ordens concluídas no prazo / ordens",
    "meta do PCP"
   ]
  ]
 },
 "QLD-01": {
  "sigla": "QLD = Qualidade final",
  "funcao": "Verificar se o conjunto fabricado atende ao projeto, aos requisitos funcionais e ao padrão de acabamento antes de embalar e expedir.",
  "logistica": "A qualidade controla o portão de saída do processo. Nenhum produto deve migrar para embalagem ou acabado sem status de liberação; o fluxo de não conformidade deve ser separado, rastreável e com prazo.",
  "entradas": "Produto montado, desenho, ordem, critérios de aceitação, instrumentos, registros de processo e histórico de não conformidade.",
  "saidas": "Produto liberado, não conformidade, retrabalho, quarentena final, causa registrada e feedback para processo/engenharia.",
  "operacoes": [
   [
    "Planejar inspeção",
    "Definir pontos críticos, amostragem, instrumentos, sequência e responsável."
   ],
   [
    "Inspecionar",
    "Verificar dimensões, esquadro, encaixe, acabamento, ferragens, funcionalidade, identificação e integridade."
   ],
   [
    "Classificar",
    "Liberar, bloquear, retrabalhar ou rejeitar com registro objetivo e evidência."
   ],
   [
    "Retrabalhar",
    "Enviar à célula responsável, controlar versão, reexaminar e encerrar a ocorrência."
   ],
   [
    "Retroalimentar",
    "Consolidar causas, recorrências, fornecedor, máquina, método e oportunidade de melhoria."
   ]
  ],
  "equipe": [
   "Inspetor",
   "qualidade",
   "montador",
   "produção",
   "engenharia",
   "PCP",
   "embalagem",
   "expedição"
  ],
  "armazenagem": [
   "Quarentena final / retrabalho (QLD-NC-01): conjuntos retidos até correção e reinspeção."
  ],
  "recursos": [
   "Área de controle dimensional e funcional (QLD-INS-01)",
   "Instrumentos de medição",
   "Checklist de aceitação",
   "Registro de causa e ação"
  ],
  "controles": [
   "Critério de aceitação disponível.",
   "Instrumentos identificados e válidos.",
   "Amostra e lote rastreáveis.",
   "Status físico e sistêmico coerentes.",
   "Não conformidade com causa, disposição e prazo.",
   "Reinspeção após retrabalho."
  ],
  "indicadores": [
   [
    "FPY final",
    "produtos liberados sem retrabalho / produtos inspecionados",
    "aumentar"
   ],
   [
    "Defeitos por unidade",
    "defeitos encontrados / unidades",
    "reduzir"
   ],
   [
    "Lead time da inspeção",
    "liberação ou bloqueio − chegada",
    "reduzir"
   ],
   [
    "Fechamento de NC",
    "NC encerradas no prazo / NC totais",
    "referência ≥ 95%"
   ],
   [
    "Retorno de cliente",
    "pedidos com reclamação / pedidos entregues",
    "reduzir"
   ],
   [
    "Custo da não qualidade",
    "retrabalho + refugo + retorno",
    "acompanhar tendência"
   ]
  ]
 }
};
