// Interface: resource gauges, objective, expedition log, minimap, and the
// title / dock / chart / end screens. Styled like a survey ship's console.
import { clamp } from './random.js';
import { UPGRADES } from './main.js';

const FONT = '"Segoe UI", system-ui, sans-serif';
function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(8,14,34,${alpha})`;
  ctx.strokeStyle = 'rgba(120,180,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}
function bar(ctx, x, y, w, frac, color, label, value) {
  ctx.font = `600 13px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(200,224,255,0.9)';
  ctx.fillText(label, x, y - 5);
  ctx.textAlign = 'right'; ctx.fillText(value, x + w, y - 5); ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 11, 5); ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, w * clamp(frac, 0, 1));
  if (fw > 4) { ctx.beginPath(); ctx.roundRect(x, y, fw, 11, 5); ctx.fill(); }
}

export function drawHud(ctx, G) {
  if (G.mode === 'title') return;
  // top-left: ship status + resources
  panel(ctx, 18, 16, 308, 148);
  ctx.font = `700 17px ${FONT}`; ctx.fillStyle = '#eaf4ff'; ctx.textAlign = 'left';
  ctx.fillText('SSV CARTOGRAPHER', 36, 44);
  ctx.font = `600 13px ${FONT}`; ctx.fillStyle = 'rgba(170,205,245,0.9)';
  ctx.fillText(`${G.sector.name} · Sol ${G.sol}`, 36, 64);
  bar(ctx, 36, 84, 272, G.fuel / G.maxFuel, G.fuel < 20 ? '#ff7a5e' : '#ffb37a',
      'FUEL', `${Math.ceil(G.fuel)} / ${G.maxFuel}`);
  bar(ctx, 36, 116, 272, G.hull / G.maxHull, G.hull < 30 ? '#ff7a5e' : '#7dffb0',
      'HULL', `${Math.ceil(G.hull)} / ${G.maxHull}`);
  ctx.font = `800 14.5px ${FONT}`; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`◈ ${G.credits} credits`, 36, 152);
  ctx.fillStyle = '#9fe8ff';
  ctx.fillText(`▦ ${G.data} data`, 148, 152);
  ctx.fillStyle = '#ffc8e8';
  ctx.fillText(`◆ ${G.samples} samples`, 224, 152);
  // objective banner
  panel(ctx, 396, 16, 488, 86);
  ctx.font = `700 13px ${FONT}`; ctx.fillStyle = 'rgba(160,205,255,0.95)'; ctx.textAlign = 'center';
  ctx.fillText('EXPEDITION OBJECTIVE', 640, 38);
  ctx.font = `700 17px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText(G.objective, 640, 60);
  ctx.font = `600 13px ${FONT}`; ctx.fillStyle = 'rgba(200,224,255,0.85)';
  ctx.fillText(`Worlds charted: ${G.charted} / 14${G.coreScanned ? ' · Pale Core ✓' : ''}`, 640, 80);
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i < G.charted ? '#7dffd0' : 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(640 - 13 * 11 + i * 22, 90, 4.5, 0, 7); ctx.fill();
  }
  drawMinimap(ctx, G);
  // expedition log, bottom-left
  panel(ctx, 18, 540, 430, 162);
  ctx.font = `700 13px ${FONT}`; ctx.fillStyle = 'rgba(160,205,255,0.95)'; ctx.textAlign = 'left';
  ctx.fillText('EXPEDITION LOG', 36, 564);
  ctx.font = `500 14.5px ${FONT}`;
  G.log.slice(0, 5).forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#7dffd0' : 'rgba(125,255,208,0.35)';
    ctx.fillRect(36, 578 + i * 22, 4, 15);
    ctx.fillStyle = i === 0 ? '#ffffff' : `rgba(198,222,248,${0.92 - i * 0.13})`;
    ctx.fillText(line.length > 56 ? line.slice(0, 55) + '…' : line, 50, 590 + i * 22);
  });
  // controls hint, bottom-right
  ctx.font = `600 13.5px ${FONT}`; ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(185,214,248,0.85)';
  ctx.fillText('W thrust · A/D turn · S brake · SHIFT boost', 1262, 668);
  ctx.fillText('E scan (hold) · F land / dock / warp · M chart', 1262, 690);
  // context prompt
  if (G.mode === 'play' && G.near) {
    const n = G.near;
    let text = '';
    if (n.kind === 'planet') {
      text = !n.obj.scanned ? `Hold E — scan this uncharted world`
        : n.obj.landed ? `${n.obj.name} — sampled ✓`
        : n.obj.type.samples === 0 ? `${n.obj.name} — no surface to land on`
        : `F — land on ${n.obj.name} (+${n.obj.type.samples} samples, hazard ${Math.round(n.obj.type.danger * 100)}%)`;
    } else if (n.kind === 'station') text = `F — dock at ${n.obj.name} (sell · refuel · upgrade)`;
    else if (n.kind === 'gate') text = n.obj.open ? 'F — warp through the gate' : `Warp gate dormant — chart ${Math.max(0, 8 - G.charted)} more worlds`;
    else if (n.kind === 'anomaly') text = `Hold E — scan ${n.obj.name}`;
    if (text) {
      ctx.font = `700 18px ${FONT}`;
      const w = ctx.measureText(text).width + 44;
      panel(ctx, 640 - w / 2, 622, w, 40, 0.88);
      ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
      ctx.fillText(text, 640, 648);
    }
  }
  if (G.messageT > 0 && G.message) {
    ctx.font = `700 18px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,200,150,0.97)';
    ctx.fillText(G.message, 640, 606);
  }
  // discovery toast
  if (G.toast) {
    const t = G.toast;
    const a = clamp(Math.min(t.t, 5.2 - t.t + 0.4), 0, 1);
    ctx.globalAlpha = a;
    panel(ctx, 800, 470, 462, 118, 0.92);
    ctx.strokeStyle = 'rgba(255,220,150,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(800, 470, 462, 118, 12); ctx.stroke();
    ctx.font = `800 19px ${FONT}`; ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'left';
    ctx.fillText(t.title, 824, 504);
    ctx.font = `500 16px ${FONT}`; ctx.fillStyle = '#eef6ff';
    wrapText(ctx, t.body, 824, 532, 420, 21, 2);
    if (t.sub) {
      ctx.font = `600 14px ${FONT}`; ctx.fillStyle = 'rgba(170,220,255,0.95)';
      ctx.fillText(t.sub, 824, 574);
    }
    ctx.globalAlpha = 1;
  }
}

