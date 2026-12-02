# 🚚 LogPlanejados — Painel de Controle Logístico

Painel web (100% client-side, sem backend) para acompanhar as entregas da **LogPlanejados — Móveis Planejados sob Medida**: pedidos, faturamento, rotas por região, ocupação da frota e avarias de transporte.

## 📁 Estrutura do projeto

```
dashboard-logplanejados/
├── index.html        → estrutura da página e das abas
├── css/
│   └── style.css      → paleta de cores da marca, layout e animações
├── js/
│   ├── core.js         → leitura/normalização dos dados e cálculo dos indicadores (sem DOM)
│   ├── data.js         → catálogo de bairros/produtos + base de pedidos de amostra (com avarias)
│   └── app.js          → interface: abas, filtros, gráficos, mapa e exportações
├── assets/
│   └── logo.png        → logotipo da marca (fundo transparente)
└── README.md
```

O HTML, o CSS e o JavaScript ficam em arquivos separados (nada de estilo ou script embutido no HTML), o que facilita manutenção e deixa o `index.html` só com a estrutura da página.

## ▶️ Como usar

1. Abra `index.html` em qualquer navegador moderno (duplo clique já funciona, pois o projeto não depende de servidor).
2. O painel já carrega automaticamente uma **base de dados de amostra** (620 pedidos simulados, com local, distância, valores, pesos, cubagem e **avarias** registradas) — assim dá para explorar o painel sem precisar importar nada.
3. Para usar os dados reais, arraste sua planilha `.xlsx` na caixa **"Planilha"** da barra lateral (ou clique nela). O arquivo precisa ter uma aba com colunas `DATA` e `MERCADORIA`; as demais colunas reconhecidas automaticamente são: `LOCAL`, `REGIÃO`, `MUNICÍPIO`, `CATEGORIA`, `QTD`, `VALOR DO PEDIDO`, `VALOR A RECEBER`, `PEDÁGIO/GASTOS`, `MONTAGEM`, `DISTÂNCIA (KM)`, `CLIENTE`, `CONTATO`, `AVARIA` (Sim/Não), `TIPO DE AVARIA` e `CUSTO DA AVARIA`.
4. Use os **filtros** (data, região, município, categoria, produto, faixas de valor/distância e "somente pedidos com avaria") e clique em **Aplicar**.

## 🗂️ As abas

A navegação não é mais por rolagem: cada item do menu é uma **aba independente**, trocada com uma transição suave (fade). Clicar em um link esconde a aba atual (fade-out) e revela a próxima (fade-in) — veja a lógica em `js/app.js`, função `goToTab()`.

| Aba | Conteúdo |
|---|---|
| 📊 Dashboard | KPIs gerais (disponibilidade, utilização, eficiência, faturamento, ticket médio) e gráficos de bairros/meses |
| 🏷️ Ticket por Categoria | Ticket médio e faturamento por categoria de produto, resumo por região |
| 🗺️ Mapa por Região | Mapa (Leaflet/OpenStreetMap) com um círculo por bairro — tamanho = nº de pedidos, cor = região |
| ⚠️ Avarias | KPIs de avarias (taxa, custo total, custo médio), gráficos por tipo/região e tabela detalhada dos pedidos avariados |
| 📈 Relatórios | Tabela dinâmica agrupável por região/município/bairro/categoria/produto/mês/tipo de avaria, exportável em `.xlsx`/`.csv` |
| 📋 Pedidos | Lista dos pedidos filtrados (com selo de avaria), exportável em `.xlsx` |
| ⚙️ Parâmetros da Frota | Premissas editáveis (veículos, capacidade, viagens/dia, paradas) usadas no cálculo de disponibilidade/utilização |

## ⚠️ Avarias (base de dados mais realista)

Cada pedido da base pode carregar uma ocorrência de avaria, com **tipo** e **custo de reparo/reposição**, nos moldes do que acontece numa operação real de entrega de móveis planejados:

- Transporte – Vibração/Atrito
- Manuseio – Queda/Impacto
- Embalagem – Umidade/Chuva
- Fábrica – Defeito estrutural
- Montagem – Peça trincada/lascada
- Ferragem – Dobradiça/corrediça danificada

Isso alimenta a aba **Avarias** e também pode ser cruzado nos **Relatórios** (agrupando por "Tipo de Avaria") e no mapa (quantas avarias por região).

## 🎨 Paleta de cores (extraída da logo)

| Cor | Uso |
|---|---|
| 🟦 Azul-aço `#4F81BD` / `#355E82` | Barra lateral, bordas dos cartões de KPI |
| ⬛ Preto-carvão `#1C1B19` | Cabeçalhos dos painéis, texto de destaque |
| 🟨 Dourado `#D9A43B` / `#F0C868` | Destaques, botões principais, título "Planejados" |
| 🟫 Marrom-madeira `#8B5A2E` | Detalhe nos gráficos de avarias (remete ao interior do baú da logo) |
| 🤍 Creme `#F6F1E7` | Fundo geral do painel |

As fontes usadas são do Google Fonts: **Poppins** (títulos, menu, KPIs) e **Inter** (textos e tabelas).

## 🔧 Tecnologias

- HTML5 + CSS3 (sem framework de build; `Bootstrap 5` para grid/formulários)
- JavaScript puro (ES6), sem transpiladores
- [Chart.js](https://www.chartjs.org/) para os gráficos
- [Leaflet](https://leafletjs.com/) + OpenStreetMap para o mapa
- [SheetJS (xlsx)](https://sheetjs.com/) para ler/exportar planilhas Excel
- [Bootstrap Icons](https://icons.getbootstrap.com/) + emojis para os ícones do menu e títulos

Tudo roda no navegador — não há servidor, banco de dados ou build step.
