# Mapa de riscos ocupacionais — camada conceitual

## Objetivo

O mapa de riscos da aplicação é uma triagem visual e qualitativa para estudar possíveis perigos por setor e operação. Ele não é inventário de riscos, não contém medições de exposição, não substitui PGR, avaliação ergonômica, apreciação de riscos de máquinas, análise de acidentes ou validação por profissional habilitado.

## Filtros disponíveis

- **Setor:** todos ou um setor específico da planta.
- **Operação:** entrada de materiais, movimentação interna, produção, expedição ou troca/devolução.
- **Categoria:** físico, químico, biológico, ergonômico, acidentes ou psicossocial.
- **Nível:** baixo, médio, alto ou crítico.
- **Hotspots:** mostra somente registros com pontuação qualitativa alta ou crítica.

## Modelo qualitativo

Cada registro possui severidade e probabilidade estimadas para fins de demonstração. A pontuação exibida é `severidade × probabilidade` e define o tamanho do marcador:

| Faixa | Pontuação | Interpretação no protótipo |
|---|---:|---|
| Baixo | 1–4 | manter controles e observar |
| Médio | 5–9 | priorizar melhoria e acompanhamento |
| Alto | 10–16 | hotspot para análise prioritária |
| Crítico | 17–25 | destaque máximo; requer avaliação formal |

As categorias usam cores de leitura do protótipo: físico verde, químico vermelho, biológico marrom, ergonômico amarelo, acidentes azul e psicossocial roxo. Essa legenda é visual e não substitui critérios técnicos ou normas de sinalização.

## Base metodológica

A NR-01 atualizada trata do Gerenciamento de Riscos Ocupacionais e prevê abrangência sobre agentes físicos, químicos, biológicos, riscos de acidentes, fatores ergonômicos e fatores psicossociais. A NR-09 trata especificamente da avaliação e controle das exposições a agentes físicos, químicos e biológicos; quando necessário, a análise deve considerar atividade, agente, exposição, possíveis agravos, controles existentes e trabalhadores expostos. A NR-17 orienta a adaptação das condições de trabalho às características psicofisiológicas dos trabalhadores.

O catálogo em `src/risk-map.js` é uma hipótese de estudo baseada na função aparente dos setores e nas operações demonstrativas. Os registros devem ser substituídos ou calibrados com observação de campo, inventário de perigos, grupos expostos, avaliações qualitativas/quantitativas e plano de ação.

## Fontes oficiais

- [NR-01 — GRO/PGR](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-paritaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/nr-1)
- [NR-09 — agentes físicos, químicos e biológicos](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-paritaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/nr-09-atualizada-2026.pdf)
- [NR-17 — ergonomia](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-paritaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/norma-regulamentadora-no-17-nr-17/)
