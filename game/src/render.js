// TUMBLEWORKS renderer: draws the arena, materials, joints, particles,
// flags, stars and banners on a 2D canvas. Everything is drawn code —
// no images, no fonts loaded over the network.
import { ARENA, MATERIALS } from './config.js';

export function drawBackground(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#1c2f5e');
  sky.addColorStop(0.55, '#3a6ea8');
  sky.addColorStop(1, '#8fb8d8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  // Sun and drifting clouds.
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(1120, 90, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((time * 12 + i * 340) % 1400) - 60;
    const cy = 70 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 8, 48, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills.
  ctx.fillStyle = '#2c4a3a';
  ctx.beginPath(); ctx.moveTo(0, 640);
  ctx.quadraticCurveTo(220, 520, 480, 620);
  ctx.quadraticCurveTo(760, 500, 1040, 620);
  ctx.quadraticCurveTo(1180, 580, 1280, 630);
  ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  // Faint build grid.
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1280; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 640); ctx.stroke(); }
  for (let y = 0; y <= 640; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); }
}

function drawBoxBody(ctx, b) {
  const m = MATERIALS[b.material] || MATERIALS.wood;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.fillStyle = m.fill;
  ctx.strokeStyle = m.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 4);
  ctx.fill(); ctx.stroke();
  if (b.material === 'wood' || b.material === 'target') {
    ctx.strokeStyle = m.dark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-b.w / 2 + 6, 0); ctx.lineTo(b.w / 2 - 6, 0);
    ctx.moveTo(-b.w / 2 + 6, -b.h / 4); ctx.lineTo(b.w / 2 - 6, -b.h / 4);
    ctx.moveTo(-b.w / 2 + 6, b.h / 4); ctx.lineTo(b.w / 2 - 6, b.h / 4);
    ctx.stroke();
    ctx.fillStyle = m.dark;
    ctx.beginPath(); ctx.arc(-b.w / 2 + 8, -b.h / 2 + 8, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(b.w / 2 - 8, b.h / 2 - 8, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  if (b.material === 'steel') {
    ctx.fillStyle = m.light;
    for (const [rx, ry] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath(); ctx.arc(rx * (b.w / 2 - 9), ry * (b.h / 2 - 9), 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (b.material === 'stone') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(-b.w / 2 + 10 + i * (b.w / 6), -b.h / 2 + 9 + (i % 2) * 12, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (b.material === 'glass') {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.moveTo(-b.w / 2 + 4, b.h / 2 - 4); ctx.lineTo(-b.w / 2 + 18, -b.h / 2 + 4); ctx.lineTo(-b.w / 2 + 30, -b.h / 2 + 4); ctx.lineTo(-b.w / 2 + 16, b.h / 2 - 4); ctx.closePath(); ctx.fill();
  }
  if (b.material === 'target') {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('TARGET', 0, 0);
  }
  ctx.restore();
}

function drawCircleBody(ctx, b) {
  const m = MATERIALS[b.material] || MATERIALS.wood;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = m.fill;
  ctx.strokeStyle = m.dark;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, b.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (b.material === 'bomb') {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -b.radius); ctx.quadraticCurveTo(10, -b.radius - 14, 18, -b.radius - 8); ctx.stroke();
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.arc(18, -b.radius - 8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
    if (b.fuse > 0 && b.fuse < 1.6) {
      ctx.fillStyle = Math.floor(b.fuse * 8) % 2 ? '#ff5a4e' : '#fff';
      ctx.beginPath(); ctx.arc(0, 0, b.radius + 5, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (b.material === 'steel') {
    ctx.strokeStyle = m.light;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, b.radius * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, b.radius * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(b.angle);
    ctx.strokeStyle = m.dark;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(b.radius * 0.8, 0); ctx.stroke();
  } else if (b.material === 'sand') {
    ctx.fillStyle = m.light;
    ctx.beginPath(); ctx.arc(-b.radius * 0.3, -b.radius * 0.3, b.radius * 0.4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.rotate(b.angle);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(b.radius * 0.85, 0); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.arc(b.radius * 0.45, 0, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawStar(ctx, star, time) {
  if (star.taken) return;
  const pulse = 1 + Math.sin(time * 3) * 0.08;
  ctx.save();
  ctx.translate(star.x, star.y);
  ctx.scale(pulse, pulse);
  ctx.rotate(Math.sin(time * 0.8) * 0.1);
  ctx.fillStyle = '#ffd23e';
  ctx.strokeStyle = '#b35400';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? star.r : star.r * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff7cc';
  ctx.beginPath(); ctx.arc(-8, -10, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawFlag(ctx, flag, time) {
  ctx.save();
  ctx.translate(flag.x, flag.y);
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -90); ctx.stroke();
  const wave = Math.sin(time * 6) * 4;
  ctx.fillStyle = '#2fbf71';
  ctx.beginPath();
  ctx.moveTo(0, -90);
  ctx.quadraticCurveTo(22, -88 + wave, 44, -82 + wave);
  ctx.lineTo(44, -62 + wave);
  ctx.quadraticCurveTo(22, -68 + wave, 0, -66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★', 22, -76 + wave);
  ctx.restore();
}

export function drawWorld(ctx, game, time) {
  const world = game.world;
  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawBackground(ctx, time);
  if (game.scene.star) drawStar(ctx, game.scene.star, time);
  if (game.scene.flag) drawFlag(ctx, game.scene.flag, time);
  // Pin joints as bolts.
  ctx.fillStyle = '#ffd23e';
  ctx.strokeStyle = '#7a4a00';
  ctx.lineWidth = 2;
  for (const j of world.joints) {
    const ax = j.a.x + (j.ax * Math.cos(j.a.angle) - j.ay * Math.sin(j.a.angle));
    const ay = j.a.y + (j.ax * Math.sin(j.a.angle) + j.ay * Math.cos(j.a.angle));
    ctx.beginPath(); ctx.arc(ax, ay, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  for (const b of world.bodies) {
    if (b.fixed && b.y > 700) continue; // floor slab drawn as ground band
    if (b.shape === 'box') drawBoxBody(ctx, b);
    else drawCircleBody(ctx, b);
  }
  // Ground band with grass top.
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(0, 640, 1280, 80);
  ctx.fillStyle = '#4c9a4c';
  ctx.fillRect(0, 640, 1280, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let x = 20; x < 1280; x += 60) ctx.fillRect(x, 664, 26, 4);
  // Particles (debris, confetti, sparks).
  for (const p of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / (p.max || 1)));
    ctx.fillStyle = p.color;
    ctx.translate(p.x, p.y);
    ctx.rotate((p.spin || 0) * (1 - p.life));
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    ctx.restore();
  }
  // Impact sparks.
  for (const hit of world.impacts) {
    const age = time - hit.time;
    if (age > 0.35) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age / 0.35;
    ctx.strokeStyle = hit.boom ? '#ff9a3c' : '#ffe98a';
    ctx.lineWidth = 3;
    const r = 8 + age * 90;
    ctx.beginPath(); ctx.arc(hit.x, hit.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,220,120,${world.flash * 1.6})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
  ctx.restore();
}

export function drawGhost(ctx, ghost) {
  if (!ghost || !ghost.visible) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  if (ghost.shape === 'circle') {
    ctx.beginPath(); ctx.arc(ghost.x, ghost.y, ghost.radius, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.translate(ghost.x, ghost.y);
    ctx.rotate(ghost.angle || 0);
    ctx.strokeRect(-ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h);
  }
  ctx.restore();
}
