import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';

const output = new URL('./dist/', import.meta.url);
mkdirSync(output, { recursive: true });

const files = [
  'index.html', 'app.js', 'styles.css', 'battle.js', 'battle.css',
  'summon.js', 'summon.css', 'roster.js', 'roster.css',
];
for (const file of files) {
  copyFileSync(new URL(file, import.meta.url), new URL(file, output));
}

const sourceAssets = new URL('./assets/', import.meta.url);
const outputAssets = new URL('assets/', output);
mkdirSync(outputAssets, { recursive: true });
for (const file of readdirSync(sourceAssets)) {
  if (file.endsWith('.webp')) {
    copyFileSync(new URL(file, sourceAssets), new URL(file, outputAssets));
  }
}

const reviewFiles = [
  'art-plan/index.html',
  'art-plan/stage4-production.md',
  'art-plan/stage5-production.md',
  'concepts/observatory-roster-text-only/archive-background-master.png',
  'concepts/observatory-summon-text-only/summon-background-master.png',
  'DESIGN-SYSTEM.md',
  'assets/battle/paddle-rail-master.png',
  'assets/battle/paddle-core-master.png',
  'assets/battle/health-frame-master.png',
  'assets/battle/imagegen-prompts.md',
  'assets/battle/long-paddle-comparison.webp',
  'assets/battle/paddle-style-comparison.webp',
  'assets/battle/paddle-style-concept.webp',
  'assets/battle/observatory-background-master.png',
  'assets/battle/observatory-background-prompt.md',
  'assets/battle/battle-projection-comparison.webp',
  'assets/battle/battle-projection-concept.webp',
  'assets/battle/space-combat-comparison.webp',
  'concepts/observatory-battle-revised/paddle-and-walls.png',
  'concepts/observatory-battle-revised/ball-slot-recharge.png',
  'concepts/observatory-battle-revised/center-respawn.png',
  'concepts/observatory-battle-revised/boss-and-burst.png',
  'concepts/observatory-battle-text-only/battle-charging.png',
  'concepts/observatory-battle-v2/battle-charging.png',
  'concepts/observatory-battle-v2/battle-burst-ready.png',
  'concepts/observatory-v1/menu-observatory-hall.png',
  'concepts/observatory-v1/menu-joule-console.png',
  'concepts/observatory-v1/battle-charging.png',
  'concepts/observatory-v1/battle-burst-ready.png',
  'concepts/observatory-battle-revised/index.html',
  'concepts/observatory-quantum-upgrade/art-production-v3.md',
  'concepts/observatory-quantum-upgrade/quantum-upgrade-art-concept-v3.png',
  'concepts/observatory-quantum-upgrade/quantum-upgrade-ux.txt',
  'concepts/observatory-quantum-upgrade/upgrade-effect-masters.png',
  'concepts/observatory-quantum-upgrade/upgrade-effect-masters-a.png',
  'concepts/observatory-quantum-upgrade/upgrade-effect-masters-b.png',
  'concepts/observatory-quantum-upgrade/upgrade-attack-impact-master.png',
  'concepts/observatory-quantum-upgrade/upgrade-effects-prompts.txt',
  'concepts/observatory-quantum-upgrade/upgrade-frame-masters.png',
  'concepts/observatory-quantum-upgrade/terminal-background-prompt.txt',
];
for (const file of reviewFiles) {
  const destination = new URL(file, output);
  mkdirSync(new URL('.', destination), { recursive: true });
  copyFileSync(new URL(file, import.meta.url), destination);
}
