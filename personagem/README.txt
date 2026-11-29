Personagem de teste baseado na referência enviada.

assets/walk.png, assets/dash.png e assets/attack.png têm 1774 x 887 pixels,
transparência real, 8 colunas e 4 linhas.
Colunas da esquerda para a direita: sul, sudoeste, oeste, noroeste,
norte, nordeste, leste, sudeste, em relação à tela.
Linhas de cima para baixo: quadros 1, 2, 3 e 4 da animação.
São 96 quadros no total. O repouso usa o primeiro quadro do movimento.

assets/death.png mede 444 x 222 pixels e contém dois quadros transparentes
de 222 x 222 pixels:
primeiro ajoelhado, depois de bruços.
As silhuetas usam a mesma escala de exibição das sprites normais (0,419).
A pose ajoelhada dura 0,7 segundo; a pose de bruços dura mais 0,65 segundo
antes de aparecer a tela de derrota.

atlas.js contém os retângulos de recorte e pivôs de cada quadro.
Como as dimensões dos PNGs não são múltiplas de 8 e 4, use esses
retângulos para recortar os quadros e os pivôs para alinhar os pés.
O índice de um quadro é linha * 8 + coluna.

No index.html, WASD ou setas movem, Shift executa dash e Espaço
ou clique executa ataque. O ataque usa quatro quadros em 0,4 segundo.
O efeito programado percorre um arco de 120 graus no plano horizontal,
projetado como elipse na tela. O dash dura 0,28 segundo.

Estas folhas foram geradas com ImageGen a partir da referência.
A arte possui pequenas variações entre quadros e vistas.
O desenho do rastro é ilustrativo. A medida de 120 graus é definida
numericamente no efeito do protótipo. Ainda não há inimigos para dano.
Os prompts usados estão em prompts.txt.
