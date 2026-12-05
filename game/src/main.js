// ECHO DUEL boot: owns the round, the clock, the rival's turns and the
// screen transitions. The duel alternates: you play a word, then RIV
// answers after a short beat. The clock only runs on your turn.
// ?shot=start|play|end&seed=N renders a fixed screenshot state instead.

import { bankPoints, clockFor, hint, newRound, passChain, submitAnswer, timeOut, armWild } from './game.js';
import { rivalMove } from './rival.js';
import { renderEnd, renderPlay, renderStart, saveBest, bestScore } from './render.js';
import { bindInput } from './input.js';
import { mulberry32, query } from './random.js';
import { shotState } from './shots.js';

let round = null;
let secondsLeft = 0;
let timer = null;
let rivalTimer = null;

function stopClock() {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}

function stopRival() {
  if (rivalTimer !== null) {
    clearTimeout(rivalTimer);
    rivalTimer = null;
  }
}

function startClock() {
  stopClock();
  secondsLeft = clockFor(round.level);
  timer = setInterval(() => {
    secondsLeft -= 0.2;
    if (secondsLeft <= 0) {
      stopClock();
      round.lastFeedback = timeOut(round);
      if (round.over) return endRound();
      renderPlay(round, secondsLeft);
      scheduleRival();
      return;
    }
    renderPlay(round, Math.max(0, secondsLeft));
  }, 200);
}

/** RIV answers after a short beat, then the clock restarts for you. */
function scheduleRival() {
  stopRival();
  rivalTimer = setTimeout(() => {
    rivalTimer = null;
    if (!round || round.over) return;
    const result = rivalMove(round, Math.random);
    round.lastFeedback = result.feedback;
    if (round.over) return endRound();
    renderPlay(round, clockFor(round.level));
    startClock();
  }, 900);
}

function startRound() {
  stopClock();
  stopRival();
  round = newRound(Math.random);
  renderPlay(round, clockFor(round.level));
  document.getElementById('answer').focus();
  startClock();
}

function endRound() {
  stopClock();
  stopRival();
  saveBest(round.score);
  renderEnd(round);
}

function applyFeedback(result) {
  round.lastFeedback = result.feedback;
  if (round.over) return endRound();
  if (round.turn === 'rival') {
    renderPlay(round, secondsLeft);
    scheduleRival();
    return;
  }
  secondsLeft = clockFor(round.level);
  stopClock();
  startClock();
  renderPlay(round, secondsLeft);
}

bindInput({
  start: () => startRound(),
  showRules: () => renderStart(bestScore()),
  submit: (value) => {
    if (!round || round.over || round.turn !== 'you') return;
    applyFeedback(submitAnswer(round, value));
  },
  bank: () => {
    if (!round || round.over) return;
    round.lastFeedback = bankPoints(round);
    renderPlay(round, secondsLeft);
  },
  hint: () => {
    if (!round || round.over) return;
    const result = hint(round);
    round.lastFeedback = { kind: result.word ? 'good' : 'info', text: result.text };
    renderPlay(round, secondsLeft);
  },
  wild: () => {
    if (!round || round.over) return;
    round.lastFeedback = armWild(round);
    renderPlay(round, secondsLeft);
  },
  pass: () => {
    if (!round || round.over) return;
    round.lastFeedback = passChain(round, Math.random);
    secondsLeft = clockFor(round.level);
    stopClock();
    startClock();
    renderPlay(round, secondsLeft);
  },
});

// Screenshot mode: a fixed state, no clock, no input needed.
const shot = query('shot');
if (shot) {
  const seed = Number(query('seed') || 1);
  const state = shotState(shot, mulberry32(seed));
  if (shot === 'start' || !state) {
    renderStart(bestScore());
  } else if (shot === 'play') {
    round = state.round;
    renderPlay(round, state.secondsLeft);
  } else {
    round = state.round;
    renderEnd(round);
  }
} else {
  renderStart(bestScore());
}
