// Galaxy generation: two chartable sectors of planets, stations and anomalies.
// Every world has a type, a hazard rating and a discovery worth logging, so
// deciding where to burn fuel next is the heart of the game.
import { makeRng, range, int, pick, chance } from './random.js';

export const WORLD_W = 5400;
export const WORLD_H = 3800;

export const PLANET_TYPES = [
  { kind: 'Verdant',  land: '#3fae6a', sea: '#1d6f8e', sky: '#9fe8c0', trait: 'breathable canopy seas',
    find: 'Singing reed forests hum in the trade winds.', samples: 3, danger: 0.1 },
  { kind: 'Ocean',    land: '#2e7fd9', sea: '#123f7d', sky: '#a8d8ff', trait: 'one endless warm ocean',
    find: 'Bioluminescent tides spell slow spirals at dusk.', samples: 3, danger: 0.15 },
  { kind: 'Desert',   land: '#d9a24a', sea: '#a86f2a', sky: '#ffe3ae', trait: 'glass dunes and dry riverbeds',
    find: 'A buried aqueduct still ticks with trapped water.', samples: 2, danger: 0.25 },
  { kind: 'Ice',      land: '#cfe9f5', sea: '#7fb6d9', sky: '#ffffff', trait: 'frozen seas over a dark ocean',
    find: 'Something large moves beneath the ice, unhurried.', samples: 3, danger: 0.3 },
  { kind: 'Volcanic', land: '#8a3b2e', sea: '#e85d26', sky: '#ffb37a', trait: 'lava rivers, ash rain',
    find: 'Obsidian spires ring like bells in the updraft.', samples: 4, danger: 0.55 },
  { kind: 'Crystal',  land: '#7a5fd0', sea: '#3d2a7d', sky: '#d9c8ff', trait: 'quartz forests, prismatic storms',
    find: 'Crystals store yesterday\u2019s lightning and hum it back.', samples: 5, danger: 0.4 },
  { kind: 'Gas Giant', land: '#c98a5a', sea: '#8a5a8e', sky: '#ffd9b0', trait: 'banded storms, no surface',
    find: 'A storm older than the chart itself stares back.', samples: 0, danger: 0.35 },
  { kind: 'Ruin World', land: '#9a8f7a', sea: '#5d5648', sky: '#e8dfc8', trait: 'cities without inhabitants',
    find: 'Streetlights still cycle for nobody. Data cores intact.', samples: 5, danger: 0.45 },
];

const NAME_A = ['Kel', 'Vor', 'Ash', 'Mir', 'Tal', 'Ond', 'Ser', 'Hal', 'Ith', 'Rua', 'Nem', 'Cal', 'Ost', 'Yar', 'Bel', 'Thren'];
const NAME_B = ['ara', 'une', 'is', 'ova', 'ek', 'ath', 'ora', 'in', 'essa', 'ur', 'aea', 'os'];
const STATION_NAMES = ['Tallyman Station', 'Last Lantern', 'Port Meridian', 'The Quiet Dock'];
const SECTOR_NAMES = ['The Shallows', 'The Deep Reach'];

function scatter(rng, placed, minGap) {
  for (let tries = 0; tries < 80; tries++) {
    const p = { x: range(rng, 420, WORLD_W - 420), y: range(rng, 380, WORLD_H - 380) };
    if (placed.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > minGap)) return p;
  }
  return { x: range(rng, 600, WORLD_W - 600), y: range(rng, 500, WORLD_H - 500) };
}

export function generateSector(seed, sectorIndex) {
  const rng = makeRng(seed * 7919 + sectorIndex * 104729 + 13);
  const placed = [{ x: WORLD_W / 2, y: WORLD_H / 2 }];
  const planets = [];
  const count = sectorIndex === 0 ? 11 : 12;
  for (let i = 0; i < count; i++) {
    const pos = scatter(rng, placed, 640);
    placed.push(pos);
    const type = PLANET_TYPES[int(rng, 0, PLANET_TYPES.length - 1)];
    planets.push({
      id: `s${sectorIndex}p${i}`, x: pos.x, y: pos.y,
      r: range(rng, 64, 118), type,
      name: pick(rng, NAME_A) + pick(rng, NAME_B),
      ring: chance(rng, 0.3), moons: int(rng, 0, 2),
      seed: int(rng, 1, 99999), scanned: false, landed: false,
      dataValue: int(rng, 18, 34) + sectorIndex * 10,
    });
  }
  const stationPos = { x: WORLD_W / 2 + range(rng, -260, 260), y: WORLD_H / 2 + range(rng, -220, 220) };
  const station = { x: stationPos.x, y: stationPos.y, r: 54, name: STATION_NAMES[sectorIndex % STATION_NAMES.length] };
  const gatePos = scatter(rng, placed, 700);
  const gate = { x: gatePos.x, y: gatePos.y, r: 70, open: sectorIndex > 0 };
  const anomalies = [];
  const kinds = sectorIndex === 0 ? ['derelict', 'comet', 'nebula'] : ['blackhole', 'derelict', 'comet', 'core'];
  for (const kind of kinds) {
    const pos = scatter(rng, placed, 560);
    placed.push(pos);
    anomalies.push({
      kind, x: pos.x, y: pos.y, r: kind === 'blackhole' || kind === 'core' ? 92 : 60,
      seed: int(rng, 1, 99999), done: false,
      vx: kind === 'comet' ? range(rng, -26, 26) : 0,
      vy: kind === 'comet' ? range(rng, -18, 18) : 0,
      name: { derelict: 'Drifting Derelict', comet: 'Ice Comet', nebula: 'Veil Nebula',
              blackhole: 'The Hungry Dark', core: 'The Pale Core' }[kind],
    });
  }
  const asteroids = [];
  for (let i = 0; i < 90; i++) {
    asteroids.push({
      x: range(rng, 80, WORLD_W - 80), y: range(rng, 80, WORLD_H - 80),
      r: range(rng, 10, 30), vx: range(rng, -14, 14), vy: range(rng, -14, 14),
      rot: range(rng, 0, 6.28), vr: range(rng, -0.5, 0.5), seed: int(rng, 1, 9999),
    });
  }
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({ x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H),
                 r: range(rng, 0.6, 2.2), tw: range(rng, 0, 6.28), depth: pick(rng, [0.25, 0.5, 0.8]) });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({ x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H),
                   r: range(rng, 380, 820), hue: pick(rng, [222, 262, 192, 318]) });
  }
  return { index: sectorIndex, name: SECTOR_NAMES[sectorIndex], planets, station, gate, anomalies, asteroids, stars, nebulae };
}
