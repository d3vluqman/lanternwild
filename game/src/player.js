// The castaway: movement with sprint and stamina, and the slow pull of
// hunger and cold that the fire, food and a fur cloak hold back.
import { PLAYER } from "./config.js";

export function createPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    warmth: PLAYER.maxWarmth,
    stamina: PLAYER.maxStamina,
    aim: 0,
    swing: 0,
    invulnerable: 0,
    walk: 0,
    dead: false,
    cloak: false,
    sick: 0,
  };
}

/** Steer from the controls; returns the speed it chose. */
export function steerPlayer(player, controls, dt) {
  let moveX = controls.moveX;
  let moveY = controls.moveY;
  const length = Math.hypot(moveX, moveY);
  if (length > 1) {
    moveX /= length;
    moveY /= length;
  }
  const sprinting = controls.sprint && length > 0 && player.stamina > 1;
  const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.speed;
  if (sprinting) player.stamina = Math.max(0, player.stamina - dt * 26);
  else player.stamina = Math.min(PLAYER.maxStamina, player.stamina + dt * 16);
  const blend = Math.min(1, dt * 14);
  player.vx += (moveX * speed - player.vx) * blend;
  player.vy += (moveY * speed - player.vy) * blend;
  if (length > 0) player.walk += dt * (sprinting ? 14 : 10);
  player.aim = Math.atan2(controls.aimY - player.y, controls.aimX - player.x);
  player.swing = Math.max(0, player.swing - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  return speed;
}

/**
 * Drain hunger and warmth, and turn an empty bar into lost health.
 * `heat` is how much fire warms this spot (0 to 1), `chill` the weather's
 * cold, `night` whether the sun is down. Returns health lost this step.
 */
export function updateNeeds(player, dt, heat, chill, night) {
  player.hunger = Math.max(0, player.hunger - PLAYER.hungerPerSecond * dt);
  const shelter = player.cloak ? 0.45 : 1;
  let warmthChange = night ? -0.9 * chill * shelter : 0.5 - (chill - 1) * 0.8;
  warmthChange += heat * 9;
  player.warmth = clamp(player.warmth + warmthChange * dt, 0, PLAYER.maxWarmth);
  player.sick = Math.max(0, player.sick - dt);
  let loss = 0;
  if (player.hunger === 0) loss += PLAYER.starveDamage * dt;
  if (player.warmth === 0) loss += PLAYER.coldDamage * dt;
  if (player.sick > 0) loss += 1.2 * dt;
  const comfortable = player.hunger > 55 && player.warmth > 40;
  if (loss === 0 && comfortable) {
    player.health = Math.min(PLAYER.maxHealth, player.health + 0.6 * dt);
  }
  player.health = Math.max(0, player.health - loss);
  return loss;
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
