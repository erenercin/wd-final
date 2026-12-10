// Klavye + fare. Pointer lock varsa onu, yoksa sürükleyerek bakmayı kullanır.
export const input = {
  keys: new Set(),
  pressed: new Set(),   // bu karede basılanlar
  dx: 0, dy: 0,
  attack: false,
  locked: false,
  held: false,     // sol tık basılı (M4 için)
};

export function initInput(canvas) {
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys.add(e.code); input.pressed.add(e.code);
    if (e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => input.keys.delete(e.code));
  addEventListener('blur', () => input.keys.clear());

  let dragging = false;
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (!input.locked && canvas.requestPointerLock) {
      try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
    }
    input.held = true;
    input.attack = true; // kilit yoksa da vur (bazı tarayıcılar pointer lock vermez)
    dragging = true;
  });
  addEventListener('mouseup', () => { dragging = false; input.held = false; });
  addEventListener('mousemove', (e) => {
    if (input.locked || dragging) { input.dx += e.movementX; input.dy += e.movementY; }
  });
  document.addEventListener('pointerlockchange', () => {
    input.locked = document.pointerLockElement === canvas;
  });
}

export function endFrame() {
  input.pressed.clear();
  input.dx = input.dy = 0;
  input.attack = false;
}

export const down = (c) => input.keys.has(c);
export const hit = (c) => input.pressed.has(c);
