// TUMBLEWORKS world: challenge scenes, spawning, scoring and win checks.
// Each challenge builds its own arena from static ground plus parts.
import { ARENA, MATERIALS, SCORE } from './config.js';
import { addBody, createWorld, explodeBomb, makeBox, makeCircle, makePinJoint, makeStaticBox } from './physics.js';
import { makeRng, range, jitter } from './rng.js';

export function groundPieces(world) {
  addBody(world, makeStaticBox(ARENA.width / 2, ARENA.floorY + 40, ARENA.width, 80, 'stone'));
}

export function spawnBall(world, x, y, material = 'rubber') {
  return addBody(world, makeCircle(x, y, 24, material));
}

export function spawnCrate(world, x, y, material = 'wood', size = 52) {
  return addBody(world, makeBox(x, y, size, size, material, jitter(Math.random, 0.03)));
}

export function spawnPlank(world, x, y, len = 150, angle = 0) {
  return addBody(world, makeBox(x, y, len, 16, 'wood', angle));
}

export function spawnWheel(world, x, y) {
  return addBody(world, makeCircle(x, y, 30, 'steel'));
}

export function spawnSand(world, x, y, count = 14) {
  const made = [];
  for (let i = 0; i < count; i++) {
    const b = makeCircle(x + jitter(Math.random, 14), y + jitter(Math.random, 8), 5 + Math.random() * 3, 'sand');
    if (addBody(world, b)) made.push(b);
  }
  return made;
}

export function spawnBomb(world, x, y) {
  const b = makeCircle(x, y, 22, 'bomb');
  return addBody(world, b);
}

export function buildFreePlay(world, rng) {
  groundPieces(world);
  // A starter tower on the left, a plank ramp, a ball and a wheel ready to roll.
  const tx = 330;
  for (let row = 0; row < 4; row++) {
    const n = 4 - row;
    for (let i = 0; i < n; i++) {
      addBody(world, makeBox(tx + (i - (n - 1) / 2) * 56, ARENA.floorY - 26 - row * 54, 52, 52, row === 3 ? 'glass' : 'wood'));
    }
  }
  addBody(world, makeBox(330, ARENA.floorY - 26 - 4 * 54, 52, 52, 'target'));
  // A flat plank bridge resting on two crates — stable, ready to roll on.
  addBody(world, makeBox(480, ARENA.floorY - 26, 52, 52, 'wood'));
  addBody(world, makeBox(640, ARENA.floorY - 26, 52, 52, 'wood'));
  addBody(world, makeBox(560, ARENA.floorY - 60, 200, 16, 'wood', 0));
  spawnBall(world, 900, 300, 'rubber');
  spawnWheel(world, 1010, ARENA.floorY - 30);
  spawnCrate(world, 1120, ARENA.floorY - 26, 'stone');
  spawnSand(world, 180, 200, 12);
  return { target: null };
}

export function buildTower(world, rng) {
  groundPieces(world);
  // Platform on stilts, red TARGET crate balanced on top.
  addBody(world, makeStaticBox(330, ARENA.floorY - 150, 240, 18, 'steel'));
  addBody(world, makeStaticBox(240, ARENA.floorY - 75, 16, 150, 'steel'));
  addBody(world, makeStaticBox(420, ARENA.floorY - 75, 16, 150, 'steel'));
  const stack = [];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3 - row; i++) {
      const b = makeBox(330 + (i - (2 - row) / 2) * 56, ARENA.floorY - 178 - row * 54, 52, 52, 'wood');
      addBody(world, b); stack.push(b);
    }
  }
  const target = makeBox(330, ARENA.floorY - 178 - 3 * 54, 52, 52, 'target');
  addBody(world, target);
  spawnBall(world, 900, 260, 'rubber');
  spawnWheel(world, 1050, ARENA.floorY - 30);
  spawnBomb(world, 1150, ARENA.floorY - 22);
  spawnCrate(world, 760, ARENA.floorY - 26, 'stone');
  return { target, stack };
}

export function buildBridge(world, rng) {
  groundPieces(world);
  // A gap in the floor: replace the middle ground with two ledges and a pit.
  world.bodies = world.bodies.filter((b) => !b.fixed);
  const ledgeLeft = makeStaticBox(280, ARENA.floorY + 40, 560, 80, 'stone');
  const ledgeRight = makeStaticBox(1000, ARENA.floorY + 40, 560, 80, 'stone');
  addBody(world, ledgeLeft);
  addBody(world, ledgeRight);
  addBody(world, makeStaticBox(640, ARENA.floorY + 200, 160, 300, 'stone'));
  // Flag on the far ledge.
  const flag = { x: 1060, y: ARENA.floorY, kind: 'flag' };
  // A starter plank bolted across the gap: it rests on both ledges, pinned
  // at each end with two bolts so the bolts hold its angle as well as its place.
  const p1 = makeBox(640, ARENA.floorY - 8, 220, 16, 'wood', 0);
  addBody(world, p1);
  world.joints.push(makePinJoint(ledgeLeft, p1, 280, -48, -125, 0));
  world.joints.push(makePinJoint(ledgeLeft, p1, 280, -48, -75, 0));
  world.joints.push(makePinJoint(ledgeRight, p1, -280, -48, 75, 0));
  world.joints.push(makePinJoint(ledgeRight, p1, -280, -48, 125, 0));
  // A spare plank lying on the near ledge for the player to extend with.
  addBody(world, makeBox(300, ARENA.floorY - 10, 180, 16, 'wood', 0.04));
  spawnBall(world, 200, ARENA.floorY - 60, 'rubber');
  spawnWheel(world, 470, ARENA.floorY - 30);
  spawnCrate(world, 120, ARENA.floorY - 26, 'wood');
  return { flag, gapX: [560, 720] };
}

