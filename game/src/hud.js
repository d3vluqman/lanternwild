// The HUD, painted as carved wood and parchment to match the island:
// health, hunger, warmth and stamina bars, the sun-and-moon clock, the
// minimap, the eight-slot satchel, the crafting board, the message log and
// arrows pointing at threats beyond the edge of the screen.
import {
  FONT,
  PALETTE,
  PLAYER,
  VIEW,
  WORLD_SIZE,
  WORLD_TILES,
} from "./config.js";
import { DUSK, NIGHTS_TO_WIN, ZOOM } from "./config.js";
import { phaseName, secondsToNight, isNight } from "./daycycle.js";
import { secondsToDawn } from "./daycycle.js";
import { weatherLabel } from "./weather.js";
import { ITEMS, RECIPES, canCraft } from "./items.js";
import { SLOTS } from "./inventory.js";
import { isHostile, SPECIES } from "./creatures.js";
import { drawItemIcon, roundRect } from "./sprites.js";
import { DEEP, FOREST, GRASS, MEADOW, ROCK, SAND, WATER } from "./terrain.js";

const WOOD = "rgba(58,38,24,0.92)";
const WOOD_EDGE = "#c89a5a";
const MAP_SIZE = 168;
let minimap = null;
let minimapSeed = null;

export const CRAFT_PANEL = { x: VIEW.width - 300, y: 214, width: 284, row: 46 };
export const HOTBAR = { y: VIEW.height - 96, slot: 58, gap: 6 };

export function hotbarLeft() {
  return (VIEW.width - (SLOTS * HOTBAR.slot + (SLOTS - 1) * HOTBAR.gap)) / 2;
}

export function drawHud(ctx, world, ui, camera, time) {
  if (ui.screen === "title") return;
  drawDangerVignette(ctx, world, time);
  drawThreatArrows(ctx, world, camera, time);
  drawVitals(ctx, world.player);
  drawClock(ctx, world);
  drawMinimap(ctx, world);
  drawHotbar(ctx, world);
  drawMessages(ctx, world);
  if (ui.craftOpen) drawCraftPanel(ctx, world, ui);
  drawHints(ctx, world, ui);
  if (!ui.craftOpen) drawWordmark(ctx);
}

