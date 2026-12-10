const BASE = 'position:fixed; pointer-events:none; white-space:pre; font:bold 18px monospace; text-shadow:0 0 4px #000, 0 0 4px #000;';

function addText(style) {
  const element = document.createElement('div');
  element.style.cssText = BASE + style;
  document.body.appendChild(element);
  return element;
}

export function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** Text over the game: a status line and a centred message. */
export class Hud {
  #status = addText('top:16px; left:16px; color:#ffc93c;');
  #message = addText(
    'top:32%; left:50%; transform:translate(-50%,-50%); padding:16px 24px; text-align:center; color:#fff; background:rgba(5,10,24,0.85); border:1px solid #ffc93c;'
  );

  show({ collected, total, seconds, message }) {
    const status = `◆ ${collected}/${total}   ${formatTime(seconds)}`;
    if (this.#status.textContent !== status) this.#status.textContent = status;
    if (this.#message.textContent !== message) this.#message.textContent = message;
    this.#message.style.display = message ? 'block' : 'none';
  }
}
