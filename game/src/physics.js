// TUMBLEWORKS physics engine: a small rigid-body solver written from scratch.
// Circles and oriented boxes, SAT collision, pin joints, gravity, wind,
// friction, restitution and angular impulse. No libraries, no network.
import { MATERIALS, PHYSICS } from './config.js';

let nextId = 1;

export function makeCircle(x, y, radius, material) {
  const m = MATERIALS[material] || MATERIALS.wood;
  const mass = m.density * Math.PI * radius * radius;
  return {
    id: nextId++, shape: 'circle', x, y, vx: 0, vy: 0, angle: 0, angVel: 0,
    radius, w: 0, h: 0, material,
    mass, invMass: mass > 0 ? 1 / mass : 0,
    inertia: 0.5 * mass * radius * radius,
    restitution: m.restitution, friction: m.friction,
    fixed: false, dead: false, fuse: material === 'bomb' ? PHYSICS.bombFuse : 0,
    spin: 0, sleeping: 0,
  };
}

export function makeBox(x, y, w, h, material, angle = 0) {
  const m = MATERIALS[material] || MATERIALS.wood;
  const mass = m.density * w * h;
  return {
    id: nextId++, shape: 'box', x, y, vx: 0, vy: 0, angle, angVel: 0,
    radius: 0, w, h, material,
    mass, invMass: mass > 0 ? 1 / mass : 0,
    inertia: (mass * (w * w + h * h)) / 12,
    restitution: m.restitution, friction: m.friction,
    fixed: false, dead: false, fuse: 0, spin: 0, sleeping: 0,
  };
}

export function makeStaticBox(x, y, w, h, material = 'stone') {
  const b = makeBox(x, y, w, h, material);
  b.fixed = true; b.invMass = 0; b.inertia = 0; b.mass = Infinity;
  return b;
}

export function makePinJoint(bodyA, bodyB, ax, ay, bx, by) {
  const dx = (bodyB.x + bx) - (bodyA.x + ax);
  const dy = (bodyB.y + by) - (bodyA.y + ay);
  return { a: bodyA, b: bodyB, ax, ay, bx, by, rest: Math.hypot(dx, dy) || 1 };
}

export function createWorld() {
  return {
    bodies: [], joints: [], particles: [], gravity: 1500, wind: 0,
    time: 0, impacts: [], shake: 0, flash: 0,
  };
}

export function addBody(world, body) {
  if (world.bodies.length >= PHYSICS.maxBodies) return null;
  world.bodies.push(body);
  return body;
}

export function removeBody(world, body) {
  body.dead = true;
}

function bodyVertices(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  return [
    { x: b.x + (-hw * c - -hh * s), y: b.y + (-hw * s + -hh * c) },
    { x: b.x + (hw * c - -hh * s), y: b.y + (hw * s + -hh * c) },
    { x: b.x + (hw * c - hh * s), y: b.y + (hw * s + hh * c) },
    { x: b.x + (-hw * c - hh * s), y: b.y + (-hw * s + hh * c) },
  ];
}

function boxAxes(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return [{ x: c, y: s }, { x: -s, y: c }];
}

function projectBox(verts, axis) {
  let lo = Infinity, hi = -Infinity;
  for (const v of verts) {
    const d = v.x * axis.x + v.y * axis.y;
    if (d < lo) lo = d; if (d > hi) hi = d;
  }
  return { lo, hi };
}

function pointInBox(b, px, py) {
  const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
  const dx = px - b.x, dy = py - b.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  return Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2;
}

// Contact point from the vertices that actually overlap: the average of
// each box's corners found inside the other box. (The midpoint of the two
// centres is wrong here — for a crate on the wide floor it sits far from
// the crate and its torque spins the crate over.)
function boxContactPoint(a, b, va, vb) {
  const pts = [];
  for (const v of va) if (pointInBox(b, v.x, v.y)) pts.push(v);
  for (const v of vb) if (pointInBox(a, v.x, v.y)) pts.push(v);
  if (pts.length > 0) {
    let px = 0, py = 0;
    for (const p of pts) { px += p.x; py += p.y; }
    return { px: px / pts.length, py: py / pts.length };
  }
  const ca = closestPointOnBox(a, b.x, b.y);
  const cb = closestPointOnBox(b, a.x, a.y);
  return { px: (ca.x + cb.x) / 2, py: (ca.y + cb.y) / 2 };
}

