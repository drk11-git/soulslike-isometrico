window.createBoss = function ({ ctx, player, insideRoom, damagePlayer, attackContains, getPlayerHitbox, playerSpeed, spawn, entrance }) {
  const enemyImage = new Image();
  enemyImage.src = 'capitulos/capitulo-1/boss/assets/enemy-sprites-atlas.png';
  const enemy = {
    x: spawn.x, y: spawn.y, health: 240, maxHealth: 240,
    facing: Math.atan2(entrance.y - spawn.y, entrance.x - spawn.x),
    hurt: 0, state: 'waiting', stateTime: 0,
    auraRadius: 0, auraHit: false, defeated: false
  };
  const INITIAL_WAIT_DURATION = 2;
  const ATTACK_DISTANCE = 140;
  const ENEMY_HITBOX_HALF_WIDTH = 50;
  const CHASE_SPEED = playerSpeed * 1.4;
  const ATTACK_MOVEMENT_SPEED = playerSpeed * 0.25;
  const POST_ATTACK_SLOW_DURATION = 0.15;
  const AURA_GROWTH_DURATION = 1.2;
  const AURA_FADE_DURATION = 2;
  const AURA_DURATION = AURA_GROWTH_DURATION + AURA_FADE_DURATION;
  const AURA_MIN_RADIUS = 50;
  const AURA_MAX_RADIUS = 200;
  const AURA_PEAK_RADIUS = Math.max(AURA_MAX_RADIUS, 375 * 1.28 / 2);
  const AURA_CENTER_OFFSET = 74;
  const AURA_DAMAGE = 35;
  const RECOVERY_DURATION = 1.25;
  const PLAYER_HIT_DAMAGE = 24;
  let lastAttackHit = 0;

  function directionIndex(angle) {
    const direction = ((Math.round((angle - Math.PI / 2) / (Math.PI / 4)) % 8) + 8) % 8;
    return (8 - direction) % 8;
  }

  function getEnemyHitbox() {
    const padding = 1;
    return {
      left: enemy.x - ENEMY_HITBOX_HALF_WIDTH - padding,
      top: enemy.y - 132 - padding,
      right: enemy.x + ENEMY_HITBOX_HALF_WIDTH + padding,
      bottom: enemy.y + padding
    };
  }

  function moveTowardPlayer(dt, speed) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= ATTACK_DISTANCE || distance <= 0.001) return distance;

    const step = Math.min(distance - ATTACK_DISTANCE, speed * dt);
    const nextX = enemy.x + dx / distance * step;
    const nextY = enemy.y + dy / distance * step;
    if (insideRoom(nextX, enemy.y)) enemy.x = nextX;
    if (insideRoom(enemy.x, nextY)) enemy.y = nextY;
    return Math.hypot(player.x - enemy.x, player.y - enemy.y);
  }

  function beginAuraAttack() {
    enemy.state = 'aura';
    enemy.stateTime = 0;
    enemy.auraHit = false;
    enemy.auraRadius = AURA_MIN_RADIUS;
  }

  function auraTouchesPlayerHitbox() {
    const hitbox = getPlayerHitbox();
    const auraCenterY = enemy.y - AURA_CENTER_OFFSET;
    const closestX = Math.max(hitbox.left, Math.min(enemy.x, hitbox.right));
    const closestY = Math.max(hitbox.top, Math.min(auraCenterY, hitbox.bottom));
    const nearestAuraDistance = Math.hypot(closestX - enemy.x, closestY - auraCenterY);
    // The peak aura sprite is 480 px across; cover its full disk, including its center.
    const overlapsAura = nearestAuraDistance <= AURA_PEAK_RADIUS;
    const bossHitbox = getEnemyHitbox();
    const overlapsBoss = hitbox.left <= bossHitbox.right && hitbox.right >= bossHitbox.left &&
      hitbox.top <= bossHitbox.bottom && hitbox.bottom >= bossHitbox.top;
    return overlapsAura || overlapsBoss;
  }

  function updateEnemyBehavior(dt) {
    if (enemy.state === 'waiting') {
      enemy.stateTime += dt;
      if (enemy.stateTime < INITIAL_WAIT_DURATION) return;
      dt = enemy.stateTime - INITIAL_WAIT_DURATION;
      enemy.state = 'entering';
      enemy.stateTime = 0;
    }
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
      if (moveTowardPlayer(dt, CHASE_SPEED) <= ATTACK_DISTANCE + 0.001) beginAuraAttack();
    } else if (enemy.state === 'aura') {
      moveTowardPlayer(dt, ATTACK_MOVEMENT_SPEED);
      const previousTime = enemy.stateTime;
      enemy.stateTime += dt;
      const reachedPeak = previousTime < AURA_GROWTH_DURATION && enemy.stateTime >= AURA_GROWTH_DURATION;
      // Keep the peak visible for one frame, even when dt crosses its exact time.
      if (reachedPeak) enemy.stateTime = AURA_GROWTH_DURATION;
      if (enemy.stateTime < AURA_GROWTH_DURATION) {
        enemy.auraRadius = AURA_MIN_RADIUS + (AURA_MAX_RADIUS - AURA_MIN_RADIUS) * (enemy.stateTime / AURA_GROWTH_DURATION);
      } else {
        const shrinkProgress = Math.min(1, (enemy.stateTime - AURA_GROWTH_DURATION) / AURA_FADE_DURATION);
        enemy.auraRadius = AURA_MAX_RADIUS - (AURA_MAX_RADIUS - AURA_MIN_RADIUS) * shrinkProgress;
      }

      if (reachedPeak && !enemy.auraHit && auraTouchesPlayerHitbox()) {
        damagePlayer(AURA_DAMAGE);
        enemy.auraHit = true;
      }

      if (enemy.stateTime >= AURA_DURATION) {
        enemy.state = 'recovery';
        enemy.stateTime = 0;
        enemy.auraRadius = 0;
      }
    } else if (enemy.state === 'recovery') {
      const recoveryTimeBeforeFrame = enemy.stateTime;
      enemy.stateTime += dt;
      const slowStepDuration = Math.max(0, Math.min(dt, POST_ATTACK_SLOW_DURATION - recoveryTimeBeforeFrame));
      moveTowardPlayer(slowStepDuration, ATTACK_MOVEMENT_SPEED);
      moveTowardPlayer(dt - slowStepDuration, CHASE_SPEED);
      if (enemy.stateTime >= RECOVERY_DURATION) {
        if (Math.hypot(player.x - enemy.x, player.y - enemy.y) <= ATTACK_DISTANCE + 0.001) beginAuraAttack();
        else {
          enemy.state = 'chase';
          enemy.stateTime = 0;
        }
      }
    }
  }

  function damageEnemy(amount) {
    if (enemy.defeated) return;
    enemy.health = Math.max(0, enemy.health - amount);
    enemy.hurt = 0.28;
    if (enemy.health === 0) {
      enemy.defeated = true;
      enemy.state = 'defeated';
    }
  }

  function updateEnemy(dt) {
    if (enemy.defeated) return;
    enemy.hurt = Math.max(0, enemy.hurt - dt);
    updateEnemyBehavior(dt);
    if (player.health === 0) return;
    if (lastAttackHit === player.attackId || !attackContains(enemy.x, enemy.y, getEnemyHitbox())) return;
    lastAttackHit = player.attackId;
    damageEnemy(PLAYER_HIT_DAMAGE);
  }

  function drawAuraHitbox() {
    if (enemy.state !== 'aura') return;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y - AURA_CENTER_OFFSET, AURA_PEAK_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawAura(time) {
    if (enemy.defeated || enemy.state !== 'aura' || !enemyImage.complete || !enemyImage.naturalWidth) return;
    let frameIndex;
    let scale;
    let alpha = 1;
    if (enemy.stateTime <= AURA_GROWTH_DURATION) {
      const growth = enemy.stateTime / AURA_GROWTH_DURATION;
      frameIndex = Math.min(2, Math.floor(growth * 3));
      scale = 0.72 + growth * 0.56;
    } else {
      frameIndex = 3;
      const fade = Math.min(1, (enemy.stateTime - AURA_GROWTH_DURATION) / AURA_FADE_DURATION);
      scale = 1.28 - fade * 0.42;
      alpha = 1 - fade;
    }
    const size = 375 * scale;
    const centerY = enemy.y - AURA_CENTER_OFFSET;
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

  return { enemy, updateEnemy, damageEnemy, drawAura, drawEnemy, getEnemyHitbox, drawAuraHitbox };
};
