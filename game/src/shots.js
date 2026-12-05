// ECHO DUEL screenshot states: ?shot=start|play|end&seed=N renders a
// fixed, fully-played state of the real game, so screenshots are true
// renders of the app's own code — never edited, composited or borrowed.
//   start: the title screen with the rules and the two twists.
//   play:  a duel in progress — the Actions chain ASK → SKATE → (RIV) → …,
//          points banked and at risk, RIV's score, a taunt in the bubble,
//          the clock half run down.
//   end:   the duel-over screen after that same round played to the
//          chain target: the verdict, both scores, the full chain.

import { bankPoints, newRound, passChain, submitAnswer } from './game.js';
import { rivalMove } from './rival.js';
import { candidates } from './words.js';

/** Play one of your turns with the first word that fits the bigram. */
function playFirstWord(round) {
  const last = round.chain[round.chain.length - 1].word;
  const need = last.slice(-2);
  const options = candidates(round.category, need, round.used);
  if (options.length === 0) return false;
  const result = submitAnswer(round, options[0]);
  round.lastFeedback = result.feedback;
  return result.ok;
}

/** Start a fresh duel fixed to Actions, seeded ASK, and play it forward
 * until `playsTarget` words have been played. Banks once mid-way so the
 * play shot shows both a banked pile and points at risk. A constant
 * random (0.5) keeps RIV from stalling mid-shot, so the chain always
 * alternates you / RIV on screen. */
function scriptedDuel(random, playsTarget) {
  const steady = () => 0.5;
  const round = newRound(random);
  round.category = 'Actions';
  round.chain = [{ word: 'ask', by: 'seed' }];
  round.used = new Set(['ask']);
  round.banked = 0;
  round.atRisk = 0;
  round.score = 0;
  round.streak = 0;
  round.lastFeedback = { kind: 'info', text: 'Your first word must start with “SK”.' };
  let banked = false;
  let guard = 0;
  while (round.plays < playsTarget && !round.over && guard++ < 100) {
    if (round.turn === 'you') {
      // Bank at the start of your turn, while it is still yours.
      if (!banked && round.atRisk > 0 && round.plays >= 4) {
        round.lastFeedback = bankPoints(round);
        banked = true;
      }
      if (!playFirstWord(round)) passChain(round, steady); // dead end: fresh start
    } else {
      const result = rivalMove(round, steady);
      round.lastFeedback = result.feedback;
    }
  }
  return round;
}

export function shotState(shot, random) {
  if (shot !== 'play' && shot !== 'end') return null;
  if (shot === 'play') {
    const round = scriptedDuel(random, 7);
    return { round, secondsLeft: 10 };
  }
  const round = scriptedDuel(random, 24);
  // Play on until the duel actually ends (word count, chain target, or
  // lives out). Same steady random: no stalls, so the chain alternates.
  const steady = () => 0.5;
  let guard = 0;
  while (!round.over && guard++ < 100) {
    if (round.turn === 'you') {
      if (!playFirstWord(round)) passChain(round, steady); // dead end: fresh start
    } else {
      const result = rivalMove(round, steady);
      round.lastFeedback = result.feedback;
    }
  }
  round.over = true;
  if (!round.verdict) {
    round.verdict = round.score > round.rivalScore ? 'you' : round.score < round.rivalScore ? 'rival' : 'draw';
  }
  return { round, secondsLeft: 0 };
}
