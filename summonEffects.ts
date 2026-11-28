import { Rarity } from './types';

const IMPACT = {
  R: { color: '55, 193, 255', accent: '102, 239, 255', reach: 0.53, kick: 5, rings: 2, rays: 22 },
  SR: { color: '177, 68, 255', accent: '255, 116, 238', reach: 0.74, kick: 10, rings: 3, rays: 46 },
  SSR: { color: '255, 123, 26', accent: '255, 210, 89', reach: 0.99, kick: 18, rings: 5, rays: 92 },
};

const BLUE = [45, 176, 255];
const PURPLE = [176, 58, 255];
const ORANGE = [255, 125, 20];

function chargeColor(rarity: Rarity, progress: number) {
  if (rarity === 'R') return BLUE.join(', ');
  const warm = rarity === 'SSR' && progress >= 0.52;
  const ratio = Math.min(1, warm ? (progress - 0.52) / 0.48 : progress / 0.52);
  const from = warm ? PURPLE : BLUE;
  const to = warm ? ORANGE : PURPLE;
  return from.map((channel, index) => Math.round(channel + (to[index] - channel) * ratio)).join(', ');
}

interface ObservationFrame {
  time: number;
  charge: number;
  flight: number | null;
  impact: number | null;
  rarity: Rarity;
  eventPool: boolean;
  reduced: boolean;
}

