import { INTRO } from './dialogue.js';
import { ITEMS, MAX_ITEMS } from './items.js';
import { spriteIcon } from './models.js';

const FONT = 'font:bold 16px monospace; text-shadow:0 0 4px #000, 0 0 4px #000;';
const FIXED = `position:fixed; pointer-events:none; white-space:pre-wrap; ${FONT}`;
const PANEL = 'left:50%; transform:translateX(-50%); width:max-content; max-width:min(680px, 90vw); box-sizing:border-box; padding:12px 20px; text-align:center; color:#fff; background:rgba(5,5,15,0.85); border:1px solid #ffc93c;';

const TITLE = `RAIDERS OF THE LOST ARK
a 3D ASCII adventure

WASD / arrows  move        Mouse  look
Click / Space  use item    Q / right-click  drop item
Wheel / E / 1-6  select    H  hints    M  mute

Click to begin`;

function add(parent, style) {
  const element = document.createElement('div');
  element.style.cssText = style;
  parent.appendChild(element);
  return element;
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
  element.style.display = text ? 'block' : 'none';
}

/** The text and inventory strip drawn over the game. */
export class Hud {
  showHint = false;
  #status = add(document.body, `${FIXED} top:14px; left:16px; color:#ffc93c;`);
  #clock = add(document.body, `${FIXED} top:14px; right:16px; color:#ffc93c;`);
  #aim = add(document.body, `${FIXED} top:50%; left:50%; transform:translate(-50%,-50%); color:#fff;`);
  #message = add(document.body, `${FIXED} ${PANEL} top:18%;`);
  #speech = add(document.body, `${FIXED} ${PANEL} bottom:104px; border-color:#7fe9ff; text-align:left;`);
  #strip = add(document.body, `${FIXED} bottom:0; left:0; right:0; padding:8px; display:flex; justify-content:center; gap:10px; background:rgba(107,22,56,0.92);`);
  #icons = Object.fromEntries(Object.entries(ITEMS).map(([id, item]) => [id, spriteIcon(item.sprite)]));
  #slots = Array.from({ length: MAX_ITEMS }, () => {
    const slot = add(this.#strip, 'width:104px; height:64px; text-align:center; color:#fff; font:bold 13px monospace; border:2px solid transparent;');
    const icon = slot.appendChild(document.createElement('img'));
    icon.alt = '';
    icon.style.cssText = 'height:38px; image-rendering:pixelated; display:block; margin:2px auto;';
    return { slot, icon, label: add(slot, ''), id: null };
  });

  show(game) {
    const playing = game.phase === 'play';
    setText(this.#status, playing ? `${game.room.name}   Lives: ${game.lives}` : '');
    setText(this.#clock, playing && game.item === 'timepiece' ? this.#time(game) : '');
    setText(this.#aim, playing ? '+' : '');
    setText(this.#message, this.#text(game));
    setText(this.#speech, playing && game.speech ? `${game.speech.who}: "${game.speech.text}"` : '');

    this.#strip.style.display = playing ? 'flex' : 'none';
    this.#slots.forEach((entry, i) => {
      const id = game.inventory[i] ?? null;
      if (id !== entry.id) {
        entry.id = id;
        entry.icon.style.visibility = id ? 'visible' : 'hidden';
        if (id) entry.icon.src = this.#icons[id];
      }
      const count = id === 'revolver' ? ` ${game.bullets}` : '';
      setText(entry.label, id ? ITEMS[id].name + count : '');
      entry.slot.style.borderColor = id && i === game.selected ? '#ffc93c' : 'transparent';
    });
  }

  #time(game) {
    const hours = Math.floor((game.time / 256) * 12) || 12;
    return `The hand points to ${hours}${game.sunUp ? ' (sunrise)' : ''}`;
  }

  #text(game) {
    if (game.phase === 'title') return TITLE;
    if (game.phase === 'intro') return `${INTRO}\n\nClick to continue`;
    if (game.phase === 'end') {
      const heading = game.won
        ? 'The sand falls away, and there it is, shining in the dark.\nYou have found the Lost Ark!'
        : 'Your quest has ended. The Ark keeps its secret a while longer.';
      return `${heading}\n\nAdventure points: ${game.score}\n\nClick to play again`;
    }
    const parts = [];
    if (game.message) parts.push(game.message.text);
    if (this.showHint) parts.push(`${game.room.hint}\n(H to hide)`);
    return parts.join('\n\n');
  }
}
