// Keyboard + mouse input. Tracks held keys, edge-triggered presses,
// and the mouse position over the canvas (for steering the diver).

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: canvas.width / 2,
    mouseY: canvas.height / 2,
    mouseActive: false,
    mouseDown: false,
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.code);
    input.pressed.add(event.code);
    if (
      event.code === 'ArrowUp' ||
      event.code === 'ArrowDown' ||
      event.code === 'ArrowLeft' ||
      event.code === 'ArrowRight' ||
      event.code === 'Space'
    ) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseActive = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    input.mouseDown = true;
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseActive = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  return input;
}

export function isDown(input, ...codes) {
  return codes.some((code) => input.keys.has(code));
}

export function wasPressed(input, ...codes) {
  return codes.some((code) => input.pressed.has(code));
}

export function clearPressed(input) {
  input.pressed.clear();
}

// Movement vector from keys; falls back to steering toward the mouse
// when the mouse was moved recently and no arrow key is held.
export function moveVector(input, diver, canvas) {
  let x = 0;
  let y = 0;
  if (isDown(input, 'ArrowLeft', 'KeyA')) x -= 1;
  if (isDown(input, 'ArrowRight', 'KeyD')) x += 1;
  if (isDown(input, 'ArrowUp', 'KeyW')) y -= 1;
  if (isDown(input, 'ArrowDown', 'KeyS')) y += 1;
  if (x !== 0 || y !== 0) return { x, y };
  if (input.mouseActive) {
    const dx = input.mouseX - diver.x;
    const dy = input.mouseY - diver.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 26) return { x: dx / dist, y: dy / dist };
  }
  return { x: 0, y: 0 };
}
