import { Rarity } from './types';

const IMPACT = {
  R: { color: '105, 202, 255', rings: 1, rays: 8 },
  SR: { color: '192, 132, 255', rings: 2, rays: 16 },
  SSR: { color: '255, 179, 80', rings: 4, rays: 32 }
};

const BLUE = [79, 181, 255];
const PURPLE = [180, 100, 255];
const ORANGE = [255, 153, 52];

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
  const x = width / 2;
  const waveY = height / 6;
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
  ctx.shadowColor = `rgb(${color})`;
  ctx.shadowBlur = reduced ? 0 : 19;
  for (let layer = -1; layer <= 1; layer++) {
    ctx.lineWidth = layer === 0 ? 2 : 1.3;
    ctx.globalAlpha = layer === 0 ? 1 : 0.57;
    ctx.beginPath();
    for (let px = 0; px <= width; px += 3) {
      const distance = (px - x) / Math.max(1, x);
      const travelingPulse = impact === null || reduced ? 0 :
        Math.exp(-Math.pow((Math.abs(distance) - impact * 1.3) * 10, 2)) * (1 - impact) * 19;
      const ripple = layer === 0 ? 0 : Math.sin(distance * 9 - (reduced ? 0 : time * 0.003) + layer) * (2 + charge * 4);
      const py = waveY + layer * (4 + travelingPulse) + ripple;
      if (px === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();

  if (impact !== null) {
    drawImpact(ctx, x, waveY, width, height, impact, rarity, reduced);
    return;
  }

  const travel = flight === null ? 0 : 0.26 * flight + 0.74 * flight * flight;
  const y = launchY + (waveY - launchY) * travel;
  if (flight !== null && !reduced) {
    const tail = Math.min(128, 35 + 120 * flight);
    const trail = ctx.createLinearGradient(0, y, 0, y + tail);
    trail.addColorStop(0, `rgba(${color}, .92)`);
    trail.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(x - 7, y);
    ctx.lineTo(x + 7, y);
    ctx.lineTo(x, y + tail);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = trail;
    ctx.shadowColor = `rgb(${orbColor})`;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 3;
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
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = `rgb(${orbColor})`;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = reduced ? 0 : 12;
      ctx.beginPath();
      ctx.arc(x, launchY, 23, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2);
      ctx.stroke();
      if (!reduced) {
        ctx.globalAlpha = 0.35 + charge * 0.6;
        for (let index = 0; index < 10; index++) {
          const angle = index * Math.PI / 5 + time * 0.0025;
          const orbit = 26 + (1 - charge) * (14 + index % 3 * 5);
          const sparkX = x + Math.cos(angle) * orbit;
          const sparkY = launchY + Math.sin(angle) * orbit * 0.75;
          ctx.fillStyle = index % 3 === 0 ? '#f8f3ff' : ctx.strokeStyle;
          ctx.fillRect(sparkX, sparkY, 1.6 + charge, 1.6 + charge);
        }
      }
    }
    ctx.restore();
  }

  const radius = 11 + energy * 4;
  const core = ctx.createRadialGradient(x - radius * 0.28, y - radius * 0.32, 0, x, y, radius);
  core.addColorStop(0, '#f8fdff');
  core.addColorStop(0.35, `rgb(${orbColor})`);
  core.addColorStop(0.82, `rgba(${orbColor}, .72)`);
  core.addColorStop(1, '#fff4e7');
  ctx.save();
  ctx.shadowColor = `rgb(${orbColor})`;
  ctx.shadowBlur = reduced ? 0 : 16 + energy * 17;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawImpact(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, progress: number, rarity: Rarity, reduced: boolean) {
  const { color, rings, rays } = IMPACT[rarity];
  const extent = Math.min(width, height);
  const radius = reduced ? 23 : 14 + extent * (0.19 + rings * 0.042) * Math.sqrt(progress);
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
  const fade = 1 - progress;
  halo.addColorStop(0, `rgba(${color}, ${reduced ? 0.86 : 0.99 * fade})`);
  halo.addColorStop(0.35, `rgba(${color}, ${reduced ? 0.62 : 0.69 * fade})`);
  halo.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);

  ctx.save();
  ctx.strokeStyle = `rgb(${color})`;
  ctx.shadowColor = ctx.strokeStyle;
  ctx.shadowBlur = reduced ? 0 : rarity === 'SSR' ? 22 : 12;
  for (let index = 0; index < (reduced ? 1 : rings); index++) {
    ctx.globalAlpha = reduced ? 0.86 : fade * (1 - index * 0.12);
    ctx.lineWidth = index === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(x, y, radius * (0.62 + index * 0.22), 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!reduced) {
    ctx.globalAlpha = 0.95 * fade;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let index = 0; index < rays; index++) {
      const angle = index * Math.PI * 2 / rays + Math.PI / 12;
      const reach = radius * (0.42 + (index % 3) * 0.29);
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      ctx.moveTo(x + dx * reach, y + dy * reach);
      ctx.lineTo(x + dx * (reach + 8), y + dy * (reach + 8));
    }
    ctx.stroke();
    if (rarity === 'SSR') {
      const spread = Math.min(width / 2, radius * 1.9);
      const flareLight = ctx.createLinearGradient(x - spread, y, x + spread, y);
      flareLight.addColorStop(0, `rgba(${color}, 0)`);
      flareLight.addColorStop(0.5, '#fff5da');
      flareLight.addColorStop(1, `rgba(${color}, 0)`);
      ctx.globalAlpha = fade * fade;
      ctx.fillStyle = flareLight;
      ctx.fillRect(x - spread, y - 2, spread * 2, 4);
      ctx.globalAlpha = 0.92 * fade;
      ctx.strokeStyle = '#fff5da';
      ctx.lineWidth = 2;
      for (let index = 0; index < 6; index++) {
        const angle = index * Math.PI / 3 + progress * 0.56;
        ctx.beginPath();
        ctx.arc(x, y, radius * (1.16 + index % 2 * 0.26), angle, angle + Math.PI / 7);
        ctx.stroke();
        const sparkX = x + Math.cos(angle) * radius * 1.47;
        const sparkY = y + Math.sin(angle) * radius * 1.47;
        const flare = 5 + index % 3 * 2;
        ctx.beginPath();
        ctx.moveTo(sparkX - flare, sparkY);
        ctx.lineTo(sparkX + flare, sparkY);
        ctx.moveTo(sparkX, sparkY - flare);
        ctx.lineTo(sparkX, sparkY + flare);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}
