/**
 * Pushes a circle on the XZ plane out of axis-aligned squares, in place.
 * @param position anything with x and z
 * @param boxes [{ x, z, half }]
 * @returns whether anything was touched
 */
export function pushOutOfBoxes(position, radius, boxes) {
  let touched = false;
  for (const { x, z, half } of boxes) {
    const dx = position.x - x;
    const dz = position.z - z;
    const reach = half + radius;
    if (Math.abs(dx) >= reach || Math.abs(dz) >= reach) continue;

    if (Math.abs(dx) <= half && Math.abs(dz) <= half) {
      // Centre is inside: leave through the nearest face.
      if (Math.abs(dx) > Math.abs(dz)) position.x = x + (Math.sign(dx) || 1) * reach;
      else position.z = z + (Math.sign(dz) || 1) * reach;
      touched = true;
      continue;
    }

    // Centre is outside: push directly away from the closest point.
    const nearX = Math.max(-half, Math.min(half, dx));
    const nearZ = Math.max(-half, Math.min(half, dz));
    const distance = Math.hypot(dx - nearX, dz - nearZ);
    if (distance >= radius) continue;
    position.x = x + nearX + ((dx - nearX) / distance) * radius;
    position.z = z + nearZ + ((dz - nearZ) / distance) * radius;
    touched = true;
  }
  return touched;
}
