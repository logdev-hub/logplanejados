# 🚚 LogPlanejados — Painel de Controle Logístico

Painel web (100% client-side, sem backend) para acompanhar as entregas da **LogPlanejados — Móveis Planejados sob Medida**: pedidos, faturamento, rotas por região, ocupação da frota e avarias de transporte.

## 📁 Estrutura do projeto

```
dashboard/
├── index.html          → estrutura: menu lateral, páginas, abas e painel de filtros
├── css/
│   ├── theme.css       → cores da marca (modo escuro e claro)
│   └── style.css       → layout e componentes
├── js/
│   ├── core.js         → leitura/normalização dos dados e cálculo dos indicadores (sem DOM)
│   ├── data.js         → catálogo de bairros/produtos + base de pedidos de amostra
│   └── app.js          → interface: navegação, filtros, gráficos, mapa e exportações
└── assets/
    ├── logo.png        → logotipo oficial (fundo transparente, gerado de ../logo.jpeg)
    ├── logo-icone.png  → símbolo da casa, usado com o menu recolhido
    └── favicon.png
```

## ▶️ Como usar

1. Abra `index.html` em um navegador moderno (duplo clique funciona). É preciso internet para carregar fontes, ícones, bibliotecas e o mapa.
2. O painel abre com a **base de amostra** (620 pedidos simulados, com avarias).
3. Para usar dados reais, vá em **Dados** ou arraste a planilha para qualquer ponto da janela. A aba precisa ter as colunas `DATA` e `MERCADORIA`; as demais reconhecidas aparecem na própria página.
4. O botão **Filtros** abre o painel lateral. Os filtros ativos viram etiquetas que podem ser removidas uma a uma.

## 🧭 Navegação

O **menu lateral é retrátil** (botão no rodapé do menu ou `Ctrl+B`) e a escolha fica salva. No celular, ele abre pelo botão ☰.

| Página | Abas | Conteúdo |
|---|---|---|
| Visão geral | Resumo · Operação · Financeiro | Indicadores, evolução mensal, destaques, medidores da frota e custos |
| Vendas | Categorias · Regiões · Produtos | Ticket médio e faturamento |
| Mapa | Pedidos · Faturamento · Taxa de avarias | Círculos por bairro, regiões ligáveis e ranking clicável |
| Avarias | Resumo · Análise · Ocorrências | Tipos, regiões, taxa mensal, custos e lista |
| Pedidos | — | Busca, filtros próprios, ordenação, paginação e exportação `.xlsx` |
| Relatórios | 7 agrupamentos | Gráfico + tabela, exportação `.xlsx`/`.csv` e impressão |
| Frota | Premissas · Capacidade | Premissas editáveis e cubagem × capacidade |
| Dados | — | Importar, limpar ou voltar à amostra |

Cada gráfico tem um botão para ver os mesmos números em **tabela**. Há modo escuro/claro e tela cheia no topo.

## ⚠️ Avarias (base de dados mais realista)

Cada pedido da base pode carregar uma ocorrência de avaria, com **tipo** e **custo de reparo/reposição**, nos moldes do que acontece numa operação real de entrega de móveis planejados:

- Transporte – Vibração/Atrito
- Manuseio – Queda/Impacto
- Embalagem – Umidade/Chuva
- Fábrica – Defeito estrutural
- Montagem – Peça trincada/lascada
- Ferragem – Dobradiça/corrediça danificada

Isso alimenta a página **Avarias** e também pode ser cruzado nos **Relatórios** (agrupando por "Tipo de Avaria") e no mapa (quantas avarias por região).

## 🎨 Identidade visual

Dourado (`#CE9649` / `#EAD384`), preto (`#0F0F0E`) e prata, extraídos do logotipo. Todas as cores ficam em `css/theme.css`. Fontes: **Poppins** e **Inter**.

## 🔧 Tecnologias

HTML, CSS e JavaScript puros, sem etapa de build, com [Chart.js](https://www.chartjs.org/), [Leaflet](https://leafletjs.com/) + OpenStreetMap, [SheetJS](https://sheetjs.com/) e [Bootstrap Icons](https://icons.getbootstrap.com/). Tudo roda no navegador, sem servidor.
