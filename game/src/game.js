// ECHO DUEL: the pure game logic, no DOM here so Node can test it directly.
// The chain rule: every answer must start with the last two letters of the
// previous word, and must belong to the round's category. One round, one
// category, one shared chain — you and RIV take turns on it.
//
// Two twists on top of the chain:
//   DUEL — RIV plays the same chain right after you. If RIV cannot find a
//     word it is STUCK: you score a bonus and the chain restarts fresh.
//     At the end, your total is compared with RIV's score: outscore RIV
//     and you win the duel.
//   BANK IT — points you earn sit AT RISK. Press BANK any time on your turn
//     to lock them in (a streak of 3+ pays a SAFE STREAK bonus). Lose a life
//     — a wrong word or a timeout — and your at-risk points vanish.

import { BANK, CHAIN_TARGET, CLOCK, HINTS, LEVEL_EVERY, LIVES, LOOP_BONUS, PLAYS_TARGET, RIVAL, SCORE } from './config.js';
import { WORDS, candidates } from './words.js';

/** The two letters the next answer must start with. */
export function needBigram(word) {
  return word.slice(-2);
}

/** Seconds on the clock at this level. */
export function clockFor(level) {
  return Math.max(CLOCK.min, CLOCK.start - (level - 1) * CLOCK.perLevel);
}

/** Level from the words played so far: the clock quickens as the duel
 * goes on, and a pass never winds it back. */
export function levelFor(plays) {
  return 1 + Math.floor(plays / LEVEL_EVERY);
}

/** Points for a word of this length, at this streak and level. */
export function pointsFor(word, streak, level) {
  return (SCORE.base + SCORE.perLetter * word.length + SCORE.streakBonus * streak) * level;
}

/** Your total: what is banked plus what is still at risk. */
export function playerTotal(round) {
  return round.banked + round.atRisk;
}

/** Words that can open a chain: at least one *other* unused word follows
 * them (a word whose only follower is itself does not count). */
export function seedableWords(category, used) {
  return WORDS[category].filter((w) => {
    if (used.has(w)) return false;
    const after = new Set(used);
    after.add(w);
    return candidates(category, needBigram(w), after).length > 0;
  });
}

export function newRound(random) {
  const categories = Object.keys(WORDS);
  const category = categories[Math.floor(random() * categories.length)];
  const openers = seedableWords(category, new Set());
  const seed = openers[Math.floor(random() * openers.length)];
  return {
    category,
    seed,
    chain: [{ word: seed, by: 'seed' }],
    used: new Set([seed]),
    banked: 0,
    atRisk: 0,
    score: 0, // kept for the HUD: always equals banked + atRisk
    streak: 0,
    bestChain: 1,
    bestChainWords: [seed], // the longest chain this duel, for the end screen
    plays: 0, // words played in total, you and RIV together
    lives: LIVES,
    level: 1,
    hintsLeft: HINTS.perRound,
    wildLeft: 1,
    wildArmed: false,
    rivalScore: 0,
    rivalStreak: 0,
    rivalMoves: 0,
    turn: 'you',
    over: false,
    verdict: null, // 'you' | 'rival' | 'draw'
    lastFeedback: { kind: 'info', text: `Your first word must start with “${needBigram(seed)}”. RIV is waiting.` },
    taunt: 'I let you start. Enjoy it.',
  };
}

function refreshScore(round) {
  round.score = round.banked + round.atRisk;
}

/** Level up as the duel goes on; the clock gets faster. */
function maybeLevelUp(round) {
  const newLevel = levelFor(round.plays);
  if (newLevel > round.level) {
    round.level = newLevel;
    return true;
  }
  return false;
}

/** Decide the duel once the round is over. When the chain is complete or
 * the word count is reached your at-risk points count; when your lives run
 * out they are forfeited. */
function finishRound(round) {
  round.over = true;
  round.turn = 'done';
  if (round.lives <= 0) round.atRisk = 0;
  refreshScore(round);
  round.verdict = round.score > round.rivalScore ? 'you' : round.score < round.rivalScore ? 'rival' : 'draw';
}

/** The duel ends on a 12-word chain, or when 24 words have been played
 * in total. Call after every accepted word. */
export function checkDuelEnd(round) {
  if (round.chain.length >= CHAIN_TARGET || round.plays >= PLAYS_TARGET) finishRound(round);
}

/**
 * Judge one typed answer. Returns { ok, points, feedback } and mutates the
 * round on success (or on a lost life). Never throws for a bad guess.
 */
