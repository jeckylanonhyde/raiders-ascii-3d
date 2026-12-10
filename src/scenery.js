import * as THREE from 'three';
import { CLIFF } from './falling.js';
import { MESA } from './layouts.js';
import { MESAS, mesaAt } from './mesas.js';
import { spriteModel } from './models.js';

const WALL_HEIGHT = 2.6;
const DROP = 16; // how far down the mesas go
const WIDTH = 36;

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function stoneTexture() {
  return canvasTexture(64, 64, (context) => {
    context.fillStyle = '#8a8a8a';
    context.fillRect(0, 0, 64, 64);
    ['#ffffff', '#d4d4d4', '#e8e8e8'].forEach((shade, course) => {
      context.fillStyle = shade;
      context.fillRect(0, course * 21 + 1, 64, 19);
    });
  });
}

/** One draw call for many same-sized blocks: [{ x, y, z, color }]. */
function blocks(size, places, { map = null, shadow = true } = {}) {
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(...size),
    new THREE.MeshStandardMaterial({ map, roughness: 0.9 }),
    places.length
  );
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  places.forEach(({ x, y, z, color: base }, i) => {
    mesh.setMatrixAt(i, matrix.makeTranslation(x, y, z));
    // Small differences in shade give bare surfaces some texture.
    const shade = 0.88 + 0.03 * (Math.abs(Math.round(x * 7 + z * 13 + y * 5)) % 5);
    mesh.setColorAt(i, color.set(base).multiplyScalar(shade));
  });
  mesh.castShadow = mesh.receiveShadow = shadow;
  return mesh;
}

function ground(width, depth, x, y, z, material) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return mesh;
}

