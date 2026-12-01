// Paints the island's ground: each 512-pixel chunk drawn once into its own
// canvas (grass tufts, meadow flowers, pebbles, wet sand and foam), then
// animated water shimmer laid over what the camera sees.
import { PALETTE, TILE, WORLD_TILES } from "./config.js";
import { hash2 } from "./random.js";
import { DEEP, FOREST, GRASS, MEADOW, ROCK, SAND, WATER } from "./terrain.js";

const CHUNK_TILES = 16;
const CHUNK = CHUNK_TILES * TILE;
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

function paintChunk(world, cx, cy) {
  const canvas = document.createElement("canvas");
  canvas.width = CHUNK;
  canvas.height = CHUNK;
  const ctx = canvas.getContext("2d");
  const seed = world.seed;
  for (let ly = 0; ly < CHUNK_TILES; ly += 1) {
    for (let lx = 0; lx < CHUNK_TILES; lx += 1) {
      const tx = cx * CHUNK_TILES + lx;
      const ty = cy * CHUNK_TILES + ly;
      const kind = tile(world, tx, ty);
      const x = lx * TILE;
      const y = ly * TILE;
      ctx.fillStyle = BASE[kind];
      ctx.fillRect(x, y, TILE, TILE);
      const shade = hash2(tx, ty, seed) * 0.08 - 0.04;
      ctx.fillStyle = shade > 0 ? `rgba(255,255,230,${shade})` : `rgba(0,0,0,${-shade})`;
      ctx.fillRect(x, y, TILE, TILE);
    }
  }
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
  const land = kind >= SAND;
  if (land) {
    const sides = [
      [0, -1, x, y, TILE, 4],
      [0, 1, x, y + TILE - 4, TILE, 4],
      [-1, 0, x, y, 4, TILE],
      [1, 0, x + TILE - 4, y, 4, TILE],
    ];
    for (const [dx, dy, rx, ry, rw, rh] of sides) {
      const next = tile(world, tx + dx, ty + dy);
      if (next <= WATER) {
        ctx.fillStyle = "rgba(240,250,255,0.55)";
        ctx.fillRect(rx, ry, rw, rh);
      } else if (next !== kind && kind !== SAND) {
        ctx.fillStyle = "rgba(0,0,0,0.06)";
        ctx.fillRect(rx, ry, rw, rh);
      }
    }
  }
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
    ctx.fillStyle = kind === SAND ? "rgba(150,120,70,0.35)" : "rgba(60,58,52,0.4)";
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
  const right = Math.min(WORLD_TILES - 1, Math.floor((camera.x + view.width) / TILE));
  const bottom = Math.min(WORLD_TILES - 1, Math.floor((camera.y + view.height) / TILE));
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
