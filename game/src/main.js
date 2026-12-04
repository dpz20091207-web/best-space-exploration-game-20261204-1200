// VOID CARTOGRAPHER — chart two sectors, mind your fuel, come home rich in data.
// Main loop and game rules; drawing lives in render.js and hud.js.
import { generateSector, WORLD_W, WORLD_H } from './world.js';
import { clamp, dist, angleTo, angleLerp } from './random.js';
import { input, initInput, down, consumePress, clearPresses } from './input.js';
import { initAudio, setEngine, sfx } from './audio.js';
import { drawWorld } from './render.js';
import { drawHud, drawTitle, drawDock, drawChart, drawEndScreen } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') || 20261204);

export function newGame() {
  const sector = generateSector(SEED, 0);
  return {
    mode: 'title', sector, sectorIndex: 0, sectors: [sector],
    ship: { x: sector.station.x + 150, y: sector.station.y + 40, vx: 0, vy: 0, angle: -0.6, thrust: 0 },
    fuel: 100, maxFuel: 100, hull: 100, maxHull: 100,
    credits: 60, data: 0, samples: 0, charted: 0, coreScanned: false,
    upgrades: { engine: 0, tank: 0, scanner: 0, hull: 0 },
    log: ['Expedition begun. The chart is blank and hungry.'],
    toast: null, particles: [], cam: { x: 0, y: 0, shake: 0 },
    time: 0, sol: 1, scan: null, near: null, message: '', messageT: 0,
    objective: 'Chart 8 worlds to wake the warp gate',
    stats: { scans: 0, landings: 0, sold: 0, warps: 0 },
    endReason: '', score: 0, dockTab: 0,
  };
}

let G = newGame();
initInput(canvas, initAudio);
const shot = params.get('shot');
if (shot) applyShot(G, shot);

export function logEvent(text) {
  G.log.unshift(text);
  G.log = G.log.slice(0, 6);
}
export function showToast(title, body, sub) {
  G.toast = { title, body, sub, t: 5.2 };
}
function say(text) { G.message = text; G.messageT = 3.2; }

function burst(x, y, color, n = 22, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random());
    G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.9, max: 0.9, color, r: 2 + Math.random() * 2.5 });
  }
}

function nearestInteractable() {
  const s = G.ship, sec = G.sector;
  let best = null;
  const consider = (obj, kind, pad) => {
    const d = dist(s, obj) - (obj.r || 0);
    if (d < pad && (!best || d < best.d)) best = { obj, kind, d };
  };
  for (const p of sec.planets) consider(p, 'planet', 150 + G.upgrades.scanner * 45);
  for (const a of sec.anomalies) if (!a.done) consider(a, 'anomaly', 140 + G.upgrades.scanner * 45);
  consider(sec.station, 'station', 130);
  consider(sec.gate, 'gate', 130);
  return best;
}

function completeScan(target, kind) {
  if (kind === 'planet') {
    target.scanned = true; G.charted++; G.stats.scans++;
    G.data += target.dataValue;
    logEvent(`Charted ${target.name} (${target.type.kind}) +${target.dataValue} data`);
    showToast(`DISCOVERY — ${target.name}`, target.type.find,
      `${target.type.kind} world · ${target.type.trait} · +${target.dataValue} data`);
    burst(target.x, target.y - target.r, '#ffe9a8', 30, 160);
    if (G.charted === 8 && G.sectorIndex === 0) {
      G.sector.gate.open = true;
      G.objective = 'The warp gate is awake — fly through it';
      logEvent('Warp gate signature detected. It is open.');
      say('Warp gate open — check your chart (M)');
    } else if (G.charted >= 14 && G.coreScanned) {
      G.objective = 'Chart complete — dock at any station to file it';
    } else if (G.sectorIndex === 1 && G.charted >= 14 && !G.coreScanned) {
      G.objective = 'Scan The Pale Core, somewhere in the Deep Reach';
    }
  } else {
    target.done = true; G.stats.scans++;
    const gains = {
      derelict: [26, 2, 'Salvaged a dead freighter: +26 data, +2 samples'],
      comet: [10, 0, 'Harvested comet ice: +10 data, tanks topped with meltwater'],
      nebula: [34, 0, 'Veil Nebula mapped from inside: +34 data'],
      blackhole: [60, 0, 'Slingshot scan of The Hungry Dark: +60 data'],
      core: [90, 3, 'The Pale Core answered the scan: +90 data, +3 samples'],
    }[target.kind];
    G.data += gains[0]; G.samples += gains[1];
    if (target.kind === 'comet') G.fuel = clamp(G.fuel + 35, 0, G.maxFuel);
    if (target.kind === 'core') {
      G.coreScanned = true;
      G.objective = G.charted >= 14 ? 'Chart complete — dock at any station to file it'
                                    : `Chart ${14 - G.charted} more worlds, then dock to file the chart`;
    }
    logEvent(gains[2]);
    showToast(`DISCOVERY — ${target.name}`, gains[2], 'Logged to the expedition chart');
    burst(target.x, target.y, '#b8e6ff', 36, 180);
  }
  sfx.discovered();
}

