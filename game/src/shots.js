// The screenshot scenes behind ?shot=night|day|dusk|title. Each grows the
// seeded island, sets the clock and weather, builds a camp with the real
// building rules, spawns real creatures and plays the real simulation
// forward with scripted controls, so every frame is the game's own.
import { STEP } from "./config.js";
import { setWeather } from "./weather.js";
import { nodesNear } from "./world.js";
import { isWalkable } from "./terrain.js";

function controls(world, extra = {}) {
  return {
    moveX: 0,
    moveY: 0,
    sprint: false,
    aimX: world.player.x + 40,
    aimY: world.player.y,
    use: false,
    interact: false,
    slot: null,
    craft: null,
    ...extra,
  };
}

function run(world, seconds, extra) {
  for (let index = 0; index < seconds / STEP; index += 1) {
    const value = typeof extra === "function" ? extra(index) : extra;
    world.step(STEP, controls(world, value));
  }
}

function stock(world, items) {
  world.inventory.clear();
  for (const [item, count] of items) world.inventory.add(item, count);
}

function camp(world, cx, cy, ring) {
  world.build("campfire", cx, cy);
  for (const [dx, dy, kind] of ring) {
    if (isWalkable(world.tiles, cx + dx, cy + dy)) {
      world.build(kind, cx + dx, cy + dy);
    }
  }
}

function palisade(radius, from, to, step) {
  const ring = [];
  for (let angle = from; angle <= to; angle += step) {
    ring.push([
      Math.round((Math.cos(angle) * radius) / 32) * 32,
      Math.round((Math.sin(angle) * radius) / 32) * 32,
      "wall",
    ]);
  }
  return ring;
}

function stageNight(world) {
  const { x, y } = world.player;
  const cx = Math.floor(x / 32) * 32 + 16;
  const cy = Math.floor(y / 32) * 32 + 16;
  for (const node of nodesNear(world, cx, cy, 150)) node.alive = false;
  world.clock.day = 4;
  world.clock.time = 0.78;
  setWeather(world.weather, "rain", 0.45);
  const ring = palisade(128, Math.PI * 0.55, Math.PI * 1.45, 0.25);
  ring.push([96, -96, "torch"], [-64, 96, "torch"], [-32, -32, "bedroll"]);
  ring.push([128, 0, "spikes"], [128, 32, "spikes"], [160, -32, "spikes"]);
  camp(world, cx, cy, ring);
  world.structures[0].fuel = 140;
  world.player.x = cx + 44;
  world.player.y = cy + 10;
  stock(world, [
    ["spear", 1],
    ["torch", 3],
    ["wood", 14],
    ["stone", 9],
    ["cooked", 3],
    ["pelt", 2],
    ["wall", 4],
    ["berries", 6],
  ]);
  world.player.health = 64;
  world.player.hunger = 52;
  world.player.warmth = 78;
  world.player.cloak = true;
  const wolfA = world.spawn("wolf", cx + 150, cy + 4);
  const wolfB = world.spawn("wolf", cx + 230, cy + 70);
  world.spawn("wolf", cx + 270, cy - 60);
  world.spawn("gloam", cx - 190, cy + 150);
  world.spawn("gloam", cx + 300, cy - 30);
  world.spawn("wolf", cx + 700, cy + 300);
  world.messages.length = 0;
  world.say("Night falls. Keep the fire burning.", "#a8c4ff");
  world.say("An ashwolf pack is circling the camp!", "#ff9c8a");
  run(world, 0.5, () => ({ aimX: wolfA.x, aimY: wolfA.y }));
  wolfA.alive = true;
  wolfA.hp = 60;
  if (!world.creatures.includes(wolfA)) world.creatures.push(wolfA);
  wolfA.x = world.player.x + 50;
  wolfA.y = world.player.y - 4;
  wolfB.x = cx + 140;
  wolfB.y = cy + 105;
  run(world, 0.14, (index) => ({
    aimX: wolfA.x,
    aimY: wolfA.y,
    use: index === 0,
  }));
}

function stageDay(world) {
  world.clock.day = 2;
  world.clock.time = 0.3;
  setWeather(world.weather, "clear", 0);
  const trees = nodesNear(world, world.player.x, world.player.y, 500).filter(
    (node) => node.alive && (node.kind === "tree" || node.kind === "pine"),
  );
  trees.sort(
    (a, b) =>
      Math.hypot(a.x - world.player.x, a.y - world.player.y) -
      Math.hypot(b.x - world.player.x, b.y - world.player.y),
  );
  const tree = trees[0];
  world.player.x = tree.x - 34;
  world.player.y = tree.y + 6;
  stock(world, [
    ["axe", 1],
    ["wood", 11],
    ["stone", 6],
    ["fiber", 5],
    ["berries", 4],
    ["meat", 2],
    ["pick", 1],
  ]);
  world.player.health = 92;
  world.player.hunger = 71;
  world.player.warmth = 96;
  world.build("campfire", world.player.x - 150, world.player.y + 40);
  world.spawn("hare", world.player.x + 120, world.player.y + 150);
  world.spawn("hare", world.player.x - 220, world.player.y - 120);
  world.spawn("boar", world.player.x + 330, world.player.y - 90);
  for (const node of nodesNear(world, tree.x, tree.y, 70)) {
    if (node !== tree && node.kind !== "tree") node.alive = false;
  }
  world.craft(4);
  const second = trees.find(
    (node) =>
      node !== tree && Math.hypot(node.x - tree.x, node.y - tree.y) < 90,
  );
  if (second) {
    for (const node of nodesNear(world, second.x, second.y, 50)) {
      if (node.kind === "bush" || node.kind === "reeds") node.alive = false;
    }
  }
  run(world, 0.7, (index) => ({
    aimX: tree.x,
    aimY: tree.y - 10,
    use: index % 24 === 0,
  }));
  if (second) {
    run(world, 0.25, (index) => ({
      aimX: second.x,
      aimY: second.y - 10,
      moveX: Math.sign(second.x - 34 - world.player.x) * 0.5,
      use: index === 10,
    }));
  }
}

