import * as THREE from 'three';
import { AsciiRenderer } from './src/ascii-renderer.js';
import { Game } from './src/game.js';
import { Hud } from './src/hud.js';
import { Input } from './src/input.js';
import { Player } from './src/player.js';

const MAX_STEP = 0.1; // seconds; keeps a paused tab from causing a huge jump

const renderer = new THREE.WebGLRenderer();
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 100);
const ascii = new AsciiRenderer(renderer);

document.body.style.cssText = 'margin:0; overflow:hidden; background:#000;';
ascii.domElement.style.display = 'block';
document.body.appendChild(ascii.domElement);

function resize() {
  ascii.setSize(window.innerWidth, window.innerHeight, camera);
}
window.addEventListener('resize', resize);
resize();

const hud = new Hud();
const input = new Input(ascii.domElement);
const player = new Player();
const game = new Game(player, input);

window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter' && game.won) game.newMaze();
});

let lastTime;

function animate(time) {
  requestAnimationFrame(animate);
  const dt = Math.min((time - (lastTime ?? time)) / 1000, MAX_STEP);
  lastTime = time;

  game.update(dt);
  hud.show(game.status);
  player.applyTo(camera, input);
  ascii.render(game.scene, camera);
}

requestAnimationFrame(animate);
