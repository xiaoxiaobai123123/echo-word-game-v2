// ECHO DUEL rendering: one DOM update per state change, nothing else.
// Every screen is in index.html; this module only shows one and fills it.

import { BEST_KEY, PLAYS_TARGET, RIVAL_NAME } from './config.js';
import { clockFor, needBigram } from './game.js';

const $ = (id) => document.getElementById(id);

export function showScreen(name) {
  for (const s of ['start', 'play', 'end']) {
    $(`screen-${s}`).classList.toggle('hidden', s !== name);
  }
}

export function renderStart(best) {
  showScreen('start');
  $('best-line').textContent = best > 0 ? `Your best duel so far: ${best} points.` : 'No duels played yet — your best score will live here.';
}

export function renderPlay(round, secondsLeft) {
  showScreen('play');
  $('hud-banked').textContent = round.banked;
  $('hud-risk').textContent = round.atRisk;
  $('hud-rival').textContent = round.rivalScore;
  $('hud-streak').textContent = round.streak;
  $('hud-level').textContent = round.level;
  $('hud-words').textContent = `${round.plays}/${PLAYS_TARGET}`;
  $('hud-lives').textContent = '♥'.repeat(round.lives) + '♡'.repeat(3 - round.lives);
  $('category-name').textContent = round.category;
  $('rival-taunt').textContent = `“${round.taunt}”`;
  $('rival-taunt').classList.toggle('thinking', round.turn === 'rival');
  const chainEl = $('chain');
  chainEl.innerHTML = '';
  round.chain.forEach((link, i) => {
    const chip = document.createElement('span');
    chip.className = 'word' + (i === 0 ? ' seed' : '') + (link.by === 'rival' ? ' rival' : link.by === 'you' ? ' you' : '');
    chip.textContent = link.word;
    chainEl.appendChild(chip);
  });
  const last = round.chain[round.chain.length - 1].word;
  $('need-bigram').textContent = round.wildArmed
    ? needBigram(last).slice(-1).toUpperCase() + ' (WILD)'
    : needBigram(last).toUpperCase();
  document.getElementById('btn-wild').textContent = round.wildArmed ? 'WILD armed!' : `WILD ×${round.wildLeft}`;
  document.getElementById('btn-bank').disabled = round.turn !== 'you' || round.atRisk <= 0;
  const total = clockFor(round.level);
  const bar = $('timer-bar');
  bar.style.width = `${Math.max(0, (secondsLeft / total) * 100)}%`;
  bar.style.background = secondsLeft <= 5 ? '#f87171' : '#4ade80';
  $('turn-note').textContent = round.over
    ? 'Duel over.'
    : round.turn === 'rival'
      ? `${RIVAL_NAME} is thinking…`
      : 'Your turn — type a word.';
  setFeedback(round.lastFeedback);
}

export function setFeedback(feedback) {
  const el = $('feedback');
  el.textContent = feedback.text;
  el.className = `feedback ${feedback.kind}`;
  $('status').textContent = feedback.text;
}

export function renderEnd(round) {
  showScreen('end');
  const headline = round.verdict === 'you'
    ? 'YOU OUTWORDED RIV!'
    : round.verdict === 'rival'
      ? 'RIV WINS THIS DUEL'
      : 'A DEAD HEAT';
  $('end-headline').textContent = headline;
  $('end-score').textContent = `${round.score} — ${round.rivalScore}`;
  $('end-summary').textContent =
    `You ${round.score} · RIV ${round.rivalScore} · Banked ${round.banked} · ${round.plays} words played · Best chain ${round.bestChain} words · Level ${round.level} reached.`;
  $('end-chain').textContent = (round.bestChainWords || round.chain.map((l) => l.word)).join(' → ');
  const best = Math.max(bestScore(), round.score);
  $('end-best').textContent = `Best duel ever: ${best} points.`;
}

export function bestScore() {
  return Number(localStorage.getItem(BEST_KEY) || 0);
}

export function saveBest(score) {
  if (score > bestScore()) localStorage.setItem(BEST_KEY, String(score));
}
