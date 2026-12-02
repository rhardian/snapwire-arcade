// Core layout metrics, Atomic Brass Foundry palette tokens, game modes, physics, and scoring tables.

export const CANVAS = Object.freeze({
  width: 1280,
  height: 800,
});

export const HUD_BAR = Object.freeze({
  height: 76,
});

export const TELEMETRY_BAR = Object.freeze({
  top: 722,
  height: 72,
});

export const ARENA = Object.freeze({
  left: 28,
  top: 84,
  right: 1252,
  bottom: 714,
  width: 1224,
  height: 630,
  centerX: 640,
  centerY: 399,
});

export const SIM = Object.freeze({
  fixedStep: 1 / 120,
  maxDelta: 0.05,
  hitstopSnap: 0.06,
  hitstopMulti: 0.095,
  hitstopHurt: 0.12,
  hitstopBoss: 0.11,
});

export const GAME_MODES = Object.freeze([
  { id: 'arcade', name: 'ARCADE 15-WAVE', tag: '15 WAVES · 3 BOSSES', startWave: 1, lives: 3 },
  { id: 'overdrive', name: 'OVERDRIVE RUSH', tag: '2× CHARGE · FAST SPAWNS', startWave: 1, lives: 3 },
  { id: 'bossrush', name: 'BOSS RUSH', tag: 'W5 → W10 → W15 GAUNTLET', startWave: 5, lives: 4 },
  { id: 'daily', name: 'DAILY SEED', tag: 'FIXED SEED · FAIR BOARD', startWave: 1, lives: 3 },
]);

export const PLAYER_CFG = Object.freeze({
  speed: 460,
  wireSpeedFactor: 0.94,
  visualRadius: 25,
  hitboxRadius: 6,
  grazeRadius: 56,
  pointBlankRadius: 130,
  maxLives: 3,
  invulnDuration: 1.75,
});

export const WIRE_CFG = Object.freeze({
  anchorSpeed: 1740,
  anchorRadius: 18,
  minSnapLength: 36,
  optimalLength: 430,
  tagWidth: 25,
  snapRibbonWidth: 52,
  overdriveRibbonWidth: 112,
  severCooldown: 0.36,
  snapFlashDuration: 0.3,
  overdriveMax: 100,
  grazeCharge: 18,
  snapChargePerKill: 11,
});

export const SCORE_CFG = Object.freeze({
  grazeBase: 150,
  shardBase: 130,
  waveClearBase: 750,
  bossKillBonus: 6000,
  chainDecaySeconds: 4.8,
  maxChain: 12,
  storageKey: 'snapwire_arcade_v2_high_score',
});

export const PALETTE = Object.freeze({
  bgDeep: '#08101f',
  bgCenter: '#162744',
  hudBg: '#0c1527',
  cardBg: '#101b32',
  parchment: '#f5ecd9',
  brass: '#e0a23e',
  brassHex: 0xe0a23e,
  brassBright: '#ffe082',
  brassBrightHex: 0xffe082,
  brassDark: '#694616',
  copper: '#d96b38',
  ivory: '#faf5e8',
  ivoryHex: 0xfaf5e8,
  ivorySoft: '#cdd6e6',
  playerBody: '#00f2c3',
  playerBodyHex: 0x00f2c3,
  wireCold: '#00f2c3',
  wireColdHex: 0x00f2c3,
  wireWarm: '#ffc23d',
  wireWarmHex: 0xffc23d,
  wireHot: '#fff7c8',
  wireHotHex: 0xfff7c8,
  overdrive: '#5efcff',
  overdriveHex: 0x5efcff,
  threat: '#ff234c',
  threatHex: 0xff234c,
  threatBright: '#ff7d96',
  threatBrightHex: 0xff7d96,
  threatDark: '#5b0b20',
  shard: '#ffd447',
  shardHex: 0xffd447,
  emerald: '#2be89e',
  emeraldHex: 0x2be89e,
});

export const SCREEN = Object.freeze({
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'gameover',
});
