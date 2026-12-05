// ECHO DUEL tuning: every number in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Seconds on the clock for one of your turns, and how the level shrinks it. */
export const CLOCK = { start: 20, perLevel: 2, min: 8 };

/** Lives lost to a wrong answer or a timed-out turn. */
export const LIVES = 3;

/** Hints per round: each reveals one possible word and costs points. */
export const HINTS = { perRound: 3, cost: 5 };

/** Links in a chain before the level rises (clock gets faster). */
export const LEVEL_EVERY = 5;

/** Chain words at which the duel ends early on a perfect chain. */
export const CHAIN_TARGET = 12;

/** Words played in total (you and RIV together) at which the duel ends. */
export const PLAYS_TARGET = 24;

/** Points: base + per letter, times the level, plus the streak bonus. */
export const SCORE = { base: 10, perLetter: 2, streakBonus: 3 };

/** A word that ends with the bigram the chain started with scores a loop. */
export const LOOP_BONUS = 25;

/** Banking with a streak this long pays a SAFE STREAK bonus. */
export const BANK = { safeStreak: 3, safeBonus: 15 };

/** What the rival gets when it stalls, and what you get when it is stuck. */
export const RIVAL = { stallChance: 0.1, stallBonus: 10, stuckBonus: 20 };

/** The rival's name, shown on its chips and in its taunts. */
export const RIVAL_NAME = 'RIV';

export const PALETTE = {
  backdrop: '#101828',
  panel: '#1a2436',
  panelEdge: '#2c3a52',
  ink: '#f4f1e6',
  muted: '#9aa7bd',
  accent: '#ffd166',
  rival: '#fb7185',
  rivalPanel: '#2e1a26',
  good: '#4ade80',
  bad: '#f87171',
  bigram: '#ffd166',
  timer: '#4ade80',
  timerLow: '#f87171',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'echo-duel.best';
