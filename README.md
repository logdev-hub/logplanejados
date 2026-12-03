# LOGN35 · Fábrica Digital 3.0 (Three.js)

**Status:** simulador didático / representação conceitual não executiva · **Data:** 20/11/2026  
**Origem:** modelo geométrico LOGN35 V2.0 fornecido na conversa.

## 1. O que foi entregue

Aplicação web 3D sem etapa de compilação, formada por HTML, CSS, módulos JavaScript ES, biblioteca Three.js via CDN, e a **cópia integral do JSON V2.0** como fonte de verdade. Não precisa de Node.js para executar. Abre no Visual Studio Code com Live Server ou em qualquer servidor HTTP estático.

- 14 setores coloridos e identificados; 3 corredores principais; 52 objetos V2 representados como maquetes procedurais; 5 elementos externos; 7 fluxos ilustrativos.
- Arquitetura volumétrica básica: terreno 80×90 m, nave 70×60 m deslocada para (5,20), pisos, perímetro, divisórias referenciais, cobertura opcionais, entradas e faixas externas de pátio.
- Equipamentos reconhecíveis: seccionadora, router CNC, coladeira de borda, furadeira, lixadeira, mesas, mobiliário administrativo, células de montagem, utilidades, racks de chapas, estantes de ferragens, suportes de perfis, estocagem de frágeis e embalagens.
- Câmeras: isométrica, superior, frontal, passeio livre. Controles de órbita e zoom; seleção por clique (setor e objeto); painel de propriedades; filtros de setor, nome e camada; seleção de fluxos; minimapa; captura PNG.
- Responsividade e navegação por mouse/touch; interface e documentação em português brasileiro.

## 2. Execução rápida (Windows, sem privilégio de administrador)

1. Extraia o arquivo ZIP preservando as pastas.
2. Abra a pasta `LOGN35_ThreeJS_v3` no VS Code.
3. Se tiver Python disponível, execute `iniciar_windows.bat` (ou, no terminal, `py -m http.server 8000`).
4. Abra **http://localhost:8000**.

Alternativas:
- Extensão **Live Server** do VS Code → clique com botão direito em `index.html` → *Open with Live Server*.
- Se já tiver Node.js: `npx serve .` (pode requerer instalação inicial).
- Linux/macOS: `./iniciar_linux_mac.sh` e abra http://localhost:8000.

**Não abra `index.html` como `file://`**: políticas de segurança de navegadores normalmente impedem o `fetch()` local do JSON. É necessária conexão com a internet para carregar a biblioteca Three.js do CDN na configuração atual; depois de armazenada no navegador, o cache pode variar.

## 3. Controles

| Controle | Ação |
|---|---|
| Arrastar com mouse | Rotacionar a câmera em modo órbita |
| Roda do mouse / pinça | Zoom |
| Clique em equipamento ou piso do setor | Abrir dados do objeto |
| Isométrica, Superior, Frontal | Mudar câmera |
| Visita livre + clique na cena | Ativar a direção pelo mouse, se suportado |
| W/A/S/D ou setas | Caminhar no modo livre |
| Q/E | Descer/subir no modo livre |
| Shift | Acelerar caminhada |
| Esc | Liberar mouse da visita livre |
| Capturar PNG | Exportar imagem do canvas |
| Busca e filtro de setor | Isolar objetos conforme nome/ID/setor |
| Camadas | Exibir/ocultar geometria e fluxos |

**Nota:** visita livre permite atravessar elementos e não simula física, acessibilidade ou rotas reais; não há detecção de colisão.

## 4. Simulação operacional por CSV

A versão atual inclui uma camada de simulação temporal independente do JSON V2. O painel **Simulação operacional** separa cinco sequências: **Entrada de materiais**, **Movimentação interna**, **Produção**, **Expedição** e **Troca / devolução**. Cada sequência possui CSV próprio em `data/simulacoes/`; o botão **Importar CSV** continua disponível para dados personalizados.

Formato mínimo:

```csv
timestamp,entity_id,entity_type,status,x,z,heading,route_id,load,note
0,EMP-01,empilhadeira,movimentando,30,10,180,F01,Chapas,Recebimento
12,EMP-01,empilhadeira,aguardando,30,20,180,F01,Chapas,Inspeção
```

