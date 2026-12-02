// Core arena metrics, Atomic Enamel & Brass palette tokens, physics, and scoring constants.

export const CANVAS = Object.freeze({
  width: 1280,
  height: 800,
});

export const HUD_BAR = Object.freeze({
  height: 76,
});

export const ARENA = Object.freeze({
  left: 34,
  top: 94,
  right: 1246,
  bottom: 766,
  width: 1212,
  height: 672,
  centerX: 640,
  centerY: 430,
});

export const SIM = Object.freeze({
  fixedStep: 1 / 120,
  maxDelta: 0.05,
  hitstopSnap: 0.055,
  hitstopHurt: 0.11,
  hitstopBoss: 0.085,
});

export const PLAYER_CFG = Object.freeze({
  speed: 445,
  wireSpeedFactor: 0.94,
  visualRadius: 21,
  hitboxRadius: 6,
  grazeRadius: 48,
  maxLives: 3,
  invulnDuration: 1.75,
});

export const WIRE_CFG = Object.freeze({
  anchorSpeed: 1680,
  anchorRadius: 16,
  minSnapLength: 36,
  optimalLength: 420,
  tagWidth: 21,
  snapRibbonWidth: 46,
  overdriveRibbonWidth: 100,
  severCooldown: 0.36,
  snapFlashDuration: 0.26,
  overdriveMax: 100,
  grazeCharge: 17,
  snapChargePerKill: 10,
});

export const SCORE_CFG = Object.freeze({
  grazeBase: 150,
  shardBase: 120,
  waveClearBase: 600,
  bossKillBonus: 5000,
  chainDecaySeconds: 4.5,
  maxChain: 12,
  storageKey: 'snapwire_arcade_high_score_v1',
});

export const PALETTE = Object.freeze({
  bgDeep: '#070d1a',
  bgMid: '#0e1930',
  bgCenter: '#162748',
  hudBg: '#0b1426',
  brass: '#d99b38',
  brassHex: 0xd99b38,
  brassBright: '#f8d274',
  brassBrightHex: 0xf8d274,
  brassDark: '#6b4a18',
  ivory: '#faf6ea',
  ivoryHex: 0xfaf6ea,
  ivorySoft: '#cbd5e6',
  playerBody: '#00f0c0',
  playerBodyHex: 0x00f0c0,
  playerTrim: '#0b3d42',
  wireCold: '#00f0c0',
  wireColdHex: 0x00f0c0,
  wireWarm: '#ffbe3d',
  wireWarmHex: 0xffbe3d,
  wireHot: '#fff5c2',
  wireHotHex: 0xfff5c2,
  overdrive: '#5efcff',
  overdriveHex: 0x5efcff,
  threat: '#ff244c',
  threatHex: 0xff244c,
  threatBright: '#ff7d96',
  threatBrightHex: 0xff7d96,
  threatDark: '#5b0c22',
  drifter: '#ff7a2e',
  drifterHex: 0xff7a2e,
  chaser: '#ff2b55',
  chaserHex: 0xff2b55,
  lancer: '#ff1f6b',
  lancerHex: 0xff1f6b,
  cutter: '#e0e7f5',
  splitter: '#df4aff',
  splitterHex: 0xdf4aff,
  shard: '#ffd447',
  shardHex: 0xffd447,
});

export const SCREEN = Object.freeze({
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'gameover',
});
