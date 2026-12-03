# LOGN35 3.0 — Metodologia e limites da representação

## Proveniência dos elementos

| Elemento | Fonte | Tratamento no 3D | Natureza |
|---|---|---|---|
| Terreno 80 × 90 m | JSON V2 | Piso retangular | Premissa da V2 |
| Edificação x=5, z=20, 70 × 60 m | JSON V2 | Piso, paredes referenciais e cobertura opcional | Premissa da V2 |
| 14 setores e geometrias | `setores` da V2 | Pisos e etiquetas interativas | Preservado |
| 52 objetos (x, z, dimensões e ID) | `objetos` da V2 | Footprint original + maquete detalhada aproximada | Dados preservados; aparência ilustrativa |
| 3 corredores | `corredores` da V2 | Piso diferenciado e contorno | Geometria preservada, largura não certificada |
| 7 fluxos | `fluxos` da V2 | Polilinhas com setas em 3D | Traçado preservado, viabilidade não comprovada |
| Portões/pátios | `elementos_externos` da V2 | Elementos geométricos | Coordenadas preservadas, manobras não verificadas |
| Veículos | Referência de frota V2 | 2 caminhões demonstrativos com carroceria aproximada | Maquete ilustrativa, não veículo de projeto |
| Portas/divisórias/cobertura | Interpretação de visualização | Construção 3D simplificada | NÃO constam como projeto executivo da V2 |
| Tipos de máquinas, racks, bancada | Tipos/IDs da V2 | Geometrias procedurais simplificadas | Sem catálogo técnico, sem homologação |

## Preservação das coordenadas

A entidade da V2 define um **retângulo a partir do canto (x,z)**. Three.js posiciona a representação no **centro do retângulo**: `(x + largura/2, y, z + profundidade/2)`. Essa transformação de renderização preserva exatamente o footprint e não modifica o arquivo original. A visualização 3D não inventa posições de máquinas além da área alocada.

## Auditoria automática e seus limites

O projeto inclui `tests/test_integridade.py`, que audita ID, dimensões e a relação dos objetos com seus setores, verifica que as coleções são as esperadas, calcula ocupação e compara o JSON copiado com o arquivo original da V2 quando disponível.

Os testes não substituem desenho executivo, vistoria do local, NR vigente, licenciamento, manobras simuladas com veículo de projeto, fluxos de emergência ou análise de segurança de máquinas.

## Equipamentos físicos

Os equipamentos estão representados por peças simples (cubos, cilindros e suportes). Não há fichas técnicas de fabricantes, pesos operacionais, vibrações, zonas de risco, proteções ou portas reais. Os endereços de estoque, suportes e corredores devem ser validados contra dimensão e massa das cargas, método de movimentação, capacidade do piso e normativa pertinente.

## Saúde e segurança

A camada "riscos" **não contém todas as zonas**: exibe somente objetos cuja propriedade `risco` esteja cadastrada na V2 e respectivos contornos de alerta. NÃO se devem inferir distâncias de fuga ou conformidade a partir desta camada. Ela não é plano de emergência. O projeto físico depende de análises de risco, profissionais habilitados, licenças e demais exigências aplicáveis.

## Limitações de software

- Sem persistência de mudanças feitas pelo usuário; atualizar o JSON requer revisão de integração.
- Sem colisão do avatar/câmera; passeio livre pode atravessar sólidos.
- Sem automação em tempo real; sem telemetria, WMS, MES, ERP ou cálculos de produtividade.
- Biblioteca Three.js hospedada em CDN público; execução inicial exige internet.
- Modelo utiliza geometria procedural simples; é possível substituir pelos modelos GLB após validação e obtenção de licença.
- Capturas são em PNG local; o aplicativo não envia dados a um servidor.
