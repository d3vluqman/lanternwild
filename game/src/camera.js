// The camera follows the castaway but leans toward whatever is hunting
// them, so a wolf pack shows on screen before it arrives, and it shakes
// when they are struck. Its x and y are the world point at the screen's
// top-left corner; it sees SIGHT, the view divided by the zoom.
import { SIGHT, WORLD_SIZE, ZOOM } from "./config.js";
import { threatsNear } from "./world.js";

export function createCamera() {
  return { x: 0, y: 0, lookX: 0, lookY: 0, shakeX: 0, shakeY: 0 };
}

export function snapCamera(camera, world) {
  camera.lookX = 0;
  camera.lookY = 0;
  camera.x = world.player.x - SIGHT.width / 2;
  camera.y = world.player.y - SIGHT.height / 2;
}

/** The world point under a point on screen. */
export function screenToWorld(camera, x, y) {
  return { x: camera.x + x / ZOOM, y: camera.y + y / ZOOM };
}

export function updateCamera(camera, world, controls, dt) {
  const player = world.player;
  let leanX = (controls.aimX - player.x) * 0.12;
  let leanY = (controls.aimY - player.y) * 0.12;
  const threats = threatsNear(world, 560);
  if (threats.length > 0) {
    let sumX = 0;
    let sumY = 0;
    for (const threat of threats) {
      sumX += threat.x - player.x;
      sumY += threat.y - player.y;
    }
    leanX += clampLean(sumX / threats.length) * 0.35;
    leanY += clampLean(sumY / threats.length) * 0.35;
  }
  const blend = Math.min(1, dt * 3);
  camera.lookX += (clampLean(leanX) - camera.lookX) * blend;
  camera.lookY += (clampLean(leanY) - camera.lookY) * blend;
  const goalX = player.x + camera.lookX - SIGHT.width / 2;
  const goalY = player.y + camera.lookY - SIGHT.height / 2;
  const follow = Math.min(1, dt * 8);
  camera.x += (goalX - camera.x) * follow;
  camera.y += (goalY - camera.y) * follow;
  const maxX = WORLD_SIZE - SIGHT.width + 200;
  const maxY = WORLD_SIZE - SIGHT.height + 200;
  camera.x = Math.max(-200, Math.min(maxX, camera.x));
  camera.y = Math.max(-200, Math.min(maxY, camera.y));
  const shake = world.shake * world.shake * 8;
  camera.shakeX = (Math.random() - 0.5) * shake;
  camera.shakeY = (Math.random() - 0.5) * shake;
}

function clampLean(value) {
  return Math.max(-130, Math.min(130, value));
}