function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lh); lines++; line = '';
      if (lines >= maxLines) return;
    }
    line += word + ' ';
  }
  if (line && lines < maxLines) ctx.fillText(line.trim(), x, y + lines * lh);
}

function drawMinimap(ctx, G) {
  const x = 1012, y = 16, w = 250, h = 176;
  panel(ctx, x, y, w, h);
  ctx.font = `700 12px ${FONT}`; ctx.fillStyle = 'rgba(160,205,255,0.95)'; ctx.textAlign = 'left';
  ctx.fillText(`CHART — ${G.sector.name.toUpperCase()}`, x + 12, y + 20);
  const mx = (wx) => x + 10 + wx / 5400 * (w - 20);
  const my = (wy) => y + 28 + wy / 3800 * (h - 38);
  const un = G.sector.planets.filter((q) => !q.scanned)
    .sort((a, b) => Math.hypot(a.x - G.ship.x, a.y - G.ship.y) - Math.hypot(b.x - G.ship.x, b.y - G.ship.y))[0];
  if (un) {
    ctx.strokeStyle = 'rgba(255,217,138,0.7)'; ctx.lineWidth = 1.8; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(mx(G.ship.x), my(G.ship.y)); ctx.lineTo(mx(un.x), my(un.y)); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const p of G.sector.planets) {
    ctx.fillStyle = p.scanned ? p.type.land : 'rgba(255,233,168,0.9)';
    ctx.beginPath(); ctx.arc(mx(p.x), my(p.y), p.scanned ? 6 : 4.5, 0, 7); ctx.fill();
    if (!p.scanned) {
      ctx.strokeStyle = 'rgba(255,217,138,0.85)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(mx(p.x), my(p.y), 8, 0, 7); ctx.stroke();
    }
  }
  ctx.font = `700 10.5px ${FONT}`; ctx.fillStyle = 'rgba(190,230,255,0.95)'; ctx.textAlign = 'center';
  ctx.fillText('STATION', mx(G.sector.station.x), my(G.sector.station.y) - 10);
  ctx.fillText('GATE', mx(G.sector.gate.x), my(G.sector.gate.y) - 12);
  for (const a of G.sector.anomalies) {
    ctx.fillStyle = a.done ? 'rgba(150,180,205,0.6)' : '#ffd9f2';
    ctx.save(); ctx.translate(mx(a.x), my(a.y)); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3.5, -3.5, 7, 7); ctx.restore();
  }
  ctx.fillStyle = '#7dffb0';
  ctx.beginPath(); ctx.arc(mx(G.sector.station.x), my(G.sector.station.y), 5.5, 0, 7); ctx.fill();
  ctx.strokeStyle = G.sector.gate.open ? '#7dd8ff' : 'rgba(140,155,180,0.7)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(mx(G.sector.gate.x), my(G.sector.gate.y), 7, 0, 7); ctx.stroke();
  // ship arrow
  ctx.save(); ctx.translate(mx(G.ship.x), my(G.ship.y)); ctx.rotate(G.ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -4.5); ctx.lineTo(-5, 4.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawTitle(ctx, G) {
  ctx.fillStyle = 'rgba(3,5,16,0.45)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.font = `800 76px ${FONT}`;
  const grad = ctx.createLinearGradient(340, 0, 940, 0);
  grad.addColorStop(0, '#9fe8ff'); grad.addColorStop(0.5, '#ffffff'); grad.addColorStop(1, '#ffe9a8');
  ctx.fillStyle = grad;
  ctx.fillText('VOID CARTOGRAPHER', 640, 196);
  ctx.font = `600 21px ${FONT}`; ctx.fillStyle = 'rgba(205,230,255,0.95)';
  ctx.fillText('Chart two sectors. Mind your fuel. Come home with the map.', 640, 238);
  panel(ctx, 390, 278, 500, 252, 0.85);
  ctx.font = `500 17.5px ${FONT}`; ctx.fillStyle = '#e8f2ff';
  const lines = [
    'Scan uncharted worlds (hold E), land for samples (F)',
    'Fuel is distance — stations sell more, and buy your data',
    'Chart 8 worlds to wake the warp gate to the Deep Reach',
    'There, scan The Pale Core and file a 14-world chart',
    '',
    'W thrust · A/D turn · S brake · SHIFT boost',
    'Mouse aims, click thrusts · touch drag steers · M chart',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 322 + i * 30));
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = Math.sin(G.time * 3.4) > -0.2 ? '#ffe9a8' : 'rgba(255,233,168,0.45)';
  ctx.fillText('▶  PRESS ENTER OR CLICK TO UNDOCK', 640, 596);
}