export function buildStar(world, rng) {
  groundPieces(world);
  // A golden star floats high; a crane arm and loose parts below.
  const star = { x: 880, y: 170, kind: 'star', r: 42, taken: false };
  addBody(world, makeStaticBox(180, ARENA.floorY - 220, 20, 440, 'steel'));
  addBody(world, makeStaticBox(300, ARENA.floorY - 420, 260, 16, 'steel', 0.12));
  const rope = makeBox(420, ARENA.floorY - 360, 14, 120, 'steel');
  addBody(world, rope);
  spawnBall(world, 420, ARENA.floorY - 260, 'rubber');
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3; i++) {
      addBody(world, makeBox(700 + i * 56, ARENA.floorY - 26 - row * 54, 52, 52, row === 2 ? 'glass' : 'wood'));
    }
  }
  spawnWheel(world, 1020, ARENA.floorY - 30);
  spawnBomb(world, 1120, ARENA.floorY - 22);
  spawnCrate(world, 560, ARENA.floorY - 26, 'stone');
  return { star };
}

export const BUILDERS = { free: buildFreePlay, tower: buildTower, bridge: buildBridge, star: buildStar };

export function createGame(challenge = 'free', seed = 1) {
  const rng = makeRng(seed);
  const world = createWorld();
  const scene = BUILDERS[challenge] ? BUILDERS[challenge](world, rng) : buildFreePlay(world, rng);
  return {
    world, challenge, scene, seed,
    score: 0, scoredImpacts: 0, won: false, winText: '',
    elapsed: 0, confetti: [],
  };
}

export function resetGame(game, challenge, seed = 1) {
  const fresh = createGame(challenge, seed);
  Object.assign(game, fresh);
}

export function scoreImpacts(game) {
  const world = game.world;
  let gained = 0;
  for (const hit of world.impacts) {
    if (hit.counted) continue;
    hit.counted = true;
    gained += Math.round(hit.energy * 0.002 * SCORE.impactPerJoule);
    if (hit.boom) gained += 40;
  }
  game.score += gained;
  return gained;
}

export function checkWin(game) {
  if (game.won) return false;
  const { challenge, scene, world } = game;
  if (challenge === 'tower' && scene.target) {
    if (scene.target.y > ARENA.floorY - 40 || Math.abs(scene.target.x - 330) > 260) {
      game.won = true;
      game.winText = 'TARGET TOPPLED!';
      game.score += SCORE.towerBonus;
      return true;
    }
  }
  if (challenge === 'bridge' && scene.flag) {
    for (const b of world.bodies) {
      if (!b.fixed && b.shape === 'circle' && b.material === 'rubber' && Math.hypot(b.x - scene.flag.x, b.y - scene.flag.y) < 70) {
        game.won = true;
        game.winText = 'FLAG REACHED!';
        game.score += SCORE.bridgeBonus;
        return true;
      }
    }
  }
  if (challenge === 'star' && scene.star && !scene.star.taken) {
    for (const b of world.bodies) {
      if (!b.fixed && Math.hypot(b.x - scene.star.x, b.y - scene.star.y) < scene.star.r + 26) {
        scene.star.taken = true;
        game.won = true;
        game.winText = 'STAR REACHED!';
        game.score += SCORE.starBonus;
        burstConfetti(game, scene.star.x, scene.star.y);
        return true;
      }
    }
  }
  return false;
}

export function burstConfetti(game, x, y) {
  const colors = ['#ffd23e', '#ff5a4e', '#6ee7ff', '#7dff8a', '#ff9ad5', '#ffffff'];
  for (let i = 0; i < 120; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 120 + Math.random() * 460;
    game.world.particles.push({
      kind: 'confetti', x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 220,
      life: 1.2 + Math.random() * 1.4, max: 2.6,
      size: 4 + Math.random() * 6,
      color: colors[i % colors.length],
      spin: Math.random() * 10 - 5,
    });
  }
}

export function sandCount(world) {
  return world.bodies.filter((b) => b.material === 'sand').length;
}