- `timestamp`: segundos, `HH:MM:SS` ou data reconhecida pelo navegador; a simulação normaliza o primeiro registro para zero.
- `entity_id`: identificador visível da entidade.
- `entity_type`: `empilhadeira`, `veiculo`, `pallet` ou `operador`.
- `status`: altera a cor do sinalizador da entidade (`movimentando`, `aguardando`, `operando`, `manutencao` ou `concluido`).
- `x` e `z`: coordenadas da planta em metros, usando o mesmo sistema do JSON V2.
- `heading`: orientação em graus; se omitido, a orientação é calculada pelo deslocamento entre registros.
- `route_id`, `load` e `note`: metadados exibidos no registro e preservados para futuras extensões.

Arquivos demonstrativos separados:

- `data/simulacoes/entrada.csv`
- `data/simulacoes/movimentacao-interna.csv`
- `data/simulacoes/producao.csv`
- `data/simulacoes/expedicao.csv`
- `data/simulacoes/troca-devolucao.csv`

A reprodução transforma os waypoints em trajetórias de corredor: segmentos diagonais são convertidos em pernas ortogonais e curvas suavizadas nas esquinas, com orientação calculada pelo deslocamento. Cada entidade possui largura, comprimento, prioridade e raio de giro próprios. A camada de segurança usa retângulos orientados para verificar laterais, frente e traseira, bloqueia entidades em conflito, dá prioridade de passagem a colaboradores e verifica interferências com os objetos estáticos catalogados.

O caminhão de demonstração usa uma sequência específica de aproximação, conversão, alinhamento e saída pelo pátio. O CSV pode conter mais colaboradores; entidades do tipo `operador` recebem prioridade de passagem para evitar atropelamentos visuais. A visualização continua sendo uma simulação didática: não substitui estudo de tráfego, validação de segurança, análise de manobra, capacidade, telemetria ou projeto executivo.

## 5. Fundamentos de segurança e NR

A camada **Segurança / fundamentos NR** é ativada por padrão e pode ser ocultada em **Camadas**. Ela representa, de forma didática, faixas de piso para pedestres e empilhadeiras, cruzamentos, zonas de máquinas, balizadores, EPI, extintores, saídas, setas de possíveis rotas de fuga, alarme e ponto de encontro. A fundamentação e as limitações estão em [docs/SEGURANCA_NR_CONCEITUAL.md](docs/SEGURANCA_NR_CONCEITUAL.md).

As marcações não são certificação, PGR, projeto de incêndio, apreciação de risco de máquina ou dimensionamento de segurança. A aplicação deve ser revisada por profissional habilitado e compatibilizada com legislação estadual, normas técnicas e condições reais do local.

O **Mapa de riscos** é uma camada separada, com filtros por setor, operação, categoria, nível e hotspots. Os marcadores são hipóteses qualitativas para estudo, não medições de exposição ou conclusão de conformidade. A metodologia está documentada em [docs/MAPA_RISCOS_CONCEITUAL.md](docs/MAPA_RISCOS_CONCEITUAL.md).

A camada **Operação logística** acrescenta zonas de staging, quarentena, devoluções, slotting ABC, Kanban, rota milk run, sequências de trabalho e KPIs derivados dos CSVs. A descrição está em [docs/OPERACAO_LOGISTICA.md](docs/OPERACAO_LOGISTICA.md).

O **Roteiro de visita técnica** é ativado depois de selecionar um fluxo e permite acompanhar a rota de ponta a ponta com drone lateral, drone superior ou câmera de acompanhamento. Cada etapa abre um modal explicativo com fragmentos em fade e o viewport pode ser projetado em tela cheia. Consulte [docs/ROTEIRO_VISITA_TECNICA.md](docs/ROTEIRO_VISITA_TECNICA.md).

## 6. Estrutura de pastas

```
LOGN35_ThreeJS_v3/
├── index.html                      # Interface e import map da biblioteca Three.js
├── src/
│   ├── main.js                     # Estado da interface, câmeras, interação e eventos
│   ├── factory.js                  # Montagem da cena a partir do JSON V2
│   ├── equipment.js                # Modelos procedurais ilustrativos
│   ├── geometry.js                 # Primitivas de geometria / etiquetas
│   ├── logistics.js                # Zonas, fluxos e KPIs logísticos
│   ├── logistics.css               # Painel operacional
│   ├── risk-map.js                 # Catálogo e filtros do mapa de riscos
│   ├── risk.css                    # Painel do mapa de riscos
│   ├── safety.js                   # Sinalização, zonas e objetos didáticos de segurança
│   ├── tour.js                     # Roteiro cinematográfico de visita técnica
│   ├── tour.css                    # Painel e overlay do roteiro
│   ├── simulation.js               # Parser CSV, linha do tempo e entidades móveis
│   ├── simulation.css              # Painel de controle da simulação
│   ├── validation.js               # Verificações estruturais do JSON
│   └── styles.css                  # Interface responsiva
├── data/
│   ├── LOGN35_v2_geometria_threejs.json  # CÓPIA ORIGINAL E IMUTÁVEL da V2
│   ├── LOGN35_v2_catalogo_preservado.json
│   ├── movimentacoes_exemplo.csv
│   └── simulacoes/                  # Cinco sequências operacionais separadas
├── docs/
│   ├── LOGN35_v2_planta_funcional.svg
│   ├── MAPA_RISCOS_CONCEITUAL.md
│   ├── OPERACAO_LOGISTICA.md
│   ├── ROTEIRO_VISITA_TECNICA.md
│   ├── METODOLOGIA_E_LIMITACOES.md
│   ├── SEGURANCA_NR_CONCEITUAL.md
│   └── VALIDACAO.md
├── tests/
│   └── test_integridade.py
├── iniciar_windows.bat
├── iniciar_linux_mac.sh
├── .nojekyll
└── README.md
```

