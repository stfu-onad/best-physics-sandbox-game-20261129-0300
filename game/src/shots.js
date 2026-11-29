// TUMBLEWORKS screenshot staging: deterministic scenes for ?shot=.
// Each scene builds a fresh game, steps the physics a fixed number of
// frames with a seeded RNG, then signals window.__shotReady.
//   start  — Free Play arena, tower + ramp + ball mid-flight (the cover)
//   play   — Topple Tower mid-collapse, bomb just detonated
//   bridge — Bridge Gap, plank bridge with a ball rolling across
//   end    — Reach the Star, star touched, confetti + GOAL banner
import { ARENA, PHYSICS } from './config.js';
import { createGame, spawnBall, spawnBomb, spawnCrate, spawnPlank, spawnWheel, burstConfetti } from './world.js';
import { stepWorld, makeBox, makeCircle, addBody, explodeBomb } from './physics.js';

function stepFrames(game, frames) {
  for (let i = 0; i < frames; i++) stepWorld(game.world, PHYSICS.step);
}

export function stageShot(shot, seed) {
  if (shot === 'start') {
    const game = createGame('free', seed);
    // A ball already in the air above the ramp, a wheel rolling in.
    const ball = spawnBall(game.world, 640, 420, 'rubber');
    ball.vx = 260; ball.vy = -320;
    const wheel = spawnWheel(game.world, 980, 560);
    wheel.vx = 180;
    stepFrames(game, 24);
    return { game, banner: '' };
  }
  if (shot === 'play') {
    const game = createGame('tower', seed);
    // Fling a ball at the tower, then detonate a bomb right beside it.
    const ball = spawnBall(game.world, 700, 480, 'rubber');
    ball.vx = -520; ball.vy = -180;
    stepFrames(game, 30);
    const bomb = game.world.bodies.find((b) => b.material === 'bomb');
    if (bomb) {
      bomb.x = 430; bomb.y = ARENA.floorY - 190; bomb.vx = 0; bomb.vy = 0;
      explodeBomb(game.world, bomb);
    }
    stepFrames(game, 55);
    return { game, banner: '' };
  }
  if (shot === 'bridge') {
    const game = createGame('bridge', seed);
    // Send the ball rolling across the bolted plank bridge.
    const ball = game.world.bodies.find((b) => b.material === 'rubber');
    if (ball) { ball.x = 480; ball.y = ARENA.floorY - 60; ball.vx = 320; ball.vy = -140; }
    const wheel = spawnWheel(game.world, 300, ARENA.floorY - 60);
    wheel.vx = 240;
    stepFrames(game, 30);
    return { game, banner: '' };
  }
  if (shot === 'end') {
    const game = createGame('star', seed);
    // A ball arcs up and touches the star; confetti bursts.
    const ball = spawnBall(game.world, 800, 380, 'rubber');
    ball.vx = 110; ball.vy = -900;
    stepFrames(game, 46);
    const star = game.scene.star;
    if (star && !star.taken) {
      star.taken = true;
      game.won = true;
      game.winText = 'STAR REACHED!';
      game.score += 750;
      burstConfetti(game, star.x, star.y);
    }
    stepFrames(game, 30);
    return { game, banner: 'GOAL!' };
  }
  const game = createGame('free', seed);
  return { game, banner: '' };
}

export function parseShotParams(search) {
  const q = new URLSearchParams(search);
  return {
    shot: q.get('shot') || '',
    seed: Number(q.get('seed') || 1) || 1,
  };
}
