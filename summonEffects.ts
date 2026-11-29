import { Entity, Rarity } from './types';
import { ballComboColors, drawBall } from './engineRenderer';

const BLUE = ballComboColors.blue.split(' ').map(Number);
const PURPLE = ballComboColors.violet.split(' ').map(Number);
const ORANGE = ballComboColors.gold.split(' ').map(Number);

function chargeColor(rarity: Rarity, progress: number) {
  if (rarity === 'R') return BLUE.join(', ');
  const warm = rarity === 'SSR' && progress >= 0.52;
  const ratio = Math.min(1, warm ? (progress - 0.52) / 0.48 : progress / 0.52);
  const from = warm ? PURPLE : BLUE;
  const to = warm ? ORANGE : PURPLE;
  return from.map((channel, index) => Math.round(channel + (to[index] - channel) * ratio)).join(', ');
}

export function drawObservationBall(
  ctx: CanvasRenderingContext2D, x: number, y: number, launchY: number, height: number,
  time: number, charge: number, flight: number | null, rarity: Rarity, reduced: boolean, orb: Entity,
) {
  const energy = flight === null ? charge : 1;
  const orbColor = chargeColor(rarity, energy);
  const color = orbColor;
  const radius = 11 + energy * 9;
  const orbitScale = radius / 10;
  const highestTier = rarity === 'SSR' ? 5 : rarity === 'SR' ? 4 : 2;
  if (flight !== null && !reduced) {
    const tail = Math.min(height * 0.34, 74 + 180 * flight);
    const trail = ctx.createLinearGradient(0, y, 0, y + tail);
    trail.addColorStop(0, '#ffffff');
    trail.addColorStop(0.19, `rgba(${color}, .95)`);
    trail.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(x - radius * 0.48, y);
    ctx.lineTo(x + radius * 0.48, y);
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
      ctx.beginPath();
      ctx.arc(x, launchY, radius + 12 * orbitScale + 3, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  orb.pos.x = x;
  orb.pos.y = y;
  orb.radius = radius;
  orb.bounceCount = Math.min(highestTier, Math.floor(energy * (highestTier + 0.55)));
  const warm = rarity === 'SSR' && energy > 0.73;
  const violet = rarity !== 'R' && energy >= 0.22 && !warm;
  drawBall(ctx, orb, time, reduced, false, {
    energy: orbColor.replace(/, /g, ' '),
    rim: warm ? '#fff0ae' : violet ? '#ead5ff' : '#c8f7ff',
    glassEdge: warm ? '#a34513' : violet ? '#6733bb' : '#124f9f',
    orbitScale,
  });
}