## 7. Publicação no GitHub Pages

1. Crie um repositório no GitHub, preferencialmente `logn35-3d` (nome livre).
2. Envie **os arquivos e pastas deste diretório para a raiz do repositório**, incluindo `index.html`, `src/`, `data/` e `.nojekyll`.
3. No GitHub, abra **Settings → Pages → Build and deployment → Deploy from a branch**; selecione `main` e a pasta `/ (root)`.
4. O endereço costuma ser `https://USUARIO.github.io/logn35-3d/` (substituir `USUARIO` pelo usuário real). Aguarde o processamento exibido pelo próprio GitHub.
5. Acesse o endereço e confirme se o JSON carrega; se falhar, inspecione a aba Network do navegador.

**Por que funciona no GitHub Pages?** Todos os caminhos são relativos (`./src/`, `./data/`) e a aplicação não exige backend; a biblioteca é importada por URL HTTPS. Não há credenciais embutidas.

## 8. Origem e garantia de preservação dos dados

**Não foram editadas coordenadas, dimensões nem IDs dos registros da V2.0.** O arquivo JSON original foi copiado byte a byte e carregado pelo `fetch()`. A aplicação converte os campos `x,z,largura,profundidade` em centros de malhas **somente em memória**, sem alterar o JSON. Os modelos procedurais são dimensionados *dentro* de cada área original; alguns móveis são representações simplificadas, não representações exatas de componentes internos.

- Origem: canto frontal esquerdo do terreno.
- X: largura à direita, Z: profundidade em direção ao fundo, Y: altura.
- Piso térreo em Y=0.
- Setores: 14, objetos V2: 52, corredores: 3, fluxos: 7.
- Os traçados dos sete fluxos são preservados da V2; não se afirma que passam por portas validadas.
- As cores/representação de máquinas e cobertura são decisões de visualização, não especificação de engenharia.

Teste de integridade local:

```bash
python tests/test_integridade.py
```

## 7. Restrições fundamentais

**PROJETO CONCEITUAL, NÃO EXECUTIVO.** Ainda não há dimensionamento certificado de corredores para equipamentos/cargas, envelopes de máquinas, proteções NR-12, rotas de fuga e aprovação dos Bombeiros, docas e pátios testados por veículo de projeto, estudo de incêndio/poeira combustível, ventilação/exaustão dimensionada, hidráulica/elétrica executiva ou levantamento de lote e zoneamento. Modelos 3D de máquinas **não são reproduções homologadas de fabricantes**. Não utilizar esta entrega para obra, licenciamento, treinamento de segurança sem supervisão ou movimentação de cargas real.

Esta versão é **um gêmeo digital didático visual** (modelo 3D com elementos interativos), **não** um gêmeo digital industrial integrado em tempo real: não há IoT, telemetria, cálculos validados, simulação física ou conexão com ERP/MES/WMS. Consulte `docs/METODOLOGIA_E_LIMITACOES.md` e `docs/VALIDACAO.md`.

## 8. Próximos incrementos propostos

- Importar arquivos GLB/GLTF de fabricantes com licença de uso e validar envelopes reais;
- Inserir portas, vãos e proteção de máquinas com profissionais habilitados;
- Implementar simulação temporal de ordens, picking e transporte com eventos controlados;
- Criar camadas pedagógicas de PCP, custos, controle da qualidade e transporte;
- Implantar testes visuais automatizados em CI e monitoramento de desempenho em computadores escolares.

**Créditos:** projeto didático LOGN35; desenvolvido a partir dos arquivos V2 e referências originais fornecidas pelo solicitante. Three.js: biblioteca open source externa via CDN.