function closestPointOnBox(b, px, py) {
  const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
  const dx = px - b.x, dy = py - b.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  const cx = Math.max(-b.w / 2, Math.min(b.w / 2, lx));
  const cy = Math.max(-b.h / 2, Math.min(b.h / 2, ly));
  const wc = Math.cos(b.angle), ws = Math.sin(b.angle);
  return { x: b.x + cx * wc - cy * ws, y: b.y + cx * ws + cy * wc, localX: lx, localY: ly, clampedX: cx, clampedY: cy };
}

// Returns a contact {nx, ny, depth, px, py} or null.
function collide(a, b) {
  if (a.shape === 'circle' && b.shape === 'circle') {
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy), r = a.radius + b.radius;
    if (d >= r || d === 0) return null;
    return { nx: dx / d, ny: dy / d, depth: r - d, px: (a.x + b.x) / 2, py: (a.y + b.y) / 2 };
  }
  if (a.shape === 'circle' && b.shape === 'box') {
    const cp = closestPointOnBox(b, a.x, a.y);
    const dx = a.x - cp.x, dy = a.y - cp.y;
    const d = Math.hypot(dx, dy);
    if (d >= a.radius) return null;
    if (d < 0.001) {
      // Centre inside the box: push out along the shallowest face.
      const ex = b.w / 2 - Math.abs(cp.localX), ey = b.h / 2 - Math.abs(cp.localY);
      const c = Math.cos(b.angle), s = Math.sin(b.angle);
      if (ex < ey) {
        const sx = cp.localX >= 0 ? 1 : -1;
        return { nx: -sx * c, ny: -sx * s, depth: ex + a.radius, px: cp.x, py: cp.y };
      }
      const sy = cp.localY >= 0 ? 1 : -1;
      return { nx: sy * s, ny: -sy * c, depth: ey + a.radius, px: cp.x, py: cp.y };
    }
    return { nx: -dx / d, ny: -dy / d, depth: a.radius - d, px: cp.x, py: cp.y };
  }
  if (a.shape === 'box' && b.shape === 'circle') {
    const c = collide(b, a);
    if (!c) return null;
    return { nx: -c.nx, ny: -c.ny, depth: c.depth, px: c.px, py: c.py };
  }
  // Box vs box: SAT over both boxes' axes.
  const va = bodyVertices(a), vb = bodyVertices(b);
  const axes = [...boxAxes(a), ...boxAxes(b)];
  let bestDepth = Infinity, bestAxis = null;
  for (const axis of axes) {
    const pa = projectBox(va, axis), pb = projectBox(vb, axis);
    const overlap = Math.min(pa.hi, pb.hi) - Math.max(pa.lo, pb.lo);
    if (overlap <= 0) return null;
    if (overlap < bestDepth) { bestDepth = overlap; bestAxis = axis; }
  }
  let nx = bestAxis.x, ny = bestAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
  const cp = boxContactPoint(a, b, va, vb);
  return { nx, ny, depth: bestDepth, px: cp.px, py: cp.py };
}

function applyImpulse(body, ix, iy, px, py) {
  if (body.fixed || body.invMass === 0) return;
  body.vx += ix * body.invMass;
  body.vy += iy * body.invMass;
  const rx = px - body.x, ry = py - body.y;
  const torque = rx * iy - ry * ix;
  if (body.inertia > 0) body.angVel += torque / body.inertia;
}

