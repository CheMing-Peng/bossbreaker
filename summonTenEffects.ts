import type { Character } from './registryCharacters';
import type { Entity, Rarity } from './types';
import { drawObservationBall } from './summonEffects';
import skyUrl from './ui-proposal/concepts/observatory-summon-states/ten-wave-assets-v2/deep-starfield.png';
import deckUrl from './ui-proposal/concepts/observatory-summon-states/ten-wave-assets-v2/launch-platform.png';

export const TEN_FLIGHT_TIME = 1460;
export const TEN_OVERVIEW_TIME = 1380;

const colors = { R: '182 221 255', SR: '214 190 255', SSR: '255 223 163' };
const smooth = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

export function loadTenObservationArt() {
  return [skyUrl, deckUrl].map(url => {
    const image = new Image();
    image.src = url;
    return image;
  });
}

const stars = Array.from({ length: 84 }, (_, index) => ({
  x: ((index * 547) % 997) / 997,
  y: ((index * 239) % 991) / 991,
  depth: index % 3,
}));

export function drawTenObservation(
  ctx: CanvasRenderingContext2D, width: number, height: number,
  art: HTMLImageElement[], results: Character[],
  time: number, charge: number, flight: number | null, impact: number | null, reduced: boolean,
  rarity: Rarity, orb: Entity,
) {
  if (width <= 0 || height <= 0) return;
  const [sky, deck] = art;
  const x = width / 2;
  const first = height * 0.075;
  const gap = height * 0.09;
  const launch = height * 0.71;
  const progress = flight ?? 0;
  const last = first - gap * (results.length - 1);
  const ball = launch + (last - launch) * progress;
  const passed = (first - ball) / gap;
  const cameraAnchor = height * 0.105;
  const track = smooth((height * 0.19 - ball) / (height * 0.1));
  const cameraY = Math.min(0, ball - cameraAnchor) * track;
  const lift = -cameraY / height;
  const screenBall = ball - cameraY;
  const animationTime = reduced ? 0 : time;

  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, width, height);
  if (sky.naturalWidth) {
    const scale = Math.max(width / sky.naturalWidth, height * 1.52 / sky.naturalHeight);
    const skyHeight = sky.naturalHeight * scale;
    const offset = (skyHeight - height) * Math.min(0.93, 0.65 * lift);
    ctx.drawImage(sky, (width - sky.naturalWidth * scale) / 2, height - skyHeight + offset,
      sky.naturalWidth * scale, skyHeight);
  }
  for (const star of stars) {
    const speed = (star.depth + 1) * 0.21;
    const y = ((star.y + speed * lift + animationTime * speed / 60000) % 1) * height;
    ctx.fillStyle = `rgb(182 221 255 / ${0.21 + star.depth * 0.13})`;
    ctx.beginPath();
    ctx.arc(star.x * width, y, 0.42 + star.depth * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  if (deck.naturalWidth && lift < 0.4) {
    ctx.drawImage(deck, 0, lift * height * 1.45, width, height);
  }

  const waveCount = flight === null ? 1 : results.length;
  for (let index = 0; index < waveCount; index++) {
    const y = first - gap * index - cameraY;
    if (y < -18 || y > height + 18) continue;
    const age = passed - index;
    const hit = flight !== null && (impact !== null || age >= -0.00001);
    const rarity = results[index].rarity;
    const color = hit ? colors[rarity] : '205 218 239';
    const impactAge = impact === null ? age : age + impact * 7.8;
    const flare = hit && !reduced ? Math.max(0, 1 - impactAge / 1.45) : 0;
    const phase = index * 1.91 + animationTime * (0.0023 + (index % 4) * 0.00058);
    const drift = reduced ? 1 : 0.82 + 0.2 * Math.sin(phase * 0.61 + index * 0.7);
    const left = width * 0.075;
    const span = width - left * 2;
    ctx.save();
    if (hit) {
      ctx.shadowColor = `rgb(${color} / ${0.53 + flare * 0.45})`;
      ctx.shadowBlur = reduced ? 0 : 5 + flare * 10 + (rarity === 'SSR' ? 3 : 0);
    }
    for (let thread = 0; thread < 7; thread++) {
      const core = thread === 3 || (rarity === 'SSR' && hit && thread === 5);
      ctx.strokeStyle = `rgb(${color} / ${hit ? (core ? 0.95 : 0.41 + flare * 0.26) : (core ? 0.4 : 0.14)})`;
      ctx.lineWidth = core ? (hit ? 1.55 + flare * 0.9 : 1.1) : 0.65;
      ctx.beginPath();
      for (let step = 0; step <= 56; step++) {
        const t = step / 56;
        const envelope = Math.sin(Math.PI * t);
        const k = Math.abs(t - 0.5);
        const pulse = Math.exp(-((k - Math.max(0, impactAge) * 0.62) ** 2) * 80) * flare;
        const wave = Math.sin(t * (16 + (index % 3) * 2) + thread * 0.64 + phase)
          * envelope * (3.2 * drift + pulse * 10);
        const py = y + wave + (thread - 3) * (0.4 + (rarity === 'SSR' && hit ? 0.48 : 0));
        const px = left + t * span;
        if (step === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    if (flare > 0) {
      const reach = Math.max(2, Math.min(span / 2, impactAge * span * 0.83 + 18));
      const light = ctx.createLinearGradient(x - reach, y, x + reach, y);
      light.addColorStop(0, `rgb(${color} / 0)`);
      light.addColorStop(0.5, `rgb(${color} / ${flare})`);
      light.addColorStop(1, `rgb(${color} / 0)`);
      ctx.shadowColor = `rgb(${color})`;
      ctx.shadowBlur = 16;
      ctx.strokeStyle = light;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x - reach, y);
      ctx.lineTo(x + reach, y);
      ctx.stroke();
      const ringProgress = Math.min(1, Math.max(0, impactAge) / 1.02);
      const ringLimit = Math.min(width * 0.09, gap * 0.64);
      const ringRadius = 5 + ringLimit * (1 - (1 - ringProgress) ** 2);
      ctx.strokeStyle = `rgb(${color} / ${0.94 * (1 - ringProgress)})`;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (impact === null) {
    drawObservationBall(ctx, x, screenBall, launch, height, time, charge, flight, rarity, reduced, orb);
  }
}
