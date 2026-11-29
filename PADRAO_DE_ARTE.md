# Padrão de resolução e densidade visual

Este padrão mantém a leitura das artes consistente no tamanho em que aparecem
durante o jogo. As medidas de sprite abaixo são pixels visíveis da arte, sem
contar margens transparentes.

## Personagens

- A escala visual do cavaleiro comum é `0,419`.
- Uma pose em pé deve ter cerca de `180–195 px` de altura na imagem fonte, o
  que resulta em aproximadamente `75–82` unidades no mundo do jogo.
- A largura acompanha a pose; nas animações atuais fica em torno de
  `130–165 px` na fonte.
- Detalhes e agrupamentos de pixels devem continuar legíveis nessa escala.
  Evite microdetalhes que desaparecem ao desenhar o sprite no jogo.
- Para a derrota, a pose ajoelhada usa cerca de `150 × 190 px`; a pose de
  bruços usa cerca de `215 × 120 px`. As duas usam a mesma escala `0,419` e
  compartilham o ponto de contato com o chão.
- O boss é uma classe visual maior: quadros fonte de `256 × 256 px` são
  desenhados com `112 × 132` unidades. Não use essa proporção para o cavaleiro.

## Cenários

- A arena usa um mundo lógico de `1672 × 941` unidades e a imagem atual tem
  `1672 × 941 px`: um pixel fonte corresponde a uma unidade do mapa.
- Mantenha essa proporção ao criar fundos novos. Se um fundo tiver mais pixels
  para telas de alta densidade, preserve o mesmo tamanho lógico e reduza a arte
  para caber no mundo.
- Confira a arte no enquadramento do jogo, com o pixel-art do canvas, antes de
  aceitar detalhes finos ou mudanças de contraste.

## Regra de revisão

Compare cada sprite no tamanho final do jogo com as animações existentes. Para
cenários, compare no enquadramento completo da arena. A resolução do arquivo,
sozinha, não define a qualidade: a densidade de detalhes precisa continuar
coerente quando as artes são desenhadas na tela.
