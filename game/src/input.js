// Keyboard, mouse and touch input in one small state object.
// WASD/arrows fly, mouse aims and click thrusts toward the pointer,
// touch drag steers; E scans, F interacts, M opens the chart.
export const input = {
  keys: new Set(), pressed: new Set(),
  mouse: { x: 640, y: 360, down: false },
  touch: { active: false, x: 0, y: 0, id: null },
  anyGesture: false,
};

export function initInput(canvas, onGesture) {
  const gesture = () => { if (!input.anyGesture) { input.anyGesture = true; onGesture(); } };
  window.addEventListener('keydown', (e) => {
    gesture();
    const k = e.key.toLowerCase();
    if (!input.keys.has(k)) input.pressed.add(k);
    input.keys.add(k);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * 1280, y: (e.clientY - r.top) / r.height * 720 };
  };
  canvas.addEventListener('pointermove', (e) => {
    const p = toGame(e); input.mouse.x = p.x; input.mouse.y = p.y;
    if (input.touch.active && e.pointerId === input.touch.id) { input.touch.x = p.x; input.touch.y = p.y; }
  });
  canvas.addEventListener('pointerdown', (e) => {
    gesture();
    const p = toGame(e); input.mouse.x = p.x; input.mouse.y = p.y;
    input.pressed.add('click');
    if (e.pointerType === 'touch') {
      input.touch = { active: true, x: p.x, y: p.y, id: e.pointerId };
    } else input.mouse.down = true;
  });
  const release = (e) => {
    input.mouse.down = false;
    if (e.pointerId === input.touch.id) input.touch.active = false;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
}

export const down = (...ks) => ks.some((k) => input.keys.has(k));
export function consumePress(k) {
  if (input.pressed.has(k)) { input.pressed.delete(k); return true; }
  return false;
}
export function clearPresses() { input.pressed.clear(); }
