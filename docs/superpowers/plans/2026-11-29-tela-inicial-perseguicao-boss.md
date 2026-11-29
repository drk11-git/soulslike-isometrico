# Tela inicial e perseguição do Guardião — Plano de implementação

> **Para agentes de implementação:** seguir este plano tarefa por tarefa. Não adicionar nem executar testes nesta alteração.

**Goal:** Apresentar controles numa tela inicial animada, exigir um comando de início que também libere a música e fazer o Guardião perseguir durante sua recuperação vulnerável.

**Architecture:** Manter o jogo na página atual e adicionar uma camada HTML/CSS acessível sobre o canvas. Um estado `gameStarted` pausa a simulação até o botão, Espaço ou botão padrão 0 do gamepad iniciar a partida; o mesmo evento chama a música. A recuperação de 0,75 s do boss atualiza perseguição em vez de ficar parada.

**Tech Stack:** HTML, CSS, JavaScript existente e service worker PWA.

**Spec:** `docs/superpowers/specs/2026-11-29-tela-inicial-perseguicao-boss-design.md`

## Global Constraints

- O boss persegue a `1.4×` a velocidade do jogador.
- A recuperação vulnerável dura `0.75 s` e persegue o jogador.
- O boss fica parado durante o golpe de aura.
- O botão, Espaço e botão 0 do gamepad iniciam a partida e a trilha.
- Se a política do navegador bloquear o áudio após início pelo gamepad, mostrar um botão acessível para liberar a música com clique.
- Incrementar `GAME_VERSION` em `version.js` ao entregar alterações no jogo.
- Se nenhum arquivo offline novo for adicionado, não alterar `APP_FILES`.
- Não adicionar nem executar testes nesta alteração.

## Review Focus

- Espaço deve iniciar sem também disparar o ataque do jogador.
- O botão A/✕ deve iniciar sem também ativar a esquiva no mesmo pressionamento.
- Clicar fora do botão não deve liberar a simulação nem a música.
- O botão semântico deve continuar disponível ao teclado e a leitores de tela.
- Movimento e dano da recuperação devem respeitar os limites da sala e manter a vulnerabilidade existente.

---

### Task 1: Tela inicial, tutorial e entrada na partida

**Files:**
- Modify: `index.html`
- Modify: `version.js`

**Interfaces:**
- `startGame()` libera o overlay, inicia a música em resposta ao gesto e ativa a partida uma única vez.
- O estado `gameStarted` é consumido pelo loop de renderização e pelo atualizador do gamepad.

- [ ] Adicionar a tela HTML com botão **Iniciar** e tutorial: WASD/setas para mover, Espaço para atacar, Shift para esquivar; analógico para mover, gatilhos para atacar e A/✕ para esquivar.
- [ ] Estilizar overlay com fumaça preta animada, fonte Roman Antique, responsividade e respeito a `prefers-reduced-motion`.
- [ ] Manter a fumaça recortada em camada própria para evitar rolagem decorativa.
- [ ] Pausar atualização de jogador, boss e comandos de combate enquanto `gameStarted` for falso; continuar desenhando a cena sob o overlay.
- [ ] Iniciar com clique no botão, Espaço ou botão padrão 0 do gamepad. Consumir o evento de início para não atacar nem esquivar.
- [ ] Chamar `playMusic()` somente depois da entrada do usuário; remover tentativa de autoplay no carregamento e impedir cliques fora do botão de iniciarem a partida.
- [ ] Se `play()` rejeitar com `NotAllowedError`, exibir **Ativar música** e escondê-lo quando a reprodução começar.
- [ ] Incrementar `GAME_VERSION` de `0.1.5` para `0.1.6`.
- [ ] Revisar o diff para cobrir os cinco casos em Review Focus.

### Task 2: Perseguição na recuperação do Guardião

**Files:**
- Modify: `capitulos/capitulo-1/boss/boss.js`
- Modify: `version.js` apenas se Task 1 ainda não incrementou a versão.

**Interfaces:**
- A lógica usa `player`, `insideRoom`, `playerSpeed` e `ATTACK_DISTANCE` já fornecidos a `createBoss`.
- O estado `recovery` mantém seu limite atual de `RECOVERY_DURATION = 0.75` e permite dano recebido.

- [ ] Alterar `CHASE_SPEED` de `playerSpeed * 1.3` para `playerSpeed * 1.4`.
- [ ] Durante `recovery`, mover o boss em direção ao jogador até a distância de ataque, validando os próximos X e Y com `insideRoom` como no estado `chase`.
- [ ] Preservar a imobilidade durante `aura`, duração do ataque, dano, vulnerabilidade e recuperação de `0.75 s`.
- [ ] Revisar o diff e confirmar que não foi criada uma parada após a recuperação.

## Implementation rulings

- Gamepad polling can start gameplay without satisfying the browser's audio activation policy. Show **Ativar música** only after `NotAllowedError`, so the game still starts and the player has a clear recovery action.
- Smoke gradients extend beyond the scrollable overlay. Clip them in a decorative child layer to preserve content scrolling without decorative overflow.