function tryLand(planet) {
  if (!planet.scanned) { say('Scan it first (hold E) — blind landings kill crews'); sfx.denied(); return; }
  if (planet.landed) { say(`${planet.name} already sampled`); return; }
  if (planet.type.samples === 0) { say('No surface to land on — skim data only'); sfx.denied(); return; }
  planet.landed = true; G.stats.landings++;
  G.samples += planet.type.samples;
  const hurt = Math.random() < planet.type.danger;
  if (hurt) {
    const dmg = 6 + Math.round(Math.random() * 10);
    G.hull -= dmg; G.cam.shake = 7; sfx.alarm();
    logEvent(`Rough landing on ${planet.name}: hull -${dmg}, +${planet.type.samples} samples`);
    showToast(`LANDED — ${planet.name}`, `Surface hazards tore the hull (-${dmg}).`, `+${planet.type.samples} samples secured`);
  } else {
    logEvent(`Landed on ${planet.name}: +${planet.type.samples} samples`);
    showToast(`LANDED — ${planet.name}`, planet.type.find, `+${planet.type.samples} samples secured`);
  }
  burst(G.ship.x, G.ship.y, '#ffd9a0', 24, 120);
  sfx.collect();
}

function warp() {
  if (!G.sector.gate.open) { say(`Gate dormant — chart ${Math.max(0, 8 - G.charted)} more worlds`); sfx.denied(); return; }
  const next = G.sectorIndex === 0 ? 1 : 0;
  if (!G.sectors[next]) G.sectors[next] = generateSector(SEED, next);
  G.sectorIndex = next; G.sector = G.sectors[next]; G.stats.warps++;
  G.ship.x = G.sector.gate.x + 170; G.ship.y = G.sector.gate.y;
  G.ship.vx = 120; G.ship.vy = 0;
  if (next === 1 && G.objective.includes('warp gate')) {
    G.objective = 'Chart 14 worlds in total and scan The Pale Core';
  }
  logEvent(`Warped to ${G.sector.name}`);
  showToast(G.sector.name.toUpperCase(), next === 1 ? 'Richer worlds. Longer distances. Watch the fuel gauge.'
                                                     : 'Home waters. Stations will buy your chart.', '');
  burst(G.ship.x, G.ship.y, '#9fd8ff', 60, 260);
  sfx.warp();
}

export const UPGRADES = [
  { key: 'engine', name: 'Ion Engine', desc: '+18% thrust', cost: 90 },
  { key: 'tank', name: 'Drop Tank', desc: '+40 max fuel', cost: 80 },
  { key: 'scanner', name: 'Deep Scanner', desc: 'faster, longer scans', cost: 85 },
  { key: 'hull', name: 'Ablative Hull', desc: '+35 max hull', cost: 75 },
];

export function dockAction(index) {
  const sellValue = G.data * 2 + G.samples * 14;
  if (index === 0) { // sell everything
    if (sellValue === 0) { say('Nothing to sell yet — go chart something'); sfx.denied(); return; }
    G.credits += sellValue; G.stats.sold += sellValue;
    logEvent(`Sold chart data and samples for ${sellValue} credits`);
    G.data = 0; G.samples = 0; sfx.collect();
    if (G.charted >= 14 && G.coreScanned) finishExpedition(true, 'The chart is filed. Your name goes on two sectors of sky.');
    return;
  }
  if (index === 1) { // refuel + repair
    const need = Math.ceil((G.maxFuel - G.fuel) * 0.5 + (G.maxHull - G.hull) * 0.7);
    if (need <= 0) { say('Tanks full, hull sound'); return; }
    const pay = Math.min(need, G.credits);
    if (pay <= 0) { say('No credits — sell data first (1)'); sfx.denied(); return; }
    const frac = pay / need;
    G.fuel += (G.maxFuel - G.fuel) * frac;
    G.hull += (G.maxHull - G.hull) * frac;
    G.credits -= pay;
    logEvent(`Refuelled and repaired for ${pay} credits`);
    sfx.dock();
    return;
  }
  const up = UPGRADES[index - 2];
  if (!up) return;
  const lvl = G.upgrades[up.key];
  const cost = up.cost + lvl * 60;
  if (lvl >= 3) { say(`${up.name} is maxed`); return; }
  if (G.credits < cost) { say(`Need ${cost} credits for ${up.name}`); sfx.denied(); return; }
  G.credits -= cost; G.upgrades[up.key]++;
  if (up.key === 'tank') { G.maxFuel += 40; G.fuel = G.maxFuel; }
  if (up.key === 'hull') { G.maxHull += 35; G.hull = G.maxHull; }
  logEvent(`Fitted ${up.name} Mk ${G.upgrades[up.key]}`);
  sfx.dock();
}

