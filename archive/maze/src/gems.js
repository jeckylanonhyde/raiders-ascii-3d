import * as THREE from 'three';

const REACH = 0.9;
const HEIGHT = 0.95;

/** Collectible gems, hovering at the given [{ x, z }] positions. */
export class Gems {
  group = new THREE.Group();

  constructor(positions) {
    this.total = positions.length;
    const geometry = new THREE.OctahedronGeometry(0.34);
    const material = new THREE.MeshStandardMaterial({
      color: 0xffc21a,
      emissive: 0xff9d00,
      emissiveIntensity: 0.55,
      flatShading: true,
    });
    for (const { x, z } of positions) {
      const gem = new THREE.Mesh(geometry, material);
      gem.position.set(x, HEIGHT, z);
      this.group.add(gem);
    }
  }

  get collected() {
    return this.total - this.group.children.length;
  }

  animate(seconds) {
    for (const gem of this.group.children) {
      gem.rotation.y = seconds * 2;
      gem.position.y = HEIGHT + Math.sin(seconds * 2.5 + gem.position.x) * 0.1;
    }
  }

  /** Picks up every gem within reach. */
  collectNear(position) {
    for (const gem of [...this.group.children]) {
      const distance = Math.hypot(gem.position.x - position.x, gem.position.z - position.z);
      if (distance < REACH) this.group.remove(gem);
    }
  }
}
