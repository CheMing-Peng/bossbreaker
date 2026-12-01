import { Boss, BossShape, Entity, Vector2D } from './types';
import { getBossShellBounds, getBossShellVertices } from './battleBossShell';

const square = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];
// Normalized to the painted edges of the minion PNG, excluding its transparent margin.
const triangle = [{ x: -0.01, y: -0.94 }, { x: 0.94, y: 0.95 }, { x: -0.95, y: 0.95 }];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function getMinionOutline(minion: Entity) {
  if (minion.monsterType === 'SQUARE') return square;
  if (minion.monsterType === 'TRIANGLE') return triangle;
  return null;
}

export function getMinionRotation(minion: Entity, time: number) {
  if (reducedMotion.matches) return 0;
  return time * (minion.monsterType === 'SQUARE' ? 0.001 : 0.005);
}

type Contact = { normal: Vector2D; depth: number };

export function circleContact(point: Vector2D, radius: number, center: Vector2D, targetRadius: number): Contact | undefined {
  const x = point.x - center.x;
  const y = point.y - center.y;
  const distance = Math.hypot(x, y);
  const depth = radius + targetRadius - distance;
  if (depth <= 0) return;
  return { normal: distance ? { x: x / distance, y: y / distance } : { x: 0, y: -1 }, depth };
}

function polygonContact(x: number, y: number, radius: number, vertices: Vector2D[]): Contact | undefined {
  let inside = true;
  let closestSquared = Infinity;
  let closestX = 0;
  let closestY = 0;
  let edgeNormal = { x: 0, y: -1 };

  // The outline vertices run clockwise in canvas coordinates.
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy;
    if (lengthSquared === 0) continue;
    const px = x - a.x;
    const py = y - a.y;
    if (dx * py - dy * px < 0) inside = false;
    const along = Math.max(0, Math.min(1, (px * dx + py * dy) / lengthSquared));
    const toX = px - dx * along;
    const toY = py - dy * along;
    const distanceSquared = toX * toX + toY * toY;
    if (distanceSquared < closestSquared) {
      closestSquared = distanceSquared;
      closestX = toX;
      closestY = toY;
      const length = Math.sqrt(lengthSquared);
      edgeNormal = { x: dy / length, y: -dx / length };
    }
  }

  const distance = Math.sqrt(closestSquared);
  if (!inside && distance >= radius) return;
  const direction = inside ? -1 : 1;
  return {
    normal: distance > 1e-8
      ? { x: direction * closestX / distance, y: direction * closestY / distance }
      : edgeNormal,
    depth: radius - direction * distance,
  };
}

export function bossShellContact(point: Vector2D, radius: number, boss: Boss): Contact | undefined {
  const bounds = getBossShellBounds(boss);
  if (boss.shape === BossShape.CIRCLE) return circleContact(point, radius, boss.pos, bounds.width / 2);

  const x = point.x - boss.pos.x;
  const y = point.y - boss.pos.y;
  if (x < bounds.left - radius || x > bounds.left + bounds.width + radius ||
      y < bounds.top - radius || y > bounds.top + bounds.height + radius) return;
  return polygonContact(x, y, radius, getBossShellVertices(boss));
}

export function bossWeakPointContact(point: Vector2D, radius: number, boss: Boss) {
  const { relPos, radius: weakRadius } = boss.weakPoint;
  return circleContact(point, radius, { x: boss.pos.x + relPos.x, y: boss.pos.y + relPos.y }, weakRadius);
}

export function minionContact(point: Vector2D, radius: number, minion: Entity, time: number): Contact | undefined {
  const size = minion.radius || 15;
  const vertices = getMinionOutline(minion);
  if (!vertices) return circleContact(point, radius, minion.pos, size);
  const dx = point.x - minion.pos.x;
  const dy = point.y - minion.pos.y;
  if (Math.hypot(dx, dy) >= size * Math.SQRT2 + radius) return;

  const rotation = getMinionRotation(minion, time);
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const contact = polygonContact((dx * cos + dy * sin) / size, (-dx * sin + dy * cos) / size, radius / size, vertices);
  if (!contact) return;
  const { x, y } = contact.normal;
  return { normal: { x: x * cos - y * sin, y: x * sin + y * cos }, depth: contact.depth * size };
}

export function bounceOffEnemy(ball: Entity, { normal, depth }: Contact) {
  const separation = depth + 0.1;
  ball.pos.x += normal.x * separation;
  ball.pos.y += normal.y * separation;
  const approach = ball.vel.x * normal.x + ball.vel.y * normal.y;
  if (approach >= 0) return;
  ball.vel.x -= 2 * approach * normal.x;
  ball.vel.y -= 2 * approach * normal.y;
}
