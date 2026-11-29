import type { Character } from './registryCharacters';
import { drawElectronOrbit } from './engineRenderer';
import skyUrl from './ui-proposal/concepts/observatory-summon-states/ten-wave-assets-v2/deep-starfield.png';
import deckUrl from './ui-proposal/concepts/observatory-summon-states/ten-wave-assets-v2/launch-platform.png';
import orbUrl from './ui-proposal/concepts/observatory-summon-states/ten-wave-assets-v1/observation-orb.png';

export const TEN_FLIGHT_TIME = 2060;
export const TEN_OVERVIEW_TIME = 1380;

const colors = { R: '182 221 255', SR: '214 190 255', SSR: '255 223 163' };
const smooth = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

export function loadTenObservationArt() {
  return [skyUrl, deckUrl, orbUrl].map(url => {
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
) {
  if (width <= 0 || height <= 0) return;
  const [sky, deck, orb] = art;
  const x = width / 2;
  const first = height * 0.24;
  const gap = height * 0.26;
  const launch = height * 0.71;
  const last = first - gap * (results.length - 1);
  const approach = 0.23;
  const progress = flight ?? 0;
  const passed = (progress - approach) / (1 - approach) * (results.length - 1);
  const ball = progress < approach
    ? launch + (first - launch) * progress / approach
    : first - gap * passed;
  const track = smooth((progress - 0.14) / 0.13);
  const cameraY = (ball - height * 0.55) * track;
  const overview = reduced && impact !== null ? 1 : smooth(((impact ?? 0) - 0.1) / 0.34);
  const overviewStep = Math.min(height * 0.075, 64);
  const overviewTop = (height - overviewStep * (results.length - 1)) / 2;
  const lift = Math.max(0, -cameraY / height);
  const screenBall = ball - cameraY;
  const animationTime = reduced ? 0 : time;

  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, width, height);
  if (sky.naturalWidth) {
    const scale = Math.max(width / sky.naturalWidth, height * 1.52 / sky.naturalHeight);
    const skyHeight = sky.naturalHeight * scale;
    const offset = (skyHeight - height) * Math.min(0.93, 0.65 * lift) * (1 - overview * 0.55);
    ctx.drawImage(sky, (width - sky.naturalWidth * scale) / 2, height - skyHeight + offset,
      sky.naturalWidth * scale, skyHeight);
  }
  for (const star of stars) {
    const speed = (star.depth + 1) * 0.21;
    const y = ((star.y + speed * lift * (1 - overview * 0.65) + animationTime * speed / 60000) % 1) * height;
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
    const y = (first - gap * index - cameraY) * (1 - overview)
      + (overviewTop + overviewStep * (results.length - 1 - index)) * overview;
    if (y < -18 || y > height + 18) continue;
    const age = passed - index;
    const hit = flight !== null && (impact !== null || age >= -0.00001);
    const rarity = results[index].rarity;
    const color = hit ? colors[rarity] : '205 218 239';
    const impactAge = impact === null ? age : age + impact * 7;
    const flare = hit && !reduced ? Math.max(0, 1 - impactAge / 1.15) * (1 - overview) : 0;
    const left = width * (0.075 + overview * 0.045);
    const span = width - left * 2;
    ctx.save();
    if (hit && rarity === 'SSR') {
      ctx.shadowColor = `rgb(${color} / 0.7)`;
      ctx.shadowBlur = 6;
    }
    for (let thread = 0; thread < 7; thread++) {
      const core = thread === 3 || (rarity === 'SSR' && hit && thread === 5);
      ctx.strokeStyle = `rgb(${color} / ${(core ? 0.64 : 0.23) * (hit ? 1 : 0.62)})`;
      ctx.lineWidth = core ? 1.1 : 0.65;
      ctx.beginPath();
      for (let step = 0; step <= 56; step++) {
        const t = step / 56;
        const envelope = Math.sin(Math.PI * t);
        const k = Math.abs(t - 0.5);
        const pulse = Math.exp(-((k - Math.max(0, impactAge) * 0.62) ** 2) * 80) * flare;
        const wave = Math.sin(t * 18 + thread * 0.64 + animationTime * 0.003 * (1 - overview))
          * envelope * (3.7 - overview + pulse * 7);
        const py = y + wave + (thread - 3) * (0.4 + (rarity === 'SSR' && hit ? 0.48 : 0));
        const px = left + t * span;
        if (step === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    if (flare > 0) {
      const reach = Math.max(2, Math.min(span / 2, impactAge * span * 0.9 + 8));
      const light = ctx.createLinearGradient(x - reach, y, x + reach, y);
      light.addColorStop(0, `rgb(${color} / 0)`);
      light.addColorStop(0.5, `rgb(${color} / ${flare})`);
      light.addColorStop(1, `rgb(${color} / 0)`);
      ctx.shadowColor = `rgb(${color})`;
      ctx.shadowBlur = 11;
      ctx.strokeStyle = light;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - reach, y);
      ctx.lineTo(x + reach, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (overview >= 1) return;
  ctx.save();
  ctx.globalAlpha = 1 - overview;
  const energy = flight === null ? charge : 1;
  const radius = 11 + energy * 9;
  if (flight !== null && !reduced) {
    const tail = height * 0.17 * (1 - overview);
    const gradient = ctx.createLinearGradient(x, screenBall, x, screenBall + tail);
    gradient.addColorStop(0, '#f1f9ff');
    gradient.addColorStop(1, 'rgb(185 218 255 / 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(x - radius * 0.22, screenBall);
    ctx.lineTo(x + radius * 0.22, screenBall);
    ctx.lineTo(x, screenBall + tail);
    ctx.fill();
  }
  const orbitCount = 1 + Math.floor(energy * 2);
  const renderOrbits = (half: 'back' | 'front') => {
    for (let index = 0; index < orbitCount; index++) {
      drawElectronOrbit(ctx, x, screenBall, radius * (1.38 + index * 0.2), (index - 1) * Math.PI / 3,
        index === 0 ? 2 : 1, animationTime, index * 2, 0.007 + index * 0.001,
        '197 225 250', '#f0f8ff', false, true, half);
    }
  };
  renderOrbits('back');
  if (orb.naturalWidth) {
    const size = radius * 2 / 0.68;
    ctx.drawImage(orb, x - size / 2, screenBall - size / 2, size, size);
  } else {
    ctx.fillStyle = '#d7ebfa';
    ctx.beginPath();
    ctx.arc(x, screenBall, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  renderOrbits('front');
  ctx.restore();
}
