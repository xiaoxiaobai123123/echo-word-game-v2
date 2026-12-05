// ECHO DUEL input: keyboard typing in the answer box, plus the buttons.
// Enter submits, B banks, H hints, W arms WILD, P passes, ? re-opens the
// rules (start screen). Buttons work with the mouse too.

export function bindInput(handlers) {
  const form = document.getElementById('answer-form');
  const input = document.getElementById('answer');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    handlers.submit(input.value);
    input.value = '';
    input.focus();
  });
  document.getElementById('btn-bank').addEventListener('click', () => handlers.bank());
  document.getElementById('btn-hint').addEventListener('click', () => handlers.hint());
  document.getElementById('btn-wild').addEventListener('click', () => handlers.wild());
  document.getElementById('btn-pass').addEventListener('click', () => handlers.pass());
  document.getElementById('btn-how').addEventListener('click', () => handlers.showRules());
  document.getElementById('btn-start').addEventListener('click', () => handlers.start());
  document.getElementById('btn-again').addEventListener('click', () => handlers.start());
  document.addEventListener('keydown', (event) => {
    if (event.key === '?') handlers.showRules();
    if (document.activeElement === input) return;
    const key = event.key.toLowerCase();
    if (key === 'b') handlers.bank();
    if (key === 'h') handlers.hint();
    if (key === 'w') handlers.wild();
    if (key === 'p') handlers.pass();
    if (event.key === 'Enter' && document.activeElement === document.body) handlers.start();
  });
  input.addEventListener('input', () => {
    input.value = input.value.replace(/[^a-zA-Z]/g, '');
  });
}
