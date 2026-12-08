// Keyboard and mouse, translated into what the player means: a move vector,
// a sprint flag, a shoot charge, and clicks that ask for a pass.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    shootHeld: false,
    shootPressed: false, // consumed by the world each frame
    click: null, // { x, y } in canvas pixels, consumed by the world each frame
    anyKeyPressed: false,
    anyPointerPressed: false,
  };

  const GAME_KEYS = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ',
    'w', 'a', 's', 'd', 'W', 'A', 'S', 'D',
  ]);

  function updateMove() {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) x += 1;
    if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) y += 1;
    const len = Math.hypot(x, y);
    if (len > 0) {
      x /= len;
      y /= len;
    }
    input.moveX = x;
    input.moveY = y;
    input.sprint = keys.has('Shift');
  }

  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.key)) e.preventDefault();
    if (e.repeat) return;
    input.anyKeyPressed = true;
    if (e.key === ' ') {
      input.shootHeld = true;
      input.shootPressed = true;
    }
    keys.add(e.key);
    updateMove();
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') input.shootHeld = false;
    keys.delete(e.key);
    updateMove();
  });

  window.addEventListener('blur', () => {
    keys.clear();
    input.shootHeld = false;
    updateMove();
  });

  function canvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    input.anyPointerPressed = true;
    input.click = canvasPoint(e);
  });

  // The world reads these once per frame and clears them.
  input.consumeShootPressed = () => {
    const v = input.shootPressed;
    input.shootPressed = false;
    return v;
  };
  input.consumeClick = () => {
    const v = input.click;
    input.click = null;
    return v;
  };
  input.consumeAnyKey = () => {
    const v = input.anyKeyPressed || input.anyPointerPressed;
    input.anyKeyPressed = false;
    input.anyPointerPressed = false;
    return v;
  };

  return input;
}