export function drawDock(ctx, G) {
  ctx.fillStyle = 'rgba(3,5,16,0.55)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 330, 92, 620, 536, 0.94);
  ctx.textAlign = 'center';
  ctx.font = `800 30px ${FONT}`; ctx.fillStyle = '#eaf4ff';
  ctx.fillText(`${G.sector.station.name}`, 640, 142);
  ctx.font = `600 16px ${FONT}`; ctx.fillStyle = 'rgba(190,220,250,0.95)';
  ctx.fillText(`◈ ${G.credits} credits · ▦ ${G.data} data · ◆ ${G.samples} samples · fuel ${Math.ceil(G.fuel)}/${G.maxFuel} · hull ${Math.ceil(G.hull)}/${G.maxHull}`, 640, 172);
  ctx.font = `600 13.5px ${FONT}`; ctx.fillStyle = 'rgba(160,205,255,0.9)';
  ctx.fillText('Chart data buys 2◈/▦ · samples 14◈/◆ · deeper sectors pay more', 640, 196);
  const sell = G.data * 2 + G.samples * 14;
  const rows = [
    ['1', 'Sell chart data + samples', sell > 0 ? `+${sell} credits` : 'nothing to sell'],
    ['2', 'Refuel + repair hull', `${Math.ceil((G.maxFuel - G.fuel) * 0.5 + (G.maxHull - G.hull) * 0.7)} credits`],
    ...UPGRADES.map((u, i) => [String(i + 3), `${u.name} Mk ${G.upgrades[u.key]} → ${Math.min(3, G.upgrades[u.key] + 1)} — ${u.desc}`,
                               G.upgrades[u.key] >= 3 ? 'MAX' : `${u.cost + G.upgrades[u.key] * 60} credits`]),
  ];
  rows.forEach((row, i) => {
    const y = 226 + i * 58;
    ctx.fillStyle = 'rgba(70,130,220,0.16)';
    ctx.beginPath(); ctx.roundRect(366, y - 30, 548, 48, 10); ctx.fill();
    ctx.font = `800 19px ${FONT}`; ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'left';
    ctx.fillText(row[0], 388, y + 2);
    ctx.font = `600 17px ${FONT}`; ctx.fillStyle = '#eef6ff';
    ctx.fillText(row[1], 424, y + 2);
    ctx.textAlign = 'right'; ctx.fillStyle = '#9fe8ff';
    ctx.fillText(row[2], 892, y + 2);
  });
  ctx.textAlign = 'center';
  ctx.font = `600 16px ${FONT}`; ctx.fillStyle = 'rgba(190,220,250,0.9)';
  ctx.fillText(G.charted >= 14 && G.coreScanned
    ? 'Your chart is complete — press 1 to file it and finish the expedition'
    : 'Press 1–6 to trade · ESC / F to undock', 640, 592);
}

