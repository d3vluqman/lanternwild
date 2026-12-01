// Paints the island's ground: each 512-pixel chunk drawn once into its own
// canvas (grass tufts, meadow flowers, pebbles, wet sand and foam), then
// animated water shimmer laid over what the camera sees.
import { PALETTE, TILE, WORLD_TILES } from "./config.js";
import { hash2 } from "./random.js";
import { DEEP, FOREST, GRASS, MEADOW, ROCK, SAND, WATER } from "./terrain.js";
import { sampleTerrain } from "./terrain.js";

const CHUNK_TILES = 16;
const CHUNK = CHUNK_TILES * TILE;
const CELL = 4;
const RGB = {
  [SAND]: [216, 192, 138],
  [MEADOW]: [125, 166, 74],
  [GRASS]: [95, 143, 62],
  [FOREST]: [63, 107, 52],
  [ROCK]: [125, 122, 114],
};
const BASE = {
  [DEEP]: PALETTE.deepWater,
  [WATER]: PALETTE.water,
  [SAND]: PALETTE.sand,
  [MEADOW]: PALETTE.meadow,
  [GRASS]: PALETTE.grass,
  [FOREST]: PALETTE.forest,
  [ROCK]: PALETTE.rock,
};

export function createTerrainArt(world) {
  const chunks = new Map();
  function chunk(cx, cy) {
    const key = cy * 100 + cx;
    let canvas = chunks.get(key);
    if (!canvas) {
      canvas = paintChunk(world, cx, cy);
      chunks.set(key, canvas);
    }
    return canvas;
  }
  return {
    draw(ctx, camera, view, time) {
      const left = Math.floor(camera.x / CHUNK);
      const top = Math.floor(camera.y / CHUNK);
      const right = Math.floor((camera.x + view.width) / CHUNK);
      const bottom = Math.floor((camera.y + view.height) / CHUNK);
      for (let cy = top; cy <= bottom; cy += 1) {
        for (let cx = left; cx <= right; cx += 1) {
          const x = cx * CHUNK - camera.x;
          const y = cy * CHUNK - camera.y;
          if (cx < 0 || cy < 0 || cx * CHUNK_TILES >= WORLD_TILES) {
            ctx.fillStyle = PALETTE.deepWater;
            ctx.fillRect(x, y, CHUNK, CHUNK);
          } else if (cy * CHUNK_TILES >= WORLD_TILES) {
            ctx.fillStyle = PALETTE.deepWater;
            ctx.fillRect(x, y, CHUNK, CHUNK);
          } else ctx.drawImage(chunk(cx, cy), Math.round(x), Math.round(y));
        }
      }
      drawShimmer(ctx, world, camera, view, time);
    },
    forget() {
      chunks.clear();
    },
  };
}

function tile(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= WORLD_TILES || ty >= WORLD_TILES) return DEEP;
  return world.tiles[ty * WORLD_TILES + tx];
}

/**
 * Fill the chunk in 4-pixel cells sampled from the island's own height
 * and moisture fields, so the coast curves, water darkens with depth, a
 * foam line rims the shore and grass shades with the lie of the land.
 */
