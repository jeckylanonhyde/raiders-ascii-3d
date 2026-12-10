import * as THREE from 'three';
import { entityModel } from './models.js';
import { buildArkRoom, buildRoom } from './scenery.js';

const EYE_HEIGHT = 1.3;

function dispose(object) {
  if (object.geometry && !object.userData.shared) {
    object.geometry.dispose();
    object.material.map?.dispose();
    object.material.dispose();
  }
  if (object.isInstancedMesh || object.isLight) object.dispose();
}

/** Keeps a 3D scene in step with the game. */
export class View {
  #built = null;
  #key = '';
  #models = new Map(); // entity -> mesh
  #clock = 0;
  #hook = new THREE.Group();
  #pole = new THREE.Mesh(new THREE.BoxGeometry(0.25, 5, 0.25), new THREE.MeshBasicMaterial());
  #rope = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1), this.#pole.material);

  constructor(camera) {
    this.camera = camera;
    this.#hook.add(this.#pole, this.#rope);
  }

  get scene() {
    return this.#built.scene;
  }

  update(game, input, dt) {
    this.#clock += dt;
    const key = `${game.phase}:${game.revision}`;
    if (key !== this.#key) this.#rebuild(game, key);
    this.#built.animate(game, dt);
    if (game.phase === 'play') {
      this.#placeCamera(game, input);
      this.#syncEntities(game);
      this.#showHook(game);
    } else {
      this.camera.position.set(-9, 5, 12); // leaves the middle clear for text
      this.camera.rotation.set(0, 0, 0, 'YXZ');
    }
  }

  #rebuild(game, key) {
    this.#hook.removeFromParent(); // outlives every room
    this.#models.clear(); // the meshes are disposed of with their scene
    this.#built?.scene.traverse(dispose);
    this.#key = key;
    this.#built = game.phase === 'play' ? buildRoom(game) : buildArkRoom(game);
    this.#built.scene.add(this.#hook);
    this.#hook.visible = false;
  }

  #placeCamera(game, input) {
    const { player } = game;
    const y = EYE_HEIGHT * (1 - 0.8 * player.sink);
    if (game.roomId === 'mesaSide') this.camera.position.set(player.x, 20 - game.drop.row + y, 8);
    else this.camera.position.set(player.x, y, player.z);
    this.camera.rotation.set(input.pitch, input.yaw, 0, 'YXZ');
    this.#built.lantern.position.copy(this.camera.position);
  }

  #syncEntities(game) {
    for (const [entity, mesh] of this.#models) {
      if (game.entities.includes(entity)) continue;
      mesh.removeFromParent();
      dispose(mesh);
      this.#models.delete(entity);
    }
    for (const entity of game.entities) {
      let mesh = this.#models.get(entity);
      if (!mesh) {
        mesh = entityModel(entity);
        this.#models.set(entity, mesh);
        this.#built.scene.add(mesh);
      }
      this.#pose(mesh, entity);
    }
  }

  #pose(mesh, entity) {
    const { position } = this.camera;
    let y = entity.y ?? 0;
    if (entity.kind === 'shot' || entity.kind === 'light') y = 1.1;
    if (entity.kind === 'web') y = 0.7;
    if (entity.kind === 'yar') y = 20 - entity.row + Math.sin(this.#clock * 3);
    if (entity.kind === 'flies') y += Math.sin(this.#clock * 9) * 0.15;
    if (entity.spin) y += Math.sin(this.#clock * 2.5) * 0.08;
    mesh.position.set(entity.x, y, entity.z);
    mesh.visible = !entity.hidden;
    if (entity.spin) mesh.rotation.y = this.#clock * 1.8;
    else if (mesh.userData.billboard) mesh.rotation.y = Math.atan2(position.x - entity.x, position.z - entity.z);
    if (entity.kind === 'light') mesh.scale.setScalar(1 + 0.35 * Math.sin(this.#clock * 6));
    else if (entity.scale !== undefined) mesh.scale.setScalar(Math.max(0.05, entity.scale));
  }

  #showHook({ hook, player }) {
    this.#hook.visible = hook?.x !== undefined;
    if (!this.#hook.visible) return;
    this.#pole.material.color.set(hook.safe ? 0x4fff5a : 0xffffff);
    this.#pole.position.set(hook.x, 2, hook.z);
    this.#rope.position.set((hook.x + player.x) / 2, 0.7, (hook.z + player.z) / 2);
    this.#rope.scale.z = hook.reach;
    this.#rope.rotation.y = Math.atan2(hook.x - player.x, hook.z - player.z);
  }
}
