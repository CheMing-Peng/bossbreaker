import { Boss, BossShape, Vector2D } from './types';

const assets = {
  [BossShape.RECTANGLE]: new URL('./img/battle-intrusions/boss-rectangle.png', import.meta.url).href,
  [BossShape.TRIANGLE]: new URL('./img/battle-intrusions/boss-triangle.png', import.meta.url).href,
  [BossShape.CIRCLE]: new URL('./img/battle-intrusions/boss-circle.png', import.meta.url).href,
  [BossShape.PENTAGON]: new URL('./img/battle-intrusions/boss-pentagon.png', import.meta.url).href,
};
const images = new Map<BossShape, HTMLImageElement>();
for (const shape of Object.values(BossShape)) {
  const art = new Image();
  art.src = assets[shape];
  images.set(shape, art);
}

export function getBossShellArt(shape: BossShape) {
  return images.get(shape)!;
}

export type BossShellSize = Pick<Boss, 'shape' | 'radius' | 'width' | 'height'>;

export function getBossShellBounds(boss: BossShellSize) {
  if (boss.shape === BossShape.RECTANGLE) {
    const width = boss.width ?? 140;
    const height = boss.height ?? 70;
    return { left: -width / 2, top: -height / 2, width, height };
  }
  if (boss.shape === BossShape.TRIANGLE) return { left: -70, top: -70, width: 140, height: 120 };
  if (boss.shape === BossShape.PENTAGON) {
    const extent = 75 * Math.sin(Math.PI * 2 / 5);
    return { left: -extent, top: -75, width: extent * 2, height: 75 * (1 + Math.cos(Math.PI / 5)) };
  }
  const radius = boss.radius ?? 70;
  return { left: -radius, top: -radius, width: radius * 2, height: radius * 2 };
}

export function getBossShellVertices(boss: BossShellSize): Vector2D[] {
  const { left, top, width, height } = getBossShellBounds(boss);
  if (boss.shape === BossShape.RECTANGLE) {
    return [{ x: left, y: top }, { x: -left, y: top }, { x: -left, y: -top }, { x: left, y: -top }];
  }
  if (boss.shape === BossShape.TRIANGLE) {
    // The painted shell is inset within the PNG's transparent margins.
    return [
      { x: left + width * 0.504, y: top + height * 0.037 },
      { x: left + width * 0.96, y: top + height * 0.93 },
      { x: left + width * 0.049, y: top + height * 0.938 },
    ];
  }
  const sides = boss.shape === BossShape.CIRCLE ? 16 : 5;
  const radius = boss.shape === BossShape.CIRCLE ? width / 2 : 75;
  return Array.from({ length: sides }, (_, index) => {
    const angle = index * Math.PI * 2 / sides - Math.PI / 2;
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
  });
}
