import { drawBall } from './engineRenderer';
import { Rarity } from './types';

const IMPACT = {
  R: { color: '119, 202, 255', rings: 1, rays: 8 },
  SR: { color: '194, 153, 255', rings: 2, rays: 12 },
  SSR: { color: '255, 220, 150', rings: 3, rays: 18 }
};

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
  const color = impact === null ? (eventPool ? '173, 164, 255' : '115, 207, 255') : IMPACT[rarity].color;
  const beam = ctx.createLinearGradient(0, 0, width, 0);
  beam.addColorStop(0, `rgba(${color}, 0)`);
  beam.addColorStop(0.18, `rgba(${color}, .45)`);
  beam.addColorStop(0.5, `rgba(${color}, .97)`);
  beam.addColorStop(0.82, `rgba(${color}, .45)`);
  beam.addColorStop(1, `rgba(${color}, 0)`);

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.strokeStyle = beam;
  ctx.shadowColor = `rgb(${color})`;
  ctx.shadowBlur = reduced ? 0 : 10;
  for (let layer = -1; layer <= 1; layer++) {
    ctx.lineWidth = layer === 0 ? 1.5 : 1;
    ctx.globalAlpha = layer === 0 ? 0.96 : 0.38;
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
  }

  if (flight === null) {
    ctx.save();
    ctx.strokeStyle = `rgba(${color}, ${0.35 + charge * 0.45})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, launchY + 16, 28 + charge * 10, 6 + charge * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (charge > 0) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = `rgb(${color})`;
      ctx.beginPath();
      ctx.arc(x, launchY, 19, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBall(ctx, { pos: { x, y }, vel: { x: 0, y: 0 }, radius: 11 + charge * 2 }, time, reduced);
}

function drawImpact(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, progress: number, rarity: Rarity, reduced: boolean) {
  const { color, rings, rays } = IMPACT[rarity];
  const extent = Math.min(width, height);
  const radius = reduced ? 20 : 10 + extent * (0.16 + rings * 0.04) * Math.sqrt(progress);
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
  halo.addColorStop(0, `rgba(${color}, ${reduced ? 0.52 : 0.8 * (1 - progress)})`);
  halo.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);

  ctx.save();
  ctx.strokeStyle = `rgb(${color})`;
  for (let index = 0; index < (reduced ? 1 : rings); index++) {
    ctx.globalAlpha = reduced ? 0.72 : (1 - progress) * (0.78 - index * 0.13);
    ctx.lineWidth = index === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.arc(x, y, radius * (0.72 + index * 0.25), 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!reduced) {
    ctx.globalAlpha = 0.8 * (1 - progress);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let index = 0; index < rays; index++) {
      const angle = index * Math.PI * 2 / rays + Math.PI / 12;
      const reach = radius * (0.45 + (index % 3) * 0.24);
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      ctx.moveTo(x + dx * reach, y + dy * reach);
      ctx.lineTo(x + dx * (reach + 8), y + dy * (reach + 8));
    }
    ctx.stroke();
  }
  ctx.restore();
}
