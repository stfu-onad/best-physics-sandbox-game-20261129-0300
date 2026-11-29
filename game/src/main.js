// TUMBLEWORKS entry point: fixed-timestep loop, HUD wiring, shot mode.
// In shot mode (?shot=start|play|bridge|end) the scene is staged once and
// window.__shotReady is set so the screenshot driver can capture it.
import { ARENA, CHALLENGES, PHYSICS } from './config.js';
import { createGame, resetGame, scoreImpacts, checkWin } from './world.js';
import { stepWorld } from './physics.js';
import { drawWorld, drawGhost } from './render.js';
import { createInput } from './input.js';
import { parseShotParams, stageShot } from './shots.js';
import { playBoom, playChime, playThud, setSoundEnabled, toggleSound } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const partsEl = document.getElementById('parts');
const clockEl = document.getElementById('clock');
const bannerEl = document.getElementById('banner');
const gravityBtn = document.getElementById('gravityBtn');
const windBtn = document.getElementById('windBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const soundBtn = document.getElementById('soundBtn');

const { shot, seed } = parseShotParams(window.location.search);
const shotMode = shot !== '';

let game;
let stagedBanner = '';
if (shotMode) {
  const staged = stageShot(shot, seed);
  game = staged.game;
  stagedBanner = staged.banner;
  // A staged scene never simulates further: the screenshot is the staged frame.
} else {
  game = createGame('free', seed);
}
let paused = shotMode;
let gravityMoon = false;
let windOn = false;
let soundOn = true;
let lastBoomAt = 0;

const input = createInput(game, canvas, {
  onChallenge(id) { resetGame(game, id, seed); syncChallengeButtons(id); hideBanner(); },
  onPause() { togglePause(); },
  onReset() { resetGame(game, game.challenge, seed); hideBanner(); },
  onGravity() { toggleGravity(); },
  onWind() { toggleWind(); },
  onSound() { toggleSoundBtn(); },
});

function syncChallengeButtons(id) {
  document.querySelectorAll('#challenges button').forEach((b) => b.classList.toggle('active', b.dataset.challenge === id));
}

function showBanner(big, small) {
  bannerEl.innerHTML = '';
  bannerEl.appendChild(document.createTextNode(big));
  if (small) {
    const s = document.createElement('small');
    s.textContent = small;
    bannerEl.appendChild(s);
  }
  bannerEl.classList.remove('hidden');
}

function hideBanner() { bannerEl.classList.add('hidden'); }

function togglePause() {
  paused = !paused;
  pauseBtn.innerHTML = paused ? '&#9654; Resume' : '&#10074;&#10074; Pause';
}

function toggleGravity() {
  gravityMoon = !gravityMoon;
  game.world.gravity = gravityMoon ? ARENA.gravityMoon : ARENA.gravityEarth;
  gravityBtn.innerHTML = gravityMoon ? '&#127769; Moon' : '&#127758; Earth';
}

function toggleWind() {
  windOn = !windOn;
  game.world.wind = windOn ? 320 : 0;
  windBtn.textContent = windOn ? '💨 Wind on' : '🍃 Wind off';
}

function toggleSoundBtn() {
  soundOn = toggleSound();
  soundBtn.textContent = soundOn ? '🔊 Sound' : '🔇 Muted';
}

gravityBtn.addEventListener('click', toggleGravity);
windBtn.addEventListener('click', toggleWind);
pauseBtn.addEventListener('click', togglePause);
resetBtn.addEventListener('click', () => { resetGame(game, game.challenge, seed); hideBanner(); });
soundBtn.addEventListener('click', toggleSoundBtn);
setSoundEnabled(true);

let lastTime = performance.now();
let accumulator = 0;
let elapsed = 0;
let lastThudAt = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  if (!paused) {
    accumulator += dt;
    while (accumulator >= PHYSICS.step) {
      accumulator -= PHYSICS.step;
      elapsed += PHYSICS.step;
      game.elapsed = elapsed;
      input.updateGrab();
      stepWorld(game.world, PHYSICS.step);
      scoreImpacts(game);
      if (checkWin(game)) {
        playChime();
        showBanner('GOAL!', game.winText + '  +' + game.score + ' pts — ' + CHALLENGES[game.challenge].name);
      }
    }
    // Sound effects for fresh impacts and explosions.
    const recent = game.world.impacts.filter((h) => h.time > game.world.time - 0.06);
    for (const hit of recent) {
      if (hit.boom && hit.time !== lastBoomAt) { lastBoomAt = hit.time; playBoom(); }
      else if (!hit.boom && now - lastThudAt > 120) { lastThudAt = now; playThud(Math.min(1, hit.energy / 90000)); }
    }
  }
  drawWorld(ctx, game, game.world.time);
  drawGhost(ctx, input.state.ghost);
  scoreEl.textContent = 'Score ' + game.score;
  partsEl.textContent = 'Parts ' + game.world.bodies.filter((b) => !b.fixed).length;
  const mins = Math.floor(elapsed / 60), secs = Math.floor(elapsed % 60);
  clockEl.textContent = String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

if (shotMode) {
  // Staged scene: draw once, then signal the screenshot driver.
  if (stagedBanner) showBanner(stagedBanner, game.winText || 'TUMBLEWORKS');
  drawWorld(ctx, game, game.world.time);
  drawGhost(ctx, input.state.ghost);
  scoreEl.textContent = 'Score ' + game.score;
  partsEl.textContent = 'Parts ' + game.world.bodies.filter((b) => !b.fixed).length;
  window.__shotReady = true;
  window.__shotScreen = shot;
}