export function drawChart(ctx, G) {
  ctx.fillStyle = 'rgba(3,5,16,0.72)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 190, 56, 900, 608, 0.95);
  ctx.textAlign = 'center';
  ctx.font = `800 30px ${FONT}`; ctx.fillStyle = '#eaf4ff';
  ctx.fillText(`STAR CHART — ${G.sector.name}`, 640, 104);
  const x0 = 240, y0 = 132, w = 800, h = 420;
  ctx.strokeStyle = 'rgba(120,180,255,0.35)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(x0, y0, w, h);
  const mx = (wx) => x0 + wx / 5400 * w;
  const my = (wy) => y0 + wy / 3800 * h;
  // starfield + surveyed route constellation
  for (let i = 0; i < 130; i++) {
    const fx = x0 + ((i * 613) % 1000) / 1000 * w, fy = y0 + ((i * 389) % 1000) / 1000 * h;
    ctx.fillStyle = `rgba(210,232,255,${0.25 + (i % 5) * 0.13})`;
    ctx.beginPath(); ctx.arc(fx, fy, i % 7 === 0 ? 1.8 : 1.1, 0, 7); ctx.fill();
  }
  const chartedPts = G.sector.planets.filter((q) => q.scanned);
  ctx.strokeStyle = 'rgba(125,255,208,0.4)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 5]);
  ctx.beginPath();
  chartedPts.forEach((q, i) => { if (i === 0) ctx.moveTo(mx(q.x), my(q.y)); else ctx.lineTo(mx(q.x), my(q.y)); });
  ctx.stroke(); ctx.setLineDash([]);
  // fuel range ring around the ship: how far this tank reaches
  ctx.strokeStyle = 'rgba(255,179,122,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([7, 7]);
  ctx.beginPath(); ctx.arc(mx(G.ship.x), my(G.ship.y), G.fuel * 13 / 5400 * w, 0, 7); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = `700 12px ${FONT}`; ctx.fillStyle = '#ffb37a';
  ctx.fillText(`fuel range ≈ ${Math.round(G.fuel)}`, mx(G.ship.x), my(G.ship.y) - G.fuel * 13 / 5400 * w - 8);
  for (const p of G.sector.planets) {
    const g = ctx.createRadialGradient(mx(p.x) - 4, my(p.y) - 4, 2, mx(p.x), my(p.y), 15);
    g.addColorStop(0, p.scanned ? p.type.sky : '#8a93a8');
    g.addColorStop(1, p.scanned ? p.type.sea : '#3a4152');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(mx(p.x), my(p.y), 14, 0, 7); ctx.fill();
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = 'rgba(220,238,255,0.95)';
    ctx.fillText(p.scanned ? `${p.name} (${p.type.kind})` : '?', mx(p.x), my(p.y) + 30);
  }
  ctx.fillStyle = '#7dffb0';
  ctx.beginPath(); ctx.arc(mx(G.sector.station.x), my(G.sector.station.y), 8, 0, 7); ctx.fill();
  ctx.font = `600 13px ${FONT}`; ctx.fillText(G.sector.station.name, mx(G.sector.station.x), my(G.sector.station.y) + 26);
  ctx.strokeStyle = G.sector.gate.open ? '#7dd8ff' : '#7a8499'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(mx(G.sector.gate.x), my(G.sector.gate.y), 12, 0, 7); ctx.stroke();
  ctx.fillStyle = '#cfe8ff'; ctx.fillText('warp gate', mx(G.sector.gate.x), my(G.sector.gate.y) + 30);
  for (const a of G.sector.anomalies) {
    ctx.fillStyle = a.done ? 'rgba(150,180,205,0.6)' : '#ffd9f2';
    ctx.save(); ctx.translate(mx(a.x), my(a.y)); ctx.rotate(Math.PI / 4); ctx.fillRect(-6, -6, 12, 12); ctx.restore();
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = 'rgba(255,220,245,0.95)';
    ctx.fillText(a.name, mx(a.x), my(a.y) + 28);
  }
  ctx.save(); ctx.translate(mx(G.ship.x), my(G.ship.y)); ctx.rotate(G.ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-8, -7); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.font = `600 16px ${FONT}`; ctx.fillStyle = 'rgba(200,228,255,0.95)';
  ctx.fillText('W thrust · A/D turn · S brake · SHIFT boost · E scan · F land/dock/warp · M close chart', 640, 596);
  ctx.fillText(G.objective, 640, 626);
}

