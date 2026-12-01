// What the player builds: campfires that burn fuel for light, warmth and
// cooking, torches, palisade walls that block, spike traps that bite, and a
// bedroll to sleep through the night beside a fire.
import { LIGHT, TILE } from "./config.js";

export const BUILDS = {
  campfire: { hp: 60, solid: 12, fuel: 150, light: LIGHT.campfire },
  torch: { hp: 20, solid: 0, fuel: 200, light: LIGHT.torch },
  wall: { hp: 90, solid: 16, fuel: 0, light: 0 },
  spikes: { hp: 70, solid: 0, fuel: 0, light: 0 },
  bedroll: { hp: 30, solid: 0, fuel: 0, light: 0 },
};

export const PLACE_RANGE = 110;

export function createStructure(kind, x, y) {
  const spec = BUILDS[kind];
  return { kind, x, y, hp: spec.hp, fuel: spec.fuel, alive: true, flicker: 0 };
}

/** Snap a point to the centre of its tile, where things are built. */
export function snapToTile(x, y) {
  return {
    x: Math.floor(x / TILE) * TILE + TILE / 2,
    y: Math.floor(y / TILE) * TILE + TILE / 2,
  };
}

/** The light radius a structure casts now, shrinking as its fuel runs low. */
export function lightRadius(structure) {
  const spec = BUILDS[structure.kind];
  if (spec.light === 0 || structure.fuel <= 0) return 0;
  const full = Math.min(1, structure.fuel / 40);
  return spec.light * (0.55 + 0.45 * full);
}

export function burnFuel(structure, dt, wet) {
  if (BUILDS[structure.kind].fuel === 0 || structure.fuel <= 0) return false;
  structure.fuel = Math.max(0, structure.fuel - dt * (wet ? 1.8 : 1));
  structure.flicker += dt;
  return structure.fuel === 0;
}

/** Feed wood to a fire; returns whether it took it. */
export function stokeFire(structure) {
  if (structure.kind !== "campfire") return false;
  structure.fuel = Math.min(BUILDS.campfire.fuel * 1.6, structure.fuel + 45);
  return true;
}
