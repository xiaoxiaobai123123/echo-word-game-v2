// RIV, the rival: the other player on the shared chain. After every one
// of your words, RIV answers with a word of its own — same category, same
// last-two-letters rule — and talks while it plays. RIV is beatable: it
// sometimes stalls (a free bonus for you), and when no word is left for the
// bigram it is STUCK and the chain restarts fresh in your favour.
//
// The rival's choices use the round's random function, so screenshot states
// (seeded) are reproducible while live games vary.

import { LOOP_BONUS, RIVAL } from './config.js';
import { WORDS, candidates } from './words.js';
import { checkDuelEnd, levelFor, needBigram, pointsFor, seedableWords } from './game.js';

export const TAUNTS = [
  'Your move was… cute.',
  'I saw that coming.',
  'Is that the best word you know?',
  'The chain is mine now.',
  'Keep up, if you can.',
  'I play words in my sleep.',
  'Nice try. Watch this.',
  'You call that a word?',
  'I have a dictionary for a brain.',
  'One more like that and I win.',
];

export const STALL_QUIPS = [
  'Hmm. Give me a second…',
  'I am thinking. Loudly.',
  'Aha — no. Let me look again.',
];

export const STUCK_QUIPS = [
  'No word? No word! You win this chain.',
  'Impossible bigram. Fine. Take the points.',
  'I refuse to play that. Restart it.',
];

/** RIV takes its turn on the shared chain. Returns { played, word, points,
 * feedback } and mutates the round. Never throws. Call only on RIV's turn. */
export function rivalMove(round, random) {
  if (round.over) return { played: false, word: null, points: 0, feedback: { kind: 'info', text: 'Duel over.' } };
  const last = round.chain[round.chain.length - 1].word;
  const need = needBigram(last);
  const options = candidates(round.category, need, round.used);

  if (options.length === 0) {
    // STUCK: no word in the category starts with the bigram. You score a
    // bonus and the chain restarts fresh — same category, new seed.
    round.atRisk += RIVAL.stuckBonus;
    round.score = round.banked + round.atRisk;
    round.rivalStreak = 0;
    round.taunt = STUCK_QUIPS[Math.floor(random() * STUCK_QUIPS.length)];
    const fresh = restartChain(round, random);
    return {
      played: false,
      word: null,
      points: 0,
      feedback: {
        kind: 'good',
        text: `RIV IS STUCK! No ${round.category.toLowerCase()} word starts with “${need.toUpperCase()}”. +${RIVAL.stuckBonus} at risk — ${fresh}`,
      },
    };
  }

  if (random() < RIVAL.stallChance) {
    // STALL: RIV freezes for a beat and hands you a small bonus.
    round.atRisk += RIVAL.stallBonus;
    round.score = round.banked + round.atRisk;
    round.taunt = STALL_QUIPS[Math.floor(random() * STALL_QUIPS.length)];
    round.turn = 'you';
    return {
      played: false,
      word: null,
      points: 0,
      feedback: { kind: 'good', text: `RIV stalls! +${RIVAL.stallBonus} at risk for you. Your turn again.` },
    };
  }

  // RIV prefers a word the chain can continue from: it only dead-ends you
  // when no word it can play has a follower of its own. Among the words
  // that keep the chain alive it favours the ones with the most followers,
  // picking at random from the best three — a rival that plays well, not
  // one that kills the chain by accident.
  const withFollower = options.filter((w) => {
    const after = new Set(round.used);
    after.add(w);
    return candidates(round.category, needBigram(w), after).length > 0;
  });
  const pool = withFollower.length > 0 ? withFollower : options;
  const followersOf = (w) => {
    const after = new Set(round.used);
    after.add(w);
    return candidates(round.category, needBigram(w), after).length;
  };
  const ranked = [...pool].sort((a, b) => followersOf(b) - followersOf(a));
  const best = ranked.slice(0, 3);
  const word = best[Math.floor(random() * best.length)];
  let points = pointsFor(word, round.rivalStreak, round.level);
  let loop = false;
  if (needBigram(word) === needBigram(round.chain[0].word)) {
    points += LOOP_BONUS;
    loop = true;
  }
  round.chain.push({ word, by: 'rival' });
  round.used.add(word);
  round.rivalScore += points;
  round.rivalStreak += 1;
  round.rivalMoves += 1;
  round.plays += 1;
  round.taunt = TAUNTS[(round.rivalMoves - 1) % TAUNTS.length];
  round.bestChain = Math.max(round.bestChain, round.chain.length);
  if (round.chain.length === round.bestChain) round.bestChainWords = round.chain.map((l) => l.word);
  if (levelFor(round.plays) > round.level) round.level = levelFor(round.plays);
  round.turn = 'you';
  const feedback = loop
    ? { kind: 'info', text: `RIV loops the chain with “${word}”! +${points} for RIV.` }
    : { kind: 'info', text: `RIV plays “${word}”. +${points} for RIV.` };
  checkDuelEnd(round);
  return { played: true, word, points, feedback };
}

/** Restart the shared chain on a fresh seed after RIV is stuck. Keeps the
 * scores; resets the streaks and the WILD. Returns a short description. */
function restartChain(round, random) {
  const openers = seedableWords(round.category, round.used);
  const pool = openers.length > 0
    ? openers
    : WORDS[round.category].filter((w) => !round.used.has(w));
  if (pool.length === 0) return 'no fresh word left';
  const seed = pool[Math.floor(random() * pool.length)];
  round.chain = [{ word: seed, by: 'seed' }];
  round.used = new Set([seed]);
  round.streak = 0;
  round.wildLeft = 1;
  round.wildArmed = false;
  round.turn = 'you';
  return `a fresh start: “${seed}”`;
}