function paintGround(ctx, seed, firstX, firstY) {
  const cells = CHUNK / CELL;
  const image = ctx.createImageData(CHUNK, CHUNK);
  for (let cy = 0; cy < cells; cy += 1) {
    for (let cx = 0; cx < cells; cx += 1) {
      const tx = firstX + (cx + 0.5) / (TILE / CELL);
      const ty = firstY + (cy + 0.5) / (TILE / CELL);
      const sample = sampleTerrain(seed, tx, ty);
      const grain = hash2(Math.floor(tx * 2), Math.floor(ty * 2), seed);
      const rgb = groundColour(sample, grain);
      for (let py = 0; py < CELL; py += 1) {
        let index = ((cy * CELL + py) * CHUNK + cx * CELL) * 4;
        for (let px = 0; px < CELL; px += 1) {
          image.data[index] = rgb[0];
          image.data[index + 1] = rgb[1];
          image.data[index + 2] = rgb[2];
          image.data[index + 3] = 255;
          index += 4;
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}

function groundColour(sample, grain) {
  const { kind, height, moisture } = sample;
  const jitter = (grain - 0.5) * 10;
  if (kind <= WATER) {
    if (height > 0.258) return [196, 228, 232];
    const depth = Math.max(0, Math.min(1, (0.27 - height) / 0.2));
    return mix([88, 168, 180], [22, 62, 92], depth, jitter * 0.4);
  }
  const base = RGB[kind];
  let light = (height - 0.4) * 40 + jitter;
  if (kind === SAND) light += (height - 0.27) * 300 - 6;
  if (kind === FOREST) light -= (moisture - 0.58) * 60;
  if (kind === MEADOW) light += (0.42 - moisture) * 40;
  return [base[0] + light, base[1] + light, base[2] + light * 0.6];
}

function mix(from, to, amount, jitter) {
  return from.map(
    (value, index) => value + (to[index] - value) * amount + jitter,
  );
}

function paintChunk(world, cx, cy) {
  const canvas = document.createElement("canvas");
  canvas.width = CHUNK;
  canvas.height = CHUNK;
  const ctx = canvas.getContext("2d");
  const seed = world.seed;
  paintGround(ctx, seed, cx * CHUNK_TILES, cy * CHUNK_TILES);
  for (let ly = 0; ly < CHUNK_TILES; ly += 1) {
    for (let lx = 0; lx < CHUNK_TILES; lx += 1) {
      const tx = cx * CHUNK_TILES + lx;
      const ty = cy * CHUNK_TILES + ly;
      decorate(ctx, world, tx, ty, lx * TILE, ly * TILE, seed);
    }
  }
  return canvas;
}

function decorate(ctx, world, tx, ty, x, y, seed) {
  const kind = tile(world, tx, ty);
  const roll = hash2(tx, ty, seed + 3);
  if (kind === GRASS || kind === FOREST || kind === MEADOW) {
    const tufts = 2 + Math.floor(roll * 3);
    ctx.strokeStyle = kind === FOREST ? "#2f5428" : "#4f7c32";
    ctx.lineWidth = 1.5;
    for (let index = 0; index < tufts; index += 1) {
      const px = x + hash2(tx, ty, seed + 10 + index) * TILE;
      const py = y + hash2(tx, ty, seed + 20 + index) * TILE;
      ctx.beginPath();
      ctx.moveTo(px - 3, py);
      ctx.lineTo(px - 1, py - 5);
      ctx.moveTo(px, py);
      ctx.lineTo(px + 1, py - 6);
      ctx.moveTo(px + 3, py);
      ctx.lineTo(px + 4, py - 4);
      ctx.stroke();
    }
  }
  if (kind === MEADOW && roll > 0.7) {
    const colors = ["#f4e27a", "#f2f2f2", "#e58ab0", "#b9a2f0"];
    ctx.fillStyle = colors[Math.floor(roll * 40) % colors.length];
    for (let index = 0; index < 3; index += 1) {
      const px = x + hash2(tx, ty, seed + 30 + index) * TILE;
      const py = y + hash2(tx, ty, seed + 40 + index) * TILE;
      ctx.fillRect(px, py, 3, 3);
    }
  }
  if (kind === FOREST && roll > 0.8) {
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(x + roll * 20, y + 12, 10, 3);
  }
  if (kind === SAND || kind === ROCK) {
    ctx.fillStyle =
      kind === SAND ? "rgba(150,120,70,0.35)" : "rgba(60,58,52,0.4)";
    for (let index = 0; index < 3; index += 1) {
      const px = x + hash2(tx, ty, seed + 50 + index) * TILE;
      const py = y + hash2(tx, ty, seed + 60 + index) * TILE;
      ctx.fillRect(px, py, 2 + roll * 2, 2);
    }
  }
  if (kind === ROCK && roll > 0.85) {
    ctx.strokeStyle = "rgba(40,36,30,0.5)";
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 10);
    ctx.lineTo(x + 14, y + 16);
    ctx.lineTo(x + 22, y + 12);
    ctx.stroke();
  }
}

function drawShimmer(ctx, world, camera, view, time) {
  const left = Math.max(0, Math.floor(camera.x / TILE));
  const top = Math.max(0, Math.floor(camera.y / TILE));
  const right = Math.min(
    WORLD_TILES - 1,
    Math.floor((camera.x + view.width) / TILE),
  );
  const bottom = Math.min(
    WORLD_TILES - 1,
    Math.floor((camera.y + view.height) / TILE),
  );
  ctx.strokeStyle = "rgba(220,245,255,0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let ty = top; ty <= bottom; ty += 1) {
    for (let tx = left; tx <= right; tx += 1) {
      if (world.tiles[ty * WORLD_TILES + tx] > WATER) continue;
      const roll = hash2(tx, ty, world.seed + 77);
      if (roll < 0.55) continue;
      const wave = Math.sin(time * 1.6 + roll * 20) * 5;
      const x = tx * TILE - camera.x + roll * 12 + wave;
      const y = ty * TILE - camera.y + 10 + roll * 12;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 10, y);
    }
  }
  ctx.stroke();
}
