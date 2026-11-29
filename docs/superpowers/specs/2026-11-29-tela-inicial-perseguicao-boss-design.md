# Tela inicial e perseguição do boss

## Intenção
Adicionar um início claro para o protótipo, apresentar os controles e iniciar a música após um gesto explícito do jogador, contornando o bloqueio de autoplay dos navegadores. Ajustar a perseguição do Guardião sem mudar o golpe de aura.

## Escopo
- Sobrepor ao jogo uma tela inicial com fumaça preta, fonte Roman Antique, tutorial dos controles e botão **Iniciar**.
- Manter a partida pausada até clicar no botão, pressionar Espaço ou apertar o botão inferior do controle padrão (A no Xbox / ✕ no PlayStation). O mesmo gesto inicia Graves Under.
- Se o navegador bloquear a reprodução após o início pelo controle, apresentar a ação acessível **Ativar música**; um clique ou tecla também tenta liberar o áudio.
- Exibir os controles correspondentes aos comandos que já existem: mover, atacar e esquivar, em teclado e controle.
- Aumentar a velocidade de perseguição do Guardião de `1.3×` para `1.4×` a velocidade do jogador.
- Manter a janela vulnerável de recuperação em `0,75 s` e fazer o boss perseguir o jogador durante ela. O boss fica parado durante o golpe de aura.
- Incrementar `GAME_VERSION` em `version.js` conforme o padrão do projeto. Os arquivos de áudio já estão no precache do service worker; nenhuma inclusão de arquivo está prevista.

## Fora do escopo
Não alterar a duração ou o dano do golpe de aura, os controles de combate existentes, nem as faixas e o fluxo da tela de derrota.

## Abordagem
Usar uma camada HTML/CSS acessível sobre o canvas existente. A simulação fica pausada antes do início, e a camada é removida pelo botão, Espaço ou botão inferior do gamepad. A fase de recuperação existente passa a atualizar movimento de perseguição em vez de manter o boss parado.
