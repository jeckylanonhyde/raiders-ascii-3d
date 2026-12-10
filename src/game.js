import { pushOutOfBoxes } from './collision.js';
import { DIALOGUE } from './dialogue.js';
import { ITEMS, MAX_ITEMS } from './items.js';
import { ARK_MESAS, mesaAt } from './mesas.js';
import { fallBeside, steerFall } from './falling.js';
import { POPULATE } from './populate.js';
import { ROOMS } from './rooms.js';

const SPEED = 6; // tiles per second
const RADIUS = 0.35;
const MAX_STRIDE = 0.2; // below RADIUS, so a slow frame cannot cross a wall
const WIDTH = 36;
const DAY_SECONDS = 120;
const DAY = 256; // the original's clock units per day
const DEATH_SECONDS = 1.6;

/** The whole game, with no graphics: views read it and call its actions. */
export class Game {
  phase = 'title'; // 'title' | 'intro' | 'play' | 'end'
  revision = 0; // changes whenever the room must be rebuilt on screen
  sounds = []; // names of sounds to play; the caller empties it
  turnTo = null; // yaw the camera should snap to; the caller clears it

  constructor(random = Math.random) {
    this.random = random;
    this.reset();
  }

  reset() {
    this.player = { x: 18, z: 8, sink: 0 };
    this.lives = 3;
    this.bullets = 6;
    this.inventory = ['coins'];
    this.selected = 0;
    this.taken = new Set(); // one-of-a-kind items no longer at their source
    this.flags = {}; // wallBlown, prisonEscaped, godsAngry, bribed
    this.points = {}; // reason -> adventure points
    this.seconds = 0;
    this.arkMesa = ARK_MESAS[Math.floor(this.random() * ARK_MESAS.length)];
    this.mesa = -1; // the mesa Indy last stood on
    this.fall = { x: 18, z: 37 }; // where a fall from the mesas lands
    this.hook = null;
    this.fuse = null;
    this.asleep = 0;
    this.dying = 0;
    this.won = false;
    this.message = null;
    this.speech = null; // { who, text, left }
    this.spoken = new Map(); // subject -> { count, until }
  }

  /** Moves on from the title, introduction and final screens. */
  advance() {
    if (this.phase === 'title') this.phase = 'intro';
    else if (this.phase !== 'play') this.start();
  }

  start() {
    this.reset();
    this.phase = 'play';
    this.enter('entrance', 18, 8);
    this.turnTo = Math.PI; // south, towards the whip
    this.say('Find the Lost Ark. Press H for hints.', 5);
  }

  finish(won) {
    this.won = won;
    this.phase = 'end';
    if (won) this.points.ark = 10;
    if (won) this.points.lives = this.lives;
    this.revision++;
    this.sounds.push(won ? 'win' : 'death');
  }

  get score() {
    return Object.values(this.points).reduce((sum, n) => sum + n, 0);
  }

  /** Time of day in the original's units, 0 to 255. */
  get time() {
    return ((this.seconds * DAY) / DAY_SECONDS) % DAY;
  }

  get item() {
    return this.inventory[this.selected];
  }

  get room() {
    return ROOMS[this.roomId];
  }

  say(text, seconds = 3) {
    this.message = { text, left: seconds };
  }

  /** Speaks the next line on a subject, unless it came up too recently. */
  speak(subject) {
    const { who, lines, pause } = DIALOGUE[subject];
    const past = this.spoken.get(subject) ?? { count: 0, until: 0 };
    if (this.seconds < past.until) return;
    const text = lines[past.count % lines.length];
    this.spoken.set(subject, { count: past.count + 1, until: this.seconds + pause });
    this.speech = { who, text, left: 2 + text.length * 0.055 };
    this.sounds.push('talk');
  }

  // Rooms

  enter(roomId, x, z) {
    this.roomId = roomId;
    Object.assign(this.player, { x, z, sink: 0 });
    this.entry = { x, z };
    this.entities = [];
    this.broken = new Set(); // dungeon wall tiles shot away
    this.hook = null;
    this.asleep = 0;
    this.revision++;
    POPULATE[roomId]?.(this);
    this.speak(roomId);
  }

  add(entity) {
    this.entities.push(entity);
    return entity;
  }

  remove(entity) {
    const index = this.entities.indexOf(entity);
    if (index >= 0) this.entities.splice(index, 1);
  }

  find(kind) {
    return this.entities.find((entity) => entity.kind === kind);
  }

