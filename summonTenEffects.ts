import type { Character } from './registryCharacters';
import type { Entity, Rarity } from './types';
import { drawObservationBall } from './summonEffects';
import skyUrl from './ui-proposal/concepts/observatory-summon-states/ten-wave-assets-v2/deep-starfield.png';
import deckUrl from './ui-proposal/concepts/observatory-summon-states/ten-wave-assets-v2/launch-platform.png';

export const TEN_FLIGHT_TIME = 1460;
export const SINGLE_FLIGHT_TIME = 540;
export const TEN_OVERVIEW_TIME = 1380;

const effects = {
  R: { color: '182 221 255', power: 0.9, ringSize: 0.12, ringTime: 210, rings: 1, sparks: 14 },
  SR: { color: '214 190 255', power: 1.25, ringSize: 0.21, ringTime: 320, rings: 2, sparks: 27 },
  SSR: { color: '255 223 163', power: 1.9, ringSize: 0.37, ringTime: 490, rings: 3, sparks: 50 },
};
const smooth = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

function drawWaveBurst(
  ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number,
  effect: (typeof effects)[Rarity], elapsed: number, waveIndex: number,
) {
  const { color, power, ringTime, ringSize, rings, sparks } = effect;
  const progress = elapsed / ringTime;
  const size = Math.min(width * ringSize, height * 0.24);
  const flash = smooth(elapsed / 39) * Math.max(0, 1 - elapsed / 158);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (flash > 0) {
    const radius = 18 + size * (0.2 + progress * 0.65);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, `rgb(255 250 234 / ${flash * 0.92})`);
    glow.addColorStop(0.28, `rgb(${color} / ${flash * 0.68})`);
    glow.addColorStop(1, `rgb(${color} / 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  ctx.shadowColor = `rgb(${color})`;
  ctx.shadowBlur = 6 + power * 5;
  for (let ring = 0; ring < rings; ring++) {
    const age = (elapsed - ring * 52) / (ringTime - ring * 30);
    if (age < 0 || age >= 1) continue;
    const radius = 7 + size * (1 - ring * 0.14) * (1 - (1 - age) ** 2.2);
    const attack = smooth((elapsed - ring * 52) / 32);
    ctx.strokeStyle = `rgb(${color} / ${attack * (1 - age) ** 1.15 * (1 - ring * 0.19)})`;
    ctx.lineWidth = (1.1 + power * 1.9) * (1 - age * 0.62);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.shadowBlur = 0;
  for (let spark = 0; spark < sparks; spark++) {
    const seed = spark + waveIndex * 17;
    const delay = (seed % 5) * 12;
    const age = (elapsed - delay) / (ringTime - delay);
    if (age < 0 || age >= 1) continue;
    const angle = seed * 2.39996;
    const directionX = Math.cos(angle);
    const directionY = Math.sin(angle);
    const speed = 0.5 + ((seed * 13) % 17) / 17;
    const distance = 5 + size * speed * (1 - (1 - age) ** 1.55);
    const streak = (3 + power * 6 + (seed % 4) * 2) * (1 - age * 0.8);
    const alpha = smooth((elapsed - delay) / 26) * (1 - age) ** 1.45;
    const verticalSpread = directionY > 0 ? 0.92 : 0.62;
    ctx.strokeStyle = `rgb(${seed % 4 === 0 ? '255 250 234' : color} / ${alpha})`;
    ctx.lineWidth = seed % 7 === 0 ? 1.9 : 0.9;
    ctx.beginPath();
    ctx.moveTo(x + directionX * (distance - streak), y + directionY * (distance - streak) * verticalSpread);
    ctx.lineTo(x + directionX * distance, y + directionY * distance * verticalSpread);
    ctx.stroke();
  }
  ctx.restore();
}

function drawChargedWave(
  ctx: CanvasRenderingContext2D, width: number, y: number, gap: number,
  rarity: 'SR' | 'SSR', phase: number, hitTime: number, reduced: boolean,
) {
  const gold = rarity === 'SSR';
  const { color } = effects[rarity];
  const amplitude = Math.min(gap * (gold ? 0.25 : 0.16), gold ? 14 : 8);
  const strength = reduced ? 1 : smooth(hitTime / 180);
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.shadowBlur = 0;
  const aura = ctx.createLinearGradient(0, y - amplitude * 1.5, 0, y + amplitude * 1.5);
  aura.addColorStop(0, `rgb(${color} / 0)`);
  aura.addColorStop(0.5, `rgb(${color} / ${gold ? 0.28 : 0.11})`);
  aura.addColorStop(1, `rgb(${color} / 0)`);
  ctx.fillStyle = aura;
  ctx.fillRect(0, y - amplitude * 1.5, width, amplitude * 3);

  for (const side of [-1, 1]) {
    ctx.strokeStyle = `rgb(${color} / ${gold ? 0.82 : 0.63})`;
    ctx.lineWidth = gold ? 1.25 : 1;
    ctx.beginPath();
    for (let step = 0; step <= 40; step++) {
      const position = step / 40;
      const ripple = gold
        ? 0.7 + 0.3 * Math.sin(position * 22 + phase)
        : Math.sin(position * 11 + phase);
      const waveY = y + 5 + side * amplitude * Math.sin(Math.PI * position) * ripple;
      if (step === 0) ctx.moveTo(0, waveY);
      else ctx.lineTo(position * width, waveY);
    }
    ctx.stroke();
  }

  if (gold) {
    ctx.fillStyle = '#fff0bf';
    if (!reduced) {
      ctx.shadowColor = '#ffbd55';
      ctx.shadowBlur = 9;
    }
    for (let index = 1; index <= 5; index++) {
      const sparkX = width * (index / 6 + Math.sin(phase + index) * 0.019);
      const sparkY = y + Math.sin(phase * 0.6 + index * 2) * amplitude * 0.56;
      const reach = index === 3 ? 5 : 3.5;
      ctx.beginPath();
      ctx.moveTo(sparkX, sparkY - reach);
      ctx.lineTo(sparkX + reach * 0.75, sparkY);
      ctx.lineTo(sparkX, sparkY + reach);
      ctx.lineTo(sparkX - reach * 0.75, sparkY);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export function loadObservationArt() {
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

export function drawWaveObservation(
  ctx: CanvasRenderingContext2D, width: number, height: number,
  art: HTMLImageElement[], results: Character[],
  time: number, charge: number, flight: number | null, impact: number | null, reduced: boolean,
  rarity: Rarity, orb: Entity,
) {
  if (width <= 0 || height <= 0) return;
  const [sky, deck] = art;
  const x = width / 2;
  const followsBall = results.length > 1;
  const first = height * 0.075;
  const gap = height * 0.09;
  const launch = height * 0.71;
  const progress = flight ?? 0;
  const last = first - gap * (results.length - 1);
  const ball = launch + (last - launch) * progress;
  const passed = (first - ball) / gap;
  const cameraAnchor = height * 0.105;
  const track = smooth((height * 0.19 - ball) / (height * 0.1));
  const cameraY = followsBall ? Math.min(0, ball - cameraAnchor) * track : 0;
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
    const effect = effects[rarity];
    const color = hit ? effect.color : '205 218 239';
    const flightTime = followsBall ? TEN_FLIGHT_TIME : SINGLE_FLIGHT_TIME;
    const hitTime = Math.max(0, age * gap / (launch - last) * flightTime + (impact ?? 0));
    const flare = hit && !reduced
      ? smooth(hitTime / 36) * Math.max(0, 1 - hitTime / (effect.ringTime * 0.65))
      : 0;
    const phase = index * 1.91 + animationTime * (0.0023 + (index % 4) * 0.00058);
    const drift = reduced ? 1 : 0.82 + 0.2 * Math.sin(phase * 0.61 + index * 0.7);
    if (hit && rarity !== 'R') {
      drawChargedWave(ctx, width, y, gap, rarity, phase, hitTime, reduced);
    }
    ctx.save();
    if (hit) {
      ctx.shadowColor = `rgb(${color} / ${0.53 + flare * 0.45})`;
      ctx.shadowBlur = reduced ? 0 : 5 + flare * 14 * effect.power + (rarity === 'SSR' ? 3 : 0);
    }
    for (let thread = 0; thread < 7; thread++) {
      const core = thread === 3 || (rarity === 'SSR' && hit && thread === 5);
      ctx.strokeStyle = `rgb(${color} / ${hit ? (core ? 0.95 : 0.41 + flare * 0.26) : (core ? 0.4 : 0.14)})`;
      ctx.lineWidth = core ? (hit ? 1.65 + flare * 1.25 * effect.power : 1.1) : 0.65;
      ctx.beginPath();
      for (let step = 0; step <= 56; step++) {
        const t = step / 56;
        const envelope = Math.sin(Math.PI * t);
        const k = Math.abs(t - 0.5);
        const pulse = Math.exp(-((k - hitTime / 180) ** 2) * 80) * flare;
        const wave = Math.sin(t * (16 + (index % 3) * 2) + thread * 0.64 + phase)
          * (3.2 * drift + pulse * 13 * effect.power);
        const spread = (thread - 3) * (0.4 + (rarity === 'SSR' && hit ? 0.48 : 0));
        const py = y + 5 * (1 - envelope) + envelope * (wave + spread);
        const px = t * width;
        if (step === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    if (flare > 0) {
      const reach = Math.max(2, Math.min(x, hitTime / 165 * width + 18));
      const light = ctx.createLinearGradient(x - reach, y, x + reach, y);
      light.addColorStop(0, `rgb(${color} / 0)`);
      light.addColorStop(0.5, `rgb(${color} / ${flare})`);
      light.addColorStop(1, `rgb(${color} / 0)`);
      ctx.shadowColor = `rgb(${color})`;
      ctx.shadowBlur = 16;
      ctx.strokeStyle = light;
      ctx.lineWidth = 2.6 * effect.power;
      ctx.beginPath();
      ctx.moveTo(x - reach, y);
      ctx.lineTo(x + reach, y);
      ctx.stroke();
    }
    if (hit && !reduced && hitTime < effect.ringTime) {
      drawWaveBurst(ctx, x, y, width, height, effect, hitTime, index);
    }
    ctx.restore();
  }

  if (impact === null) {
    drawObservationBall(ctx, x, screenBall, launch, height, time, charge, flight, rarity, reduced, orb);
  }
}
