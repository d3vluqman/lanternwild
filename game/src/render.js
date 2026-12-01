// Draws one frame of the island: ground, then every tree, creature,
// building and the castaway sorted by depth, then effects, night, weather
// and the floating labels, and finally the HUD and any screen on top.
import { SIGHT, VIEW, ZOOM } from "./config.js";
import { NODE_KINDS } from "./terrain.js";
import { SPECIES } from "./creatures.js";
import { ITEMS } from "./items.js";
import { createTerrainArt } from "./terrain-art.js";
import { createLighting, drawLighting } from "./lighting.js";
import { drawWeather } from "./weather-art.js";
import { drawHud } from "./hud.js";
import { drawScreen } from "./screens.js";
import * as sprites from "./sprites.js";

const DRAW_CREATURE = {
  hare: sprites.drawHare,
  boar: sprites.drawBoar,
  wolf: sprites.drawWolf,
  gloam: sprites.drawGloam,
};

const SPRITE_SCALE = { hare: 1.1, boar: 1.25, wolf: 1.4, gloam: 1.35 };

export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  const lighting = createLighting();
  let terrain = null;
  let terrainSeed = null;
  function fit() {
    const ratio = window.devicePixelRatio || 1;
    const scale = Math.min(
      window.innerWidth / VIEW.width,
      window.innerHeight / VIEW.height,
    );
    canvas.width = Math.round(VIEW.width * scale * ratio);
    canvas.height = Math.round(VIEW.height * scale * ratio);
    canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
    return scale * ratio;
  }
  let scale = fit();
  window.addEventListener("resize", () => {
    scale = fit();
  });
  return {
    get scale() {
      return scale;
    },
    draw(world, camera, ui, time) {
      if (terrainSeed !== world.seed) {
        terrain = createTerrainArt(world);
        terrainSeed = world.seed;
      }
      const zoomed = scale * ZOOM;
      ctx.setTransform(zoomed, 0, 0, zoomed, 0, 0);
      ctx.imageSmoothingEnabled = true;
      const view = { x: camera.x + camera.shakeX, y: camera.y + camera.shakeY };
      terrain.draw(ctx, view, SIGHT, time);
      drawScene(ctx, world, view, time);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawLighting(lighting, ctx, world, view, time);
      drawWeather(ctx, world.weather, view, time);
      ctx.setTransform(zoomed, 0, 0, zoomed, 0, 0);
      drawLabels(ctx, world, view);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawHud(ctx, world, ui, view, time);
      drawScreen(ctx, world, ui, time);
    },
  };
}

