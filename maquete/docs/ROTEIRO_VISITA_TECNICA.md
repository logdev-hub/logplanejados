# Roteiro de visita técnica

## Uso

1. Selecione um fluxo no painel **Fluxos logísticos**.
2. No painel **Roteiro de visita técnica**, escolha a perspectiva:
   - **Drone lateral:** acompanha o percurso com afastamento lateral e altura intermediária;
   - **Drone superior:** mostra o encadeamento da rota de cima;
   - **Acompanhamento:** segue atrás e ao lado do fluxo, como uma câmera de inspeção.
3. Clique em **Iniciar roteiro**.
4. Use **Encerrar** ou o botão `×` no quadro da cena para restaurar a câmera.

O roteiro percorre o fluxo de ponta a ponta, acrescentando uma aproximação no início e uma saída ao final quando houver espaço disponível no terreno. Ele divide o percurso em segmentos e etapas, faz cortes de enquadramento nas mudanças de direção e mostra título, etapa e progresso.

Ao escolher um fluxo, a camada **Direção do percurso** destaca o caminho do material com uma faixa elevada, setas orientadas no sentido de origem para destino, marcadores de **ORIGEM** e **DESTINO** e três pulsos luminosos que percorrem a rota. A camada pode ser desligada em **Camadas** sem afetar o roteiro da câmera.

No início de cada etapa, um modal explicativo pausa a câmera e apresenta o objetivo, os pontos de observação e a sequência operacional em fragmentos com fade in/fade out. O botão **Continuar visita** retoma o deslocamento; **Encerrar roteiro** restaura a câmera original. O botão **Tela cheia** amplia o viewport central para uma apresentação técnica.

A geometria utiliza os vértices preservados dos fluxos V2; o movimento da câmera é uma visualização cinematográfica, não uma validação de acessibilidade, segurança, velocidade ou raio de manobra.

O recurso funciona para os sete fluxos do JSON: F01 materiais, F02 abastecimento, F03 produção, F04 expedição, F05 pessoas, F06 resíduos e F07 reversa. As descrições das etapas são didáticas e devem ser ajustadas quando houver dados reais de processo.
