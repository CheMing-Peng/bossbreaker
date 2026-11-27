const FIELD_WIDTH = 360;
const FIELD_HEIGHT = 276;
const PADDLE_Y = FIELD_HEIGHT - 23;
const PADDLE_HALF_WIDTH = 34;
const BALL_LIMIT = 2;
const CHARGE_SECONDS = 0.55;

const targets = [
  { x: 69, y: 69, hp: 1, tilt: -0.38 },
  { x: 180, y: 48, hp: 1, tilt: 0.42 },
  { x: 292, y: 76, hp: 1, tilt: 0.25 },
  { x: 128, y: 120, hp: 1, tilt: 0.55 },
  { x: 234, y: 115, hp: 1, tilt: -0.24 },
];

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

export function mountBattle(container, { onExit }) {
  container.innerHTML = `
    <div class="battle-shell">
      <header class="battle-heading">
        <div><span class="battle-stat-label battle-agent">焦耳・R</span><strong>第 1 關</strong></div>
        <div class="battle-points"><span class="battle-stat-label">分數</span><output aria-live="off">0</output></div>
        <button class="button button--quiet battle-leave" type="button">離開</button>
      </header>
      <div class="battle-arena">
        <canvas width="720" height="552" tabindex="0" role="img" aria-label="戰鬥場地"
          aria-describedby="battle-instructions"></canvas>
      </div>
      <div class="battle-hud">
        <div class="battle-meters">
          <div class="battle-meter">
            <div><label for="battle-hp">生命</label><span data-value="hp">100</span></div>
            <meter id="battle-hp" min="0" max="100" value="100"></meter>
          </div>
          <div class="battle-meter">
            <div><span>可用球槽</span><span data-value="slots">2 / 2</span></div>
            <div class="battle-slots" aria-hidden="true"><i></i><i></i></div>
          </div>
          <div class="battle-meter">
            <div><label for="battle-energy">爆裂</label><span data-value="energy">78%</span></div>
            <meter id="battle-energy" min="0" max="100" value="78"></meter>
          </div>
        </div>
        <div class="battle-actions">
          <button class="button button--primary battle-fire" type="button" aria-describedby="battle-instructions">
            <span>按住發球</span>
          </button>
          <button class="button battle-burst" type="button" disabled>量子爆裂</button>
        </div>
        <p class="battle-state" aria-live="polite">可發球</p>
        <p class="battle-help" id="battle-instructions">左右拖曳擋板。按住場地約半秒，蓄滿就會自動發球。也可用方向鍵移動，按住空白鍵發球。</p>
      </div>
      <dialog class="battle-dialog" aria-labelledby="battle-dialog-title">
        <h3 id="battle-dialog-title">中斷任務？</h3>
        <p>戰局已暫停，可以繼續操作。</p>
        <div class="battle-dialog-actions">
          <button class="button button--primary battle-resume" type="button" autofocus>繼續戰鬥</button>
          <button class="button battle-abort" type="button">中止並退出</button>
        </div>
      </dialog>
    </div>
  `;

  const $ = (selector) => container.querySelector(selector);
  const canvas = $('canvas');
  const context = canvas.getContext('2d');
  const scoreOutput = $('output');
  const healthMeter = $('#battle-hp');
  const energyMeter = $('#battle-energy');
  const healthValue = $('[data-value="hp"]');
  const slotValue = $('[data-value="slots"]');
  const energyValue = $('[data-value="energy"]');
  const slotIndicators = container.querySelectorAll('.battle-slots i');
  const fireButton = $('.battle-fire');
  const fireLabel = $('.battle-fire span');
  const burstButton = $('.battle-burst');
  const status = $('.battle-state');
  const dialog = $('.battle-dialog');
  const leaveButton = $('.battle-leave');
  const resumeButton = $('.battle-resume');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const arrows = new Set();

  let game;
  let pointer;
  let chargeKey = false;
  let assistHold = 0;
  let active = false;
  let pause = false;
  let frame = 0;
  let previous = 0;

  const availableSlots = () => BALL_LIMIT - game.balls.length - game.cooldowns.length;

  function updateHud() {
    const slots = availableSlots();
    const ready = game.energy >= 100;
    const finished = game.health === 0;
    scoreOutput.value = game.score.toLocaleString('zh-Hant');
    healthMeter.value = game.health;
    healthValue.textContent = game.health;
    energyMeter.value = game.energy;
    energyValue.textContent = `${game.energy}%`;
    slotValue.textContent = `${slots} / ${BALL_LIMIT}`;
    slotIndicators.forEach((slot, slotIndex) => {
      slot.dataset.state = slotIndex < slots ? 'ready' : slotIndex < slots + game.balls.length ? 'active' : 'cooldown';
    });
    fireButton.disabled = slots === 0 && !finished;
    fireButton.classList.toggle('button--primary', (!ready && slots > 0) || finished);
    fireLabel.textContent = finished ? '再試一次' : '按住發球';
    burstButton.disabled = !ready || finished;
    burstButton.classList.toggle('button--primary', ready && !finished);
    burstButton.textContent = ready ? '爆裂就緒' : '量子爆裂';

    let message = '可發球';
    if (game.cooldowns.length && !slots) message = '球槽冷卻';
    else if (!slots) message = '球在場上';
    if (game.charge > 0) message = '蓄力中';
    if (ready) message = '爆裂就緒・快速下滑或點按';
    if (finished) message = '任務結束';
    if (status.textContent !== message) status.textContent = message;
  }

  function reset() {
    game = {
      paddle: FIELD_WIDTH / 2,
      health: 100,
      score: 0,
      energy: 78,
      charge: 0,
      burstGlow: 0,
      enemies: targets.map((enemy) => ({ ...enemy })),
      balls: [],
      cooldowns: [],
    };
    fireButton.style.setProperty('--charge', '0%');
    updateHud();
  }

  function update(milliseconds) {
    const time = Math.min(milliseconds / 1000, 0.034);
    const keyboardDirection = Number(arrows.has('ArrowRight')) - Number(arrows.has('ArrowLeft'));
    game.paddle = clamp(game.paddle + keyboardDirection * time * 245, 39, FIELD_WIDTH - 39);
    game.cooldowns = game.cooldowns.map((seconds) => seconds - time).filter((seconds) => seconds > 0);
    game.burstGlow = Math.max(0, game.burstGlow - time);
    if (!game.health) return;

    const charging = pointer?.charges || chargeKey || assistHold > 0;
    assistHold = Math.max(0, assistHold - time);
    game.charge = charging && availableSlots() > 0
      ? game.charge + time
      : Math.max(0, game.charge - time * 4);
    if (game.charge >= CHARGE_SECONDS) {
      const firstShot = game.energy === 78 && game.score === 0;
      const vx = game.balls.length ? 76 : (FIELD_WIDTH / 2 - game.paddle) * 0.68;
      game.balls.push({ x: game.paddle, y: PADDLE_Y - 10, vx, vy: -233 });
      game.energy = firstShot ? 100 : Math.min(100, game.energy + 8);
      game.charge = 0;
    }

    game.balls = game.balls.filter((ball) => {
      const lastY = ball.y;
      ball.x += ball.vx * time;
      ball.y += ball.vy * time;
      if (ball.x < 8 || ball.x > FIELD_WIDTH - 8) {
        ball.x = clamp(ball.x, 8, FIELD_WIDTH - 8);
        ball.vx *= -1;
      }
      if (ball.y < 9) {
        ball.y = 9;
        ball.vy = Math.abs(ball.vy);
      }
      if (lastY < PADDLE_Y - 5 && ball.y >= PADDLE_Y - 5 &&
          Math.abs(ball.x - game.paddle) <= PADDLE_HALF_WIDTH + 3) {
        ball.y = PADDLE_Y - 5;
        ball.vy = -Math.min(315, Math.abs(ball.vy) + 17);
        ball.vx = (ball.x - game.paddle) * 5.6;
        game.energy = Math.min(100, game.energy + 15);
      }

      const hit = game.enemies.find((enemy) => enemy.hp && Math.hypot(enemy.x - ball.x, enemy.y - ball.y) < 17);
      if (hit) {
        hit.hp = 0;
        ball.vy *= -1;
        game.score += 100;
        game.energy = Math.min(100, game.energy + 22);
        if (!game.enemies.some((enemy) => enemy.hp)) game.enemies = targets.map((enemy) => ({ ...enemy }));
      }

      if (ball.y <= FIELD_HEIGHT + 8) return true;
      game.health = Math.max(0, game.health - 15);
      game.cooldowns.push(0.8);
      return false;
    });
    fireButton.style.setProperty('--charge', `${Math.min(1, game.charge / CHARGE_SECONDS) * 100}%`);
  }

  function draw() {
    if (!context) return;
    context.setTransform(2, 0, 0, 2, 0, 0);
    context.clearRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
    for (const enemy of game.enemies) {
      if (!enemy.hp) continue;
      context.save();
      context.translate(enemy.x, enemy.y);
      context.rotate(enemy.tilt);
      context.fillStyle = '#33244f';
      context.strokeStyle = '#ba9de6';
      context.lineWidth = 2;
      context.fillRect(-10, -10, 20, 20);
      context.strokeRect(-10, -10, 20, 20);
      context.strokeStyle = '#9278b9';
      context.strokeRect(-5, -5, 10, 10);
      context.restore();
    }

    if (game.burstGlow > 0 && !reduceMotion.matches) {
      context.strokeStyle = `rgba(215,188,139,${game.burstGlow * 1.4})`;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(game.paddle, PADDLE_Y, 28 + (0.55 - game.burstGlow) * 590, 0, 2 * Math.PI);
      context.stroke();
    }

    context.fillStyle = '#8be6f4';
    context.fillRect(game.paddle - PADDLE_HALF_WIDTH, PADDLE_Y, PADDLE_HALF_WIDTH * 2, 8);
    context.fillStyle = '#e5fbff';
    context.fillRect(game.paddle - PADDLE_HALF_WIDTH + 4, PADDLE_Y + 1, PADDLE_HALF_WIDTH * 2 - 8, 1);
    for (const ball of game.balls) {
      context.beginPath();
      context.arc(ball.x, ball.y, 4.2, 0, 2 * Math.PI);
      context.fill();
    }
  }

  function play(now) {
    if (!active || pause) {
      frame = 0;
      return;
    }
    const before = [game.health, game.score, game.energy, availableSlots(), game.charge > 0];
    update(previous ? now - previous : 0);
    if (before[0] !== game.health || before[1] !== game.score || before[2] !== game.energy ||
        before[3] !== availableSlots() || before[4] !== (game.charge > 0)) updateHud();
    draw();
    previous = now;
    frame = requestAnimationFrame(play);
  }

  function clearControls() {
    pointer = null;
    chargeKey = false;
    assistHold = 0;
    arrows.clear();
  }

  function beginPlay() {
    previous = 0;
    if (!frame) frame = requestAnimationFrame(play);
  }

  function stop() {
    active = false;
    clearControls();
    cancelAnimationFrame(frame);
    frame = 0;
    if (dialog.open) dialog.close('exit');
    pause = false;
  }

  function start(agent) {
    if (active) return;
    if (agent) container.querySelector('.battle-agent').textContent = `${agent.name}・${agent.rarity}`;
    reset();
    active = true;
    draw();
    beginPlay();
  }

  function burst() {
    if (!active || pause || game.energy < 100 || !game.health) return;
    game.energy = 0;
    game.burstGlow = 0.55;
    const enemy = game.enemies.find((target) => target.hp);
    if (enemy) {
      enemy.hp = 0;
      game.score += 150;
      if (!game.enemies.some((target) => target.hp)) game.enemies = targets.map((target) => ({ ...target }));
    }
    updateHud();
  }

  function pointerStart(event, field) {
    if (!active || pause || pointer || event.button !== 0 || !game.health) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer = {
      id: event.pointerId, field, charges: true, burstUsed: false,
      lastX: event.clientX, lastY: event.clientY, startY: event.clientY, lastTime: performance.now(),
    };
  }

  function pointerMove(event) {
    if (pointer?.id !== event.pointerId || !pointer.field) return;
    const now = performance.now();
    const scale = FIELD_WIDTH / canvas.getBoundingClientRect().width;
    const dx = (event.clientX - pointer.lastX) * scale;
    game.paddle = clamp(game.paddle + dx * 1.3, 39, FIELD_WIDTH - 39);
    const downSpeed = (event.clientY - pointer.lastY) / Math.max(1, now - pointer.lastTime);
    if (!pointer.burstUsed && event.clientY - pointer.startY >= 100 && downSpeed > 0.5 && game.energy >= 100) {
      burst();
      pointer.burstUsed = true;
      pointer.charges = false;
    }
    pointer.lastX = event.clientX;
    pointer.lastY = event.clientY;
    pointer.lastTime = now;
  }

  function pointerEnd(event) {
    if (pointer?.id === event.pointerId) pointer = null;
  }

  function chargeWithKey(event, down) {
    if (event.code !== 'Space' && event.key !== 'Enter') return;
    if (!active || pause || !game.health) return;
    event.preventDefault();
    chargeKey = down;
  }

  canvas.addEventListener('pointerdown', (event) => pointerStart(event, true));
  canvas.addEventListener('pointermove', pointerMove);
  fireButton.addEventListener('pointerdown', (event) => pointerStart(event, false));
  for (const control of [canvas, fireButton]) {
    for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) control.addEventListener(eventName, pointerEnd);
    control.addEventListener('keydown', (event) => chargeWithKey(event, true));
    control.addEventListener('keyup', (event) => chargeWithKey(event, false));
    control.addEventListener('blur', () => {
      chargeKey = false;
      arrows.clear();
    });
    control.addEventListener('contextmenu', (event) => event.preventDefault());
  }
  canvas.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    arrows.add(event.key);
  });
  canvas.addEventListener('keyup', (event) => arrows.delete(event.key));
  fireButton.addEventListener('click', (event) => {
    if (!game.health) reset();
    else if (event.detail === 0) assistHold = CHARGE_SECONDS + 0.08;
  });
  burstButton.addEventListener('click', burst);
  leaveButton.addEventListener('click', () => {
    clearControls();
    pause = true;
    dialog.showModal();
    resumeButton.focus();
  });
  resumeButton.addEventListener('click', () => dialog.close('continue'));
  $('.battle-abort').addEventListener('click', () => {
    dialog.close('exit');
    stop();
    onExit?.();
  });
  dialog.addEventListener('close', () => {
    if (!active) return;
    pause = false;
    leaveButton.focus();
    beginPlay();
  });

  reset();
  draw();
  return { start, stop };
}