export function submitAnswer(round, raw) {
  const word = raw.trim().toLowerCase();
  const last = round.chain[round.chain.length - 1].word;
  const need = round.wildArmed ? last.slice(-1) : needBigram(last);
  if (round.over) return { ok: false, points: 0, feedback: { kind: 'info', text: 'Duel over — start a new one.' } };
  if (round.turn !== 'you') return { ok: false, points: 0, feedback: { kind: 'info', text: 'Wait for RIV to play.' } };
  if (word.length < 3) {
    return { ok: false, points: 0, feedback: { kind: 'bad', text: 'Too short — words need at least 3 letters.' } };
  }
  if (!word.startsWith(need)) {
    return loseLife(round, `Wrong start — it must begin with “${need.toUpperCase()}”. A life lost, and your at-risk points are gone.`);
  }
  if (round.used.has(word)) {
    return { ok: false, points: 0, feedback: { kind: 'bad', text: 'Already used in this chain — find a fresh one.' } };
  }
  if (!WORDS[round.category].includes(word)) {
    return { ok: false, points: 0, feedback: { kind: 'bad', text: `Not in the ${round.category} list — try another ${round.category.toLowerCase()} word.` } };
  }
  // Accepted: score it at risk, extend the shared chain, maybe level up.
  const wasWild = round.wildArmed;
  round.wildArmed = false;
  let points = pointsFor(word, wasWild ? 0 : round.streak, round.level);
  let loop = false;
  if (!wasWild && needBigram(word) === needBigram(round.chain[0].word)) {
    points += LOOP_BONUS;
    loop = true;
  }
  round.chain.push({ word, by: 'you' });
  round.used.add(word);
  round.atRisk += points;
  round.plays += 1;
  refreshScore(round);
  round.streak = wasWild ? 0 : round.streak + 1;
  round.bestChain = Math.max(round.bestChain, round.chain.length);
  if (round.chain.length === round.bestChain) round.bestChainWords = round.chain.map((l) => l.word);
  const leveled = maybeLevelUp(round);
  const text = loop
    ? `LOOP! “${word}” ends where the chain began. +${points} at risk.`
    : wasWild
      ? `WILD escape! “${word}” fits on one letter. +${points} at risk — streak reset.`
      : `ECHO! “${word}” fits. +${points} at risk.${leveled ? ' Level up — the clock gets faster!' : ''}`;
  checkDuelEnd(round);
  if (!round.over) round.turn = 'rival';
  return { ok: true, points, feedback: { kind: 'good', text } };
}

/** Lose a life and forfeit the at-risk points. Shared by wrong answers
 * and timeouts. */
function loseLife(round, text) {
  round.lives -= 1;
  round.streak = 0;
  round.atRisk = 0;
  refreshScore(round);
  if (round.lives <= 0) {
    finishRound(round);
    return { ok: false, points: 0, feedback: { kind: 'bad', text: `${text} That was your last life — RIV takes the duel.` } };
  }
  round.turn = 'rival';
  return { ok: false, points: 0, feedback: { kind: 'bad', text } };
}

/** A timed-out turn costs a life, your at-risk points, and the streak. The
 * feedback names words the player could have played, so the loss teaches. */
export function timeOut(round) {
  const need = needBigram(round.chain[round.chain.length - 1].word);
  const options = candidates(round.category, need, round.used).slice(0, 3);
  const tip = options.length > 0
    ? ` You could have played ${options.map((w) => `“${w}”`).join(' or ')}.`
    : '';
  if (round.over) return { kind: 'bad', text: 'Duel over.' };
  const result = loseLife(round, `Time’s up! A life lost, streak reset, at-risk points gone.${tip}`);
  round.lastFeedback = result.feedback;
  return result.feedback;
}

/** BANK: lock the at-risk points in. A streak of 3+ pays a SAFE STREAK
 * bonus on top. Only on your turn, and only while the duel runs. */
export function bankPoints(round) {
  if (round.over) return { kind: 'info', text: 'Duel over — nothing left to bank.' };
  if (round.turn !== 'you') return { kind: 'info', text: 'Wait for RIV to play, then bank.' };
  if (round.atRisk <= 0) return { kind: 'info', text: 'Nothing at risk yet — play a word first, then bank it.' };
  const safe = round.streak >= BANK.safeStreak;
  const bonus = safe ? BANK.safeBonus : 0;
  const banked = round.atRisk + bonus;
  round.banked += banked;
  round.atRisk = 0;
  refreshScore(round);
  return {
    kind: 'good',
    text: safe
      ? `BANKED ${banked}! Safe streak bonus +${bonus}. Your points are locked in.`
      : `BANKED ${banked}! Safe in the bank — RIV cannot touch it now.`,
  };
}

/** Arm the once-per-chain WILD: the next answer only needs the last letter. */
export function armWild(round) {
  if (round.wildLeft <= 0) return { kind: 'info', text: 'No WILD left in this chain.' };
  if (round.wildArmed) return { kind: 'info', text: 'WILD is already armed — play a word starting with the last letter.' };
  round.wildLeft -= 1;
  round.wildArmed = true;
  const last = round.chain[round.chain.length - 1].word;
  return { kind: 'info', text: `WILD armed! Your next word only needs to start with “${last.slice(-1).toUpperCase()}”.` };
}

/** Pass: keep the score, end the chain, start a fresh seed word that can
 * actually be followed, so the player never opens on a dead end. */
export function passChain(round, random) {
  const openers = seedableWords(round.category, round.used);
  const pool = openers.length > 0 ? openers : WORDS[round.category].filter((w) => !round.used.has(w));
  const seed = pool[Math.floor(random() * pool.length)];
  round.chain = [{ word: seed, by: 'seed' }];
  round.used = new Set([seed]);
  round.streak = 0;
  round.wildLeft = 1;
  round.wildArmed = false;
  round.turn = 'you';
  return { kind: 'info', text: `Fresh start: a new ${round.category.toLowerCase()} word. Your score stays.` };
}

/** Reveal one possible answer, if any exists; costs points and a hint. The
 * cost comes out of the at-risk points first, then the bank. */
export function hint(round) {
  if (round.hintsLeft <= 0) return { word: null, text: 'No hints left this round.' };
  const need = needBigram(round.chain[round.chain.length - 1].word);
  const options = candidates(round.category, need, round.used);
  if (options.length === 0) return { word: null, text: `No ${round.category.toLowerCase()} word starts with “${need.toUpperCase()}” — pass for a fresh start.` };
  round.hintsLeft -= 1;
  const cost = Math.min(HINTS.cost, round.atRisk);
  round.atRisk -= cost;
  round.banked = Math.max(0, round.banked - (HINTS.cost - cost));
  refreshScore(round);
  const word = options[Math.floor(Math.random() * options.length)];
  return { word, text: `Hint: “${word}” works (−${HINTS.cost} points). Type it in!` };
}