function checker([light, dark], width, depth) {
  const map = canvasTexture(2, 2, (context) => {
    for (const [x, y, shade] of [[0, 0, light], [1, 1, light], [1, 0, dark], [0, 1, dark]]) {
      context.fillStyle = `#${shade.toString(16).padStart(6, '0')}`;
      context.fillRect(x, y, 1, 1);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.NearestFilter;
  map.repeat.set(width / 2, depth / 2);
  return new THREE.MeshStandardMaterial({ map, roughness: 1 });
}

function addLights(scene, depth) {
  scene.add(new THREE.HemisphereLight(0xbfd0ff, 0x4a4038, 1.5));
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.6);
  sun.target.position.set(WIDTH / 2, 0, depth / 2);
  sun.position.set(WIDTH / 2 + 20, 40, depth / 2 + 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.05;
  const reach = Math.max(22, depth * 0.62);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 110 });
  sun.shadow.autoUpdate = false; // scenery does not move
  sun.shadow.needsUpdate = true;
  scene.add(sun, sun.target);
}

function addWalls(scene, game) {
  const { room, roomId } = game;
  const rows = room.plan.length;
  const walls = [];
  const rocks = [];
  const solid = (c, r) => c < 0 || c >= WIDTH || r < -1 || r > rows || game.isSolid(c, r);
  for (let r = -1; r <= rows; r++) {
    for (let c = 0; c < WIDTH; c++) {
      if (!solid(c, r) || room.plan[r]?.[c] === 'm') continue;
      if (solid(c - 1, r) && solid(c + 1, r) && solid(c, r - 1) && solid(c, r + 1)) continue; // buried
      const rock = roomId === 'entrance' && c >= 15 && c < 19 && r >= 14 && r < rows;
      if (rock) rocks.push({ x: c + 0.5, y: 0.6, z: r + 0.5, color: 0xb9a58c });
      else walls.push({ x: c + 0.5, y: WALL_HEIGHT / 2, z: r + 0.5, color: room.colors.wall });
    }
  }
  scene.add(blocks([1, WALL_HEIGHT, 1], walls, { map: stoneTexture() }));
  if (rocks.length) scene.add(blocks([1, 1.2, 1], rocks));
}

/** Tiles of a plan matching `wanted`, as places for blocks(). */
function tilesOf(plan, wanted, y, colors) {
  const places = [];
  plan.forEach((line, r) => {
    [...line].forEach((tile, c) => {
      if (c < 2 || c > 33 || !wanted.includes(tile)) return;
      places.push({ x: c + 0.5, y, z: r + 0.5, color: colors[(c + r) % colors.length] });
    });
  });
  return places;
}

function addMesas(scene, { plan, colors }) {
  scene.add(blocks([1, DROP, 1], tilesOf(plan, '#=', -DROP / 2, colors.floor)));
  const below = new THREE.MeshStandardMaterial({ color: 0x1840a8 });
  scene.add(ground(160, 160, WIDTH / 2, -DROP, plan.length / 2, below));
}

/** The model of the Mesa Field that stands in the Map Room. */
function addMapModel(scene, game) {
  const table = { x: 19, z: 1, width: 7, depth: 13, top: 0.7 };
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(table.width, table.top, table.depth),
    new THREE.MeshStandardMaterial({ color: 0x1f49c8 })
  );
  top.position.set(table.x + table.width / 2, table.top / 2, table.z + table.depth / 2);

  const sx = table.width / WIDTH;
  const sz = table.depth / MESA.length;
  const place = (x, z, y) => ({ x: table.x + x * sx, y, z: table.z + z * sz });
  const tiles = tilesOf(MESA, '#', 0, [0xffd84c]);
  const isArk = ({ x, z }) => mesaAt(x, z) === game.arkMesa;
  const model = (list, options) =>
    blocks([sx, 0.25, sz], list.map(({ x, z }) => ({ ...place(x, z, table.top + 0.1), color: 0xffffff })), options);
  const others = model(tiles.filter((tile) => !isArk(tile)));
  const ark = model(tiles.filter(isArk), { shadow: false });
  // The Ark's mesa looks like the rest until sunlight picks it out.
  others.material.color.set(0xffd84c);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.2, 9, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
  );
  const target = MESAS[game.arkMesa];
  const { x, y, z } = place(target.x, target.z, 5);
  beam.position.set(x, y, z);
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xff9d2e, fog: false })
  );
  const chamber = new THREE.Mesh(
    new THREE.BoxGeometry(7, 0.1, 4),
    new THREE.MeshStandardMaterial({ color: 0x86d922 })
  );
  chamber.position.set(22.5, -0.1, 16);
  const centre = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.06, 1.6),
    new THREE.MeshBasicMaterial({ color: 0xff5a2e })
  );
  centre.position.set(22.5, 0, 15.8);
  scene.add(top, others, ark, beam, sun, chamber, centre);

  return ({ time, revealing, seconds, item }) => {
    const height = 1 - Math.abs(time - 16) / 12; // highest in the middle of sunrise
    sun.position.set(22.5, 9 * height, -18);
    sun.visible = height > -1;
    beam.visible = revealing;
    ark.material.color.set(revealing && Math.floor(seconds * 5) % 2 ? 0xff2030 : 0xffd84c);
    chamber.material.emissive.set(item === 'key' ? 0x2f6a10 : 0x000000);
  };
}

