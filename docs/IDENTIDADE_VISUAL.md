# Identidade visual LogPlanejados

## Referência analisada

A interface foi alinhada à página pública `https://logdev-hub.github.io/teste-dashboard/`, cuja identidade utiliza fundo preto, superfícies grafite, dourado como cor de ação, bronze como apoio, creme para leitura e cinza para informações secundárias.

## Tokens aplicados

- Preto: `#0F0F0E`
- Preto secundário: `#161513`
- Grafite: `#393938`
- Dourado: `#CE9649`
- Dourado claro: `#EAD384`
- Bronze: `#90623B`
- Creme: `#F0EFEC`
- Cinza claro: `#C7C7C2`
- Sucesso oliva: `#7D8A5B`
- Alerta: `#B04946`

Os tokens estão em `src/brand.css`, carregado por último para harmonizar os componentes existentes sem alterar os dados geométricos, os fluxos ou os CSVs.

## Marca

O arquivo `logo.png` fornecido foi incorporado ao cabeçalho com texto alternativo `LogPlanejados`. A proporção original é preservada com `object-fit: contain` e o logotipo recebe apenas uma sombra discreta para manter a leitura sobre o fundo escuro.

## Idioma

A interface visível, controles, mensagens, modos de leitura, roteiro, simulação e acessibilidade permanecem em português do Brasil (`lang="pt-BR"`). Identificadores técnicos como CSV, PNG, IDs de máquinas e códigos dos fluxos são preservados por serem dados operacionais.