function resolveContact(world, a, b, contact) {
  const { nx, ny, depth, px, py } = contact;
  const totalInv = a.invMass + b.invMass;
  if (totalInv === 0) return;
  // Positional correction (split by inverse mass).
  const correction = Math.max(depth - 0.5, 0) * 0.8;
  const cx = (nx * correction) / totalInv, cy = (ny * correction) / totalInv;
  if (!a.fixed) { a.x -= cx * a.invMass; a.y -= cy * a.invMass; }
  if (!b.fixed) { b.x += cx * b.invMass; b.y += cy * b.invMass; }
  // Relative velocity at the contact point.
  const rax = px - a.x, ray = py - a.y, rbx = px - b.x, rby = py - b.y;
  const avx = a.vx - a.angVel * ray, avy = a.vy + a.angVel * rax;
  const bvx = b.vx - b.angVel * rby, bvy = b.vy + b.angVel * rbx;
  const rvx = bvx - avx, rvy = bvy - avy;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return;
  const restitution = Math.max(a.restitution, b.restitution);
  const rest = vn < -90 ? restitution : 0;
  const raCn = rax * ny - ray * nx, rbCn = rbx * ny - rby * nx;
  const massSum = totalInv
    + (a.inertia > 0 ? (raCn * raCn) / a.inertia : 0)
    + (b.inertia > 0 ? (rbCn * rbCn) / b.inertia : 0);
  const jn = (-(1 + rest) * vn) / massSum;
  applyImpulse(a, -jn * nx, -jn * ny, px, py);
  applyImpulse(b, jn * nx, jn * ny, px, py);
  // Friction along the tangent.
  const tx = -ny, ty = nx;
  const vt = rvx * tx + rvy * ty;
  const mu = Math.sqrt(a.friction * b.friction);
  const raCt = rax * ty - ray * tx, rbCt = rbx * ty - rby * tx;
  const massSumT = totalInv
    + (a.inertia > 0 ? (raCt * raCt) / a.inertia : 0)
    + (b.inertia > 0 ? (rbCt * rbCt) / b.inertia : 0);
  let jt = -vt / massSumT;
  jt = Math.max(-mu * jn, Math.min(mu * jn, jt));
  applyImpulse(a, -jt * tx, -jt * ty, px, py);
  applyImpulse(b, jt * tx, jt * ty, px, py);
  // Score-worthy impact: record the energy of hard hits.
  const energy = Math.abs(vn) * jn;
  if (energy > 26000) {
    world.impacts.push({ x: px, y: py, energy, time: world.time });
  }
}

function solveJoints(world) {
  for (let iter = 0; iter < PHYSICS.iterations; iter++) {
    for (const j of world.joints) {
      const a = j.a, b = j.b;
      if (a.dead || b.dead) continue;
      const ax = a.x + (j.ax * Math.cos(a.angle) - j.ay * Math.sin(a.angle));
      const ay = a.y + (j.ax * Math.sin(a.angle) + j.ay * Math.cos(a.angle));
      const bx = b.x + (j.bx * Math.cos(b.angle) - j.by * Math.sin(b.angle));
      const by = b.y + (j.bx * Math.sin(b.angle) + j.by * Math.cos(b.angle));
      const dx = bx - ax, dy = by - ay;
      const d = Math.hypot(dx, dy) || 0.0001;
      const diff = (d - j.rest) / d;
      const totalInv = a.invMass + b.invMass;
      if (totalInv === 0) continue;
      const k = 0.5 * diff;
      if (!a.fixed) { a.x += dx * k * (a.invMass / totalInv); a.y += dy * k * (a.invMass / totalInv); }
      if (!b.fixed) { b.x -= dx * k * (b.invMass / totalInv); b.y -= dy * k * (b.invMass / totalInv); }
    }
  }
}

