import { chooseItemRooms, exits, generateMaze } from './maze.js';
import { formatTime } from './hud.js';
import { TILE, createWorld } from './world.js';

const ROOMS_PER_SIDE = 8;
const GEM_COUNT = 10;

const INTRO = 'Collect all the gems\n\nClick, then move the mouse to look\nWASD or arrow keys to move';

/** Rules and state for one maze at a time. */
export class Game {
  #world;
  #seconds = 0; // play time, counted from the first move
  #clock = 0; // animation time, always running
  #started = false;

  constructor(player, input) {
    this.player = player;
    this.input = input;
    this.newMaze();
  }

  get scene() {
    return this.#world.scene;
  }

  get won() {
    const { gems } = this.#world;
    return gems.collected === gems.total;
  }

  newMaze() {
    this.#world?.dispose();
    const maze = generateMaze(ROOMS_PER_SIDE);
    this.#world = createWorld(maze, chooseItemRooms(maze, GEM_COUNT));
    this.#seconds = 0;
    this.#started = false;

    const [column, row] = maze.start;
    const [dx, dz] = exits(maze, maze.start)[0];
    this.player.placeAt(column * TILE, row * TILE);
    this.input.lookAlong(dx, dz);
  }

  update(dt) {
    const { gems, lantern, walls } = this.#world;
    const { forward, right } = this.input.move;
    if (forward || right) this.#started = true;

    this.player.update(dt, this.input, walls);
    if (this.#started && !this.won) this.#seconds += dt;
    gems.collectNear(this.player.position);

    this.#clock += dt;
    gems.animate(this.#clock);
    lantern.position.copy(this.player.position);
  }

  /** What the HUD should show. */
  get status() {
    const { collected, total } = this.#world.gems;
    let message = '';
    if (this.won) {
      message = `All ${total} gems in ${formatTime(this.#seconds)}!\n\nPress Enter for a new maze`;
    } else if (!this.#started) {
      message = INTRO;
    }
    return { collected, total, seconds: this.#seconds, message };
  }
}
