import { Vector3 } from 'three';
import { pushOutOfBoxes } from './collision.js';

const SPEED = 4.8; // units per second
const RADIUS = 0.3;
const EYE_HEIGHT = 1.3;
const MAX_STRIDE = 0.2; // below RADIUS, so a slow frame cannot cross a wall

export class Player {
  position = new Vector3(0, EYE_HEIGHT, 0);

  placeAt(x, z) {
    this.position.set(x, EYE_HEIGHT, z);
  }

  /**
   * @param dt seconds since the last frame
   * @param walls world-space boxes, as taken by pushOutOfBoxes
   */
  update(dt, input, walls) {
    const { forward, right } = input.move;
    const length = Math.hypot(forward, right);
    if (length === 0) return;

    const strides = Math.ceil((SPEED * dt) / MAX_STRIDE);
    const stride = (SPEED * dt) / strides / length; // diagonals are no faster
    const sin = Math.sin(input.yaw);
    const cos = Math.cos(input.yaw);
    for (let i = 0; i < strides; i++) {
      this.position.x += (right * cos - forward * sin) * stride;
      this.position.z += (-right * sin - forward * cos) * stride;
      pushOutOfBoxes(this.position, RADIUS, walls);
    }
  }

  applyTo(camera, input) {
    camera.position.copy(this.position);
    camera.rotation.set(input.pitch, input.yaw, 0, 'YXZ');
  }
}
