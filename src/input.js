const MOVES = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

const ACTIONS = {
  Space: ['use'], Enter: ['use'], KeyQ: ['drop'], KeyE: ['next', 1], KeyH: ['hint'], KeyM: ['mute'],
};
for (let i = 1; i <= 6; i++) ACTIONS[`Digit${i}`] = ['select', i - 1];

const MAX_PITCH = Math.PI / 2 - 0.05;
const WHEEL_PAUSE = 120; // ms; one notch can fire several wheel events

/** Held movement keys, look angles, and one-shot actions sent to onAction. */
export class Input {
  yaw = 0;
  pitch = 0;
  sensitivity = 0.002;
  #held = new Set();
  #lastWheel = 0;

  /** @param onAction called as onAction(name, value) */
  constructor(target, onAction) {
    const locked = () => document.pointerLockElement === target;

    window.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code in MOVES) {
        event.preventDefault();
        this.#held.add(event.code);
      } else if (event.code in ACTIONS) {
        event.preventDefault();
        if (!event.repeat) onAction(...ACTIONS[event.code]);
      }
    });
    window.addEventListener('keyup', (event) => this.#held.delete(event.code));
    // A keyup is never delivered while unfocused, so drop everything held.
    window.addEventListener('blur', () => this.#held.clear());

    target.addEventListener('contextmenu', (event) => event.preventDefault());
    target.addEventListener('mousedown', async (event) => {
      if (locked()) {
        if (event.button === 0) onAction('use');
        if (event.button === 2) onAction('drop');
        return;
      }
      onAction('focus');
      try {
        await target.requestPointerLock();
      } catch {
        // The browser refuses a re-lock right after Esc; the next click works.
      }
    });
    target.addEventListener('wheel', (event) => {
      event.preventDefault();
      if (event.deltaY === 0 || event.timeStamp - this.#lastWheel < WHEEL_PAUSE) return;
      this.#lastWheel = event.timeStamp;
      onAction('next', Math.sign(event.deltaY));
    }, { passive: false });
    document.addEventListener('mousemove', (event) => {
      if (!locked()) return;
      this.yaw -= event.movementX * this.sensitivity;
      this.pitch -= event.movementY * this.sensitivity;
      this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch));
    });
  }

  /** Movement intent on each axis, from -1 to 1. */
  get move() {
    const on = new Set([...this.#held].map((code) => MOVES[code]));
    return {
      forward: Number(on.has('forward')) - Number(on.has('back')),
      right: Number(on.has('right')) - Number(on.has('left')),
    };
  }
}
