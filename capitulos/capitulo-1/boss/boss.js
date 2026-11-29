window.createBoss = function ({ ctx, player, insideRoom, damagePlayer, attackContains, getPlayerHitbox, playerSpeed, spawn, entrance }) {
  const enemyImage = new Image();
  enemyImage.src = 'capitulos/capitulo-1/boss/assets/enemy-sprites-atlas.png';
  const enemy = {
    x: spawn.x, y: spawn.y, health: 240, maxHealth: 240,
    facing: Math.atan2(entrance.y - spawn.y, entrance.x - spawn.x),
    hurt: 0, state: 'entering', stateTime: 0,
    auraRadius: 0, auraHit: false, defeated: false
  };
  const ATTACK_DISTANCE = 96;
  const CHASE_SPEED = playerSpeed * 1.15;
  const AURA_DURATION = 4;
  const AURA_GROWTH_DURATION = AURA_DURATION / 2;
  const AURA_MIN_RADIUS = 50;
  const AURA_MAX_RADIUS = 160;
  const AURA_DAMAGE = 25;
  const RECOVERY_DURATION = 1.9;
  const PLAYER_HIT_DAMAGE = 24;
  let lastAttackHit = 0;

  function directionIndex(angle) {
    const direction = ((Math.round((angle - Math.PI / 2) / (Math.PI / 4)) % 8) + 8) % 8;
    return (8 - direction) % 8;
  }

  function getEnemyHitbox() {
    const padding = 2;
    return {
      left: enemy.x - 56 - padding,
      top: enemy.y - 132 - padding,
      right: enemy.x + 56 + padding,
      bottom: enemy.y + padding
    };
  }

  function auraTouchesPlayerHitbox() {
    const hitbox = getPlayerHitbox();
    const closestX = Math.max(hitbox.left, Math.min(enemy.x, hitbox.right));
    const closestY = Math.max(hitbox.top, Math.min(enemy.y, hitbox.bottom));
    const nearestDistance = Math.hypot(closestX - enemy.x, closestY - enemy.y);
    const farthestDistance = Math.max(
      Math.hypot(hitbox.left - enemy.x, hitbox.top - enemy.y),
      Math.hypot(hitbox.right - enemy.x, hitbox.top - enemy.y),
      Math.hypot(hitbox.left - enemy.x, hitbox.bottom - enemy.y),
      Math.hypot(hitbox.right - enemy.x, hitbox.bottom - enemy.y)
    );
    return enemy.auraRadius + 18 >= nearestDistance && enemy.auraRadius - 18 <= farthestDistance;
  }

  function updateEnemyBehavior(dt) {
    if (enemy.state === 'entering') {
      const dx = entrance.x - enemy.x;
      const dy = entrance.y - enemy.y;
      const distance = Math.hypot(dx, dy);
      const step = playerSpeed * dt;
      if (distance <= step) {
        enemy.x = entrance.x;
        enemy.y = entrance.y;
        enemy.state = 'chase';
      } else {
        enemy.x += dx / distance * step;
        enemy.y += dy / distance * step;
      }
      return;
    }
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 0.001) enemy.facing = Math.atan2(dy, dx);
    if (enemy.state === 'chase') {
      if (distance <= ATTACK_DISTANCE + 0.001) {
        enemy.state = 'aura';
        enemy.stateTime = 0;
        enemy.auraHit = false;
        enemy.auraRadius = AURA_MIN_RADIUS;
      } else {
        const step = Math.min(distance - ATTACK_DISTANCE, CHASE_SPEED * dt);
        const nextX = enemy.x + dx / distance * step;
        const nextY = enemy.y + dy / distance * step;
        if (insideRoom(nextX, enemy.y)) enemy.x = nextX;
        if (insideRoom(enemy.x, nextY)) enemy.y = nextY;
      }
    } else if (enemy.state === 'aura') {
      enemy.stateTime += dt;
      const half = AURA_GROWTH_DURATION;
      if (enemy.stateTime < half) {
        enemy.auraRadius = AURA_MIN_RADIUS + (AURA_MAX_RADIUS - AURA_MIN_RADIUS) * (enemy.stateTime / half);
      } else {
        const shrinkProgress = Math.min(1, (enemy.stateTime - half) / half);
        enemy.auraRadius = AURA_MAX_RADIUS - (AURA_MAX_RADIUS - AURA_MIN_RADIUS) * shrinkProgress;
      }

      if (!enemy.auraHit && auraTouchesPlayerHitbox()) {
        damagePlayer(AURA_DAMAGE);
        enemy.auraHit = true;
      }

      if (enemy.stateTime >= AURA_DURATION) {
        enemy.state = 'recovery';
        enemy.stateTime = 0;
        enemy.auraRadius = 0;
      }
    } else if (enemy.state === 'recovery') {
      enemy.stateTime += dt;
      if (enemy.stateTime >= RECOVERY_DURATION) {
        enemy.state = 'chase';
        enemy.stateTime = 0;
      }
    }
  }

  function updateEnemy(dt) {
    if (enemy.defeated) return;
    enemy.hurt = Math.max(0, enemy.hurt - dt);
    updateEnemyBehavior(dt);
    if (player.health === 0 || enemy.state !== 'recovery') return;
    if (lastAttackHit === player.attackId || !attackContains(enemy.x, enemy.y, getEnemyHitbox())) return;
    lastAttackHit = player.attackId;
    enemy.health = Math.max(0, enemy.health - PLAYER_HIT_DAMAGE);
    enemy.hurt = 0.28;
    if (enemy.health === 0) {
      enemy.defeated = true;
      enemy.state = 'defeated';
    }
  }

  function drawAura(time) {
    if (enemy.defeated || enemy.state !== 'aura' || !enemyImage.complete || !enemyImage.naturalWidth) return;
    const progress = enemy.stateTime / AURA_DURATION;
    let frameIndex;
    let scale;
    let alpha = 1;
    if (progress < 0.5) {
      frameIndex = Math.min(2, Math.floor(progress * 6));
      scale = 0.72 + progress * 0.56;
    } else {
      frameIndex = 3;
      const fade = (progress - 0.5) * 2;
      scale = 1.28 - fade * 0.42;
      alpha = 1 - fade;
    }
    const size = 300 * scale;
    const centerY = enemy.y - 74;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(enemyImage, 256 + frameIndex * 256, 512, 256, 256,
      enemy.x - size / 2, centerY - size / 2, size, size);
    ctx.restore();
  }

  function drawEnemy(time) {
    if (!enemyImage.complete || !enemyImage.naturalWidth) return;
    const direction = directionIndex(enemy.facing);
    const sourceX = enemy.defeated ? 0 : direction * 256;
    const sourceY = enemy.defeated ? 512 : (enemy.hurt > 0 ? 256 : 0);
    const shadowX = enemy.x + (enemy.defeated ? 7 : 0);
    const shadowY = enemy.y + (enemy.defeated ? 2 : 0);
    ctx.save();
    ctx.fillStyle = '#0d0c1670';
    ctx.beginPath();
    ctx.ellipse(shadowX, shadowY, enemy.defeated ? 46 : 39, enemy.defeated ? 10 : 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09091180';
    ctx.beginPath();
    ctx.ellipse(shadowX, shadowY, enemy.defeated ? 36 : 29, enemy.defeated ? 7 : 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // The defeat frame has transparent rows below the body.
    const verticalOffset = enemy.defeated ? 14 : Math.sin(time * 3.2) * 5;
    ctx.drawImage(enemyImage, sourceX, sourceY, 256, 256, enemy.x - 56, enemy.y - 132 + verticalOffset, 112, 132);
    ctx.restore();
  }

  return { enemy, updateEnemy, drawAura, drawEnemy };
};
