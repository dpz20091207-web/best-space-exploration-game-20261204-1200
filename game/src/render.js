// World rendering: nebulae, parallax stars, textured planets, stations,
// anomalies and the ship, all drawn in code — no image assets at all.
import { makeRng, clamp } from './random.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round((n >> 16) * f), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
  const b = clamp(Math.round((n & 255) * f), 0, 255);
  return `rgb(${r},${g},${b})`;
}

export function cameraFor(G) {
  const s = G.ship;
  const lead = 0.35;
  let x = s.x + s.vx * lead - VIEW_W / 2;
  let y = s.y + s.vy * lead - VIEW_H / 2;
  x = clamp(x, -160, 5400 - VIEW_W + 160);
  y = clamp(y, -160, 3800 - VIEW_H + 160);
  if (G.cam.shake > 0.2) {
    x += (Math.random() - 0.5) * G.cam.shake;
    y += (Math.random() - 0.5) * G.cam.shake;
    G.cam.shake *= 0.88;
  }
  return { x, y };
}

function drawPlanet(ctx, p, cam, time) {
  const x = p.x - cam.x, y = p.y - cam.y;
  if (x < -p.r * 3 || x > VIEW_W + p.r * 3 || y < -p.r * 3 || y > VIEW_H + p.r * 3) return;
  const rng = makeRng(p.seed);
  // atmosphere glow
  const glow = ctx.createRadialGradient(x, y, p.r * 0.8, x, y, p.r * 1.55);
  glow.addColorStop(0, p.type.sky + '55');
  glow.addColorStop(1, p.type.sky + '00');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, p.r * 1.55, 0, 7); ctx.fill();
  // ring behind
  if (p.ring) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(232,220,190,0.55)'; ctx.lineWidth = p.r * 0.16;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.7, p.r * 0.42, 0, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // body with day side toward upper-left
  const body = ctx.createRadialGradient(x - p.r * 0.45, y - p.r * 0.45, p.r * 0.2, x, y, p.r * 1.15);
  body.addColorStop(0, shade(p.type.land, 1.25));
  body.addColorStop(0.55, p.type.land);
  body.addColorStop(1, shade(p.type.sea, 0.45));
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, p.r, 0, 7); ctx.fill();
  // surface detail clipped to the disc
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, p.r, 0, 7); ctx.clip();
  if (p.type.kind === 'Gas Giant') {
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 ? shade(p.type.sea, 1.1) + '' : shade(p.type.land, 0.85);
      ctx.globalAlpha = 0.5;
      const yy = y - p.r + (i / 9) * p.r * 2 + Math.sin(time * 0.1 + i) * 2;
      ctx.fillRect(x - p.r, yy, p.r * 2, p.r * 0.24);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(232,93,38,0.8)';
    ctx.beginPath(); ctx.ellipse(x + p.r * 0.3, y + p.r * 0.25, p.r * 0.34, p.r * 0.18, 0, 0, 7); ctx.fill();
  } else {
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * p.r * 0.92;
      const bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d;
      const br = p.r * (0.08 + rng() * 0.22);
      ctx.fillStyle = rng() < 0.55 ? shade(p.type.sea, 1.15) : shade(p.type.land, 1.3);
      ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.ellipse(bx, by, br, br * (0.5 + rng() * 0.6), rng() * 3, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // polar caps / cloud swirls
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(x, y - p.r * 0.88, p.r * 0.42, p.r * 0.16, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 3 + rng() * 4;
      ctx.beginPath();
      ctx.arc(x + (rng() - 0.5) * p.r, y + (rng() - 0.5) * p.r * 1.4, p.r * (0.25 + rng() * 0.4), rng() * 3, rng() * 3 + 1.6);
      ctx.stroke();
    }
  }
  // night side
  const night = ctx.createLinearGradient(x - p.r, y - p.r, x + p.r, y + p.r);
  night.addColorStop(0.45, 'rgba(2,4,16,0)');
  night.addColorStop(1, 'rgba(2,4,16,0.72)');
  ctx.fillStyle = night;
  ctx.fillRect(x - p.r, y - p.r, p.r * 2, p.r * 2);
  ctx.restore();
  // ring front
  if (p.ring) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(240,228,198,0.8)'; ctx.lineWidth = p.r * 0.16;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.7, p.r * 0.42, 0, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = 'rgba(200,180,140,0.5)'; ctx.lineWidth = p.r * 0.07;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.95, p.r * 0.5, 0, 0, Math.PI); ctx.stroke();
    ctx.restore();
  }
  // moons
  for (let i = 0; i < p.moons; i++) {
    const a = time * (0.12 + i * 0.05) + p.seed + i * 2.4;
    const mx = x + Math.cos(a) * p.r * (1.9 + i * 0.55);
    const my = y + Math.sin(a) * p.r * (1.1 + i * 0.3);
    ctx.fillStyle = '#c9ced9';
    ctx.beginPath(); ctx.arc(mx, my, 7 + i * 3, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(10,14,30,0.45)';
    ctx.beginPath(); ctx.arc(mx + 3, my + 2, 6 + i * 3, 0, 7); ctx.fill();
  }
  // atmosphere rim light on the day side
  ctx.strokeStyle = p.type.sky + 'cc'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, p.r - 1, Math.PI * 0.72, Math.PI * 1.62); ctx.stroke();
  // label on a dark pill so it reads at thumbnail size
  ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = p.scanned ? `${p.name} · ${p.type.kind}${p.landed ? ' ✓' : ''}` : '? uncharted world';
  const lw = ctx.measureText(label).width + 22;
  ctx.fillStyle = 'rgba(5,10,28,0.72)';
  ctx.beginPath(); ctx.roundRect(x - lw / 2, y + p.r + 10, lw, 25, 12); ctx.fill();
  ctx.fillStyle = p.scanned ? 'rgba(205,238,255,0.98)' : 'rgba(255,233,168,0.95)';
  ctx.fillText(label, x, y + p.r + 28);
}