  distanceTo({ x, z }) {
    return Math.hypot(x - this.player.x, z - this.player.z);
  }

  #exitOver(side, along) {
    return this.room.exits.find(
      (exit) =>
        exit.side === side && along >= exit.from && along < exit.to && (exit.open?.(this) ?? true)
    );
  }

  isSolid(column, row) {
    const { plan, airy, bog } = this.room;
    if (row < 0) return !this.#exitOver('N', column);
    if (row >= plan.length) return !this.#exitOver('S', column);
    const side = column < WIDTH / 2 ? 'W' : 'E';
    const depth = side === 'W' ? column : WIDTH - 1 - column;
    const exit = this.#exitOver(side, row);
    if (exit && depth < (exit.depth ?? 0)) return false;
    if (depth < 0) return true;
    if (airy || bog) return depth < 2 || plan[row][column] === 'm';
    return plan[row][column] === '#' && !this.broken.has(`${column},${row}`);
  }

  isAir(x, z) {
    if (!this.room.airy) return false;
    if (this.roomId === 'mesa') return z >= 0 && z < this.room.plan.length && mesaAt(x, z) < 0;
    const tile = this.room.plan[Math.floor(z)]?.[Math.floor(x)];
    if (tile === 'k') {
      const centred = Math.hypot(x - 22.5, z - 15.8) < 1.5;
      return !(this.item === 'key' || (centred && this.item === 'headOfRa'));
    }
    return tile === '.';
  }

  get sunUp() {
    return this.time > 4 && this.time < 28;
  }

  /** Whether sunlight through the Head of Ra is marking the Ark's mesa. */
  get revealing() {
    const { x, z } = this.player;
    const centred = this.roomId === 'map' && Math.hypot(x - 22.5, z - 15.8) < 1.5;
    return centred && this.item === 'headOfRa' && this.sunUp;
  }

  isBog(x, z) {
    return this.room.bog && this.room.plan[Math.floor(z)]?.[Math.floor(x)] === '#';
  }

  #boxesNear(x, z) {
    const boxes = this.entities.filter((entity) => entity.half);
    for (let row = Math.floor(z) - 1; row <= Math.floor(z) + 1; row++) {
      for (let column = Math.floor(x) - 1; column <= Math.floor(x) + 1; column++) {
        if (this.isSolid(column, row)) boxes.push({ x: column + 0.5, z: row + 0.5, half: 0.5 });
      }
    }
    return boxes;
  }

  #takeExit() {
    const { x, z } = this.player;
    const last = this.room.plan.length;
    let exit;
    if (z < 0.2) exit = this.#exitOver('N', x);
    else if (z > last - 0.2) exit = this.#exitOver('S', x);
    else if (x < 0.5) exit = this.#exitOver('W', z);
    else if (x > WIDTH - 0.5) exit = this.#exitOver('E', z);
    if (!exit) return false;
    const to = exit.arrive?.(this) ?? { x: exit.x ?? x, z: exit.z ?? z };
    if (this.roomId === 'treasure') this.flags.godsAngry = false;
    if (exit.room === 'mesaSide') fallBeside(this);
    else this.enter(exit.room, to.x, to.z);
    return true;
  }

  // Each frame

  /** @param input { move: { forward, right }, yaw } */
  update(dt, input) {
    if (this.phase !== 'play') return;
    this.seconds += dt;
    if (this.message && (this.message.left -= dt) <= 0) this.message = null;
    if (this.speech && (this.speech.left -= dt) <= 0) this.speech = null;

    if (this.dying > 0) {
      this.dying -= dt;
      this.player.sink = Math.min(1, 1 - this.dying / DEATH_SECONDS);
      if (this.dying <= 0) this.#respawn();
      return;
    }
    if (this.fuse && (this.fuse.left -= dt) <= 0) this.#explode();
    if (this.dying > 0) return;

    const { roomId } = this;
    this.asleep = Math.max(0, this.asleep - dt);
    if (roomId === 'mesaSide') steerFall(this, dt, input);
    else if (this.#updateHook(dt, input)) {
      // Indy stands still while the hook is out.
    } else if (this.asleep === 0) this.#walk(dt, input);

    if (this.roomId !== roomId || this.phase !== 'play') return;
    if (this.revealing) {
      this.points.mapRoom = 14;
      this.speak('reveal');
    }
    for (const entity of [...this.entities]) {
      entity.update?.(this, entity, dt);
      if (this.roomId !== roomId || this.dying > 0 || this.phase !== 'play') return;
    }
  }

  #walk(dt, { move, yaw }) {
    const length = Math.hypot(move.forward, move.right);
    const speed = this.isBog(this.player.x, this.player.z) ? SPEED / 2 : SPEED;
    const strides = length ? Math.ceil((speed * dt) / MAX_STRIDE) : 1;
    const stride = length ? (speed * dt) / strides / length : 0;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    for (let i = 0; i < strides; i++) {
      this.player.x += (move.right * cos - move.forward * sin) * stride;
      this.player.z += (-move.right * sin - move.forward * cos) * stride;
      const { x, z } = this.player;
      const touched = pushOutOfBoxes(this.player, RADIUS, this.#boxesNear(x, z));
      if (touched) this.entities.forEach((entity) => entity.onBump?.(this, entity));
      if (this.#takeExit()) return;
      if (this.isAir(this.player.x, this.player.z)) {
        if (this.roomId === 'map') this.fall = { x: 18, z: 37 };
        else this.fall = { x: this.player.x, z: this.player.z };
        fallBeside(this);
        return;
      }
      if (this.roomId === 'mesa') {
        const here = mesaAt(this.player.x, this.player.z);
        if (here >= 0) this.mesa = here;
      }
    }
  }

  /** @returns whether the hook is out */
  #updateHook(dt, { move }) {
    if (this.roomId !== 'mesa' || !['ankh', 'hourglass'].includes(this.item)) {
      this.hook = null;
      return false;
    }
    this.hook ??= { angle: 0, reach: 5 };
    const { hook, player } = this;
    hook.angle = (hook.angle + 1.7 * dt) % (2 * Math.PI);
    hook.reach = Math.max(1.5, Math.min(13, hook.reach + move.forward * 6 * dt));
    hook.x = player.x + hook.reach * Math.sin(hook.angle);
    hook.z = player.z - hook.reach * Math.cos(hook.angle);
    hook.safe = mesaAt(hook.x, hook.z) >= 0;
    return true;
  }

  // Life and death

  kill(reason) {
    if (this.dying > 0) return;
    this.lives--;
    this.dying = DEATH_SECONDS;
    this.say(reason, 4);
    this.sounds.push('death');
  }

  #respawn() {
    if (this.lives <= 0) {
      this.finish(false);
      return;
    }
    this.enter(this.roomId, this.entry.x, this.entry.z);
    if (this.lives === 1) this.speak('lastLife');
  }

  #explode() {
    const { roomId, opensWall } = this.fuse;
    this.fuse = null;
    this.sounds.push('boom');
    if (opensWall) {
      this.flags.wallBlown = true;
      this.flags.prisonEscaped = false; // also clears the blocked temple doors
      this.points.wall = -2;
      this.revision++;
      this.speak('wall');
    }
    if (this.roomId === roomId) this.kill('Caught in the blast!');
  }

  // Inventory

  has(id) {
    return this.inventory.includes(id);
  }

  /** @returns whether the item was taken */
  give(id) {
    if (id !== 'coins' && this.has(id)) return false;
    if (this.inventory.length >= MAX_ITEMS) {
      this.say('Your hands are full. Drop something first (Q).');
      return false;
    }
    this.inventory.push(id);
    this.taken.add(id);
    if (this.inventory.length === 1) this.selected = 0;
    this.say(`${ITEMS[id].name}: ${ITEMS[id].help}`, 4);
    this.sounds.push('pickup');
    if (id === 'headOfRa') this.speak('headOfRa');
    return true;
  }

  /** Loses the item in a slot; it returns to where it was found. */
  lose(index) {
    const [id] = this.inventory.splice(index, 1);
    this.taken.delete(id);
    if (this.selected > index) this.selected--;
    this.selected = Math.max(0, Math.min(this.selected, this.inventory.length - 1));
    return id;
  }

  /** A thief takes `preferred` if carried, otherwise the selected item. */
  steal(preferred) {
    if (this.inventory.length === 0) return null;
    const index = this.inventory.indexOf(preferred);
    const id = this.lose(index >= 0 ? index : this.selected);
    this.say(`A thief stole your ${ITEMS[id].name}!`);
    this.sounds.push('steal');
    return id;
  }

  select(index) {
    const count = this.inventory.length;
    if (count) this.selected = ((index % count) + count) % count;
  }
}
