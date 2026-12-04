// Screenshot staging (?shot=cover|scan|chart|dock): puts the real game into
// representative mid-expedition states so the entry screenshots are honest
// renders of actual play, never mock-ups.
export function applyShot(G, shot) {
  const sec = G.sector;
  G.mode = 'play';
  G.credits = 214; G.data = 96; G.samples = 7;
  G.fuel = 68; G.hull = 84; G.sol = 6; G.time = 412;
  const bySize = [...sec.planets].sort((a, b) => (b.r + (b.ring ? 40 : 0)) - (a.r + (a.ring ? 40 : 0)));
  const hero = bySize[0];
  sec.planets.slice(0, 6).forEach((p, i) => { p.scanned = true; if (i < 3) p.landed = true; });
  G.charted = 6;
  G.log = [
    `Charted ${sec.planets[2].name} (${sec.planets[2].type.kind}) +${sec.planets[2].dataValue} data`,
    `Landed on ${sec.planets[1].name}: +${sec.planets[1].type.samples} samples`,
    'Salvaged a dead freighter: +26 data, +2 samples',
    `Docked at ${sec.station.name}`,
    'Undocked. First survey leg begins.',
  ];
  if (shot === 'cover') {
    hero.scanned = true; hero.landed = false;
    G.ship.x = hero.x - hero.r - 355; G.ship.y = hero.y + 205;
    G.ship.angle = Math.atan2(hero.y - G.ship.y, hero.x - G.ship.x);
    G.ship.vx = Math.cos(G.ship.angle) * 190; G.ship.vy = Math.sin(G.ship.angle) * 190;
    G.ship.thrust = 1.2;
    G.toast = { title: `DISCOVERY — ${hero.name}`, body: hero.type.find,
                sub: `${hero.type.kind} world · ${hero.type.trait} · +${hero.dataValue} data`, t: 4.6 };
    G.near = { obj: hero, kind: 'planet', d: 90 };
  } else if (shot === 'scan') {
    const target = sec.anomalies.find((a) => a.kind === 'derelict') || sec.planets[7];
    G.ship.x = target.x - 300; G.ship.y = target.y + 150;
    G.ship.angle = Math.atan2(target.y - G.ship.y, target.x - G.ship.x);
    G.ship.vx = 60; G.ship.vy = -30; G.ship.thrust = 0.8;
    G.scan = { obj: target, kind: target.kind ? 'anomaly' : 'planet', p: 0.97 };
    G.near = { obj: target, kind: G.scan.kind, d: 80 };
    G.objective = 'Chart 8 worlds to wake the warp gate';
  } else if (shot === 'chart') {
    G.mode = 'chart';
    sec.gate.open = true;
    G.charted = 9;
    G.objective = 'The warp gate is awake — fly through it';
    G.ship.x = sec.station.x + 420; G.ship.y = sec.station.y - 260; G.ship.angle = -0.7;
  } else if (shot === 'dock') {
    G.mode = 'dock';
    G.upgrades = { engine: 1, tank: 1, scanner: 0, hull: 1 };
    G.maxFuel = 140; G.fuel = 92; G.maxHull = 135; G.hull = 118;
    G.ship.x = sec.station.x + 150; G.ship.y = sec.station.y + 40;
  }
}