/** The game's name in the corner, lit like a lantern. */
function drawWordmark(ctx) {
  ctx.save();
  ctx.shadowColor = "rgba(255,150,60,0.9)";
  ctx.shadowBlur = 16;
  ctx.font = `900 30px ${FONT}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(20,10,4,0.9)";
  ctx.strokeText("LANTERNWILD", VIEW.width - 24, VIEW.height - 64);
  ctx.fillStyle = "#ffcf7a";
  ctx.fillText("LANTERNWILD", VIEW.width - 24, VIEW.height - 64);
  ctx.restore();
  text(
    ctx,
    "Seven nights. One fire.",
    VIEW.width - 24,
    VIEW.height - 38,
    13,
    "#f0d9a8",
    "right",
  );
}

function panel(ctx, x, y, width, height) {
  roundRect(ctx, x, y, width, height, 10);
  ctx.fillStyle = WOOD;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = WOOD_EDGE;
  ctx.stroke();
  roundRect(ctx, x + 4, y + 4, width - 8, height - 8, 7);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255,220,160,0.25)";
  ctx.stroke();
}

function text(ctx, value, x, y, size, color, align = "left", weight = "bold") {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(15,9,5,0.85)";
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function drawVitals(ctx, player) {
  panel(ctx, 14, 14, 330, 178);
  const bars = [
    ["HEALTH", player.health, PLAYER.maxHealth, PALETTE.blood, heart],
    ["HUNGER", player.hunger, PLAYER.maxHunger, PALETTE.hunger, drumstick],
    ["WARMTH", player.warmth, PLAYER.maxWarmth, PALETTE.warmth, flameIcon],
    ["STAMINA", player.stamina, PLAYER.maxStamina, PALETTE.stamina, boot],
  ];
  bars.forEach(([label, value, max, color, icon], index) => {
    const y = 32 + index * 40;
    icon(ctx, 40, y + 8);
    text(ctx, label, 64, y, 15, "#f4e6c8");
    text(ctx, `${Math.ceil(value)}`, 326, y, 15, "#f4e6c8", "right");
    roundRect(ctx, 64, y + 10, 262, 14, 6);
    ctx.fillStyle = "rgba(10,6,4,0.8)";
    ctx.fill();
    const fraction = Math.max(0, value / max);
    if (fraction > 0) {
      roundRect(ctx, 66, y + 12, 258 * fraction, 10, 5);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.fillRect(68, y + 13, 254 * fraction, 3);
    }
    if (fraction < 0.25) {
      roundRect(ctx, 64, y + 10, 262, 14, 6);
      ctx.strokeStyle = "rgba(255,80,60,0.9)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });
}

function heart(ctx, x, y) {
  ctx.fillStyle = PALETTE.blood;
  ctx.beginPath();
  ctx.moveTo(x, y + 9);
  ctx.bezierCurveTo(x - 16, y - 2, x - 8, y - 14, x, y - 5);
  ctx.bezierCurveTo(x + 8, y - 14, x + 16, y - 2, x, y + 9);
  ctx.fill();
}

function drumstick(ctx, x, y) {
  ctx.fillStyle = "#c8743a";
  ctx.beginPath();
  ctx.ellipse(x - 2, y - 2, 9, 7, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2ead8";
  ctx.fillRect(x + 3, y + 2, 7, 4);
}

function flameIcon(ctx, x, y) {
  ctx.fillStyle = PALETTE.warmth;
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 8);
  ctx.quadraticCurveTo(x - 9, y - 4, x, y - 12);
  ctx.quadraticCurveTo(x + 9, y - 4, x + 8, y + 8);
  ctx.fill();
  ctx.fillStyle = "#ffe08a";
  ctx.beginPath();
  ctx.arc(x, y + 3, 4, 0, Math.PI * 2);
  ctx.fill();
}

function boot(ctx, x, y) {
  ctx.fillStyle = PALETTE.stamina;
  ctx.fillRect(x - 6, y - 10, 7, 14);
  ctx.fillRect(x - 6, y + 2, 14, 6);
}

function drawClock(ctx, world) {
  const centre = VIEW.width / 2;
  panel(ctx, centre - 150, 12, 300, 92);
  const time = world.clock.time;
  const night = isNight(time);
  ctx.save();
  ctx.beginPath();
  ctx.rect(centre - 140, 18, 280, 44);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 18, 0, 62);
  sky.addColorStop(0, night ? "#0c1238" : "#7fc4ef");
  sky.addColorStop(1, night ? "#2a2458" : "#f6d68a");
  ctx.fillStyle = sky;
  ctx.fillRect(centre - 140, 18, 280, 44);
  const angle = Math.PI + time * Math.PI * 2;
  const sunX = centre + Math.cos(angle) * 120;
  const sunY = 64 + Math.sin(angle) * 40;
  ctx.fillStyle = "#ffd447";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 10, 0, Math.PI * 2);
  ctx.fill();
  const moonX = centre + Math.cos(angle + Math.PI) * 120;
  const moonY = 64 + Math.sin(angle + Math.PI) * 40;
  ctx.fillStyle = "#e8ecff";
  ctx.beginPath();
  ctx.arc(moonX, moonY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const phase = phaseName(time).toUpperCase();
  text(
    ctx,
    `DAY ${world.clock.day}  ·  ${phase}`,
    centre,
    40,
    20,
    "#fff4d6",
    "center",
  );
  const left = secondsToNight(time);
  const until = night
    ? `Dawn in ${formatTime(secondsToDawn(time))}`
    : `Night in ${formatTime(left)}`;
  const weather = weatherLabel(world.weather);
  const goal = `Survive ${NIGHTS_TO_WIN} nights`;
  text(
    ctx,
    `${until}  ·  ${weather}  ·  ${goal}`,
    centre,
    84,
    14,
    "#f0d9a8",
    "center",
  );
  if (drawThreatBanner(ctx, world, centre)) return;
  if (!night && time > DUSK - 0.12) {
    text(ctx, "DUSK IS COMING", centre, 124, 18, "#ffb27a", "center");
  }
}

/** A red warning under the clock naming what is closing in, if anything. */
function drawThreatBanner(ctx, world, centre) {
  const counts = new Map();
  for (const creature of world.creatures) {
    if (!isHostile(creature)) continue;
    const distance = Math.hypot(
      creature.x - world.player.x,
      creature.y - world.player.y,
    );
    if (distance > 480) continue;
    const name = SPECIES[creature.species].name;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  if (counts.size === 0) return false;
  const plural = (name) =>
    name.endsWith("f") ? `${name.slice(0, -1)}ves` : `${name}s`;
  const parts = [...counts].map(
    ([name, n]) => `${n} ${n > 1 ? plural(name) : name}`,
  );
  const message = `DANGER: ${parts.join(" · ")} closing in`;
  roundRect(ctx, centre - 200, 110, 400, 30, 8);
  ctx.fillStyle = "rgba(120,20,14,0.88)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ff8a6a";
  ctx.stroke();
  text(ctx, message, centre, 125, 15, "#fff0e0", "center");
  return true;
}

function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  return `${minutes}:${String(whole % 60).padStart(2, "0")}`;
}

function minimapColors() {
  return {
    [DEEP]: "#1d3f55",
    [WATER]: "#2f6f8a",
    [SAND]: "#d8c08a",
    [MEADOW]: "#86ad52",
    [GRASS]: "#5f8f3e",
    [FOREST]: "#355d2c",
    [ROCK]: "#8a867c",
  };
}

function buildMinimap(world) {
  const canvas = document.createElement("canvas");
  canvas.width = WORLD_TILES;
  canvas.height = WORLD_TILES;
  const ctx = canvas.getContext("2d");
  const colors = minimapColors();
  for (let ty = 0; ty < WORLD_TILES; ty += 1) {
    for (let tx = 0; tx < WORLD_TILES; tx += 1) {
      ctx.fillStyle = colors[world.tiles[ty * WORLD_TILES + tx]];
      ctx.fillRect(tx, ty, 1, 1);
    }
  }
  return canvas;
}

function drawMinimap(ctx, world) {
  if (minimapSeed !== world.seed) {
    minimap = buildMinimap(world);
    minimapSeed = world.seed;
  }
  const x = VIEW.width - MAP_SIZE - 22;
  const y = 14;
  panel(ctx, x - 8, y, MAP_SIZE + 16, MAP_SIZE + 38);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(minimap, x, y + 8, MAP_SIZE, MAP_SIZE);
  ctx.imageSmoothingEnabled = true;
  const scale = MAP_SIZE / WORLD_SIZE;
  for (const structure of world.structures) {
    if (!structure.alive || structure.kind !== "campfire") continue;
    ctx.fillStyle = structure.fuel > 0 ? "#ffb347" : "#6a5a4a";
    ctx.fillRect(
      x + structure.x * scale - 2,
      y + 8 + structure.y * scale - 2,
      5,
      5,
    );
  }
  for (const creature of world.creatures) {
    if (!isHostile(creature)) continue;
    ctx.fillStyle = "#ff4a3a";
    ctx.fillRect(
      x + creature.x * scale - 1.5,
      y + 8 + creature.y * scale - 1.5,
      3,
      3,
    );
  }
  const px = x + world.player.x * scale;
  const py = y + 8 + world.player.y * scale;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#1b1612";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  text(
    ctx,
    "ISLE OF ASHWOOD",
    x + MAP_SIZE / 2,
    y + MAP_SIZE + 23,
    13,
    "#f0d9a8",
    "center",
  );
}

function drawHotbar(ctx, world) {
  const inventory = world.inventory;
  const left = hotbarLeft();
  const width = SLOTS * HOTBAR.slot + (SLOTS - 1) * HOTBAR.gap;
  panel(ctx, left - 12, HOTBAR.y - 12, width + 24, HOTBAR.slot + 24);
  text(ctx, "SATCHEL", left - 4, HOTBAR.y - 22, 13, "#f0d9a8");
  for (let index = 0; index < SLOTS; index += 1) {
    const x = left + index * (HOTBAR.slot + HOTBAR.gap);
    const selected = index === inventory.selected;
    roundRect(ctx, x, HOTBAR.y, HOTBAR.slot, HOTBAR.slot, 8);
    ctx.fillStyle = selected
      ? "rgba(255,210,130,0.35)"
      : "rgba(239,225,192,0.14)";
    ctx.fill();
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeStyle = selected ? "#ffd27a" : "rgba(239,225,192,0.45)";
    ctx.stroke();
    text(ctx, String(index + 1), x + 9, HOTBAR.y + 10, 11, "#d8c8a8");
    const slot = inventory.slots[index];
    if (!slot) continue;
    drawItemIcon(
      ctx,
      slot.item,
      x + HOTBAR.slot / 2,
      HOTBAR.y + HOTBAR.slot / 2,
      34,
    );
    if (slot.n > 1) {
      text(
        ctx,
        String(slot.n),
        x + HOTBAR.slot - 6,
        HOTBAR.y + HOTBAR.slot - 10,
        15,
        "#ffffff",
        "right",
      );
    }
  }
  const held = inventory.held();
  if (held) {
    const spec = ITEMS[held.item];
    const use = spec.build
      ? "Click to build"
      : spec.food
        ? "Click to eat"
        : spec.tool
          ? "Click to swing"
          : "Material";
    text(
      ctx,
      `${spec.name}  —  ${use}`,
      VIEW.width / 2,
      HOTBAR.y - 22,
      15,
      "#fff4d6",
      "center",
    );
  }
}

function drawMessages(ctx, world) {
  let y = VIEW.height - 190;
  for (let index = world.messages.length - 1; index >= 0; index -= 1) {
    const message = world.messages[index];
    ctx.globalAlpha = Math.min(1, (7 - message.age) / 1.5);
    text(ctx, message.text, 22, y, 15, message.color, "left", "600");
    y -= 24;
  }
  ctx.globalAlpha = 1;
}

function drawCraftPanel(ctx, world, ui) {
  const { x, y, width, row } = CRAFT_PANEL;
  const height = 50 + RECIPES.length * row;
  panel(ctx, x, y, width, height);
  text(ctx, "CRAFTING  [C]", x + 16, y + 24, 16, "#ffe7b0");
  RECIPES.forEach((recipe, index) => {
    const top = y + 44 + index * row;
    const ready = canCraft(world.inventory, recipe);
    roundRect(ctx, x + 10, top, width - 20, row - 6, 7);
    ctx.fillStyle =
      ui.craftHover === index
        ? "rgba(255,220,150,0.3)"
        : "rgba(239,225,192,0.1)";
    ctx.fill();
    if (ready) {
      ctx.strokeStyle = "#9cdb6a";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawItemIcon(ctx, recipe.item, x + 32, top + row / 2 - 3, 28);
    const name = `${ITEMS[recipe.item].name}${recipe.count > 1 ? ` x${recipe.count}` : ""}`;
    text(ctx, name, x + 54, top + 12, 14, ready ? "#e8ffd0" : "#c8b898");
    const needs = Object.entries(recipe.needs)
      .map(([item, count]) => `${count} ${ITEMS[item].name}`)
      .join(", ");
    text(
      ctx,
      needs,
      x + 54,
      top + 29,
      11,
      ready ? "#c8e8a8" : "#9a8a70",
      "left",
      "600",
    );
  });
}

function drawHints(ctx, world, ui) {
  if (ui.screen !== "play") return;
  const hint =
    "WASD move · Shift sprint · Click use · 1-8 select · C craft · F stoke/cook/sleep";
  text(
    ctx,
    hint,
    VIEW.width / 2,
    VIEW.height - 8,
    12,
    "rgba(240,225,190,0.8)",
    "center",
    "600",
  );
}

function drawThreatArrows(ctx, world, camera, time) {
  for (const creature of world.creatures) {
    if (!isHostile(creature)) continue;
    const sx = (creature.x - camera.x) * ZOOM;
    const sy = (creature.y - camera.y) * ZOOM;
    const inside = sx > 0 && sx < VIEW.width && sy > 0 && sy < VIEW.height;
    if (inside) continue;
    const distance = Math.hypot(
      creature.x - world.player.x,
      creature.y - world.player.y,
    );
    if (distance > 900) continue;
    const cx = VIEW.width / 2;
    const cy = VIEW.height / 2;
    const angle = Math.atan2(sy - cy, sx - cx);
    const edgeX = Math.max(
      40,
      Math.min(VIEW.width - 40, cx + Math.cos(angle) * 700),
    );
    const edgeY = Math.max(
      130,
      Math.min(VIEW.height - 110, cy + Math.sin(angle) * 400),
    );
    ctx.save();
    ctx.translate(edgeX, edgeY);
    ctx.rotate(angle);
    ctx.globalAlpha = 0.7 + Math.sin(time * 8) * 0.3;
    ctx.fillStyle = creature.species === "gloam" ? "#b08aff" : "#ff5a3a";
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-8, -12);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-8, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    text(
      ctx,
      SPECIES[creature.species].name,
      edgeX,
      edgeY + 22,
      11,
      "#ffd0c8",
      "center",
    );
  }
}

function drawDangerVignette(ctx, world, time) {
  const player = world.player;
  const low = 1 - player.health / PLAYER.maxHealth;
  const cold = player.warmth < 25 ? (25 - player.warmth) / 25 : 0;
  if (low < 0.5 && cold === 0) return;
  const pulse = 0.75 + Math.sin(time * 5) * 0.25;
  const gradient = ctx.createRadialGradient(
    VIEW.width / 2,
    VIEW.height / 2,
    VIEW.height * 0.35,
    VIEW.width / 2,
    VIEW.height / 2,
    VIEW.width * 0.65,
  );
  const color = cold > low - 0.5 ? "120,180,255" : "200,20,20";
  const strength = Math.max(low - 0.5, cold) * 0.7 * pulse;
  gradient.addColorStop(0, `rgba(${color},0)`);
  gradient.addColorStop(1, `rgba(${color},${strength})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/** The slot under a point on screen, or -1. */
export function slotAt(x, y) {
  if (y < HOTBAR.y || y > HOTBAR.y + HOTBAR.slot) return -1;
  const left = hotbarLeft();
  const index = Math.floor((x - left) / (HOTBAR.slot + HOTBAR.gap));
  if (index < 0 || index >= SLOTS) return -1;
  return index;
}

/** The recipe row under a point on screen, or -1. */
export function recipeAt(x, y) {
  const { x: left, y: top, width, row } = CRAFT_PANEL;
  if (x < left || x > left + width || y < top + 44) return -1;
  const index = Math.floor((y - top - 44) / row);
  return index >= 0 && index < RECIPES.length ? index : -1;
}
