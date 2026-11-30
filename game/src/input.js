// Saltwind Corsairs — keyboard and mouse input.
// Helm on A/D or the arrow keys, sail trim on W/S, cannons on the mouse:
// move the mouse to aim the dotted arc, click (or Space) to fire.
export function createInput(canvas) {
  const keys = {};
  const mouse = { x: 0, y: 0, down: false, clicked: false, seen: false };

  const onKeyDown = (e) => {
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  };
  const onKeyUp = (e) => {
    keys[e.code] = false;
  };
  const onMouseMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    // The aim only follows the mouse once the player has actually moved
    // it — until then a staged aim (screenshots) stays put.
    mouse.seen = true;
  };
  const onMouseDown = (e) => {
    onMouseMove(e);
    mouse.down = true;
    mouse.clicked = true;
  };
  const onMouseUp = () => {
    mouse.down = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    keys,
    mouse,
    // Helm and sail as plain booleans, read fresh every frame.
    held() {
      return {
        left: !!(keys.KeyA || keys.ArrowLeft),
        right: !!(keys.KeyD || keys.ArrowRight),
        sailUp: !!(keys.KeyW || keys.ArrowUp),
        sailDown: !!(keys.KeyS || keys.ArrowDown),
      };
    },
    pressed(code) {
      const was = !!keys[code];
      if (was) keys[code] = false; // consume the press once
      return was;
    },
    // One-shot click, consumed by the caller.
    consumeClick() {
      const c = mouse.clicked;
      mouse.clicked = false;
      return c;
    },
    // True while any movement key is held — used to wake the audio.
    get moving() {
      return !!(keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight);
    },
  };
}