function drawScene(ctx, world, camera, time) {
  const margin = 80;
  const visible = (x, y) =>
    x > camera.x - margin &&
    x < camera.x + SIGHT.width + margin &&
    y > camera.y - margin &&
    y < camera.y + SIGHT.height + margin * 1.5;
  const flat = [];
  const standing = [];
  for (const node of world.nodes) {
    if (!visible(node.x, node.y)) continue;
    if (node.alive || node.kind === "bush") standing.push({ y: node.y, node });
    else if (node.kind === "tree" || node.kind === "pine") {
      flat.push({ stump: node });
    }
  }
  for (const structure of world.structures) {
    if (!structure.alive || !visible(structure.x, structure.y)) continue;
    const isFlat = structure.kind === "spikes" || structure.kind === "bedroll";
    if (isFlat) flat.push({ structure });
    else standing.push({ y: structure.y, structure });
  }
  for (const creature of world.creatures) {
    if (visible(creature.x, creature.y)) {
      standing.push({ y: creature.y, creature });
    }
  }
  if (!world.player.dead) standing.push({ y: world.player.y, player: true });
  standing.sort((a, b) => a.y - b.y);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  for (const item of flat) {
    if (item.stump) drawStump(ctx, item.stump);
    else drawStructure(ctx, item.structure, time);
  }
  if (world.preview) drawPreview(ctx, world.preview, time);
  if (world.target) drawTargetRing(ctx, world.target, time);
  const wind = Math.sin(time * 1.3) * (0.5 + world.weather.strength);
  for (const item of standing) {
    if (item.node) drawNode(ctx, item.node, wind + item.node.x * 0.001);
    else if (item.structure) drawStructure(ctx, item.structure, time);
    else if (item.creature) drawCreature(ctx, item.creature);
    else if (item.player) {
      const held = world.inventory.held();
      sprites.drawPlayer(ctx, world.player, held ? held.item : null, time);
    }
  }
  if (world.player.dead) drawFallen(ctx, world.player);
  for (const spark of world.effects.sparks) {
    const fade = 1 - spark.age / spark.life;
    ctx.globalAlpha = Math.max(0, fade);
    ctx.fillStyle = spark.color;
    if (spark.grow) {
      const radius = spark.size * (1 + spark.age * 2) * 0.6;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const size = spark.size;
      ctx.fillRect(spark.x - size / 2, spark.y - size / 2, size, size);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawNode(ctx, node, sway) {
  const ripe = node.alive;
  if (node.kind === "tree")
    sprites.drawTree(ctx, node.x, node.y, sway, node.shake);
  else if (node.kind === "pine")
    sprites.drawPine(ctx, node.x, node.y, sway, node.shake);
  else if (node.kind === "rock")
    sprites.drawRock(ctx, node.x, node.y, node.shake);
  else if (node.kind === "ember")
    sprites.drawRock(ctx, node.x, node.y, node.shake, true);
  else if (node.kind === "bush")
    sprites.drawBush(ctx, node.x, node.y, sway, ripe);
  else if (node.kind === "reeds") sprites.drawReeds(ctx, node.x, node.y, sway);
  const spec = NODE_KINDS[node.kind];
  if (node.alive && node.hp < spec.hp) {
    drawBar(ctx, node.x, node.y - 50, 30, node.hp / spec.hp, "#e8d27a");
  }
}

function drawStump(ctx, node) {
  ctx.fillStyle = "#5a3a22";
  ctx.beginPath();
  ctx.ellipse(node.x, node.y - 2, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c9a46a";
  ctx.beginPath();
  ctx.ellipse(node.x, node.y - 3, 4, 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawStructure(ctx, structure, time) {
  if (structure.kind === "campfire") sprites.drawCampfire(ctx, structure, time);
  else if (structure.kind === "torch") sprites.drawTorch(ctx, structure, time);
  else if (structure.kind === "wall") sprites.drawWall(ctx, structure);
  else if (structure.kind === "spikes") sprites.drawSpikes(ctx, structure);
  else if (structure.kind === "bedroll") sprites.drawBedroll(ctx, structure);
  if (structure.kind === "campfire" && structure.fuel > 0) {
    const fraction = Math.min(1, structure.fuel / 150);
    drawBar(ctx, structure.x, structure.y + 16, 40, fraction, "#ffb347");
  }
  if (structure.kind === "wall" && structure.hp < 90) {
    drawBar(
      ctx,
      structure.x,
      structure.y + 16,
      28,
      structure.hp / 90,
      "#c89a5a",
    );
  }
}

function drawCreature(ctx, creature) {
  if (creature.hurt > 0.2) ctx.filter = "brightness(2.2)";
  const size = SPRITE_SCALE[creature.species];
  ctx.save();
  ctx.translate(creature.x, creature.y);
  ctx.scale(size, size);
  ctx.translate(-creature.x, -creature.y);
  DRAW_CREATURE[creature.species](ctx, creature);
  ctx.restore();
  ctx.filter = "none";
  const spec = SPECIES[creature.species];
  if (creature.hp < spec.hp) {
    const color = creature.species === "hare" ? "#e8d27a" : "#e5534b";
    drawBar(ctx, creature.x, creature.y - 36, 32, creature.hp / spec.hp, color);
  }
}

function drawBar(ctx, x, y, width, fraction, color) {
  ctx.fillStyle = "rgba(10,8,6,0.75)";
  ctx.fillRect(x - width / 2 - 1, y - 1, width + 2, 6);
  ctx.fillStyle = color;
  ctx.fillRect(x - width / 2, y, width * Math.max(0, fraction), 4);
}

function drawPreview(ctx, preview, time) {
  ctx.save();
  ctx.globalAlpha = 0.55 + Math.sin(time * 6) * 0.1;
  const fake = { ...preview, fuel: 100, hp: 100, flicker: 0 };
  drawStructure(ctx, fake, time);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = preview.ok ? "#9cff7a" : "#ff5a4a";
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 2;
  ctx.strokeRect(preview.x - 16, preview.y - 16, 32, 32);
  ctx.restore();
}

function drawTargetRing(ctx, target, time) {
  const ref = target.ref;
  const pulse = 1 + Math.sin(time * 8) * 0.08;
  ctx.strokeStyle =
    target.type === "creature"
      ? "rgba(255,110,90,0.9)"
      : "rgba(255,240,170,0.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(ref.x, ref.y + 2, 20 * pulse, 8 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawFallen(ctx, player) {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = "#3f6f8f";
  ctx.fillRect(-9, -9, 18, 18);
  ctx.fillStyle = "#f0c79a";
  ctx.beginPath();
  ctx.arc(-16, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLabels(ctx, world, camera) {
  ctx.textAlign = "center";
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  for (const label of world.effects.labels) {
    const fade = Math.min(1, (label.life - label.age) * 2.5);
    ctx.globalAlpha = Math.max(0, fade);
    const x = label.x - camera.x;
    const y = label.y - camera.y;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(20,12,6,0.9)";
    ctx.strokeText(label.text, x, y);
    ctx.fillStyle = label.color;
    ctx.fillText(label.text, x, y);
  }
  ctx.globalAlpha = 1;
}

export function itemName(item) {
  return ITEMS[item] ? ITEMS[item].name : item;
}
