// Core layout metrics, Sunlit Clockwork Workshop palette tokens, game modes, physics, and scoring tables.

export const CANVAS = Object.freeze({ width: 1280, height: 800 });
export const HUD_BAR = Object.freeze({ height: 76 });
export const RAIL_BAR = Object.freeze({ top: 760, height: 40 });
export const ARENA = Object.freeze({ left: 24, top: 84, right: 1256, bottom: 754, width: 1232, height: 670, centerX: 640, centerY: 419 });
export const SIM = Object.freeze({ fixedStep: 1 / 120, maxDelta: 0.05, hitstopSnap: 0.06, hitstopMulti: 0.095, hitstopHurt: 0.12, hitstopBoss: 0.11 });

export const GAME_MODES = Object.freeze([
  { id: 'arcade', name: 'ARCADE 15-WAVE', tag: '15 WAVES · 3 BOSSES', startWave: 1, lives: 3 },
  { id: 'overdrive', name: 'OVERDRIVE RUSH', tag: '2× CHARGE · FAST SPAWNS', startWave: 1, lives: 3 },
  { id: 'bossrush', name: 'BOSS RUSH', tag: 'W5 → W10 → W15 GAUNTLET', startWave: 5, lives: 4 },
  { id: 'daily', name: 'DAILY SEED', tag: 'FIXED SEED · FAIR BOARD', startWave: 1, lives: 3 },
]);

export const PLAYER_CFG = Object.freeze({ speed: 465, wireSpeedFactor: 0.94, visualRadius: 27, hitboxRadius: 6, grazeRadius: 58, pointBlankRadius: 135, maxLives: 3, invulnDuration: 1.75 });
export const WIRE_CFG = Object.freeze({ anchorSpeed: 1760, anchorRadius: 19, minSnapLength: 36, optimalLength: 430, tagWidth: 26, snapRibbonWidth: 54, overdriveRibbonWidth: 114, severCooldown: 0.36, snapFlashDuration: 0.32, overdriveMax: 100, grazeCharge: 18, snapChargePerKill: 11 });
export const SCORE_CFG = Object.freeze({ grazeBase: 150, shardBase: 130, waveClearBase: 750, bossKillBonus: 6000, chainDecaySeconds: 4.8, maxChain: 12, storageKey: 'snapwire_arcade_v4_high_score' });

export const PALETTE = Object.freeze({
  ink: '#1a120e', inkHex: 0x1a120e, inkSoft: '#4f3b2c', inkMuted: '#6e5744',
  parchment: '#faf2de', parchmentHex: 0xfaf2de, parchmentMid: '#efe2c3', parchmentMidHex: 0xefe2c3, parchmentDeep: '#dfd0ad', parchmentDeepHex: 0xdfd0ad,
  woodDark: '#2a1c14', woodDarkHex: 0x2a1c14, brass: '#c98520', brassHex: 0xc98520, brassBright: '#ffcf54', brassBrightHex: 0xffcf54, brassDark: '#7a4b0c', copper: '#c85a24',
  ivory: '#fffaf0', ivoryHex: 0xfffaf0, ivorySoft: '#e5d8bd',
  playerBody: '#009e86', playerBodyHex: 0x009e86, playerBright: '#1de5c0', playerBrightHex: 0x1de5c0,
  wireCold: '#00a896', wireColdHex: 0x00a896, wireWarm: '#f59e0b', wireWarmHex: 0xf59e0b, wireHot: '#fff8cf', wireHotHex: 0xfff8cf,
  overdrive: '#00a6e8', overdriveHex: 0x00a6e8, overdriveBright: '#5ce1ff', overdriveBrightHex: 0x5ce1ff,
  threat: '#d91636', threatHex: 0xd91636, threatBright: '#ff3858', threatBrightHex: 0xff3858, threatDark: '#69091b',
  shard: '#f5b316', shardHex: 0xf5b316, emerald: '#169c65', emeraldHex: 0x169c65,
});

export const SCREEN = Object.freeze({ TITLE: 'title', PLAYING: 'playing', PAUSED: 'paused', GAME_OVER: 'gameover' });
