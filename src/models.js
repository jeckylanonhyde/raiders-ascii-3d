import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE, SPRITES } from './sprites.js';

const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
// A little glow of their own colour keeps figures readable in dark rooms.
material.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * 0.22;'
  );
};

const geometries = new Map(); // kept for the life of the page

/** Builds a sprite out of blocks, standing on y = 0 and facing +z. */
function spriteGeometry(name, height, thickness) {
  const key = `${name}:${height}:${thickness}`;
  if (!geometries.has(key)) {
    const rows = SPRITES[name];
    const size = height / rows.length;
    const color = new THREE.Color();
    const boxes = [];
    rows.forEach((line, row) => {
      [...line].forEach((pixel, column) => {
        if (pixel === '.') return;
        // Round the figure: blocks away from the middle are thinner.
        const aside = Math.abs((column + 0.5) / line.length - 0.5) * 2;
        const box = new THREE.BoxGeometry(size, size, size * thickness * (1 - 0.55 * aside));
        box.translate((column + 0.5 - line.length / 2) * size, (rows.length - row - 0.5) * size, 0);
        color.set(PALETTE[pixel]);
        const { count } = box.attributes.position;
        const colors = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
        box.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        boxes.push(box);
      });
    });
    geometries.set(key, mergeGeometries(boxes));
  }
  return geometries.get(key);
}

export function spriteModel(name, height, thickness = 3) {
  const mesh = new THREE.Mesh(spriteGeometry(name, height, thickness), material);
  mesh.userData.shared = true; // cached, so never disposed of
  return mesh;
}

const HEIGHTS = {
  sheikhBlack: 2, sheikhWhite: 2, sheikhGreen: 2, lunatic: 1.8, thief: 1.6, manInBlack: 2.2,
  snake: 0.8, spider: 1.5, web: 0.7, flies: 0.7, yar: 2, basketGreen: 0.9, basketYellow: 0.9, basketPurple: 0.9,
};

const glowing = (geometry, color) => new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color }));

const SPECIAL = {
  shot: () => glowing(new THREE.BoxGeometry(0.15, 0.15, 0.15), 0xffffff),
  light: () => glowing(new THREE.OctahedronGeometry(0.8), 0xff9dff),
  torch: () => glowing(new THREE.BoxGeometry(0.2, 1.4, 0.2).translate(0, 0.7, 0), 0xff9d2e),
  secretExit: () => glowing(new THREE.BoxGeometry(1.2, 0.08, 0.8), 0x8dff9d),
  dirt: () =>
    new THREE.Mesh(
      new THREE.ConeGeometry(2, 1.3, 9).translate(0, 0.65, 0),
      new THREE.MeshStandardMaterial({ color: 0xa83a2a, flatShading: true })
    ),
};

/** A 3D model for a game entity. Those with `userData.billboard` face the player. */
export function entityModel(entity) {
  const { kind } = entity;
  if (SPECIAL[kind]) return SPECIAL[kind]();
  let mesh;
  if (kind === 'item') mesh = spriteModel(entity.item, 0.75, 2);
  else if (kind === 'grenade') mesh = spriteModel('grenade', 0.5);
  else mesh = spriteModel(kind, HEIGHTS[kind]);
  mesh.userData.billboard = !entity.spin;
  return mesh;
}

/** A sprite drawn flat, as an image URL for the inventory. */
export function spriteIcon(name) {
  const rows = SPRITES[name];
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const context = canvas.getContext('2d');
  rows.forEach((line, y) => {
    [...line].forEach((pixel, x) => {
      if (pixel === '.') return;
      context.fillStyle = PALETTE[pixel];
      context.fillRect(x, y, 1, 1);
    });
  });
  return canvas.toDataURL();
}
