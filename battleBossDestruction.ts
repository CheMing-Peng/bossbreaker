import { getBossShellArt, getBossShellBounds, getBossShellVertices } from './battleBossShell';
import { Boss, BossDestruction, BossShape, Effect } from './types';

const phase = (progress: number, start: number, end: number) =>
  Math.max(0, Math.min(1, (progress - start) / (end - start)));

export function captureBossDestruction(boss: Boss): BossDestruction {
  const shell = { shape: boss.shape, width: boss.width, height: boss.height, radius: boss.radius };
  const bounds = getBossShellBounds(shell);
  const core = {
    x: Math.max(-bounds.width * 0.23, Math.min(bounds.width * 0.23, boss.weakPoint.relPos.x * 0.42)),
    y: Math.max(-bounds.height * 0.20, Math.min(bounds.height * 0.20, boss.weakPoint.relPos.y * 0.42)),
  };
  const vertices = getBossShellVertices(shell);
  const rim = boss.shape === BossShape.CIRCLE ? vertices : vertices.flatMap((point, index) => {
    const next = vertices[(index + 1) % vertices.length];
    const split = index % 2 === 0 ? 0.44 : 0.62;
    return [point, { x: point.x + (next.x - point.x) * split, y: point.y + (next.y - point.y) * split }];
  });
  const facets = rim.map((start, index) => {
    const end = rim[(index + 1) % rim.length];
    return {
      start, end,
      x: (core.x + start.x + end.x) / 3,
      y: (core.y + start.y + end.y) / 3,
    };
  });
  return { shell, core, facets };
}