function drawStation(ctx, st, cam, time) {
  const x = st.x - cam.x, y = st.y - cam.y;
  if (x < -220 || x > VIEW_W + 220 || y < -220 || y > VIEW_H + 220) return;
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(140,200,255,0.35)'; ctx.lineWidth = 2;
  ctx.setLineDash([6, 8]); ctx.lineDashOffset = -time * 14;
  ctx.beginPath(); ctx.arc(0, 0, 104, 0, 7); ctx.stroke();
  ctx.setLineDash([]);
  ctx.rotate(time * 0.05);
  // docking ring with spokes
  ctx.strokeStyle = '#8fa8c8'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#c8d8ee'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.rotate(i * Math.PI / 2);
    ctx.fillStyle = '#aebfd8'; ctx.fillRect(40, -4, 30, 8);
    ctx.fillStyle = '#2e5f9e'; ctx.fillRect(66, -15, 22, 30); // solar wing
    ctx.strokeStyle = 'rgba(160,210,255,0.7)'; ctx.lineWidth = 1;
    ctx.strokeRect(66, -15, 22, 30);
    ctx.restore();
  }
  ctx.fillStyle = '#e8eef8';
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffb37a';
  ctx.beginPath(); ctx.arc(0, 0, 6 + Math.sin(time * 3) * 1.5, 0, 7); ctx.fill();
  // blinking dock lights
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    ctx.fillStyle = Math.sin(time * 4 + i) > 0 ? '#7dffb0' : '#1d5c38';
    ctx.beginPath(); ctx.arc(Math.cos(a) * 46, Math.sin(a) * 46, 3, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(190,230,255,0.95)';
  ctx.fillText(`${st.name}`, x, y + 128);
}

