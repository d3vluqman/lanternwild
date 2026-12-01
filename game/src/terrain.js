// The island: an elevation and moisture field shaped into a coast, meadows,
// birch forest, pine forest and stony highland, then scattered with the
// trees, rocks, bushes and fiber grass the player gathers.
import { TILE, WORLD_TILES, WORLD_SIZE } from "./config.js";
import { fractalNoise, hash2 } from "./random.js";

export const DEEP = 0;
export const WATER = 1;
export const SAND = 2;
export const MEADOW = 3;
export const GRASS = 4;
export const FOREST = 5;
export const ROCK = 6;

export const NODE_KINDS = {
  tree: { hp: 40, drop: "wood", amount: 2, tool: "axe", solid: 13 },
  pine: { hp: 50, drop: "wood", amount: 3, tool: "axe", solid: 12 },
  rock: { hp: 60, drop: "stone", amount: 2, tool: "pick", solid: 14 },
  bush: { hp: 10, drop: "berries", amount: 2, tool: null, solid: 0 },
  reeds: { hp: 8, drop: "fiber", amount: 2, tool: null, solid: 0 },
  ember: { hp: 90, drop: "ember", amount: 1, tool: "pick", solid: 12 },
};

export function generateTerrain(seed, random) {
  const tiles = new Uint8Array(WORLD_TILES * WORLD_TILES);
  const centre = WORLD_TILES / 2;
  for (let ty = 0; ty < WORLD_TILES; ty += 1) {
    for (let tx = 0; tx < WORLD_TILES; tx += 1) {
      const sample = sampleTerrain(seed, tx + 0.5, ty + 0.5);
      tiles[ty * WORLD_TILES + tx] = sample.kind;
    }
  }
  const nodes = [];
  for (let ty = 1; ty < WORLD_TILES - 1; ty += 1) {
    for (let tx = 1; tx < WORLD_TILES - 1; tx += 1) {
      const tile = tiles[ty * WORLD_TILES + tx];
      const roll = hash2(tx, ty, seed + 7);
      const kind = nodeFor(tile, roll);
      if (!kind) continue;
      const x = (tx + 0.2 + random() * 0.6) * TILE;
      const y = (ty + 0.2 + random() * 0.6) * TILE;
      nodes.push(createNode(kind, x, y));
    }
  }
  return { tiles, nodes };
}

/**
 * The ground at a point given in tile units (fractions allowed): its kind,
 * height and moisture. Tiles sample their centres; the ground painter
 * samples finer, so coasts and forest edges curve instead of stepping.
 */
export function sampleTerrain(seed, tx, ty) {
  const centre = WORLD_TILES / 2;
  const dx = (tx - centre) / centre;
  const dy = (ty - centre) / centre;
  const falloff = Math.sqrt(dx * dx + dy * dy);
  const height =
    fractalNoise(tx / 18, ty / 18, seed) * 1.1 - falloff * 0.75 + 0.12;
  const moisture = fractalNoise(tx / 14, ty / 14, seed + 99, 3);
  return { kind: classify(height, moisture), height, moisture };
}

export function createNode(kind, x, y) {
  const spec = NODE_KINDS[kind];
  return { kind, x, y, hp: spec.hp, alive: true, regrow: 0, shake: 0 };
}

function classify(height, moisture) {
  if (height < 0.18) return DEEP;
  if (height < 0.27) return WATER;
  if (height < 0.31) return SAND;
  if (height > 0.62) return ROCK;
  if (moisture > 0.58) return FOREST;
  if (moisture < 0.42) return MEADOW;
  return GRASS;
}

function nodeFor(tile, roll) {
  if (tile === FOREST) {
    if (roll < 0.16) return "pine";
    if (roll < 0.21) return "bush";
  } else if (tile === GRASS) {
    if (roll < 0.06) return "tree";
    if (roll < 0.09) return "bush";
    if (roll < 0.12) return "reeds";
  } else if (tile === MEADOW) {
    if (roll < 0.04) return "reeds";
    if (roll < 0.065) return "bush";
    if (roll < 0.08) return "tree";
  } else if (tile === ROCK) {
    if (roll < 0.12) return "rock";
    if (roll < 0.135) return "ember";
  } else if (tile === SAND) {
    if (roll < 0.05) return "reeds";
    if (roll < 0.065) return "rock";
  }
  return null;
}

export function tileAt(tiles, x, y) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (tx < 0 || ty < 0 || tx >= WORLD_TILES || ty >= WORLD_TILES) return DEEP;
  return tiles[ty * WORLD_TILES + tx];
}

/** Whether a walker may stand at (x, y): deep water and the edge are not. */
export function isWalkable(tiles, x, y) {
  if (x < 0 || y < 0 || x >= WORLD_SIZE || y >= WORLD_SIZE) return false;
  return tileAt(tiles, x, y) !== DEEP;
}

/** A dry tile near the island's middle, searched outward in rings. */
export function findCampSite(tiles) {
  const centre = Math.floor(WORLD_TILES / 2);
  for (let ring = 0; ring < centre; ring += 1) {
    for (let dy = -ring; dy <= ring; dy += 1) {
      for (let dx = -ring; dx <= ring; dx += 1) {
        const tile = tiles[(centre + dy) * WORLD_TILES + centre + dx];
        if (tile === GRASS || tile === MEADOW) {
          return {
            x: (centre + dx + 0.5) * TILE,
            y: (centre + dy + 0.5) * TILE,
          };
        }
      }
    }
  }
  return { x: centre * TILE, y: centre * TILE };
}
