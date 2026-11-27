(() => {
  const canvas = document.querySelector('#trial-field');
  const ctx = canvas.getContext('2d');
  const battle = document.querySelector('#battle');
  const scoreOutput = document.querySelector('#trial-score');
  const healthMeter = document.querySelector('#trial-health');
  const energyMeter = document.querySelector('#trial-energy');
  const message = document.querySelector('#trial-message');
  const launchButton = document.querySelector('#trial-launch');
  const burstButton = document.querySelector('#trial-burst');
  const soundButton = document.querySelector('#trial-sound');
  const fxButton = document.querySelector('#trial-fx');
  const width = 440;
  let height = 600;
  let paddle = width / 2;
  let ball;
  let enemies;
  let sparks;
  let pulses;
  let trail;
  let score, health, energy, nextShot, clock, shake;
  let bullets;
  let audio;
  let soundOn = false;
  let highFx = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame;
  let previous;
  let wasVisible = false;
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  const paddleY = () => height - 51;
  const notes = { launch: [320, 660, .1], bounce: [550, 300, .07], hit: [230, 78, .14], damage: [120, 45, .24], burst: [170, 825, .36] };

  function playSound(type) {
    if (!soundOn || audio?.state !== 'running') return;
    const [start, end, duration] = notes[type];
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    tone.type = type === 'damage' ? 'triangle' : 'sine';
    tone.frequency.setValueAtTime(start, now);
    tone.frequency.exponentialRampToValueAtTime(end, now + duration);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.linearRampToValueAtTime(.19, now + .018);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(now + duration);
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    height = width * bounds.height / bounds.width;
    canvas.width = Math.round(bounds.width * scale);
    canvas.height = Math.round(bounds.height * scale);
  }

  function updateHud() {
    scoreOutput.value = String(score).padStart(4, '0');
    healthMeter.value = health;
    energyMeter.value = energy;
    burstButton.disabled = energy < 100;
    burstButton.textContent = energy >= 100 ? '爆裂就緒' : '爆裂';
    launchButton.disabled = Boolean(ball);
  }

  function reset() {
    paddle = width / 2;
    ball = null;
    enemies = [82, 216, 357, 135, 302].map((x, i) => ({ x, y: i < 3 ? 106 : 167, angle: i * .75 }));
    bullets = [];
    sparks = [];
    pulses = [];
    trail = [];
    score = 0;
    health = 100;
    energy = 65;
    nextShot = 1.3;
    clock = 0;
    shake = 0;
    message.textContent = '移動或拖曳擋板，按「發球」或空白鍵';
    launchButton.textContent = '發球';
    updateHud();
  }

  function effect(x, y, color, power = 1) {
    pulses.push({ x, y, color, life: 1, power });
    shake = Math.max(shake, power * 2.2);
    const count = highFx ? 12 * power : 4;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 38 + Math.random() * 135 * power;
      sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .35 + Math.random() * .35, color });
    }
  }

  function launch() {
    if (battle.hidden || ball) return;
    if (!health || !enemies.length) reset();
    ball = { x: paddle, y: paddleY() - 13, vx: (216 - paddle) * .23, vy: -330 };
    trail = [];
    message.textContent = '';
    effect(ball.x, ball.y, '#aef8ff');
    playSound('launch');
    updateHud();
  }

  function burst() {
    if (energy < 100 || !health) return;
    energy = 0;
    bullets = [];
    effect(paddle, paddleY(), '#ffdb8c', 3);
    if (enemies.length) {
      const target = enemies.pop();
      effect(target.x, target.y, '#eaaeff', 2);
      score += 150;
    }
    playSound('burst');
    updateHud();
  }

  function damage(amount) {
    health = Math.max(0, health - amount);
    effect(paddle, paddleY(), '#ff718f', 2);
    playSound('damage');
    if (!health) {
      ball = null;
      launchButton.textContent = '再試一次';
      message.textContent = '樣段結束，可重新開始';
    }
    updateHud();
  }

  function step(dt) {
    clock += dt;
    shake *= Math.exp(-dt * 10);
    for (const p of pulses) p.life -= dt * (p.power > 2 ? 1.2 : 3);
    pulses = pulses.filter(p => p.life > 0);
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
    sparks = sparks.filter(s => s.life > 0);
    if (!health || !enemies.length) return;

    if (clock > nextShot && ball) {
      const enemy = enemies[Math.floor(clock) % enemies.length];
      bullets.push({ x: enemy.x, y: enemy.y + 16, vx: (paddle - enemy.x) * .28 });
      nextShot = clock + 1.35;
    }
    bullets = bullets.filter(bullet => {
      bullet.y += dt * 153;
      bullet.x += dt * bullet.vx;
      if (Math.abs(bullet.y - paddleY()) < 10 && Math.abs(bullet.x - paddle) < 42) {
        damage(12);
        return false;
      }
      return bullet.y < height + 12;
    });
    if (!ball) return;
    trail.push({ x: ball.x, y: ball.y });
    if (trail.length > (highFx ? 12 : 4)) trail.shift();
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x < 16 || ball.x > width - 16) {
      ball.x = clamp(ball.x, 16, width - 16);
      ball.vx *= -1;
    }
    if (ball.y < 18) { ball.y = 18; ball.vy = Math.abs(ball.vy); }
    if (ball.vy > 0 && Math.abs(ball.y - paddleY()) < 10 && Math.abs(ball.x - paddle) < 48) {
      ball.y = paddleY() - 11;
      ball.vy = -Math.min(510, ball.vy + 16);
      ball.vx = clamp((ball.x - paddle) * 7, -310, 310);
      energy = Math.min(100, energy + 9);
      effect(ball.x, ball.y, '#aef8ff');
      playSound('bounce');
      updateHud();
    }
    const hit = enemies.findIndex(enemy => Math.hypot(enemy.x - ball.x, enemy.y - ball.y) < 25);
    if (hit >= 0) {
      const [enemy] = enemies.splice(hit, 1);
      ball.vy *= -1;
      score += 100;
      energy = Math.min(100, energy + 24);
      effect(enemy.x, enemy.y, '#e8abff', 2);
      playSound('hit');
      updateHud();
    }
    if (ball.y > height + 12) {
      ball = null;
      trail = [];
      message.textContent = '按「發球」繼續';
      damage(18);
    }
  }

  function ring(x, y, radius, color, alpha) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function draw() {
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    if (highFx) ctx.translate(Math.sin(clock * 76) * shake, Math.cos(clock * 83) * shake * .5);
    const horizon = height * .46;
    const glow = ctx.createRadialGradient(width / 2, horizon, 2, width / 2, horizon, width * .5);
    glow.addColorStop(0, '#9361e039');
    glow.addColorStop(1, '#25104b00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#caa4ff24';
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(width / 2 + i * 13, horizon);
      ctx.lineTo(width / 2 + i * 90, height);
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const phase = (clock * .56 + i / 6) % 1;
      const y = horizon + phase ** 2 * (height - horizon);
      ctx.fillStyle = `rgba(187,146,255,${phase * .2})`;
      ctx.fillRect(12, y, width - 24, 1);
    }
    if (highFx) {
      const scan = (clock * 72) % height;
      const beam = ctx.createLinearGradient(0, scan - 20, 0, scan + 4);
      beam.addColorStop(0, '#ad78ff00'); beam.addColorStop(.8, '#ad78ff25'); beam.addColorStop(1, '#ad78ff00');
      ctx.fillStyle = beam;
      ctx.fillRect(10, scan - 20, width - 20, 24);
    }
    for (const p of pulses) ring(p.x, p.y, 7 + (1 - p.life) * 66 * p.power, p.color, p.life * .85);
    for (const s of sparks) {
      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x, s.y, 3, 3);
    }
    ctx.globalAlpha = 1;
    for (const enemy of enemies) {
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      ctx.rotate(enemy.angle + clock * .45);
      ctx.shadowColor = '#c68fff';
      ctx.shadowBlur = highFx ? 12 : 0;
      ctx.strokeStyle = '#e3b5ff';
      ctx.fillStyle = '#7839ba55';
      ctx.lineWidth = 2;
      ctx.fillRect(-16, -16, 32, 32);
      ctx.strokeRect(-16, -16, 32, 32);
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.restore();
    }
    for (const bullet of bullets) {
      ctx.fillStyle = '#ff648c';
      ctx.fillRect(bullet.x - 3, bullet.y - 7, 6, 14);
      ctx.fillStyle = '#ffebe8';
      ctx.fillRect(bullet.x - 1, bullet.y - 3, 2, 6);
    }
    ctx.shadowColor = '#79e5ff';
    ctx.shadowBlur = highFx ? 12 : 0;
    ctx.fillStyle = '#b0efff';
    ctx.fillRect(paddle - 41, paddleY() - 5, 82, 10);
    ctx.fillStyle = '#ebfdff';
    ctx.fillRect(paddle - 38, paddleY() - 4, 76, 2);
    if (ball) {
      ctx.shadowBlur = 0;
      trail.forEach((point, i) => {
        ctx.fillStyle = `rgba(148,214,255,${(i + 1) / trail.length * .48})`;
        ctx.fillRect(point.x - 2, point.y - 2, 4, 4);
      });
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function tick(now) {
    const dt = Math.min(.025, (now - previous) / 1000);
    previous = now;
    if (!document.querySelector('#notice').open) step(dt);
    if (!enemies.length && ball) {
      ball = null;
      launchButton.textContent = '再試一次';
      message.textContent = '樣段完成，可重新開始';
      updateHud();
    }
    draw();
    frame = requestAnimationFrame(tick);
  }

  function move(event) {
    const bounds = canvas.getBoundingClientRect();
    paddle = clamp((event.clientX - bounds.left) * width / bounds.width, 46, width - 46);
  }
  canvas.addEventListener('pointerdown', event => {
    canvas.setPointerCapture(event.pointerId);
    canvas.focus({ preventScroll: true });
    move(event);
  });
  canvas.addEventListener('pointermove', move);
  launchButton.addEventListener('click', launch);
  burstButton.addEventListener('click', burst);
  soundButton.addEventListener('click', async () => {
    soundOn = !soundOn;
    if (soundOn) {
      try { audio ??= new AudioContext(); await audio.resume(); }
      catch { soundOn = false; }
    }
    soundButton.setAttribute('aria-pressed', String(soundOn));
    soundButton.textContent = `音效：${soundOn ? '開' : '關'}`;
    playSound('bounce');
  });
  function updateFx() {
    fxButton.textContent = `特效：${highFx ? '高' : '低'}`;
    fxButton.setAttribute('aria-pressed', String(highFx));
  }
  fxButton.addEventListener('click', () => { highFx = !highFx; updateFx(); });
  updateFx();
  document.addEventListener('keydown', event => {
    if (battle.hidden || document.querySelector('#notice').open || event.target.closest('button')) return;
    if (event.code === 'Space') { event.preventDefault(); launch(); }
    if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
      event.preventDefault();
      paddle = clamp(paddle + (event.code === 'ArrowLeft' ? -19 : 19), 46, width - 46);
    }
  });
  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(() => {
    if (!battle.hidden && !wasVisible) {
      resize();
      reset();
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (battle.hidden && wasVisible) {
      cancelAnimationFrame(frame);
    }
    wasVisible = !battle.hidden;
  }).observe(battle, { attributes: true, attributeFilter: ['hidden'] });
})();