function drawGate(ctx, gate, cam, time) {
  const x = gate.x - cam.x, y = gate.y - cam.y;
  if (x < -260 || x > VIEW_W + 260 || y < -260 || y > VIEW_H + 260) return;
  ctx.save(); ctx.translate(x, y);
  const col = gate.open ? '#7dd8ff' : '#5a6478';
  for (let i = 0; i < 3; i++) {
    ctx.save(); ctx.rotate(time * (0.25 + i * 0.14) * (i % 2 ? -1 : 1));
    ctx.strokeStyle = col; ctx.globalAlpha = 0.85 - i * 0.2; ctx.lineWidth = 5 - i;
    ctx.setLineDash([26, 14]);
    ctx.beginPath(); ctx.arc(0, 0, 52 + i * 17, 0, 7); ctx.stroke();
    ctx.restore();
  }
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  if (gate.open) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
    g.addColorStop(0, 'rgba(220,245,255,0.95)');
    g.addColorStop(0.6, 'rgba(110,190,255,0.45)');
    g.addColorStop(1, 'rgba(110,190,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = gate.open ? 'rgba(170,230,255,0.95)' : 'rgba(150,160,180,0.85)';
  ctx.fillText(gate.open ? '✦ WARP GATE — OPEN' : '✦ warp gate (dormant)', x, y + 116);
}

function drawAnomaly(ctx, a, cam, time) {
  const x = a.x - cam.x, y = a.y - cam.y;
  if (x < -320 || x > VIEW_W + 320 || y < -320 || y > VIEW_H + 320) return;
  ctx.save(); ctx.translate(x, y);
  if (a.kind === 'blackhole' || a.kind === 'core') {
    const core = a.kind === 'core';
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(time * (0.5 - i * 0.09) + i);
      ctx.strokeStyle = core ? `rgba(210,230,255,${0.75 - i * 0.15})` : `rgba(255,${170 - i * 22},90,${0.8 - i * 0.16})`;
      ctx.lineWidth = 7 - i * 1.2; ctx.setLineDash([60, 34]);
      ctx.beginPath(); ctx.ellipse(0, 0, 58 + i * 22, (58 + i * 22) * 0.42, 0, 0, 7); ctx.stroke();
      ctx.restore();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = core ? '#f4f9ff' : '#000';
    ctx.beginPath(); ctx.arc(0, 0, core ? 26 : 34, 0, 7); ctx.fill();
    ctx.strokeStyle = core ? '#bfe0ff' : '#ffd9a0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, core ? 26 : 34, 0, 7); ctx.stroke();
  } else if (a.kind === 'derelict') {
    ctx.rotate(Math.sin(a.seed) + time * 0.03);
    ctx.fillStyle = '#7d8798';
    ctx.beginPath();
    ctx.moveTo(-52, 0); ctx.lineTo(-20, -15); ctx.lineTo(38, -11); ctx.lineTo(56, 4); ctx.lineTo(30, 15); ctx.lineTo(-30, 13);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#59637a'; ctx.fillRect(-8, -26, 26, 14);
    ctx.fillStyle = '#e85d26'; ctx.fillRect(-34, -4, 62, 6);
    ctx.fillStyle = '#cfe4ff';
    for (let i = 0; i < 5; i++) ctx.fillRect(-26 + i * 13, 6, 6, 4);
    ctx.strokeStyle = '#454f63'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(10, 12); ctx.lineTo(26, 34); ctx.lineTo(44, 30); ctx.stroke();
    ctx.fillStyle = Math.sin(time * 2.4) > 0.6 ? '#ff6a5e' : '#5c2420';
    ctx.beginPath(); ctx.arc(44, -6, 4, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(200,215,240,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(-78, -20); ctx.moveTo(-52, 0); ctx.lineTo(-76, 18); ctx.stroke();
  } else if (a.kind === 'comet') {
    const ang = Math.atan2(a.vy, a.vx);
    ctx.rotate(ang);
    const tail = ctx.createLinearGradient(0, 0, -190, 0);
    tail.addColorStop(0, 'rgba(190,235,255,0.85)');
    tail.addColorStop(1, 'rgba(190,235,255,0)');
    ctx.fillStyle = tail;
    ctx.beginPath(); ctx.moveTo(6, -11); ctx.lineTo(-190, -30); ctx.lineTo(-190, 30); ctx.lineTo(6, 11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eaf7ff';
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.fill();
    ctx.fillStyle = '#a8d4ee';
    ctx.beginPath(); ctx.arc(-5, 4, 10, 0, 7); ctx.fill();
  } else if (a.kind === 'nebula') {
    const rng = makeRng(a.seed);
    for (let i = 0; i < 12; i++) {
      const nx = (rng() - 0.5) * 300, ny = (rng() - 0.5) * 200, nr = 60 + rng() * 110;
      const g = ctx.createRadialGradient(nx, ny, 4, nx, ny, nr);
      g.addColorStop(0, 'rgba(150,120,255,0.20)');
      g.addColorStop(1, 'rgba(150,120,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(nx, ny, nr, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = a.done ? 'rgba(150,180,205,0.8)' : 'rgba(255,233,168,0.92)';
  ctx.fillText(a.done ? `${a.name} ✓` : `✧ ${a.name}`, x, y + (a.kind === 'blackhole' || a.kind === 'core' ? 128 : 92));
}

function drawShip(ctx, G, cam) {
  const s = G.ship;
  const x = s.x - cam.x, y = s.y - cam.y;
  // velocity vector: drift you can see
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > 40) {
    ctx.strokeStyle = 'rgba(150,220,255,0.65)'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + s.vx * 0.55, y + s.vy * 0.55); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(180,228,255,0.95)';
    ctx.fillText(`VEL ${Math.round(speed)}`, x + s.vx * 0.55 + 8, y + s.vy * 0.55);
  }
  ctx.save(); ctx.translate(x, y); ctx.rotate(s.angle); ctx.scale(1.7, 1.7);
  if (s.thrust > 0.05) {
    const flame = 26 + s.thrust * 30 + Math.random() * 10;
    const g = ctx.createLinearGradient(-18, 0, -18 - flame, 0);
    g.addColorStop(0, 'rgba(255,240,200,0.95)');
    g.addColorStop(0.4, 'rgba(255,160,80,0.8)');
    g.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-17, -7); ctx.lineTo(-18 - flame, 0); ctx.lineTo(-17, 7); ctx.closePath(); ctx.fill();
  }
  // hull: a needle-nosed survey ship with swept wings
  ctx.fillStyle = '#dfe8f5';
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.lineTo(6, -8); ctx.lineTo(-14, -24); ctx.lineTo(-10, -7);
  ctx.lineTo(-20, -5); ctx.lineTo(-20, 5); ctx.lineTo(-10, 7); ctx.lineTo(-14, 24);
  ctx.lineTo(6, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e85d26';
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(12, -5); ctx.lineTo(12, 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e5f9e';
  ctx.beginPath(); ctx.moveTo(-14, -24); ctx.lineTo(-10, -7); ctx.lineTo(-2, -8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-14, 24); ctx.lineTo(-10, 7); ctx.lineTo(-2, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fe8ff';
  ctx.beginPath(); ctx.ellipse(9, 0, 7, 4.2, 0, 0, 7); ctx.fill();
  ctx.fillStyle = Math.sin(G.time * 5) > 0 ? '#7dffb0' : '#1d5c38';
  ctx.beginPath(); ctx.arc(-14, -22, 2.6, 0, 7); ctx.fill();
  ctx.fillStyle = Math.sin(G.time * 5 + 3) > 0 ? '#ff8a7a' : '#5c2420';
  ctx.beginPath(); ctx.arc(-14, 22, 2.6, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawWorld(ctx, G) {
  const cam = cameraFor(G);
  const sec = G.sector;
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, '#070d24'); bg.addColorStop(0.55, '#05081a'); bg.addColorStop(1, '#03040e');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of sec.nebulae) {
    const x = n.x - cam.x * 0.55, y = n.y - cam.y * 0.55;
    if (x < -n.r || x > VIEW_W + n.r || y < -n.r || y > VIEW_H + n.r) continue;
    for (let k = 0; k < 4; k++) {
      const ox = Math.sin(n.hue + k * 2.1) * n.r * 0.34, oy = Math.cos(n.hue * 1.3 + k * 1.7) * n.r * 0.22;
      const rr = n.r * (0.55 + k * 0.16);
      const g = ctx.createRadialGradient(x + ox, y + oy, 10, x + ox, y + oy, rr);
      g.addColorStop(0, `hsla(${n.hue + k * 14}, 80%, 48%, 0.15)`);
      g.addColorStop(1, `hsla(${n.hue + k * 14}, 80%, 48%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x + ox, y + oy, rr, 0, 7); ctx.fill();
    }
  }
  for (const st of sec.stars) {
    const x = ((st.x - cam.x * st.depth) % (VIEW_W + 40) + VIEW_W + 40) % (VIEW_W + 40) - 20;
    const y = ((st.y - cam.y * st.depth) % (VIEW_H + 40) + VIEW_H + 40) % (VIEW_H + 40) - 20;
    const tw = 0.55 + 0.45 * Math.sin(G.time * 1.7 + st.tw);
    const tint = st.tw > 4.6 ? '255,226,180' : st.tw > 2.4 ? '190,225,255' : '225,238,255';
    ctx.fillStyle = `rgba(${tint},${0.4 + tw * 0.6})`;
    ctx.beginPath(); ctx.arc(x, y, st.r, 0, 7); ctx.fill();
    if (st.r > 1.8) {
      ctx.strokeStyle = `rgba(${tint},${0.35 * tw})`; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y);
      ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7);
      ctx.stroke();
    }
  }
  // sector boundary
  ctx.strokeStyle = 'rgba(110,160,255,0.18)'; ctx.lineWidth = 2; ctx.setLineDash([10, 12]);
  ctx.strokeRect(-cam.x, -cam.y, 5400, 3800);
  ctx.setLineDash([]);
  drawGate(ctx, sec.gate, cam, G.time);
  for (const a of sec.anomalies) drawAnomaly(ctx, a, cam, G.time);
  for (const p of sec.planets) drawPlanet(ctx, p, cam, G.time);
  drawStation(ctx, sec.station, cam, G.time);
  for (const rock of sec.asteroids) {
    const x = rock.x - cam.x, y = rock.y - cam.y;
    if (x < -60 || x > VIEW_W + 60 || y < -60 || y > VIEW_H + 60) continue;
    const rng = makeRng(rock.seed);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rock.rot);
    ctx.fillStyle = '#6b7284';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, rr = rock.r * (0.7 + rng() * 0.45);
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(-rock.r * 0.25, -rock.r * 0.25, rock.r * 0.32, 0, 7); ctx.fill();
    ctx.restore();
  }
  // plotted route to the nearest uncharted world: distance vs fuel is the decision
  if (G.mode === 'play') {
    const un = sec.planets.filter((q) => !q.scanned)
      .sort((a, b) => Math.hypot(a.x - G.ship.x, a.y - G.ship.y) - Math.hypot(b.x - G.ship.x, b.y - G.ship.y))[0];
    if (un) {
      const sx = G.ship.x - cam.x, sy = G.ship.y - cam.y;
      const ux = un.x - cam.x, uy = un.y - cam.y;
      const dist = Math.hypot(un.x - G.ship.x, un.y - G.ship.y);
      ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 2;
      ctx.setLineDash([3, 9]); ctx.lineDashOffset = -G.time * 22;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ux, uy); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,217,138,0.85)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(ux, uy, un.r + 14, 0, 7); ctx.stroke();
      const mx = clamp(sx + (ux - sx) * 0.38, 110, VIEW_W - 110), my = clamp(sy + (uy - sy) * 0.38 - 48, 130, VIEW_H - 110);
      ctx.font = '700 14px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
      const txt = `NEXT ? · ${Math.round(dist)}u · ≈${Math.max(1, Math.round(dist / 260))} fuel`;
      const tw2 = ctx.measureText(txt).width + 20;
      ctx.fillStyle = 'rgba(5,10,28,0.75)';
      ctx.beginPath(); ctx.roundRect(mx - tw2 / 2, my - 16, tw2, 24, 12); ctx.fill();
      ctx.fillStyle = '#ffd98a'; ctx.fillText(txt, mx, my + 1);
    }
  }
  // scan beam + progress ring
  if (G.scan && G.scan.p > 0) {
    const t = G.scan.obj;
    const tx = t.x - cam.x, ty = t.y - cam.y;
    const sx = G.ship.x - cam.x, sy = G.ship.y - cam.y;
    ctx.strokeStyle = 'rgba(125,255,208,0.75)'; ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 7]); ctx.lineDashOffset = -G.time * 40;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
    const pulse = (G.time * 0.9) % 1;
    ctx.strokeStyle = `rgba(125,255,208,${0.7 - pulse * 0.6})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(tx, ty, (t.r || 60) * (0.7 + pulse * 0.9), 0, 7); ctx.stroke();
    ctx.strokeStyle = '#7dffd0'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(tx, ty, (t.r || 60) + 26, -Math.PI / 2, -Math.PI / 2 + G.scan.p * Math.PI * 2); ctx.stroke();
    ctx.font = '700 17px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#c8ffe9';
    ctx.fillText(`SCANNING ${Math.round(G.scan.p * 100)}%`, tx, ty - (t.r || 60) - 40);
  }
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawShip(ctx, G, cam);
  // off-screen objective marker toward the gate / core
  const target = G.sectorIndex === 0 && G.sector.gate.open ? G.sector.gate
    : G.sector.anomalies.find((a) => a.kind === 'core' && !a.done);
  if (target && G.mode === 'play') {
    const tx = target.x - cam.x, ty = target.y - cam.y;
    if (tx < 0 || tx > VIEW_W || ty < 0 || ty > VIEW_H) {
      const mx = clamp(tx, 46, VIEW_W - 46), my = clamp(ty, 90, VIEW_H - 60);
      const a = Math.atan2(ty - my, tx - mx);
      ctx.save(); ctx.translate(mx, my); ctx.rotate(a);
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.font = '600 13px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(target === G.sector.gate ? 'GATE' : 'CORE', mx, my + 26);
    }
  }
}