function stageDusk(world) {
  world.clock.day = 3;
  world.clock.time = 0.585;
  setWeather(world.weather, "fog", 0.7);
  const { x, y } = world.player;
  const cx = Math.floor(x / 32) * 32 + 16;
  const cy = Math.floor(y / 32) * 32 + 16;
  for (const node of nodesNear(world, cx, cy + 40, 170)) node.alive = false;
  world.messages.length = 0;
  const ring = palisade(96, -Math.PI * 0.5, Math.PI * 0.4, 0.33);
  ring.push([-64, 32, "torch"], [32, 64, "bedroll"]);
  camp(world, cx, cy, ring);
  stock(world, [
    ["wall", 6],
    ["spikes", 2],
    ["axe", 1],
    ["wood", 9],
    ["stone", 4],
    ["torch", 2],
    ["cooked", 2],
  ]);
  world.player.x = cx + 40;
  world.player.y = cy + 120;
  world.player.health = 81;
  world.player.hunger = 44;
  world.player.warmth = 58;
  world.spawn("wolf", cx + 400, cy - 20);
  world.spawn("wolf", cx + 900, cy + 200);
  world.spawn("boar", cx - 300, cy + 60);
  world.say("Dusk. Finish the palisade before dark.", "#ffb27a");
  run(world, 0.4, () => ({ aimX: cx + 96, aimY: cy + 80 }));
  run(world, 0.1, () => ({ aimX: cx + 96, aimY: cy + 80, use: true }));
  run(world, 0.3, () => ({ aimX: cx + 96, aimY: cy + 112 }));
}

function stageDawn(world) {
  const { x, y } = world.player;
  const cx = Math.floor(x / 32) * 32 + 16;
  const cy = Math.floor(y / 32) * 32 + 16;
  for (const node of nodesNear(world, cx, cy, 120)) node.alive = false;
  world.clock.day = 5;
  world.clock.time = 0.0393;
  setWeather(world.weather, "rain", 0.25);
  const ring = palisade(96, Math.PI * 0.9, Math.PI * 1.9, 0.3);
  ring.push([64, 64, "spikes"], [-32, 64, "bedroll"], [96, 32, "torch"]);
  camp(world, cx, cy, ring);
  for (const structure of world.structures) {
    if (structure.kind === "wall") structure.hp = 30 + world.random() * 50;
  }
  world.structures[0].fuel = 35;
  world.player.x = cx + 30;
  world.player.y = cy + 26;
  stock(world, [
    ["meat", 3],
    ["spear", 1],
    ["cooked", 2],
    ["wood", 6],
    ["pelt", 4],
    ["fiber", 7],
    ["ember", 2],
    ["stone", 5],
  ]);
  world.player.health = 47;
  world.player.hunger = 23;
  world.player.warmth = 61;
  world.player.cloak = true;
  world.spawn("gloam", cx - 150, cy - 110);
  world.spawn("gloam", cx + 170, cy - 60);
  world.spawn("wolf", cx + 260, cy + 120).state = "leave";
  world.spawn("hare", cx - 200, cy + 150);
  world.messages.length = 0;
  world.say("Night 4 survived. The walls held.", "#d8f5a2");
  run(world, 0.45, () => ({ aimX: cx, aimY: cy }));
  run(world, 0.05, (index) => ({
    aimX: cx,
    aimY: cy,
    interact: index === 0,
  }));
  run(world, 0.2, () => ({ aimX: cx, aimY: cy }));
}

function stageTitle(world) {
  world.clock.day = 1;
  world.clock.time = 0.6;
  setWeather(world.weather, "clear", 0);
  const { x, y } = world.player;
  for (const node of nodesNear(world, x, y, 90)) node.alive = false;
  world.build("campfire", x - 40, y + 10);
  world.build("torch", x + 60, y - 30);
  world.build("bedroll", x - 90, y + 30);
  stock(world, [
    ["torch", 1],
    ["wood", 4],
  ]);
  world.spawn("hare", x + 200, y + 80);
  run(world, 0.5, () => ({ aimX: x - 40, aimY: y + 10 }));
}

export const SHOTS = {
  night: stageNight,
  day: stageDay,
  dusk: stageDusk,
  dawn: stageDawn,
  title: stageTitle,
};

/** Stage the named scene; returns the screen and panels to draw over it. */
export function stageShot(name, world) {
  world.reset(world.seed);
  const stage = SHOTS[name] ?? stageTitle;
  stage(world);
  world.shake = 0;
  return {
    screen: name === "title" || !SHOTS[name] ? "title" : "play",
    craftOpen: name === "day",
    craftHover: name === "day" ? 0 : -1,
  };
}
