// Risk-reward arcade scoring engine: simultaneous multi-snap chains, tension bonus, graze overdrive, high score.

import { SCORE_CFG } from '../config.js';

export function loadHighScore() {
  try {
    const raw = window.localStorage.getItem(SCORE_CFG.storageKey);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(score) {
  try {
    window.localStorage.setItem(SCORE_CFG.storageKey, String(Math.floor(score)));
  } catch {
    // Private browsing / offline storage fallback ignored cleanly.
  }
}

export function createScoreState(initialBest = 0) {
  return {
    score: 0,
    highScore: Math.max(0, Math.floor(initialBest)),
    isNewBest: false,
    chain: 1,
    chainTimer: 0,
    maxChain: 1,
    totalKills: 0,
    bestSnapKills: 0,
    grazeCount: 0,
    grazePoints: 0,
    shardsCollected: 0,
    riskBonusPoints: 0,
  };
}

export function computeSnapMultiplier(killCount) {
  if (killCount <= 1) return 1;
  if (killCount === 2) return 2;
  if (killCount === 3) return 4;
  if (killCount === 4) return 6;
  if (killCount === 5) return 8;
  return Math.min(SCORE_CFG.maxChain, 8 + (killCount - 5) * 2);
}

export function snapRankLabel(killCount, overdrive) {
  if (overdrive && killCount >= 3) return 'OVERDRIVE SURGE';
  if (killCount >= 5) return 'MEGA SNAP!';
  if (killCount === 4) return 'QUAD SNAP!';
  if (killCount === 3) return 'TRIPLE SNAP!';
  if (killCount === 2) return 'DOUBLE SNAP';
  return 'SNAP';
}

export function awardSnapKills(scoring, baseSum, killCount, tensionBonus, overdrive) {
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

  const overdriveMult = overdrive ? 1.5 : 1.0;
  const total = Math.round(baseSum * scoring.chain * tensionBonus * overdriveMult);
  scoring.riskBonusPoints += Math.max(0, total - baseSum);
  addPoints(scoring, total);
  return {
    points: total,
    chain: scoring.chain,
    label: snapRankLabel(killCount, overdrive),
  };
}

export function awardGraze(scoring) {
  const points = Math.round(SCORE_CFG.grazeBase * scoring.chain);
  scoring.grazeCount += 1;
  scoring.grazePoints += points;
  scoring.riskBonusPoints += points;
  scoring.chainTimer = Math.max(scoring.chainTimer, SCORE_CFG.chainDecaySeconds * 0.6);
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

export function awardWaveClear(scoring, wave) {
  const points = SCORE_CFG.waveClearBase * wave;
  addPoints(scoring, points);
  return points;
}

export function addPoints(scoring, points) {
  scoring.score += Math.max(0, Math.floor(points));
  if (scoring.score > scoring.highScore) {
    scoring.highScore = scoring.score;
    scoring.isNewBest = true;
  }
}

export function stepScoreTimers(scoring, dt) {
  if (scoring.chain > 1) {
    scoring.chainTimer -= dt;
    if (scoring.chainTimer <= 0) {
      scoring.chain = 1;
      scoring.chainTimer = 0;
    }
  }
}

export function breakChain(scoring) {
  scoring.chain = 1;
  scoring.chainTimer = 0;
}
