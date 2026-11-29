// TUMBLEWORKS input: mouse + touch + keyboard.
// Grab drags a body with a spring, spawn tools place parts, Erase removes,
// Plank is dragged out to size. Buttons in the toolbar stay in sync.
import { ARENA, TOOLS } from './config.js';
import { spawnBall, spawnBomb, spawnCrate, spawnPlank, spawnSand, spawnWheel } from './world.js';
import { playClick, playErase, playPlace } from './sound.js';

export function createInput(game, canvas, hooks) {
  const state = {
    tool: 'grab', mouse: { x: 0, y: 0, down: false },
    grabbed: null, grabOffset: { x: 0, y: 0 },
    dragStart: null, dragging: false, ghost: null, pouring: false,
  };

  function toArena(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * ARENA.width,
      y: ((clientY - rect.top) / rect.height) * ARENA.height,
    };
  }

  function bodyAt(x, y) {
    const bodies = game.world.bodies;
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i];
      if (b.fixed || b.dead) continue;
      if (b.shape === 'circle') {
        if (Math.hypot(b.x - x, b.y - y) <= b.radius + 6) return b;
      } else {
        const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
        const dx = x - b.x, dy = y - b.y;
        const lx = dx * c - dy * s, ly = dx * s + dy * c;
        if (Math.abs(lx) <= b.w / 2 + 6 && Math.abs(ly) <= b.h / 2 + 6) return b;
      }
    }
    return null;
  }

  function setTool(id) {
    state.tool = id;
    state.grabbed = null;
    state.ghost = null;
    document.querySelectorAll('#tools button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === id);
    });
    canvas.style.cursor = id === 'erase' ? 'not-allowed' : id === 'grab' ? 'grab' : 'crosshair';
  }

  function spawnAt(tool, x, y) {
    const world = game.world;
    let made = null;
    if (tool === 'ball') made = spawnBall(world, x, y);
    else if (tool === 'crate') made = spawnCrate(world, x, y);
    else if (tool === 'wheel') made = spawnWheel(world, x, y);
    else if (tool === 'bomb') made = spawnBomb(world, x, y);
    else if (tool === 'sand') made = spawnSand(world, x, y, 10);
    if (made) playPlace();
    return made;
  }

  function eraseAt(x, y) {
    const b = bodyAt(x, y);
    if (b) {
      b.dead = true;
      playErase();
      return true;
    }
    return false;
  }

  canvas.addEventListener('mousedown', (e) => {
    const p = toArena(e.clientX, e.clientY);
    state.mouse = { x: p.x, y: p.y, down: true };
    state.dragStart = p;
    state.dragging = true;
    if (state.tool === 'grab') {
      const b = bodyAt(p.x, p.y);
      if (b) {
        state.grabbed = b;
        state.grabOffset = { x: b.x - p.x, y: b.y - p.y };
        canvas.style.cursor = 'grabbing';
      }
    } else if (state.tool === 'erase') {
      eraseAt(p.x, p.y);
    } else if (state.tool === 'sand') {
      state.pouring = true;
      spawnAt('sand', p.x, p.y);
    } else if (state.tool === 'plank') {
      state.ghost = { shape: 'box', x: p.x, y: p.y, w: 60, h: 16, angle: 0, visible: true };
    } else {
      spawnAt(state.tool, p.x, p.y);
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    const p = toArena(e.clientX, e.clientY);
    state.mouse.x = p.x; state.mouse.y = p.y;
    if (state.tool === 'plank' && state.dragging && state.dragStart && state.ghost) {
      const dx = p.x - state.dragStart.x, dy = p.y - state.dragStart.y;
      const len = Math.max(60, Math.min(320, Math.hypot(dx, dy)));
      state.ghost.w = len;
      state.ghost.angle = Math.atan2(dy, dx);
      state.ghost.x = state.dragStart.x + dx / 2;
      state.ghost.y = state.dragStart.y + dy / 2;
    }
    if (state.tool === 'sand' && state.pouring) spawnAt('sand', p.x, p.y);
    if (state.tool === 'erase' && state.mouse.down) eraseAt(p.x, p.y);
  });

  function endDrag() {
    if (state.tool === 'plank' && state.ghost && state.dragStart) {
      const g = state.ghost;
      if (g.w >= 60) {
        const b = spawnPlank(game.world, g.x, g.y, Math.round(g.w), g.angle);
        if (b) playPlace();
      }
      state.ghost = null;
    }
    state.mouse.down = false;
    state.dragging = false;
    state.dragStart = null;
    state.grabbed = null;
    state.pouring = false;
    canvas.style.cursor = state.tool === 'grab' ? 'grab' : 'crosshair';
  }
  canvas.addEventListener('mouseup', endDrag);
  canvas.addEventListener('mouseleave', endDrag);

  document.querySelectorAll('#tools button').forEach((btn) => {
    btn.addEventListener('click', () => { setTool(btn.dataset.tool); playClick(); });
  });
  document.querySelectorAll('#challenges button').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#challenges button').forEach((b) => b.classList.toggle('active', b === btn));
      hooks.onChallenge(btn.dataset.challenge);
      playClick();
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const tool = TOOLS.find((t) => t.key === e.key);
    if (tool) { setTool(tool.id); return; }
    if (e.key === ' ') { e.preventDefault(); hooks.onPause(); }
    else if (e.key === 'r' || e.key === 'R') hooks.onReset();
    else if (e.key === 'g' || e.key === 'G') hooks.onGravity();
    else if (e.key === 'w' || e.key === 'W') hooks.onWind();
    else if (e.key === 'm' || e.key === 'M') hooks.onSound();
  });

  return {
    state, setTool,
    updateGrab() {
      // Spring the grabbed body toward the pointer each frame.
      const g = state.grabbed;
      if (!g || g.dead) { state.grabbed = null; return; }
      const tx = state.mouse.x + state.grabOffset.x;
      const ty = state.mouse.y + state.grabOffset.y;
      const k = 0.045;
      g.vx += (tx - g.x) * k * 60 * 0.016 * 8;
      g.vy += (ty - g.y) * k * 60 * 0.016 * 8;
      g.vx *= 0.86; g.vy *= 0.86;
      g.angVel *= 0.9;
    },
  };
}
