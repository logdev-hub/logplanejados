# Relatório de validação — LOGN35 V3.0

**Data da geração:** 20/11/2026  
**Alcance dos testes:** integridade do dataset e verificação estática do pacote. **Não foram executados testes end-to-end de navegação em navegador**, porque o ambiente de validação bloqueou a navegação do Chromium para o servidor HTTP local e não pôde resolver o CDN externo. Os controles de interação devem ser verificados em navegador pelo usuário após extrair o ZIP.

## Testes concluídos

1. **Preservação do arquivo V2:** comparação criptográfica SHA-256 entre arquivo da V2 e cópia incluída na V3: equivalência de bytes.
2. **Inventário:** 14 setores, 52 objetos, 3 corredores, 7 fluxos e 5 elementos externos.
3. **Identificadores:** nenhum ID duplicado nas coleções auditadas.
4. **Posicionamento:** todos os equipamentos cadastrados permanecem no setor que os contém, segundo os limites retangulares da V2.
5. **Áreas:** 3.432 m² de setores + 768 m² de corredores exclusivos = 4.200 m² de edificação.
6. **Rotas:** todos os pontos dos sete fluxos estão no perímetro hipotético do terreno; isto não prova navegabilidade entre setores.
7. **JavaScript:** todos os cinco módulos JS foram submetidos a `node --check` sem erro sintático.
8. **Estrutura:** entradas de HTML, CSS, JSON, importações JS, documentação e scripts de execução encontram-se no pacote.

## Pendências de validação em navegador real

- Carregamento do Three.js pelo CDN externo e suporte WebGL;
- Câmeras, filtros, seleção, telas móveis, pointer lock, teclas e exportação PNG;
- Desempenho com WebGL de computadores da escola;
- Teste final após publicação no GitHub Pages.

## Pendências de engenharia da V2 que permanecem

- Corredores de 4 m: largura hipotética, sem envelope operacional comprovado;
- Pátios, docas e veículos: sem análise de raio de giro/swept-path;
- Portas e conexões entre setores: conceituais, sem projeto de vãos;
- Rotas de fuga: sem cálculo ou validação de aprovação de incêndio;
- Zonas de segurança de máquinas: sem fabricante, avaliação de risco ou dispositivos de proteção;
- Estoques: sem confirmação de capacidade estrutural e carga por estrutura;
- Infraestrutura: sem projetos definitivos de elétrica, pneumática, exaustão e resíduos;
- Lote e licença: dependem de investigação real de localização, zoneamento e licenciamento.

**Conclusão:** a V3 entrega uma visualização educacional interativa passível de execução e de expansão. Não equivale a certificação de obra ou a um gêmeo digital com telemetria.
