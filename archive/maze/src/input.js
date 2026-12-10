const BINDINGS = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

const MAX_PITCH = Math.PI / 2 - 0.05;

/** Tracks held movement keys and, while the pointer is locked, look angles. */
export class Input {
  yaw = 0;
  pitch = 0;
  sensitivity = 0.002;
  #held = new Set();

  constructor(target) {
    window.addEventListener('keydown', (event) => {
      if (!(event.code in BINDINGS)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      this.#held.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.#held.delete(event.code));
    // A keyup is never delivered while unfocused, so drop everything held.
    window.addEventListener('blur', () => this.#held.clear());

    target.addEventListener('mousedown', async () => {
      try {
        await target.requestPointerLock();
      } catch {
        // The browser refuses a re-lock right after Esc; the next click works.
      }
    });
    document.addEventListener('mousemove', (event) => {
      if (document.pointerLockElement !== target) return;
      this.yaw -= event.movementX * this.sensitivity;
      this.pitch -= event.movementY * this.sensitivity;
      this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch));
    });
  }

  /** Faces along a world direction, looking level. */
  lookAlong(dx, dz) {
    this.yaw = Math.atan2(-dx, -dz);
    this.pitch = 0;
  }

  /** Movement intent on each axis, from -1 to 1. */
  get move() {
    const on = new Set([...this.#held].map((code) => BINDINGS[code]));
    return {
      forward: Number(on.has('forward')) - Number(on.has('back')),
      right: Number(on.has('right')) - Number(on.has('left')),
    };
  }
}
