import * as THREE from 'three';
import { dropItem, useItem } from './src/actions.js';
import { AsciiRenderer } from './src/ascii-renderer.js';
import { Audio, trackFor } from './src/audio.js';
import { Game } from './src/game.js';
import { Hud } from './src/hud.js';
import { Input } from './src/input.js';
import { View } from './src/view.js';

const MAX_STEP = 0.1; // seconds; keeps a paused tab from causing a huge jump

const renderer = new THREE.WebGLRenderer();
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 120);
const ascii = new AsciiRenderer(renderer);

document.body.style.cssText = 'margin:0; overflow:hidden; background:#000;';
ascii.domElement.style.display = 'block';
document.body.appendChild(ascii.domElement);

function resize() {
  ascii.setSize(window.innerWidth, window.innerHeight, camera);
}
window.addEventListener('resize', resize);
resize();

const game = new Game();
const hud = new Hud();
const view = new View(camera);
const audio = new Audio();

const ACTIONS = {
  focus: () => game.advance(), // a click that also captures the mouse
  use: () => useItem(game, input.yaw),
  drop: () => dropItem(game),
  next: (step) => game.select(game.selected + step),
  select: (index) => index < game.inventory.length && game.select(index),
  hint: () => (hud.showHint = !hud.showHint),
  mute: () => audio.toggleMute(),
};
const input = new Input(ascii.domElement, (action, value) => {
  audio.unlock();
  ACTIONS[action](value);
});

let lastTime;

function animate(time) {
  requestAnimationFrame(animate);
  const dt = Math.min((time - (lastTime ?? time)) / 1000, MAX_STEP);
  lastTime = time;

  game.update(dt, input);
  if (game.turnTo !== null) {
    input.yaw = game.turnTo;
    input.pitch = 0;
    game.turnTo = null;
  }
  game.sounds.splice(0).forEach((name) => audio.effect(name));
  audio.update(trackFor(game));
  view.update(game, input, dt);
  hud.show(game);
  ascii.render(view.scene, camera);
}

requestAnimationFrame(animate);

export { audio, game, input }; // for automated tests