function finishExpedition(won, reason) {
  G.mode = won ? 'win' : 'over';
  G.endReason = reason;
  G.score = Math.round(G.charted * 220 + G.data * 6 + G.samples * 90 + G.credits +
                       G.stats.landings * 60 + (won ? 1500 : 0) - G.sol * 25);
  setEngine(0);
}

function update(dt) {
  G.time += dt;
  if (G.messageT > 0) G.messageT -= dt;
  if (G.toast) { G.toast.t -= dt; if (G.toast.t <= 0) G.toast = null; }
  for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  G.particles = G.particles.filter((p) => p.life > 0);
  if (G.mode !== 'play') { setEngine(0); return; }

  const s = G.ship;
  const thrustPower = 235 * (1 + G.upgrades.engine * 0.18);
  let thrusting = false;
  if (down('a', 'arrowleft')) s.angle -= 2.6 * dt;
  if (down('d', 'arrowright')) s.angle += 2.6 * dt;
  const pointerAim = input.mouse.down || input.touch.active;
  if (pointerAim) {
    const px = input.touch.active ? input.touch.x : input.mouse.x;
    const py = input.touch.active ? input.touch.y : input.mouse.y;
    const target = Math.atan2(py - 360, px - 640);
    s.angle = angleLerp(s.angle, target, 1 - Math.pow(0.0015, dt));
  }
  const boost = down('shift') && G.fuel > 0;
  if ((down('w', 'arrowup', ' ') || pointerAim) && G.fuel > 0) {
    const power = thrustPower * (boost ? 1.9 : 1);
    s.vx += Math.cos(s.angle) * power * dt;
    s.vy += Math.sin(s.angle) * power * dt;
    G.fuel = Math.max(0, G.fuel - dt * (boost ? 4.6 - G.upgrades.engine * 0.5 : 1.55));
    thrusting = true;
    if (Math.random() < 0.75) {
      G.particles.push({ x: s.x - Math.cos(s.angle) * 22, y: s.y - Math.sin(s.angle) * 22,
        vx: -Math.cos(s.angle) * 150 + (Math.random() - 0.5) * 40,
        vy: -Math.sin(s.angle) * 150 + (Math.random() - 0.5) * 40,
        life: 0.45, max: 0.45, color: boost ? '#9fd8ff' : '#ffb37a', r: 3 });
    }
  }
  if (down('s', 'arrowdown')) { const damp = Math.pow(0.12, dt); s.vx *= damp; s.vy *= damp; }
  s.thrust = thrusting ? (boost ? 1.6 : 1) : Math.max(0, s.thrust - dt * 4);
  setEngine(s.thrust * 0.7);

  // Gravity wells: planets tug gently, the black hole and the Core pull hard.
  for (const p of G.sector.planets) {
    const d = dist(s, p);
    if (d < p.r * 3.2 && d > p.r * 0.7) {
      const pull = 2600 / Math.max(60, d);
      s.vx += (p.x - s.x) / d * pull * dt; s.vy += (p.y - s.y) / d * pull * dt;
    }
    if (d < p.r * 0.82) { // skim the atmosphere, pushed back out
      const a = angleTo(p, s);
      s.x = p.x + Math.cos(a) * p.r * 0.82; s.y = p.y + Math.sin(a) * p.r * 0.82;
      s.vx *= 0.6; s.vy *= 0.6;
    }
  }
  for (const a of G.sector.anomalies) {
    if (a.kind === 'comet' && !a.done) {
      a.x += a.vx * dt; a.y += a.vy * dt;
      if (a.x < 200 || a.x > WORLD_W - 200) a.vx *= -1;
      if (a.y < 200 || a.y > WORLD_H - 200) a.vy *= -1;
      if (Math.random() < 0.5) G.particles.push({ x: a.x, y: a.y, vx: -a.vx * 0.4, vy: -a.vy * 0.4,
        life: 1.1, max: 1.1, color: '#b8e6ff', r: 2.4 });
    }
    if (a.kind === 'blackhole' || a.kind === 'core') {
      const d = dist(s, a);
      if (d < 620 && d > 30) {
        const pull = (a.kind === 'blackhole' ? 52000 : 30000) / (d * d) * 60;
        s.vx += (a.x - s.x) / d * pull * dt; s.vy += (a.y - s.y) / d * pull * dt;
      }
      if (d < 64) {
        G.hull -= dt * 16; G.cam.shake = Math.max(G.cam.shake, 4);
        if (Math.random() < dt * 2) { say('Hull screaming — break away!'); sfx.alarm(); }
      }
    }
  }
  for (const rock of G.sector.asteroids) {
    rock.x += rock.vx * dt; rock.y += rock.vy * dt; rock.rot += rock.vr * dt;
    if (rock.x < 0) rock.x += WORLD_W; if (rock.x > WORLD_W) rock.x -= WORLD_W;
    if (rock.y < 0) rock.y += WORLD_H; if (rock.y > WORLD_H) rock.y -= WORLD_H;
    const d = dist(s, rock);
    if (d < rock.r + 16) {
      const speed = Math.hypot(s.vx, s.vy);
      const a = angleTo(rock, s);
      s.x = rock.x + Math.cos(a) * (rock.r + 17); s.y = rock.y + Math.sin(a) * (rock.r + 17);
      s.vx = Math.cos(a) * speed * 0.45; s.vy = Math.sin(a) * speed * 0.45;
      if (speed > 90) {
        const dmg = Math.round((speed - 70) / 9);
        G.hull -= dmg; G.cam.shake = 8; sfx.alarm();
        logEvent(`Asteroid strike: hull -${dmg}`);
        burst(s.x, s.y, '#ff9a7a', 18, 140);
      }
    }
  }

  const speedCap = 460;
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > speedCap) { s.vx *= speedCap / speed; s.vy *= speedCap / speed; }
  s.x = clamp(s.x + s.vx * dt, 40, WORLD_W - 40);
  s.y = clamp(s.y + s.vy * dt, 40, WORLD_H - 40);
  G.sol = 1 + Math.floor(G.time / 75);

  G.near = nearestInteractable();
  // Scanning: hold E near an unscanned world or anomaly.
  const scanTarget = G.near && ((G.near.kind === 'planet' && !G.near.obj.scanned) ||
                                (G.near.kind === 'anomaly' && !G.near.obj.done)) ? G.near : null;
  if (scanTarget && down('e')) {
    if (!G.scan || G.scan.obj !== scanTarget.obj) G.scan = { obj: scanTarget.obj, kind: scanTarget.kind, p: 0 };
    G.scan.p += dt / (2.4 - G.upgrades.scanner * 0.55);
    if (Math.random() < dt * 6) sfx.scanTick();
    if (G.scan.p >= 1) { completeScan(G.scan.obj, G.scan.kind); G.scan = null; }
  } else if (G.scan) G.scan.p = Math.max(0, G.scan.p - dt * 0.7);

  if (consumePress('f') && G.near) {
    if (G.near.kind === 'planet') tryLand(G.near.obj);
    else if (G.near.kind === 'station') { G.mode = 'dock'; sfx.dock(); logEvent(`Docked at ${G.sector.station.name}`); }
    else if (G.near.kind === 'gate') warp();
    else if (G.near.kind === 'anomaly') say('Hold E to scan it');
  }
  if (consumePress('m')) G.mode = 'chart';
  if (consumePress('h')) G.mode = 'help';

  if (G.hull <= 0) finishExpedition(false, 'The hull gave out among uncharted stars.');
  else if (G.fuel <= 0 && Math.hypot(s.vx, s.vy) < 14 && (!G.near || G.near.kind !== 'station')) {
    finishExpedition(false, 'Tanks dry, drifting. The chart ends mid-sentence.');
  }
  if (G.fuel < 18 && G.fuel > 0 && Math.random() < dt * 0.25) say('Fuel low — a station sells more');
}

function handleMenus() {
  if (G.mode === 'title') {
    if (consumePress('enter') || consumePress(' ') || consumePress('click')) { G.mode = 'play'; logEvent('Undocked. First survey leg begins.'); }
  } else if (G.mode === 'dock') {
    for (let i = 1; i <= 6; i++) if (consumePress(String(i))) dockAction(i - 1);
    if (consumePress('escape') || consumePress('f')) G.mode = 'play';
  } else if (G.mode === 'chart' || G.mode === 'help') {
    if (consumePress('m') || consumePress('escape') || consumePress('h') || consumePress('click')) G.mode = 'play';
  } else if (G.mode === 'win' || G.mode === 'over') {
    if (consumePress('r') || consumePress('enter')) G = newGame();
  }
  clearPresses();
}

window.__voidCartographer = () => G;
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  handleMenus();
  drawWorld(ctx, G);
  drawHud(ctx, G);
  if (G.mode === 'title') drawTitle(ctx, G);
  if (G.mode === 'dock') drawDock(ctx, G);
  if (G.mode === 'chart' || G.mode === 'help') drawChart(ctx, G);
  if (G.mode === 'win' || G.mode === 'over') drawEndScreen(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