export function drawBossDestruction(
  ctx: CanvasRenderingContext2D, effect: Effect, destruction: BossDestruction, remaining: number,
  reduced: boolean, crowded: boolean,
) {
  const { shell, core, facets } = destruction;
  const bounds = getBossShellBounds(shell);
  const art = getBossShellArt(shell.shape);
  const progress = 1 - remaining;
  const size = effect.size;
  const bloom = phase(progress, 0.08, 0.27);
  const exposure = reduced ? remaining * 0.82 : bloom * (1 - phase(progress, 0.27, 0.73)) ** 2;
  const radius = size * (reduced ? 0.9 : 0.42 + bloom * 0.86);
  const halo = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, radius);
  halo.addColorStop(0, '#ffffff');
  halo.addColorStop(0.16, '#fff4d8');
  halo.addColorStop(0.32, '#50eeff');
  halo.addColorStop(0.56, '#e02bff');
  halo.addColorStop(1, '#822bff00');
  ctx.save();
  ctx.translate(effect.pos.x, effect.pos.y);
  ctx.globalAlpha = exposure;
  ctx.fillStyle = halo;
  ctx.fillRect(core.x - radius, core.y - radius, radius * 2, radius * 2);

  // The two wavefronts cross the opening facets at different times.
  const perimeter = getBossShellVertices(shell);
  for (let layer = 0; layer < 2; layer++) {
    const wave = phase(progress, 0.20 + layer * 0.12, 0.85 + layer * 0.12);
    if (!reduced && (wave === 0 || wave === 1)) continue;
    const expansion = reduced ? 1.23 + layer * 0.24 : 1.05 + (1 - (1 - wave) ** 2) * (1.46 + layer * 0.2);
    ctx.globalAlpha = (reduced ? remaining : (1 - wave) ** 1.65) * (layer === 0 ? 0.88 : 0.65);
    ctx.strokeStyle = layer === 0 ? '#5beeff' : '#f178ff';
    ctx.lineWidth = layer === 0 ? 3.4 : 1.8;
    ctx.beginPath();
    for (const [index, point] of perimeter.entries()) {
      const x = core.x + (point.x - core.x) * expansion;
      const y = core.y + (point.y - core.y) * expansion;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  for (const [index, facet] of facets.entries()) {
    const release = phase(progress, 0.06 + (index % 5) * 0.026, 0.82);
    const travel = reduced ? 0.27 : 1 - (1 - release) ** 2;
    const angle = Math.atan2(facet.y - core.y, facet.x - core.x);
    const offset = size * travel * (0.35 + (index % 4) * 0.18);
    const facing = Math.cos(reduced ? 0.32 + index % 3 * 0.15 : (index % 2 ? -1 : 1) * release * (2.2 + index % 5 * 0.91));
    ctx.save();
    ctx.translate(facet.x + Math.cos(angle) * offset, facet.y + Math.sin(angle) * offset + size * travel * travel * 0.22);
    ctx.rotate((index % 2 ? 1 : -1) * travel * (0.18 + index % 4 * 0.28));
    ctx.scale(Math.sign(facing) * Math.max(0.12, Math.abs(facing)), 1 - travel * 0.24);
    ctx.translate(-facet.x, -facet.y);
    ctx.beginPath();
    ctx.moveTo(core.x, core.y);
    ctx.lineTo(facet.start.x, facet.start.y);
    ctx.lineTo(facet.end.x, facet.end.y);
    ctx.closePath();
    ctx.globalAlpha = remaining ** 1.12;
    ctx.save();
    ctx.clip();
    ctx.fillStyle = facing >= 0 ? '#341b64' : '#622cb6';
    ctx.fillRect(bounds.left, bounds.top, bounds.width, bounds.height);
    if (facing >= 0 && art.complete && art.naturalWidth > 0) {
      ctx.drawImage(art, bounds.left, bounds.top, bounds.width, bounds.height);
    }
    ctx.restore();
    ctx.strokeStyle = index % 2 ? '#dc6aff' : '#61eaff';
    ctx.lineWidth = 1.65;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(facet.start.x, facet.start.y);
    ctx.lineTo(core.x, core.y);
    ctx.strokeStyle = '#fff1fc';
    ctx.globalAlpha = remaining * (0.4 + (1 - release) * 0.56);
    ctx.lineWidth = 0.9 + (1 - release) * 1.1;
    ctx.stroke();
    ctx.restore();
  }

  const burst = reduced ? remaining * 0.75 : bloom * (1 - phase(progress, 0.23, 0.52)) ** 2;
  const beamSize = size * (0.9 + bloom * 1.22);
  const jets = reduced ? 3 : 4;
  for (let index = 0; index < jets; index++) {
    ctx.save();
    ctx.translate(core.x, core.y);
    ctx.rotate(index * Math.PI / jets + 0.18);
    const beam = ctx.createLinearGradient(-beamSize, 0, beamSize, 0);
    beam.addColorStop(0, '#d449ff00');
    beam.addColorStop(0.31, index % 2 ? '#e361ff' : '#6ef3ff');
    beam.addColorStop(0.50, '#ffffff');
    beam.addColorStop(0.69, index % 2 ? '#e361ff' : '#6ef3ff');
    beam.addColorStop(1, '#d449ff00');
    ctx.globalAlpha = burst * (index === 0 ? 0.93 : 0.72);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-beamSize, 0);
    ctx.lineTo(0, -size * 0.085);
    ctx.lineTo(beamSize, 0);
    ctx.lineTo(0, size * 0.085);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const coreSize = size * (reduced ? 0.19 : 0.14 + bloom * 0.20);
  const coreLight = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, coreSize);
  coreLight.addColorStop(0, '#ffffff');
  coreLight.addColorStop(0.32, '#fff8de');
  coreLight.addColorStop(0.62, '#6ef5ff');
  coreLight.addColorStop(1, '#58d7ff00');
  ctx.globalAlpha = burst;
  ctx.fillStyle = coreLight;
  ctx.fillRect(core.x - coreSize, core.y - coreSize, coreSize * 2, coreSize * 2);

  const sparkCount = reduced || crowded ? 17 : 32;
  for (let index = 0; index < sparkCount; index++) {
    const drift = reduced ? 0.43 : phase(progress, 0.13 + index % 5 * 0.026, 0.93);
    if (drift === 0) continue;
    const angle = index * 2.399963;
    const distance = size * (0.2 + (0.81 + (index % 7) * 0.24) * (1 - (1 - drift) ** 2));
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const tail = (index % 5 + 1) * (3.2 - drift * 1.7);
    ctx.globalAlpha = (reduced ? remaining : (1 - drift) ** 0.85) * (0.6 + (index % 3) * 0.14);
    ctx.strokeStyle = index % 3 === 0 ? '#fff1ee' : index % 3 === 1 ? '#4eefff' : '#ed62ff';
    ctx.lineWidth = 1.1 + (index % 4) * 0.45;
    ctx.beginPath();
    ctx.moveTo(core.x + dx * distance, core.y + dy * distance);
    ctx.lineTo(core.x + dx * (distance - tail), core.y + dy * (distance - tail));
    ctx.stroke();
  }
  ctx.restore();
}
