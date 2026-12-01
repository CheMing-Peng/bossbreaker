
export enum GameStatus {
  MENU = 'MENU',
  TUTORIAL = 'TUTORIAL',
  PLAYING = 'PLAYING',
  SELECTING_POWERUP = 'SELECTING_POWERUP',
  GAMEOVER = 'GAMEOVER',
  WIN = 'WIN'
}

export enum BackgroundMode {
  NONE = 'NONE',
  IDLE = 'IDLE',
  WARP = 'WARP',
  BATTLE = 'BATTLE'
}

export enum LevelPhase {
  MINIONS = 'MINIONS',
  BOSS_INCOMING = 'BOSS_INCOMING',
  BOSS = 'BOSS'
}

export enum BossShape {
  RECTANGLE = 'RECTANGLE',
  CIRCLE = 'CIRCLE',
  TRIANGLE = 'TRIANGLE',
  PENTAGON = 'PENTAGON'
}

export enum PoolType {
  STANDARD = 'STANDARD',
  EVENT = 'EVENT'
}

export interface Vector2D {
  x: number;
  y: number;
}

export type AbilityPulseKind = 'warp-out' | 'warp-in' | 'reflection';

export interface Effect {
  isContactSpark?: boolean;
  pos: Vector2D;
  vel: Vector2D;
  life: number;
  initialLife?: number;
  color: string;
  size: number;
  text?: string;
  isRing?: boolean;
  abilityPulse?: { kind: AbilityPulseKind; heading: number };
  crystal?: { kind: 'hit' | 'weak' | 'break' | 'player-break'; heading: number; boss: boolean };
  bossDestruction?: BossDestruction;
  energyShard?: boolean;
}

export interface WeakPoint {
  relPos: Vector2D;
  radius: number;
}

export interface BossDestruction {
  shell: Pick<Boss, 'shape' | 'width' | 'height' | 'radius'>;
  core: Vector2D;
  facets: Array<{ start: Vector2D; end: Vector2D; x: number; y: number }>;
}

export interface Entity {
  pos: Vector2D;
  vel: Vector2D;
  hp?: number;
  maxHp?: number;
  radius?: number;
  width?: number;
  height?: number;
  bounceCount?: number;
  lastShootTime?: number;
  type?: 'minion' | 'boss';
  monsterType?: 'SQUARE' | 'TRIANGLE' | 'CIRCLE'; 
  targetPos?: Vector2D; 
  aiState?: number; 
  phaseOffset?: number;
  gravityCooldown?: number;
  isPlayerBullet?: boolean; 
  isTemporary?: boolean;    
  burstFireCount?: number;   
  lastBurstFireTime?: number; 
  // 量子糾纏相關屬性
  isEntangled?: boolean;
  pairId?: string;
  gravityCue?: Vector2D;
}

export interface Boss extends Entity {
  hp: number;
  maxHp: number;
  shape: BossShape;
  lastShootTime: number;
  weakPoint: WeakPoint;
}

export interface PlayerAttributes {
  attack: number;
  defense: number;
  paddleWidth: number; 
  hitboxWidth: number; 
  ballSize: number;
  ballSpeed: number;
  maxBalls: number;
  invincibilityDuration: number; 
  chargeTime: number;     
  rechargeTime: number;   
  gravityRange: number;   
  gravityStrength: number;
  burstEfficiency: number; 
  collisionHeal: number;   
  burstType: string;
  entangledLevel: number; 
  uncertaintyLevel: number; // 新增：不確定性等級
}

export interface Player {
  pos: Vector2D;
  hp: number;
  maxHp: number;
  ballCooldowns: number[]; 
  invincibilityTimer: number; 
  chargeLevel: number; 
  burstEnergy: number; 
  attrs: PlayerAttributes;
  healFlashTimer: number;
  blinkCooldown?: number;
}

// 核心能力插件介面
export interface AbilityHooks {
  onUpdate?: (player: Player, balls: Entity[], isBurst: boolean, getNearestMonster: (pos: Vector2D) => Vector2D | null, emitPulse: EmitAbilityPulse, bounds: { width: number; height: number }) => void;
  onPaddleCollision?: (ball: Entity, player: Player, balls: Entity[], isBurst: boolean, scheduleExplosion: (ball: Entity, combo: number) => void) => void;
  onTargetCollision?: (ball: Entity, target: Entity, player: Player, balls: Entity[], isBurst: boolean, createAnnihilationEffect: (x: number, y: number) => void, performQuantumExplosion: (pos: Vector2D, combo: number, dmgMult: number) => void) => void;
  onBurstStart?: (player: Player, balls: Entity[]) => void;
  onBurstEnd?: (player: Player, balls: Entity[], createAnnihilationEffect: (x: number, y: number) => void, performQuantumExplosion: (pos: Vector2D, combo: number, dmgMult: number) => void) => void;
  onBallDeath?: (ball: Entity, player: Player, balls: Entity[], emitPulse: EmitAbilityPulse, canvasWidth: number, canvasHeight: number) => boolean;
}

export type EmitAbilityPulse = (pos: Vector2D, velocity: Vector2D, kind: AbilityPulseKind, radius: number) => void;

export interface PowerUp {
  id: string;
  name: string;
  description: string;
  rarity: 'COMMON' | 'UNCOMMON' | 'RARE' | 'ULTRA';
  maxSelection?: number; 
  effect: (p: Player) => void;
}

export type Rarity = 'R' | 'SR' | 'SSR';

export interface CharacterCollection {
  [id: string]: number; 
}

export interface CharacterRecord {
  highScore: number;
  highLevel: number;
}

export interface SaveData {
  diamonds: number;
  collection: CharacterCollection;
  breakthroughs: Record<string, number>;
  records: Record<string, CharacterRecord>;
  hasCompletedTutorial?: boolean;
}

export enum GachaState {
  IDLE = 'IDLE',
  READY = 'READY',
  IN_FLIGHT = 'IN_FLIGHT',
  HIT = 'HIT',
  SHOWCASE = 'SHOWCASE',
  RESULT = 'RESULT'
}
