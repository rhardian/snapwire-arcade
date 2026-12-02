// Complete catalog of SNAPWIRE's 10 escalating arcade enemies and 3 distinct bosses with counterplay hints.

export const ENEMY_KIND = Object.freeze({
  DRIFTER: 'drifter', CHASER: 'chaser', LANCER: 'lancer', CUTTER: 'cutter', SPLITTER: 'splitter',
  AEGIS: 'aegis', WEAVER: 'weaver', MINE: 'mine', HOPPER: 'hopper', MORTAR: 'mortar', MINI: 'mini',
  BOSS_WARDEN: 'boss_warden', BOSS_SERAPH: 'boss_seraph', BOSS_HYDRA: 'boss_hydra',
});

export const isBossKind = (k) => k === ENEMY_KIND.BOSS_WARDEN || k === ENEMY_KIND.BOSS_SERAPH || k === ENEMY_KIND.BOSS_HYDRA;

export const ENEMY_CATALOG = Object.freeze({
  [ENEMY_KIND.DRIFTER]: { name: 'CINDER BEETLE', short: 'DRIFTER', waveIntro: 1, texture: 'enemy-drifter', radius: 22, speed: 122, score: 140, hp: 1, tip: 'Herd arcs onto one wire for instant ×4 chains' },
  [ENEMY_KIND.CHASER]: { name: 'FANG WASP', short: 'CHASER', waveIntro: 2, texture: 'enemy-chaser', radius: 20, speed: 192, score: 200, hp: 1, tip: 'Bait pack into a straight line, then Snap' },
  [ENEMY_KIND.LANCER]: { name: 'PRISM LANCER', short: 'LANCER', beamLabel: 'PRISM LANCER BEAM', waveIntro: 3, texture: 'enemy-lancer-body', radius: 23, speed: 98, score: 280, hp: 1, tip: 'Graze its 0.88s crimson laser to charge Overdrive' },
  [ENEMY_KIND.CUTTER]: { name: 'SAW-CUTTER', short: 'CUTTER', waveIntro: 4, texture: 'enemy-cutter-blade', radius: 24, speed: 164, score: 360, hp: 1, armored: true, tip: 'Severs held wires — shatter with 2+ Multi-Snap' },
  [ENEMY_KIND.SPLITTER]: { name: 'MITOSIS POD', short: 'SPLITTER', waveIntro: 6, texture: 'enemy-splitter', radius: 25, speed: 108, score: 340, hp: 1, tip: 'Clean-erase with 3+ Snap or Overdrive to stop split' },
  [ENEMY_KIND.AEGIS]: { name: 'AEGIS BULL', short: 'AEGIS', waveIntro: 7, texture: 'enemy-aegis', radius: 25, speed: 136, score: 380, hp: 1, tip: 'Front brass shield blocks snaps — flank its rear' },
  [ENEMY_KIND.WEAVER]: { name: 'VOLT WEAVER', short: 'WEAVER', beamLabel: 'WEAVER TRIP-LASER', waveIntro: 8, texture: 'enemy-weaver', radius: 22, speed: 118, score: 340, hp: 1, tip: 'Links red trip-lasers with partner — snap both' },
  [ENEMY_KIND.MINE]: { name: 'MAGNET MINE', short: 'MINE', waveIntro: 9, texture: 'enemy-mine', radius: 22, speed: 74, score: 300, hp: 1, tip: 'Detonate on wire to trigger chain shockwave' },
  [ENEMY_KIND.HOPPER]: { name: 'STORM HOPPER', short: 'HOPPER', waveIntro: 11, texture: 'enemy-hopper', radius: 21, speed: 150, score: 360, hp: 1, tip: 'Watch crimson leap landing circle, snap on touch' },
  [ENEMY_KIND.MORTAR]: { name: 'SIEGE MORTAR', short: 'MORTAR', beamLabel: 'MORTAR BLAST', waveIntro: 12, texture: 'enemy-mortar', radius: 25, speed: 62, score: 420, hp: 1, tip: 'Lobs shrinking blast rings — pin & clear early' },
  [ENEMY_KIND.MINI]: { name: 'SPLIT DART', short: 'DART', waveIntro: 6, texture: 'enemy-mini', radius: 14, speed: 240, score: 100, hp: 1, tip: 'Fast spawned shard from solo-snapped Mitosis Pod' },
  [ENEMY_KIND.BOSS_WARDEN]: { name: 'IRON WARDEN', short: 'W5 BOSS', beamLabel: 'IRON WARDEN SWEEP', waveIntro: 5, texture: 'boss-gear', radius: 64, speed: 64, score: 6000, hp: 4, relays: 3, tip: 'Thread Snapwire across 2+ golden Relays to crack hull' },
  [ENEMY_KIND.BOSS_SERAPH]: { name: 'VOLT SERAPH', short: 'W10 BOSS', beamLabel: 'SERAPH CROSS-BEAM', waveIntro: 10, texture: 'boss-seraph', radius: 66, speed: 74, score: 9000, hp: 6, relays: 4, tip: 'Weave 4-way laser cross & shatter paired Wing Relays' },
  [ENEMY_KIND.BOSS_HYDRA]: { name: 'KILN HYDRA', short: 'W15 BOSS', beamLabel: 'HYDRA TRIPLE LANCE', waveIntro: 15, texture: 'boss-hydra', radius: 68, speed: 78, score: 12000, hp: 8, relays: 4, tip: '3-head forge serpent — chain Overdrive Relay breaks' },
});

export const BESTIARY_GALLERY = Object.freeze([
  ENEMY_KIND.DRIFTER, ENEMY_KIND.CHASER, ENEMY_KIND.LANCER, ENEMY_KIND.CUTTER, ENEMY_KIND.SPLITTER,
  ENEMY_KIND.AEGIS, ENEMY_KIND.WEAVER, ENEMY_KIND.MINE, ENEMY_KIND.HOPPER, ENEMY_KIND.MORTAR,
  ENEMY_KIND.BOSS_WARDEN, ENEMY_KIND.BOSS_SERAPH, ENEMY_KIND.BOSS_HYDRA,
]);
