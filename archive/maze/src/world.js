import * as THREE from 'three';
import { Gems } from './gems.js';

export const TILE = 2; // world units per maze tile

const HAZE = 0x0b1630; // distance fades into this
const WALL_HEIGHT = 2.5;

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** Two-tone tiles: evenly sized squares that show distance and motion. */
function checkerTexture() {
  return canvasTexture(64, 64, (context) => {
    context.fillStyle = '#3f6b5a';
    context.fillRect(0, 0, 64, 64);
    context.fillStyle = '#24443f';
    context.fillRect(0, 0, 32, 32);
    context.fillRect(32, 32, 32, 32);
  });
}

/** Greyscale stone blocks; each wall tints them. */
function stoneTexture() {
  return canvasTexture(128, 128, (context) => {
    context.fillStyle = '#6c6c6c';
    context.fillRect(0, 0, 128, 128);
    const shades = ['#ffffff', '#d8d8d8', '#ececec', '#c8c8c8'];
    for (let course = 0; course < 4; course++) {
      const shift = course % 2 ? 32 : 0;
      for (let block = -1; block < 2; block++) {
        // Wrapping the index keeps a block that spans the seam one shade.
        context.fillStyle = shades[(course * 3 + ((block + 2) % 2)) % 4];
        context.fillRect(block * 64 + shift + 2, course * 32 + 2, 60, 28);
      }
    }
  });
}

function addLights(scene, center, extent) {
  // Cool sky fill against a warm sun, so lit and shaded faces differ in hue.
  scene.add(new THREE.HemisphereLight(0x8fa8ff, 0x2a3a32, 1.5));

  const sun = new THREE.DirectionalLight(0xffdca8, 3.2);
  sun.target.position.set(center, 0, center);
  sun.position.set(center + 18, 36, center + 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, {
    left: -extent, right: extent, top: extent, bottom: -extent, near: 1, far: 90,
  });
  // Only static walls cast shadows, so one shadow render per maze is enough.
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  scene.add(sun, sun.target);
}

function addWalls(scene, maze) {
  const tiles = [];
  for (let row = 0; row < maze.size; row++) {
    for (let column = 0; column < maze.size; column++) {
      if (maze.isWall(column, row)) tiles.push([column, row]);
    }
  }

  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(TILE, WALL_HEIGHT, TILE),
    new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.9 }),
    tiles.length
  );
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  tiles.forEach(([column, row], i) => {
    matrix.makeTranslation(column * TILE, WALL_HEIGHT / 2, row * TILE);
    mesh.setMatrixAt(i, matrix);
    // Hue drifts from cyan to rose across the maze as a navigation cue,
    // staying clear of the gems' gold.
    const across = (column + row) / (2 * (maze.size - 1));
    mesh.setColorAt(i, color.setHSL(0.47 + across * 0.48, 0.6, 0.62));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);

  return tiles.map(([column, row]) => ({ x: column * TILE, z: row * TILE, half: TILE / 2 }));
}

function addFloor(scene, center, width) {
  const map = checkerTexture();
  map.repeat.setScalar(width / 2);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width),
    new THREE.MeshStandardMaterial({ map, roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(center, 0, center);
  floor.receiveShadow = true;
  scene.add(floor);
}

/** Builds the scene for a maze, with a gem in each of itemRooms. */
export function createWorld(maze, itemRooms) {
  const width = maze.size * TILE;
  const center = ((maze.size - 1) / 2) * TILE;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(HAZE);
  scene.fog = new THREE.Fog(HAZE, 3, 26);
  addLights(scene, center, width * 0.75);
  const walls = addWalls(scene, maze);
  addFloor(scene, center, width);

  // Carried by the player: nearby things brighten as you approach.
  const lantern = new THREE.PointLight(0xffb066, 7, 10);
  scene.add(lantern);

  const gems = new Gems(itemRooms.map(([column, row]) => ({ x: column * TILE, z: row * TILE })));
  // Gems leave the scene when collected, so keep one to free their GPU data.
  const [sampleGem] = gems.group.children;
  scene.add(gems.group);

  function dispose() {
    for (const object of [sampleGem, ...scene.children]) {
      object.geometry?.dispose();
      object.material?.map?.dispose();
      object.material?.dispose();
      object.dispose?.(); // lights and instanced meshes
    }
  }

  return { scene, walls, gems, lantern, dispose };
}
