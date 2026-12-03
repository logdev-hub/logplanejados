# Camada didática de segurança — fundamentos de NR

## Escopo

Esta camada é uma representação visual para estudo da planta LOGN35. Ela não constitui PGR, projeto de prevenção contra incêndio, apreciação de riscos de máquinas, sinalização aprovada, dimensionamento de rota de fuga ou comprovação de conformidade legal.

## Fundamentos representados

- **NR-01 / GRO-PGR:** identificação preliminar de perigos, comunicação de riscos, resposta a emergências e indicação de que a análise deve orientar as medidas de prevenção.
- **NR-06 / EPI:** estação visual de EPI e lembretes de uso. A representação não escolhe EPI real, não informa CA e não substitui seleção adequada ao risco, fornecimento, registro, conservação e treinamento.
- **NR-11:** eixos de circulação de materiais, faixa de pedestres, cruzamentos, rota de empilhadeiras e áreas de manobra didáticas.
- **NR-12:** zonas destacadas junto a máquinas e células, barreiras/balizadores visuais e avisos de acesso controlado. Não são proteções físicas, sistemas de segurança, comandos, enclausuramentos ou validação de distância.
- **NR-23:** extintores representativos, saída, direção de abandono, alarme e ponto de encontro. A posição, quantidade, classe, capacidade e sinalização real dependem de projeto, legislação estadual e normas técnicas aplicáveis.
- **NR-26:** uso reduzido de cores para advertência, perigo, condição segura e identificação. A cor não é usada como única medida de prevenção.

## Correspondência visual no modelo

Os elementos são criados na camada `safety` por `src/safety.js` e podem ser ocultados em **Camadas → Segurança / fundamentos NR**. As marcações não alteram coordenadas, dimensões ou IDs da fonte V2.

| Elemento visual | Objetivo didático | Fundamento relacionado |
|---|---|---|
| Faixas amarelas e eixos de circulação | Separar e tornar legíveis rotas de movimentação | NR-11 / NR-26 |
| Faixas verdes e travessias | Evidenciar circulação de pedestres | NR-11 / NR-26 |
| Faixas verdes contínuas com setas | Representar possíveis rotas de fuga até saídas frontais | NR-23 / NR-26 |
| Áreas vermelhas hachuradas com “LIVRE” | Sinalizar a necessidade de manter acesso livre aos equipamentos de emergência | NR-23 / NR-26 |
| Contorno amarelo e balizadores em máquinas | Destacar zona de atenção e necessidade de controle | NR-12 / NR-26 |
| Extintores, saídas e ponto de encontro | Exercitar leitura de resposta e abandono | NR-23 |
| Estação EPI e painel PGR/riscos | Lembrar informação, treinamento e controle | NR-01 / NR-06 |

## Fontes oficiais consultadas

- [NR-01 — Disposições Gerais e Gerenciamento de Riscos Ocupacionais](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-paritaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/nr-1)
- [NR-06 — Equipamento de Proteção Individual](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-paritaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/norma-regulamentadora-no-6-nr-6)
- [NR-11 — Transporte, Movimentação, Armazenagem e Manuseio de Materiais](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-paritaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/norma-regulamentadora-no-11-nr-11)
- [NR-12 — Segurança no Trabalho em Máquinas e Equipamentos](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-paritaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/norma-regulamentadora-no-12-nr-12)
- [NR-23 — Proteção Contra Incêndios](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-paritaria-permanente/arquivos/normas-regulamentadoras/nr-23-atualizada-2022.pdf)
- [NR-26 — Sinalização de Segurança](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-paritaria-permanente/normas-regulamentadoras/nr-26-atualizada-2022.pdf)