export function explodeBomb(world, bomb) {
  if (bomb.dead) return;
  bomb.dead = true;
  world.flash = 0.25;
  world.shake = 14;
  const R = PHYSICS.bombRadius;
  for (const b of world.bodies) {
    if (b === bomb || b.dead || b.fixed) continue;
    const dx = b.x - bomb.x, dy = b.y - bomb.y;
    const d = Math.hypot(dx, dy);
    if (d > R + 40) continue;
    const fall = 1 - Math.min(d / R, 1);
    const power = PHYSICS.bombPower * fall + 180;
    const nx = d > 1 ? dx / d : 0, ny = d > 1 ? dy / d : -1;
    b.vx += nx * power * b.invMass * 60;
    b.vy += (ny * power - 260 * fall) * b.invMass * 60;
    b.angVel += (Math.random() - 0.5) * 14;
  }
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 120 + Math.random() * 420;
    world.particles.push({
      kind: 'debris', x: bomb.x, y: bomb.y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 160,
      life: 0.5 + Math.random() * 0.5, max: 1,
      size: 3 + Math.random() * 5, color: Math.random() < 0.5 ? '#ff9a3c' : '#5a5a68',
    });
  }
  world.impacts.push({ x: bomb.x, y: bomb.y, energy: 90000, time: world.time, boom: true });
}

// Half-extents of a body along the world axes: a circle's radius, or a
// box's rotated half-size. (Using half the longest side here once teleported
// a 220px plank to y=610 the moment it rested on the floor.)
function bodyExtents(b) {
  if (b.shape === 'circle') return { hx: b.radius, hy: b.radius };
  const c = Math.abs(Math.cos(b.angle)), s = Math.abs(Math.sin(b.angle));
  return { hx: (b.w * c + b.h * s) / 2, hy: (b.w * s + b.h * c) / 2 };
}

export function stepWorld(world, dt) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 40);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);
  const sub = PHYSICS.substeps;
  const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    for (const b of world.bodies) {
      if (b.dead || b.fixed) continue;
      b.vy += world.gravity * h;
      b.vx += world.wind * h;
      b.vx *= (1 - 0.02 * h * 60);
      b.angVel *= (1 - 0.05 * h * 60);
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.angle += b.angVel * h;
      if (b.fuse > 0) {
        b.fuse -= h;
        if (b.fuse <= 0) explodeBomb(world, b);
      }
      // Arena walls: keep everything inside the canvas.
      const { hx, hy } = bodyExtents(b);
      if (b.x < hx) { b.x = hx; b.vx = Math.abs(b.vx) * b.restitution; }
      if (b.x > 1280 - hx) { b.x = 1280 - hx; b.vx = -Math.abs(b.vx) * b.restitution; }
      if (b.y < hy) { b.y = hy; b.vy = Math.abs(b.vy) * b.restitution; }
      if (b.y > 720 - hy) { b.y = 720 - hy; b.vy = -Math.abs(b.vy) * b.restitution; b.angVel *= 0.7; }
    }
    const live = world.bodies.filter((b) => !b.dead);
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i], b = live[j];
        if (a.fixed && b.fixed) continue;
        // Cheap broadphase: bounding circles.
        const ra = a.shape === 'circle' ? a.radius : Math.hypot(a.w, a.h) / 2;
        const rb = b.shape === 'circle' ? b.radius : Math.hypot(b.w, b.h) / 2;
        if (Math.abs(a.x - b.x) > ra + rb || Math.abs(a.y - b.y) > ra + rb) continue;
        const contact = collide(a, b);
        if (contact) resolveContact(world, a, b, contact);
      }
    }
    solveJoints(world);
  }
  // Bomb fuse triggers on hard impact too.
  for (const b of world.bodies) {
    if (!b.dead && b.material === 'bomb' && b.fuse > 0) {
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 700) explodeBomb(world, b);
    }
  }
  // Particles: simple gravity, fade out.
  for (const p of world.particles) {
    p.vy += 900 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  world.bodies = world.bodies.filter((b) => !b.dead);
  world.joints = world.joints.filter((j) => !j.a.dead && !j.b.dead);
  // Keep impact history short.
  if (world.impacts.length > 40) world.impacts = world.impacts.slice(-40);
}
