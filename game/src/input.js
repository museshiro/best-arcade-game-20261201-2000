// STARFORGE SALVAGE — input.js
// Keyboard + mouse steering, plus the one-shot action keys the game
// loop polls each frame. No state lives here except what the player did.
export const KEY_LEFT = ['ArrowLeft', 'KeyA'];
export const KEY_RIGHT = ['ArrowRight', 'KeyD'];

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set(); // keys hit since the last poll, cleared by takePressed
  let mouseX = null; // last pointer x in canvas pixels, null until moved
  let clicked = false;

  function onKeyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function toCanvasX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * canvas.width;
  }

  function onPointerMove(event) {
    mouseX = toCanvasX(event.clientX);
  }

  function onPointerDown(event) {
    mouseX = toCanvasX(event.clientX);
    clicked = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** -1, 0 or +1 from the held arrow / A-D keys. */
    steer() {
      const left = KEY_LEFT.some((code) => held.has(code));
      const right = KEY_RIGHT.some((code) => held.has(code));
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    /** True once for each press of the given code since the last call. */
    takePressed(code) {
      if (pressed.has(code)) {
        pressed.delete(code);
        return true;
      }
      return false;
    },
    /** The pointer x, or null when the mouse has never moved. */
    mouseX() {
      return mouseX;
    },
    /** True once per click since the last call. */
    takeClick() {
      const was = clicked;
      clicked = false;
      return was;
    },
    /** Forget a stale pointer target (used when a new game starts). */
    clearPointer() {
      mouseX = null;
    },
  };
}