export function drawEndScreen(ctx, G) {
  ctx.fillStyle = 'rgba(3,5,16,0.62)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 130, 600, 460, 0.94);
  ctx.textAlign = 'center';
  ctx.font = `800 44px ${FONT}`;
  ctx.fillStyle = G.mode === 'win' ? '#ffe9a8' : '#ff9a7a';
  ctx.fillText(G.mode === 'win' ? '✦ CHART COMPLETE ✦' : 'EXPEDITION LOST', 640, 206);
  ctx.font = `500 18px ${FONT}`; ctx.fillStyle = '#e8f2ff';
  wrapText(ctx, G.endReason, 640 - ctx.measureText(G.endReason).width / 2 > 380 ? 640 - 250 : 390, 248, 500, 24, 2);
  const rows = [
    ['Worlds charted', `${G.charted} / 14`],
    ['Landings', String(G.stats.landings)],
    ['Data + samples aboard', `${G.data} ▦ · ${G.samples} ◆`],
    ['Credits earned selling', `◈ ${G.stats.sold}`],
    ['Sols at void', String(G.sol)],
    ['FINAL SCORE', String(G.score)],
  ];
  rows.forEach((row, i) => {
    const y = 330 + i * 40;
    ctx.font = i === rows.length - 1 ? `800 24px ${FONT}` : `600 18px ${FONT}`;
    ctx.fillStyle = i === rows.length - 1 ? '#ffe9a8' : 'rgba(200,228,255,0.95)';
    ctx.textAlign = 'left'; ctx.fillText(row[0], 440, y);
    ctx.textAlign = 'right'; ctx.fillText(row[1], 840, y);
  });
  ctx.textAlign = 'center';
  ctx.font = `700 19px ${FONT}`; ctx.fillStyle = '#9fe8ff';
  ctx.fillText('Press R for a new expedition', 640, 556);
}