/** The cliff that Indy falls past. Game rows become height: row 20 is y = 0. */
function addCliff(scene) {
  const { hole, branch } = CLIFF;
  const face = [];
  for (let row = -6; row < 24; row++) {
    for (let x = -10; x < 46; x++) {
      const inHole = x >= 0 && x < hole.right && row + 0.5 > hole.top && row + 0.5 < hole.bottom;
      const bulge = ((x * 5 + row * 3 + 100) % 7) / 14;
      face.push({
        x: x + 0.5, y: 19.5 - row, z: inHole ? -6 : bulge - 0.5,
        color: inHole ? 0x1a0c04 : row % 4 ? 0xffc160 : 0xe89a3c,
      });
    }
  }
  scene.add(blocks([1, 1, 1], face, { shadow: false }));

  const wood = [];
  const leaves = [];
  for (let x = branch.left; x < branch.right; x++) {
    const y = 20.3 - branch.bottom + ((x - branch.left) / (branch.right - branch.left)) * 2;
    for (let z = 0.5; z < 4; z++) {
      wood.push({ x: x + 0.5, y, z, color: 0x8a4a1c });
      if (x > branch.right - 5) leaves.push({ x: x + 0.5, y: y + 0.9, z, color: 0x57ab3b });
    }
  }
  scene.add(blocks([1, 0.6, 1], wood), blocks([1, 1.3, 1], leaves));
  scene.add(ground(120, 60, 18, 0, 20, new THREE.MeshStandardMaterial({ color: 0x833008 })));
}

/** Builds the 3D scene of the current room. `animate` runs every frame. */
export function buildRoom(game) {
  const { room, roomId } = game;
  const depth = room.plan?.length ?? 20;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(room.colors.sky);
  scene.fog = new THREE.Fog(room.colors.sky, 8, room.airy ? 55 : 42);
  addLights(scene, depth);

  let animate = () => {};
  if (roomId === 'mesaSide') addCliff(scene);
  else {
    addWalls(scene, game);
    if (room.airy) addMesas(scene, room);
    else scene.add(ground(WIDTH, depth, WIDTH / 2, 0, depth / 2, checker(room.colors.floor, WIDTH, depth)));
  }
  if (room.bog) scene.add(blocks([1, 0.08, 1], tilesOf(room.plan, '#', 0.03, [0x0baf1d])));
  if (roomId === 'map') animate = addMapModel(scene, game);

  const lantern = new THREE.PointLight(0xffc890, 5, 9);
  scene.add(lantern);
  return { scene, lantern, animate };
}

const PEDESTAL_TOP = 6;
const PEDESTAL_LOW = 0.8;
const BEST_SCORE = 45;

/** The Well of the Souls as seen before and after the quest. */
export function buildArkRoom(game) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0a20);
  scene.add(new THREE.HemisphereLight(0xbfd0ff, 0x302838, 2));
  const glow = new THREE.PointLight(0xffd23f, 60, 20);
  glow.position.set(2, 8, 4);

  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 1, 1, 10),
    new THREE.MeshStandardMaterial({ color: 0xffc160, flatShading: true, map: stoneTexture() })
  );
  const base = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 1, 10),
    new THREE.MeshStandardMaterial({ color: 0x489bd9, flatShading: true })
  );
  base.position.y = 0.5;
  const indy = spriteModel('indy', 1.9, 4);
  const ark = spriteModel('ark', 1.6, 6);
  ark.position.y = PEDESTAL_TOP + 2.4;
  ark.visible = game.phase === 'title' || game.won;
  const floor = checker([0x2a2a44, 0x1c1c30], 60, 60);
  scene.add(glow, column, base, indy, ark, ground(60, 60, 0, 0, 0, floor));

  const { phase, score } = game;
  const earned = PEDESTAL_LOW + Math.max(0, Math.min(1, score / BEST_SCORE)) * (PEDESTAL_TOP - PEDESTAL_LOW);
  let clock = 0;
  const animate = (_game, dt) => {
    clock += dt;
    // The original lowers Indy as the quest begins, then raises him by score.
    let height = PEDESTAL_TOP;
    if (phase === 'intro') height = Math.max(PEDESTAL_LOW, PEDESTAL_TOP - clock);
    if (phase === 'end') height = Math.min(earned, PEDESTAL_LOW + clock);
    column.scale.y = height;
    column.position.y = height / 2;
    indy.position.y = height;
    indy.rotation.y = Math.sin(clock) * 0.4;
    ark.rotation.y = clock * 0.8;
  };
  return { scene, lantern: null, animate };
}
