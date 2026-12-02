'use strict';

const byId = id => document.getElementById(id);
const question = byId('questionView');
const accepted = byId('celebrationView');
const declined = byId('declinedView');
const plans = [...document.querySelectorAll('[data-plan]')];
const answer = byId('answerText');
const manualCopy = byId('manualCopy');
const copyStatus = byId('copyFeedbackMsg');
const mode = byId('toggleModeBtn');
const sound = byId('toggleSoundBtn');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = byId('confettiCanvas');
const context = canvas.getContext('2d');

let copyRequest = 0;
let audio;
let confettiFrame = 0;

function clearCopyFeedback() {
  copyRequest++;
  manualCopy.hidden = true;
  copyStatus.textContent = '';
}

function choosePlan(plan) {
  for (const option of plans) {
    option.setAttribute('aria-pressed', String(option === plan));
  }
  byId('selectedPlanDisplay').textContent = plan.dataset.plan;
  answer.value = `¡Hola James! Sí a tu invitación. Mi plan favorito es ${plan.dataset.plan}.`;
  clearCopyFeedback();
}

async function celebrateWithSound() {
  if (sound.getAttribute('aria-pressed') !== 'true') return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audio ??= new Audio();
    await audio.resume();
    if (accepted.hidden || sound.getAttribute('aria-pressed') !== 'true') return;
    [523.25, 659.25, 783.99].forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      const start = audio.currentTime + index * .09;
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(.08, start);
      volume.gain.exponentialRampToValueAtTime(.001, start + .35);
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + .36);
    });
  } catch {
    // El navegador puede bloquear el audio. La respuesta sigue disponible.
  }
}

function stopConfetti() {
  cancelAnimationFrame(confettiFrame);
  context?.clearRect(0, 0, canvas.width, canvas.height);
}

function celebrateWithConfetti() {
  if (reducedMotion.matches || !context) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ['#e11d48', '#db2777', '#f59e0b', '#16a34a'];
  const pieces = Array.from({ length: 85 }, (_, index) => ({
    x: Math.random() * canvas.width,
    delay: Math.random() * 650,
    speed: .2 + Math.random() * .5,
    color: colors[index % colors.length]
  }));
  const start = performance.now();

  function draw(now) {
    const elapsed = now - start;
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (elapsed >= 2400 || reducedMotion.matches) return;
    context.globalAlpha = Math.min(1, (2400 - elapsed) / 600);
    for (const piece of pieces) {
      context.fillStyle = piece.color;
      context.fillRect(piece.x, (elapsed - piece.delay) * piece.speed - 10, 6, 9);
    }
    context.globalAlpha = 1;
    confettiFrame = requestAnimationFrame(draw);
  }
  confettiFrame = requestAnimationFrame(draw);
}

function show(view) {
  stopConfetti();
  for (const section of [question, accepted, declined]) {
    section.hidden = section !== view;
  }
  view.querySelector('h1, h2').focus();
}

mode.addEventListener('click', () => {
  const enabled = mode.getAttribute('aria-pressed') === 'false';
  mode.setAttribute('aria-pressed', String(enabled));
  byId('devTerminalBox').hidden = !enabled;
  byId('modeText').textContent = enabled ? 'Modo Dev: ON' : 'Modo Dev: OFF';
});

sound.addEventListener('click', () => {
  const enabled = sound.getAttribute('aria-pressed') === 'false';
  sound.setAttribute('aria-pressed', String(enabled));
  byId('soundIcon').textContent = enabled ? '🔊' : '🔇';
});

byId('yesBtn').addEventListener('click', () => {
  show(accepted);
  celebrateWithConfetti();
  void celebrateWithSound();
});

byId('noBtn').addEventListener('click', () => show(declined));
for (const plan of plans) {
  plan.addEventListener('click', () => choosePlan(plan));
}

byId('copyTicketBtn').addEventListener('click', async () => {
  clearCopyFeedback();
  const request = copyRequest;
  try {
    await navigator.clipboard.writeText(answer.value);
    if (request === copyRequest) copyStatus.textContent = 'Respuesta copiada.';
  } catch {
    if (request !== copyRequest) return;
    copyStatus.textContent = 'Selecciona el texto y cópialo manualmente.';
    manualCopy.hidden = false;
    answer.focus();
    answer.select();
  }
});

for (const id of ['resetAppBtn', 'resetDeclinedBtn']) {
  byId(id).addEventListener('click', () => {
    choosePlan(plans[0]);
    show(question);
  });
}

choosePlan(plans[0]);