export function drawObservation(ctx: CanvasRenderingContext2D, width: number, height: number, frame: ObservationFrame) {
  const { time, charge, flight, impact, rarity, eventPool, reduced } = frame;
  const kick = reduced || impact === null ? 0 : IMPACT[rarity].kick * (1 - impact) ** 5;
  const x = width / 2 + Math.sin((impact ?? 0) * 97) * kick;
  const waveY = height / 6 + Math.cos((impact ?? 0) * 81) * kick * 0.75;
  const launchY = height - Math.min(100, height * 0.19);
  const energy = flight === null ? charge : 1;
  const orbColor = chargeColor(rarity, energy);
  const color = impact === null ? (energy === 0 && eventPool ? '173, 164, 255' : orbColor) : IMPACT[rarity].color;
  const beam = ctx.createLinearGradient(0, 0, width, 0);
  beam.addColorStop(0, `rgba(${color}, 0)`);
  beam.addColorStop(0.18, `rgba(${color}, .68)`);
  beam.addColorStop(0.5, `rgb(${color})`);
  beam.addColorStop(0.82, `rgba(${color}, .68)`);
  beam.addColorStop(1, `rgba(${color}, 0)`);

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.strokeStyle = beam;
  for (let layer = -1; layer <= 1; layer++) {
    ctx.beginPath();
    for (let px = 0; px <= width; px += 3) {
      const distance = (px - x) / Math.max(1, x);
      const travelingPulse = impact === null || reduced ? 0 :
        Math.exp(-Math.pow((Math.abs(distance) - impact * 2.5) * 11, 2)) * (1 - impact) ** 2 * (22 + IMPACT[rarity].kick);
      const ripple = layer === 0 ? 0 : Math.sin(distance * 9 - (reduced ? 0 : time * 0.003) + layer) * (2 + charge * 4);
      const py = waveY + layer * (4 + travelingPulse) + ripple;
      if (px === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    if (layer === 0 && !reduced) {
      ctx.lineWidth = 11 + charge * 9 + kick * 0.26;
      ctx.globalAlpha = 0.23;
      ctx.stroke();
    }
    ctx.lineWidth = layer === 0 ? 2.2 + kick * 0.18 : 1.3;
    ctx.globalAlpha = layer === 0 ? 1 : 0.57;
    ctx.stroke();
  }
  ctx.restore();

  if (impact !== null) {
    drawImpact(ctx, x, waveY, width, height, impact, rarity, reduced);
    return;
  }

  const travel = flight === null ? 0 : 0.64 * flight + 0.36 * flight * flight;
  const y = launchY + (waveY - launchY) * travel;
  if (flight !== null && !reduced) {
    const tail = Math.min(height * 0.34, 74 + 180 * flight);
    const trail = ctx.createLinearGradient(0, y, 0, y + tail);
    trail.addColorStop(0, '#ffffff');
    trail.addColorStop(0.19, `rgba(${color}, .95)`);
    trail.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x + 12, y);
    ctx.lineTo(x, y + tail);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = trail;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + tail);
    ctx.stroke();
    ctx.restore();
  }

  if (flight === null) {
    ctx.save();
    ctx.strokeStyle = `rgba(${color}, ${0.35 + charge * 0.45})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, launchY + 16, 28 + charge * 10, 6 + charge * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (charge > 0) {
      ctx.lineWidth = 2.4 + charge * 1.6;
      ctx.strokeStyle = `rgb(${orbColor})`;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = reduced ? 0 : 12;
      ctx.beginPath();
      ctx.arc(x, launchY, 23, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2);
      ctx.stroke();
      if (!reduced) {
        ctx.globalAlpha = 0.35 + charge * 0.6;
        const sparks = rarity === 'SSR' ? 23 : rarity === 'SR' ? 16 : 12;
        for (let index = 0; index < sparks; index++) {
          const angle = index * Math.PI * 2 / sparks + time * (0.0028 + index % 3 * 0.00065);
          const inward = (time * (0.0026 + charge * 0.002) + index * 0.618) % 1;
          const orbit = 24 + (34 + charge * 22) * (1 - inward);
          const sparkX = x + Math.cos(angle) * orbit;
          const sparkY = launchY + Math.sin(angle) * orbit * 0.75;
          ctx.strokeStyle = index % 3 === 0 ? '#f8f3ff' : `rgb(${orbColor})`;
          ctx.lineWidth = 0.9 + charge * 0.9;
          ctx.beginPath();
          ctx.moveTo(sparkX, sparkY);
          ctx.lineTo(sparkX + Math.cos(angle) * (3 + charge * 9), sparkY + Math.sin(angle) * (3 + charge * 9));
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  const radius = 11 + energy * (reduced ? 6 : 11 + IMPACT[rarity].kick * 0.27);
  const core = ctx.createRadialGradient(x - radius * 0.28, y - radius * 0.32, 0, x, y, radius);
  core.addColorStop(0, '#f8fdff');
  core.addColorStop(0.33, '#ffffff');
  core.addColorStop(0.62, `rgb(${orbColor})`);
  core.addColorStop(0.9, `rgba(${orbColor}, .82)`);
  core.addColorStop(1, '#fff4e7');
  if (!reduced) {
    const auraSize = radius * (1.75 + energy * 0.58);
    const aura = ctx.createRadialGradient(x, y, radius * 0.72, x, y, auraSize);
    aura.addColorStop(0, `rgba(${orbColor}, ${0.43 + energy * 0.34})`);
    aura.addColorStop(1, `rgba(${orbColor}, 0)`);
    ctx.fillStyle = aura;
    ctx.fillRect(x - auraSize, y - auraSize, auraSize * 2, auraSize * 2);
  }
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawImpact(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, progress: number, rarity: Rarity, reduced: boolean) {
  const { color, accent, reach, rings, rays } = IMPACT[rarity];
  const extent = Math.min(width, height) * reach;
  const fade = 1 - progress;
  const surge = 1 - fade ** 4;
  const flash = reduced ? 0 : fade ** 10;
  const radius = reduced ? 55 + rings * 7 : 24 + extent * 0.66 * surge;
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
  halo.addColorStop(0, '#ffffff');
  halo.addColorStop(0.18, `rgb(${accent})`);
  halo.addColorStop(0.39, `rgba(${color}, .92)`);
  halo.addColorStop(1, `rgba(${color}, 0)`);
  ctx.save();
  if (flash > 0.01) {
    ctx.globalAlpha = flash * (rarity === 'SSR' ? 0.30 : rarity === 'SR' ? 0.19 : 0.11);
    ctx.fillStyle = `rgb(${accent})`;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.globalAlpha = reduced ? 0.8 * fade : Math.min(1, fade * 0.64 + flash * 0.68);
  ctx.fillStyle = halo;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);

  const ringCount = reduced ? (rarity === 'SSR' ? 3 : 1) : rings;
  for (let index = 0; index < ringCount; index++) {
    const wave = reduced ? 0.61 + index * 0.22 : Math.max(0, (progress - index * 0.067) / (1 - index * 0.067));
    if (wave === 0) continue;
    const radius = reduced ? 37 + index * 14 : 16 + extent * (1.03 - index * 0.075) * (1 - (1 - wave) ** 3);
    ctx.globalAlpha = (reduced ? fade : (1 - wave) * fade ** 0.35) * (1 - index * 0.10);
    ctx.strokeStyle = `rgb(${index % 2 === 0 ? color : accent})`;
    ctx.lineWidth = reduced ? 3 : (7 - index * 0.72) * (1 - wave * 0.70);
    ctx.beginPath();
    if (index < 2 || reduced) {
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    } else {
      for (let segment = 0; segment < 8; segment++) {
        const start = segment * Math.PI / 4 + index * 0.14 + wave * 0.5;
        ctx.moveTo(x + Math.cos(start) * radius, y + Math.sin(start) * radius);
        ctx.arc(x, y, radius, start, start + Math.PI / 6);
      }
    }
    ctx.stroke();
    ctx.lineWidth *= 0.34;
    ctx.strokeStyle = '#fff9ee';
    ctx.stroke();
  }

  if (!reduced) {
    for (let index = 0; index < rays; index++) {
      const variation = (index * 17 % 101) / 100;
      const angle = index * 2.399963 + variation * 0.53;
      const head = 8 + extent * (0.31 + variation * 0.75) * surge;
      const length = (5 + variation * (10 + rings * 6)) * (0.35 + fade * 0.65);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const dim = 0.62 + variation * 0.38;
      ctx.globalAlpha = fade ** (1 + variation * 1.6) * dim;
      ctx.fillStyle = index % 5 === 0 ? '#ffffff' : `rgb(${index % 3 === 0 ? accent : color})`;
      ctx.beginPath();
      ctx.moveTo(x + cos * head, y + sin * head);
      ctx.lineTo(x + cos * (head - length * 0.61) - sin * 1.65, y + sin * (head - length * 0.61) + cos * 1.65);
      ctx.lineTo(x + cos * (head - length), y + sin * (head - length));
      ctx.lineTo(x + cos * (head - length * 0.42) + sin, y + sin * (head - length * 0.42) - cos);
      ctx.closePath();
      ctx.fill();
    }

    ctx.globalAlpha = fade ** 3;
    const spread = extent * (0.4 + surge * 0.77);
    const flare = ctx.createLinearGradient(x - spread, y, x + spread, y);
    flare.addColorStop(0, `rgba(${color}, 0)`);
    flare.addColorStop(0.29, `rgba(${accent}, .62)`);
    flare.addColorStop(0.50, '#fff9eb');
    flare.addColorStop(0.71, `rgba(${accent}, .62)`);
    flare.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = flare;
    ctx.fillRect(x - spread, y - rings * 0.65, spread * 2, rings * 1.3);
    if (rarity === 'SSR') {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(0.8, 1.34);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#fff0a9';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.95, 0);
      ctx.lineTo(0, -radius * 0.065);
      ctx.lineTo(radius * 0.95, 0);
      ctx.lineTo(0, radius * 0.065);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
