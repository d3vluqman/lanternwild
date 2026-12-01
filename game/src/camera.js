// The camera follows the castaway but leans toward whatever is hunting
// them, so a wolf pack shows on screen before it arrives, and it shakes
// when they are struck.
import { VIEW, WORLD_SIZE } from "./config.js";
import { threatsNear } from "./world.js";

export function createCamera() {
  return { x: 0, y: 0, lookX: 0, lookY: 0, shakeX: 0, shakeY: 0 };
}

export function snapCamera(camera, world) {
  camera.lookX = 0;
  camera.lookY = 0;
  camera.x = world.player.x - VIEW.width / 2;
  camera.y = world.player.y - VIEW.height / 2;
}

export function updateCamera(camera, world, controls, dt) {
  const player = world.player;
  let leanX = (controls.aimX - player.x) * 0.12;
  let leanY = (controls.aimY - player.y) * 0.12;
  const threats = threatsNear(world, 650);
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
  const goalX = player.x + camera.lookX - VIEW.width / 2;
  const goalY = player.y + camera.lookY - VIEW.height / 2;
  const follow = Math.min(1, dt * 8);
  camera.x += (goalX - camera.x) * follow;
  camera.y += (goalY - camera.y) * follow;
  camera.x = Math.max(-200, Math.min(WORLD_SIZE - VIEW.width + 200, camera.x));
  camera.y = Math.max(-200, Math.min(WORLD_SIZE - VIEW.height + 200, camera.y));
  const shake = world.shake * world.shake * 10;
  camera.shakeX = (Math.random() - 0.5) * shake;
  camera.shakeY = (Math.random() - 0.5) * shake;
}

function clampLean(value) {
  return Math.max(-160, Math.min(160, value));
}
