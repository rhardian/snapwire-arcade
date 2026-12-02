// Risk-reward scoring engine: ×1–×12 multi-snap chains, wire-length tension, close-kill ×1.5, S+ rank grade, wave ledger.

import { SCORE_CFG } from '../config.js';

export function loadHighScore() {
  try { const v = Number(window.localStorage.getItem(SCORE_CFG.storageKey)); return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0; }
  catch { return 0; }
}

export function saveHighScore(score) {
  try { window.localStorage.setItem(SCORE_CFG.storageKey, String(Math.floor(score))); } catch { /* ignore private mode */ }
}

export function computeArcadeRank(score, maxChain) {
  if (score >= 90000 || (score >= 65000 && maxChain >= 10)) return 'S+';
  if (score >= 45000 || (score >= 28000 && maxChain >= 7)) return 'S';
  if (score >= 20000) return 'A';
  if (score >= 9000) return 'B';
  if (score >= 3000) return 'C';
  return 'D';
}

export function createRiskScoreState(initialBest = 0) {
  return {
    score: 0, highScore: Math.max(0, Math.floor(initialBest)), isNewBest: false,
    chain: 1, chainTimer: 0, maxChain: 1, totalKills: 0, bestSnapKills: 0,
    grazeCount: 0, grazePoints: 0, pointBlankKills: 0, shardsCollected: 0,
    riskBonusPoints: 0, waveStartScore: 0, waveLedger: [], rankGrade: 'D',
  };
}

export function computeSnapMultiplier(kills) {
  if (kills <= 1) return 1;
  if (kills <= 5) return [0, 1, 2, 4, 6, 8][kills];
  return Math.min(SCORE_CFG.maxChain, 8 + (kills - 5) * 2);
}

export function snapRankLabel(kills, overdrive) {
  if (overdrive && kills >= 3) return 'OVERDRIVE SURGE!';
  if (kills >= 5) return 'MEGA SNAP!';
  return ['SNAP', 'SNAP', 'DOUBLE SNAP', 'TRIPLE SNAP!', 'QUAD SNAP!'][Math.max(0, Math.min(4, kills))];
}

export function awardSnapKills(scoring, baseSum, killCount, tensionBonus, overdrive, pointBlankCount = 0) {
  const snapMult = computeSnapMultiplier(killCount);
  if (killCount >= 2) {
    scoring.chain = Math.min(SCORE_CFG.maxChain, Math.max(scoring.chain + 1, snapMult));
    scoring.chainTimer = SCORE_CFG.chainDecaySeconds;
  } else if (killCount === 1) {
    scoring.chainTimer = Math.max(scoring.chainTimer, SCORE_CFG.chainDecaySeconds * 0.72);
  }
  scoring.maxChain = Math.max(scoring.maxChain, scoring.chain);
  scoring.totalKills += killCount;
  scoring.bestSnapKills = Math.max(scoring.bestSnapKills, killCount);
  scoring.pointBlankKills += pointBlankCount;

  const total = Math.round(baseSum * scoring.chain * tensionBonus * (overdrive ? 1.5 : 1) * (pointBlankCount > 0 ? 1.45 : 1));
  scoring.riskBonusPoints += Math.max(0, total - baseSum);
  addPoints(scoring, total);
  return { points: total, chain: scoring.chain, label: snapRankLabel(killCount, overdrive), pointBlank: pointBlankCount > 0 };
}

export function awardGraze(scoring) {
  const points = Math.round(SCORE_CFG.grazeBase * scoring.chain);
  scoring.grazeCount += 1; scoring.grazePoints += points; scoring.riskBonusPoints += points;
  scoring.chainTimer = Math.max(scoring.chainTimer, SCORE_CFG.chainDecaySeconds * 0.65);
  addPoints(scoring, points);
  return points;
}

export function awardShard(scoring) {
  const points = Math.round(SCORE_CFG.shardBase * scoring.chain);
  scoring.shardsCollected += 1;
  scoring.chainTimer = Math.max(scoring.chainTimer, SCORE_CFG.chainDecaySeconds * 0.55);
  addPoints(scoring, points);
  return points;
}

export function recordWaveCleared(scoring, wave) {
  const bonus = SCORE_CFG.waveClearBase * wave;
  addPoints(scoring, bonus);
  scoring.waveLedger.push({
    wave, earned: Math.max(0, scoring.score - scoring.waveStartScore),
    total: scoring.score, grade: computeArcadeRank(scoring.score, scoring.maxChain),
  });
  if (scoring.waveLedger.length > 6) scoring.waveLedger.shift();
  scoring.waveStartScore = scoring.score;
  return bonus;
}

export function addPoints(scoring, points) {
  scoring.score += Math.max(0, Math.floor(points));
  if (scoring.score > scoring.highScore) { scoring.highScore = scoring.score; scoring.isNewBest = true; }
  scoring.rankGrade = computeArcadeRank(scoring.score, scoring.maxChain);
}

export function stepScoreTimers(scoring, dt) {
  if (scoring.chain > 1) {
    scoring.chainTimer -= dt;
    if (scoring.chainTimer <= 0) { scoring.chain = 1; scoring.chainTimer = 0; }
  }
}

export function breakChain(scoring) {
  const prev = scoring.chain;
  scoring.chain = 1; scoring.chainTimer = 0;
  return prev;
}
