window.createPlayer = function ({ ctx, keys, insideRoom, spawn, controllerMovement = { x: 0, y: 0 }, onAttack = () => {} }) {
  const atlas = window.KNIGHT_ATLAS;
  const sprites = {};
  for (const [name, sheet] of Object.entries(atlas.sheets)) {
    sprites[name] = new Image();
    sprites[name].src = sheet.file;
    sprites[name].addEventListener('error', () => console.error('Falha ao carregar a sprite:', name));
  }
  const player = {
    x: spawn.x, y: spawn.y, facing: -Math.PI / 2, stamina: 100, health: 100,
    attacking: 0, dashing: 0, cooldown: 0, step: 0, walkTime: 0,
    attackId: 0, deathTime: 0
  };
  const PLAYER_SPEED = 150;
  const ATTACK_DURATION = 0.4;
  const DASH_DURATION = 0.28;
  const DEATH_KNEEL_DURATION = 0.7;
  const DEATH_PRONE_DURATION = 0.65;
  const DEATH_ANIMATION_DURATION = DEATH_KNEEL_DURATION + DEATH_PRONE_DURATION;
  const ATTACK_HALF_ANGLE = atlas.attackArcDegrees * Math.PI / 360;
  const ATTACK_RADIUS = 140;

  function movementDirection() {
    const x = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
    const y = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
    return x || y ? { x, y } : controllerMovement;
  }

  function attack(direction) {
    if (player.cooldown > 0 || player.dashing > 0 || player.stamina < 18) return;
    if (direction && (direction.x || direction.y)) {
      player.facing = Math.atan2(direction.y, direction.x);
    }
    player.stamina -= 18;
    player.attacking = ATTACK_DURATION;
    player.cooldown = 0.48;
    player.attackId += 1;
    onAttack();
  }

  function dash() {
    if (player.cooldown > 0 || player.dashing > 0 || player.stamina < 25) return;
    const { x, y } = movementDirection();
    if (x || y) player.facing = Math.atan2(y, x);
    player.stamina -= 25;
    player.dashing = DASH_DURATION;
    player.cooldown = 0.48;
  }

  function currentSpriteFrame() {
    const direction = (Math.round((player.facing - Math.PI / 2) / (Math.PI / 4)) + 8) % 8;
    let action = 'walk';
    let frameIndex = player.step ? Math.floor(player.walkTime * 9) % 4 : 0;
    if (player.attacking > 0) {
      action = 'attack';
      frameIndex = Math.min(3, Math.floor((1 - player.attacking / ATTACK_DURATION) * 4));
    } else if (player.dashing > 0) {
      action = 'dash';
      frameIndex = Math.min(3, Math.floor((1 - player.dashing / DASH_DURATION) * 4));
    }
    const sheet = atlas.sheets[action];
    const source = sheet.frames[frameIndex * 8 + direction];
    return { sheet, source, sprite: sprites[action] };
  }

  function getHitbox() {
    const { sheet, source } = currentSpriteFrame();
    const padding = 1;
    return {
      left: player.x - source.pivotX * sheet.scale - padding,
      top: player.y - source.pivotY * sheet.scale - padding,
      right: player.x + (source.width - source.pivotX) * sheet.scale + padding,
      bottom: player.y + (source.height - source.pivotY) * sheet.scale + padding
    };
  }

  function drawPlayer() {
    const { x, y } = player;
    if (player.health === 0) {
      const sheet = atlas.sheets.death;
      const source = sheet.frames[player.deathTime < DEATH_KNEEL_DURATION ? 0 : 1];
      const sprite = sprites.death;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#100f24a8';
      ctx.beginPath();
      ctx.ellipse(0, 0, player.deathTime < DEATH_KNEEL_DURATION ? 20 : 34, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      if (sprite.complete && sprite.naturalWidth) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sprite, source.x, source.y, source.width, source.height,
          -source.pivotX * sheet.scale, -source.pivotY * sheet.scale,
          source.width * sheet.scale, source.height * sheet.scale);
      }
      ctx.restore();
      return;
    }
    const { sheet, source, sprite } = currentSpriteFrame();
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#100f24a8';
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 8, 0, 0, Math.PI * 2); ctx.fill();
    if (sprite.complete && sprite.naturalWidth) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, source.x, source.y, source.width, source.height,
        -source.pivotX * sheet.scale, -source.pivotY * sheet.scale,
        source.width * sheet.scale, source.height * sheet.scale);
    }
    ctx.restore();
  }

  function activeAttackProgress() {
    if (player.health === 0) return null;
    const progress = 1 - player.attacking / ATTACK_DURATION;
    return progress >= 0.18 && progress <= 0.82 ? progress : null;
  }

  function attackContains(x, y, targetHitbox = { left: x, right: x, top: y, bottom: y }) {
    if (activeAttackProgress() === null) return false;
    const cos = Math.cos(player.facing);
    const sin = Math.sin(player.facing);
    const points = [
      [Math.max(targetHitbox.left, Math.min(player.x, targetHitbox.right)), Math.max(targetHitbox.top, Math.min(player.y, targetHitbox.bottom))],
      [targetHitbox.left, targetHitbox.top], [targetHitbox.right, targetHitbox.top],
      [targetHitbox.left, targetHitbox.bottom], [targetHitbox.right, targetHitbox.bottom]
    ];
    return points.some(([targetX, targetY]) => {
      const dx = targetX - player.x;
      const dy = targetY - player.y;
      if (Math.hypot(dx, dy) > ATTACK_RADIUS) return false;
      const forward = dx * cos + dy * sin;
      const lateral = dy * cos - dx * sin;
      const angle = Math.atan2(Math.abs(lateral), forward);
      return angle <= ATTACK_HALF_ANGLE + 1e-10;
    });
  }

  function traceAttackArea() {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, ATTACK_RADIUS, -ATTACK_HALF_ANGLE, ATTACK_HALF_ANGLE);
    ctx.closePath();
  }

  function drawAttackEffect() {
    const progress = activeAttackProgress();
    if (progress === null) return;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.facing);
    ctx.globalAlpha = 0.35 + Math.sin(progress * Math.PI) * 0.45;
    ctx.fillStyle = '#e7b76645';
    ctx.strokeStyle = '#f2dca8';
    ctx.lineWidth = 3;
    traceAttackArea();
    ctx.fill();
    ctx.shadowColor = '#e7b766';
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.restore();
  }

  function drawAttackHitbox() {
    if (activeAttackProgress() === null) return;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.facing);
    traceAttackArea();
    ctx.stroke();
    ctx.restore();
  }

  function update(dt) {
    if (player.health === 0) {
      player.deathTime = Math.min(DEATH_ANIMATION_DURATION, player.deathTime + dt);
      return;
    }
    const { x: dx, y: dy } = movementDirection();
    const moving = dx !== 0 || dy !== 0;
    player.attacking = Math.max(0, player.attacking - dt);
    player.dashing = Math.max(0, player.dashing - dt);
    player.cooldown = Math.max(0, player.cooldown - dt);
    player.step = 0;
    if (player.dashing > 0) {
      const distance = 520 * dt;
      const nx = player.x + Math.cos(player.facing) * distance;
      const ny = player.y + Math.sin(player.facing) * distance;
      if (insideRoom(nx, player.y)) player.x = nx;
      if (insideRoom(player.x, ny)) player.y = ny;
    } else if (moving && player.attacking === 0) {
      player.facing = Math.atan2(dy, dx);
      const speed = PLAYER_SPEED * dt / Math.max(1, Math.hypot(dx, dy));
      const nx = player.x + dx * speed, ny = player.y + dy * speed;
      if (insideRoom(nx, player.y)) player.x = nx;
      if (insideRoom(player.x, ny)) player.y = ny;
      player.step = 1;
      player.walkTime += dt;
    } else player.walkTime = 0;
    if (player.cooldown === 0) player.stamina = Math.min(100, player.stamina + 19 * dt);
  }

  return {
    player, attack, dash, update, drawPlayer, drawAttackEffect, drawAttackHitbox, attackContains, getHitbox,
    speed: PLAYER_SPEED, deathAnimationDuration: DEATH_ANIMATION_DURATION
  };
};
