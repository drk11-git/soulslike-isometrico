# Tela inicial e perseguição do boss

## Intenção
Adicionar um início claro para o protótipo, apresentar os controles e iniciar a música após um gesto explícito do jogador, contornando o bloqueio de autoplay dos navegadores. Ajustar a perseguição do Guardião sem mudar o golpe de aura.

## Escopo
- Sobrepor ao jogo uma tela inicial com fumaça preta, fonte Roman Antique, tutorial dos controles e botão **Iniciar**.
- Manter a partida pausada até clicar no botão, pressionar Espaço ou apertar o botão inferior do controle padrão (A no Xbox / ✕ no PlayStation). O mesmo gesto inicia Graves Under.
- Se o navegador bloquear a reprodução após o início pelo controle, apresentar a ação acessível **Ativar música**; um clique ou tecla também tenta liberar o áudio.
- Exibir os controles correspondentes aos comandos que já existem: mover, atacar e esquivar, em teclado e controle.
- Aumentar a velocidade de perseguição do Guardião de `1.3×` para `1.4×` a velocidade do jogador.
- Reduzir a largura da hitbox corporal do Guardião em cerca de 10%, mantendo sua altura.
- Perseguir durante o golpe de aura a `0,25×` a velocidade do jogador; manter essa velocidade por `0,15 s` após o fim do golpe e então voltar a `1,4×`.
- Usar `1,25 s` como intervalo entre ataques. Durante o intervalo, o boss persegue o jogador; se estiver ao alcance no fim, inicia o próximo golpe imediatamente.
- Incrementar `GAME_VERSION` em `version.js` conforme o padrão do projeto. Os arquivos de áudio já estão no precache do service worker; nenhuma inclusão de arquivo está prevista.

## Fora do escopo
Não alterar a duração ou o dano do golpe de aura, os controles de combate existentes, nem as faixas e o fluxo da tela de derrota.

## Abordagem
Usar uma camada HTML/CSS acessível sobre o canvas existente. A simulação fica pausada até o botão, Espaço ou botão inferior do gamepad iniciar a partida; o mesmo gesto libera a música. Durante o golpe e pelos primeiros `0,15 s` depois, o Guardião se move a `0,25×`; após isso, persegue a `1,4×` até o intervalo de `1,25 s` terminar e pode iniciar outro golpe ao alcançar o jogador.
