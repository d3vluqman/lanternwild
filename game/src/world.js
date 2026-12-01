// The simulation: one island, its castaway, creatures, buildings, sun and
// weather, advanced in fixed steps. Everything the renderer draws and the
// HUD reads lives in the state this module keeps.
import { NIGHTS_TO_WIN, PLAYER, TILE, WORLD_SIZE } from "./config.js";
import { createRandom } from "./random.js";
import { createInventory } from "./inventory.js";
import { ITEMS, RECIPES, craft } from "./items.js";
import { NODE_KINDS, findCampSite, generateTerrain } from "./terrain.js";
import { isWalkable, tileAt, WATER } from "./terrain.js";
import { createPlayer, steerPlayer, updateNeeds } from "./player.js";
import { SPECIES, createCreature, isHostile } from "./creatures.js";
import { updateCreature } from "./creatures.js";
import { BUILDS, PLACE_RANGE, createStructure } from "./structures.js";
import { burnFuel, lightRadius, snapToTile, stokeFire } from "./structures.js";
import { advanceClock, darkness, isNight } from "./daycycle.js";
import { advanceWeather, chillFactor, createWeather } from "./weather.js";
import { isWet } from "./weather.js";
import { advanceEffects, burst, createEffects } from "./particles.js";
import { floatLabel, smoke } from "./particles.js";

const BUCKET = 128;
const BUCKETS = Math.ceil(WORLD_SIZE / BUCKET);

export function createWorld(seed) {
  const world = {};
  world.reset = (newSeed = seed) => resetWorld(world, newSeed);
  world.step = (dt, controls) => stepWorld(world, dt, controls);
  world.craft = (index) => craftRecipe(world, index);
  world.lightAt = (x, y) => lightAt(world, x, y);
  world.awayFromLight = (x, y) => awayFromLight(world, x, y);
  world.moveBody = (body, radius, dt) => moveBody(world, body, radius, dt);
  world.hurtPlayer = (amount, from) => hurtPlayer(world, amount, from);
  world.spawn = (species, x, y) => spawnCreature(world, species, x, y);
  world.build = (kind, x, y) => placeStructure(world, kind, x, y, true);
  world.say = (text, color) => say(world, text, color);
  world.reset(seed);
  return world;
}

function resetWorld(world, seed) {
  world.seed = seed;
  world.random = createRandom(seed);
  const terrain = generateTerrain(seed, world.random);
  world.tiles = terrain.tiles;
  world.nodes = terrain.nodes;
  world.buckets = Array.from({ length: BUCKETS * BUCKETS }, () => []);
  for (const node of world.nodes) bucketFor(world, node.x, node.y).push(node);
  const camp = findCampSite(world.tiles);
  clearAround(world, camp.x, camp.y, 70);
  world.player = createPlayer(camp.x, camp.y);
  world.inventory = createInventory();
  world.creatures = [];
  world.structures = [];
  world.effects = createEffects();
  world.clock = { time: 0.1, day: 1 };
  world.weather = createWeather(world.random);
  world.messages = [];
  world.events = [];
  world.stats = { kills: 0, built: 0, crafted: 0, gathered: 0 };
  world.status = "play";
  world.spawnTimer = 0;
  world.shake = 0;
  world.target = null;
  world.preview = null;
  world.elapsed = 0;
  say(world, "Gather wood and stone before the sun goes down.", "#ffe7a8");
}

function bucketFor(world, x, y) {
  const bx = Math.max(0, Math.min(BUCKETS - 1, Math.floor(x / BUCKET)));
  const by = Math.max(0, Math.min(BUCKETS - 1, Math.floor(y / BUCKET)));
  return world.buckets[by * BUCKETS + bx];
}

/** Every resource node within `range` of (x, y), alive or not. */
export function nodesNear(world, x, y, range) {
  const found = [];
  const low = Math.floor((x - range) / BUCKET);
  const high = Math.floor((x + range) / BUCKET);
  const top = Math.floor((y - range) / BUCKET);
  const bottom = Math.floor((y + range) / BUCKET);
  for (let by = Math.max(0, top); by <= Math.min(BUCKETS - 1, bottom); by++) {
    for (let bx = Math.max(0, low); bx <= Math.min(BUCKETS - 1, high); bx++) {
      for (const node of world.buckets[by * BUCKETS + bx]) {
        if (Math.abs(node.x - x) < range && Math.abs(node.y - y) < range) {
          found.push(node);
        }
      }
    }
  }
  return found;
}

function clearAround(world, x, y, range) {
  for (const node of nodesNear(world, x, y, range)) node.alive = false;
}

function say(world, text, color = "#f4ead2") {
  world.messages.push({ text, color, age: 0 });
  if (world.messages.length > 5) world.messages.shift();
}

function stepWorld(world, dt, controls) {
  world.elapsed += dt;
  world.events.length = 0;
  const player = world.player;
  const night = isNight(world.clock.time);
  const wasNight = night;
  if (advanceClock(world.clock, dt)) {
    say(world, `Day ${world.clock.day} begins.`, "#ffe7a8");
  }
  const nowNight = isNight(world.clock.time);
  if (!wasNight && nowNight) beginNight(world);
  if (wasNight && !nowNight) endNight(world);
  advanceWeather(world.weather, dt);
  const wet = isWet(world.weather);

  for (const structure of world.structures) {
    if (!structure.alive) continue;
    if (burnFuel(structure, dt, wet)) {
      say(world, "A fire has burned out.", "#ffb28a");
    }
    if (structure.kind === "campfire" && structure.fuel > 0) {
      if (world.random() < dt * 6) {
        smoke(world.effects, structure.x, structure.y - 10, world.random);
      }
    }
  }

  if (!player.dead && world.status !== "won-screen") {
    steerPlayer(player, controls, dt);
    moveBody(world, player, PLAYER.radius, dt);
    handleControls(world, controls);
    const heat = heatAt(world, player.x, player.y);
    updateNeeds(player, dt, heat, chillFactor(world.weather), nowNight);
    if (player.health <= 0) killPlayer(world);
  }

  for (const creature of world.creatures) {
    if (creature.alive) updateCreature(creature, world, dt);
  }
  trapCreatures(world, dt);
  world.creatures = world.creatures.filter((creature) => creature.alive);
  spawnCreatures(world, dt);
  regrowNodes(world, dt);
  advanceEffects(world.effects, dt);
  for (const message of world.messages) message.age += dt;
  world.messages = world.messages.filter((message) => message.age < 7);
  world.shake = Math.max(0, world.shake - dt * 3);
  for (const node of world.nodes) {
    if (node.shake > 0) node.shake = Math.max(0, node.shake - dt * 4);
  }
  if (world.clock.day > NIGHTS_TO_WIN && world.status === "play") {
    world.status = "won";
    world.events.push("win");
  }
}

function beginNight(world) {
  say(world, "Night falls. Keep the fire burning.", "#a8c4ff");
  world.events.push("howl");
}

function endNight(world) {
  say(world, "Dawn. The gloamlings burn away.", "#ffd08a");
  for (const creature of world.creatures) {
    if (creature.species === "gloam") {
      creature.alive = false;
      burst(world.effects, creature.x, creature.y, "#3a2f55", 14, world.random);
    }
    if (creature.species === "wolf") creature.state = "leave";
  }
}

function handleControls(world, controls) {
  const player = world.player;
  const inventory = world.inventory;
  if (controls.slot !== undefined && controls.slot !== null) {
    inventory.selected = controls.slot;
  }
  const held = inventory.held();
  const spec = held ? ITEMS[held.item] : null;
  world.preview = null;
  if (spec && spec.build) {
    const spot = snapToTile(controls.aimX, controls.aimY);
    const ok = canPlace(world, spec.build, spot.x, spot.y);
    world.preview = { kind: spec.build, x: spot.x, y: spot.y, ok };
  }
  world.target = findTarget(world, controls.aimX, controls.aimY);
  if (controls.use && player.swing === 0) {
    if (spec && spec.build && world.preview) {
      player.swing = 0.22;
      if (world.preview.ok) {
        placeStructure(world, spec.build, world.preview.x, world.preview.y);
        inventory.remove(held.item, 1);
      } else say(world, "You can't build there.", "#ff9c8a");
    } else if (spec && spec.food) eat(world, held.item);
    else swing(world);
  }
  if (controls.interact) interact(world);
  if (controls.craft !== undefined && controls.craft !== null) {
    craftRecipe(world, controls.craft);
  }
}

function eat(world, item) {
  const player = world.player;
  const spec = ITEMS[item];
  world.inventory.remove(item, 1);
  player.hunger = Math.min(PLAYER.maxHunger, player.hunger + spec.food);
  if (spec.heal)
    player.health = Math.min(PLAYER.maxHealth, player.health + spec.heal);
  if (spec.sick) {
    player.sick = spec.sick;
    say(world, "Raw meat turns your stomach. Cook it at a fire.", "#ffb28a");
  }
  player.swing = 0.25;
  floatLabel(
    world.effects,
    player.x,
    player.y - 30,
    `+${spec.food} Food`,
    "#ffd27a",
  );
  world.events.push("eat");
}

/** What the cursor is over and within reach: a creature, node or building. */
function findTarget(world, aimX, aimY) {
  const player = world.player;
  const reach = PLAYER.reach + 40;
  let best = null;
  let bestDistance = 34;
  for (const creature of world.creatures) {
    const distance = Math.hypot(creature.x - aimX, creature.y - aimY);
    const fromPlayer = Math.hypot(creature.x - player.x, creature.y - player.y);
    if (distance < bestDistance + 10 && fromPlayer < reach + 20) {
      best = { type: "creature", ref: creature };
      bestDistance = distance;
    }
  }
  if (best) return best;
  for (const node of nodesNear(world, aimX, aimY, 40)) {
    if (!node.alive) continue;
    const distance = Math.hypot(node.x - aimX, node.y - aimY - 8);
    const fromPlayer = Math.hypot(node.x - player.x, node.y - player.y);
    if (distance < bestDistance && fromPlayer < reach) {
      best = { type: "node", ref: node };
      bestDistance = distance;
    }
  }
  return best;
}

function toolDamage(world, wanted) {
  const held = world.inventory.held();
  const spec = held ? ITEMS[held.item] : null;
  const base = spec && spec.damage ? spec.damage : 7;
  if (wanted && spec && spec.tool === wanted) return base * 1.6;
  if (wanted && wanted !== "creature") return base * 0.45;
  return base;
}

function swing(world) {
  const player = world.player;
  player.swing = PLAYER.swingTime;
  world.events.push("swing");
  const target = world.target;
  if (!target) {
    const hit = nearestCreatureInArc(world);
    if (hit) strikeCreature(world, hit);
    return;
  }
  if (target.type === "creature") strikeCreature(world, target.ref);
  else strikeNode(world, target.ref);
}

function nearestCreatureInArc(world) {
  const player = world.player;
  for (const creature of world.creatures) {
    const dx = creature.x - player.x;
    const dy = creature.y - player.y;
    const distance = Math.hypot(dx, dy);
    const angle = Math.abs(normalise(Math.atan2(dy, dx) - player.aim));
    if (
      distance < PLAYER.reach + SPECIES[creature.species].radius &&
      angle < 1
    ) {
      return creature;
    }
  }
  return null;
}

function normalise(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function strikeCreature(world, creature) {
  const held = world.inventory.held();
  const spec = held ? ITEMS[held.item] : null;
  const damage =
    spec && spec.tool === "spear" ? spec.damage : toolDamage(world, "creature");
  creature.hp -= damage;
  creature.hurt = 0.35;
  const angle = Math.atan2(
    creature.y - world.player.y,
    creature.x - world.player.x,
  );
  creature.vx += Math.cos(angle) * 260;
  creature.vy += Math.sin(angle) * 260;
  if (creature.species === "boar") creature.state = "charge";
  burst(world.effects, creature.x, creature.y, "#d9463b", 8, world.random);
  floatLabel(
    world.effects,
    creature.x,
    creature.y - 24,
    `-${Math.round(damage)}`,
    "#ff8a7a",
  );
  world.events.push("hit");
  if (creature.hp <= 0) killCreature(world, creature);
}

function killCreature(world, creature) {
  creature.alive = false;
  world.stats.kills += 1;
  const spec = SPECIES[creature.species];
  for (const [item, count] of Object.entries(spec.drops)) {
    world.inventory.add(item, count);
    floatLabel(
      world.effects,
      creature.x,
      creature.y - 40,
      `+${count} ${ITEMS[item].name}`,
      "#fff1b8",
    );
  }
  const article = /^[AEIOU]/.test(spec.name) ? "an" : "a";
  say(world, `You slew ${article} ${spec.name}.`, "#ffd2a8");
  world.events.push("kill");
}

function strikeNode(world, node) {
  const kind = NODE_KINDS[node.kind];
  const damage = kind.tool ? toolDamage(world, kind.tool) : kind.hp;
  node.hp -= damage;
  node.shake = 1;
  const chip =
    kind.drop === "wood"
      ? "#b98a52"
      : kind.drop === "stone"
        ? "#a5a39b"
        : "#7fb04a";
  burst(world.effects, node.x, node.y - 14, chip, 6, world.random);
  world.events.push(
    kind.drop === "wood" ? "chop" : kind.drop === "stone" ? "mine" : "pick",
  );
  if (node.hp > 0) return;
  node.alive = false;
  node.regrow = 90 + world.random() * 80;
  const amount =
    kind.amount + (kind.tool && toolDamage(world, kind.tool) > 20 ? 1 : 0);
  const left = world.inventory.add(kind.drop, amount);
  const got = amount - left;
  world.stats.gathered += got;
  if (got > 0) {
    floatLabel(
      world.effects,
      node.x,
      node.y - 36,
      `+${got} ${ITEMS[kind.drop].name}`,
      "#fff1b8",
    );
    world.events.push("pickup");
  } else say(world, "Your satchel is full.", "#ff9c8a");
}

function interact(world) {
  const player = world.player;
  const held = world.inventory.held();
  for (const structure of world.structures) {
    if (!structure.alive) continue;
    const distance = Math.hypot(structure.x - player.x, structure.y - player.y);
    if (distance > 70) continue;
    if (structure.kind === "campfire") {
      if (held && held.item === "meat") {
        world.inventory.remove("meat", 1);
        world.inventory.add("cooked", 1);
        floatLabel(
          world.effects,
          structure.x,
          structure.y - 30,
          "Roasted!",
          "#ffcf7a",
        );
        world.events.push("cook");
        return;
      }
      if (world.inventory.count("wood") > 0) {
        world.inventory.remove("wood", 1);
        stokeFire(structure);
        floatLabel(
          world.effects,
          structure.x,
          structure.y - 30,
          "+Fuel",
          "#ffb347",
        );
        world.events.push("stoke");
        return;
      }
    }
    if (structure.kind === "bedroll") {
      sleep(world);
      return;
    }
  }
  if (tileAt(world.tiles, player.x, player.y) === WATER) {
    say(world, "You drink and wash off the ash.", "#a8dcff");
  }
}

function sleep(world) {
  if (!isNight(world.clock.time)) {
    say(world, "You can only sleep at night.", "#ffe7a8");
    return;
  }
  if (heatAt(world, world.player.x, world.player.y) < 0.1) {
    say(world, "Too cold and dark to sleep. Light a fire close by.", "#ff9c8a");
    return;
  }
  const hostile = world.creatures.some(
    (creature) =>
      isHostile(creature) &&
      Math.hypot(creature.x - world.player.x, creature.y - world.player.y) <
        400,
  );
  if (hostile) {
    say(world, "You can't sleep with enemies nearby.", "#ff9c8a");
    return;
  }
  const time = world.clock.time;
  const skip = time > 0.5 ? 1 - time + 0.09 : 0.09 - time;
  world.clock.time = (time + skip) % 1;
  if (time > 0.5) world.clock.day += 1;
  world.player.hunger = Math.max(0, world.player.hunger - 18);
  world.player.health = Math.min(PLAYER.maxHealth, world.player.health + 30);
  endNight(world);
  say(world, `You sleep until dawn. Day ${world.clock.day}.`, "#ffe7a8");
  world.events.push("sleep");
}

function craftRecipe(world, index) {
  const recipe = RECIPES[index];
  if (!recipe) return false;
  if (!craft(world.inventory, recipe)) {
    say(world, `Not enough to make a ${ITEMS[recipe.item].name}.`, "#ff9c8a");
    world.events.push("deny");
    return false;
  }
  world.stats.crafted += 1;
  if (recipe.item === "cloak") {
    world.inventory.remove("cloak", 1);
    world.player.cloak = true;
    say(world, "You wrap the fur cloak around you. Warmer now.", "#ffd2a8");
  } else say(world, `Crafted ${ITEMS[recipe.item].name}.`, "#d8f5a2");
  world.events.push("craft");
  return true;
}

function canPlace(world, kind, x, y) {
  const player = world.player;
  if (Math.hypot(x - player.x, y - player.y) > PLACE_RANGE) return false;
  if (!isWalkable(world.tiles, x, y)) return false;
  if (tileAt(world.tiles, x, y) === WATER) return false;
  for (const structure of world.structures) {
    if (
      structure.alive &&
      Math.hypot(structure.x - x, structure.y - y) < TILE * 0.8
    ) {
      return false;
    }
  }
  for (const node of nodesNear(world, x, y, 30)) {
    if (node.alive && NODE_KINDS[node.kind].solid > 0) return false;
  }
  if (BUILDS[kind].solid > 0 && Math.hypot(x - player.x, y - player.y) < 26) {
    return false;
  }
  return true;
}

function placeStructure(world, kind, x, y, quiet = false) {
  const structure = createStructure(kind, x, y);
  world.structures.push(structure);
  clearAround(world, x, y, 14);
  world.stats.built += 1;
  if (!quiet) {
    burst(world.effects, x, y, "#c9a46a", 10, world.random);
    floatLabel(
      world.effects,
      x,
      y - 30,
      `Built ${ITEMS[kind].name}`,
      "#d8f5a2",
    );
    world.events.push("build");
  }
  return structure;
}

function heatAt(world, x, y) {
  let heat = 0;
  for (const structure of world.structures) {
    if (!structure.alive || structure.kind !== "campfire") continue;
    const radius = lightRadius(structure) * 0.7;
    if (radius === 0) continue;
    const distance = Math.hypot(structure.x - x, structure.y - y);
    heat = Math.max(heat, 1 - distance / radius);
  }
  return Math.max(0, heat);
}

/** Light at (x, y), 0 in darkness to 1 at a fire, ignoring the sun. */
function lightAt(world, x, y) {
  let light = 0;
  for (const source of lightSources(world)) {
    const distance = Math.hypot(source.x - x, source.y - y);
    light = Math.max(light, 1 - distance / source.radius);
  }
  return light;
}

/** Every light in the world now: lit buildings and a held torch. */
export function lightSources(world) {
  const sources = [];
  for (const structure of world.structures) {
    if (!structure.alive) continue;
    const radius = lightRadius(structure);
    if (radius > 0) {
      sources.push({
        x: structure.x,
        y: structure.y,
        radius,
        kind: structure.kind,
      });
    }
  }
  const held = world.inventory.held();
  if (held && held.item === "torch" && !world.player.dead) {
    sources.push({
      x: world.player.x,
      y: world.player.y,
      radius: 150,
      kind: "torch",
    });
  } else if (!world.player.dead) {
    sources.push({
      x: world.player.x,
      y: world.player.y,
      radius: 70,
      kind: "self",
    });
  }
  return sources;
}

function awayFromLight(world, x, y) {
  let best = null;
  let bestLight = 0;
  for (const source of lightSources(world)) {
    const distance = Math.hypot(source.x - x, source.y - y) || 1;
    const light = 1 - distance / source.radius;
    if (light > bestLight) {
      bestLight = light;
      best = { x: (x - source.x) / distance, y: (y - source.y) / distance };
    }
  }
  return best ?? { x: 0, y: 0 };
}

function blocked(world, x, y, radius, isPlayer) {
  if (!isWalkable(world.tiles, x, y)) return true;
  for (const node of nodesNear(world, x, y, radius + 16)) {
    const solid = NODE_KINDS[node.kind].solid;
    if (!node.alive || solid === 0) continue;
    if (Math.hypot(node.x - x, node.y - y) < solid + radius * 0.6) return true;
  }
  for (const structure of world.structures) {
    if (!structure.alive) continue;
    const solid = BUILDS[structure.kind].solid;
    if (solid === 0) continue;
    if (structure.kind === "wall") {
      const half = TILE / 2 + radius * 0.7;
      if (
        Math.abs(structure.x - x) < half &&
        Math.abs(structure.y - y) < half
      ) {
        return true;
      }
    } else if (
      !isPlayer &&
      Math.hypot(structure.x - x, structure.y - y) < solid + radius
    ) {
      return true;
    }
  }
  return false;
}

function moveBody(world, body, radius, dt) {
  const isPlayer = body === world.player;
  const slow = tileAt(world.tiles, body.x, body.y) === WATER ? 0.55 : 1;
  const nx = body.x + body.vx * dt * slow;
  if (!blocked(world, nx, body.y, radius, isPlayer)) body.x = nx;
  else if (!isPlayer) {
    body.vx *= -0.5;
    body.heading = (body.heading ?? 0) + Math.PI / 2;
  } else body.vx = 0;
  const ny = body.y + body.vy * dt * slow;
  if (!blocked(world, body.x, ny, radius, isPlayer)) body.y = ny;
  else if (!isPlayer) {
    body.vy *= -0.5;
    body.heading = (body.heading ?? 0) + Math.PI / 2;
  } else body.vy = 0;
  if (!isPlayer) attackWalls(world, body, radius, dt);
}

function attackWalls(world, creature, radius, dt) {
  if (!isHostile(creature)) return;
  for (const structure of world.structures) {
    if (!structure.alive || structure.kind !== "wall") continue;
    if (Math.hypot(structure.x - creature.x, structure.y - creature.y) < TILE) {
      structure.hp -= dt * 6;
      if (structure.hp <= 0) {
        structure.alive = false;
        burst(
          world.effects,
          structure.x,
          structure.y,
          "#8b5a2b",
          16,
          world.random,
        );
        say(world, "A palisade wall was torn down!", "#ff9c8a");
      }
    }
  }
}

function trapCreatures(world, dt) {
  for (const structure of world.structures) {
    if (!structure.alive || structure.kind !== "spikes") continue;
    for (const creature of world.creatures) {
      if (!creature.alive || creature.species === "hare") continue;
      const distance = Math.hypot(
        structure.x - creature.x,
        structure.y - creature.y,
      );
      if (distance > 22) continue;
      creature.hp -= dt * 30;
      creature.hurt = 0.3;
      structure.hp -= dt * 4;
      if (world.random() < dt * 8) {
        burst(
          world.effects,
          creature.x,
          creature.y,
          "#d9463b",
          3,
          world.random,
        );
      }
      if (creature.hp <= 0) killCreature(world, creature);
    }
    if (structure.hp <= 0) structure.alive = false;
  }
}

function hurtPlayer(world, amount, from) {
  const player = world.player;
  if (player.invulnerable > 0 || player.dead) return;
  const night = darkness(world.clock.time);
  const scaled = amount * (1 + Math.min(0.6, (world.clock.day - 1) * 0.08));
  player.health = Math.max(0, player.health - scaled);
  player.invulnerable = PLAYER.invulnerable;
  const angle = Math.atan2(player.y - from.y, player.x - from.x);
  player.vx += Math.cos(angle) * 320;
  player.vy += Math.sin(angle) * 320;
  world.shake = Math.min(1, world.shake + 0.6 + night * 0.1);
  burst(world.effects, player.x, player.y, "#d9463b", 10, world.random);
  floatLabel(
    world.effects,
    player.x,
    player.y - 34,
    `-${Math.round(scaled)}`,
    "#ff6a5a",
  );
  world.events.push("hurt");
  if (player.health <= 0) killPlayer(world);
}

function killPlayer(world) {
  if (world.player.dead) return;
  world.player.dead = true;
  world.status = "dead";
  say(world, "You have fallen.", "#ff6a5a");
  world.events.push("death");
}

function spawnCreature(world, species, x, y) {
  const creature = createCreature(species, x, y, world.random);
  world.creatures.push(creature);
  return creature;
}

function spawnCreatures(world, dt) {
  world.spawnTimer -= dt;
  if (world.spawnTimer > 0 || world.player.dead) return;
  world.spawnTimer = 2.5;
  const night = isNight(world.clock.time);
  const day = world.clock.day;
  const counts = {};
  for (const creature of world.creatures) {
    counts[creature.species] = (counts[creature.species] ?? 0) + 1;
  }
  const wanted = night
    ? { wolf: 1 + Math.min(5, day), gloam: Math.min(6, day), hare: 2, boar: 0 }
    : { wolf: 0, gloam: 0, hare: 6, boar: 3 };
  for (const species of Object.keys(wanted)) {
    if ((counts[species] ?? 0) >= wanted[species]) continue;
    const spot = spawnPoint(world, species === "wolf" || species === "gloam");
    if (!spot) continue;
    if (species === "wolf") {
      const pack = Math.min(3, 1 + Math.floor(world.random() * (1 + day / 3)));
      for (let index = 0; index < pack; index += 1) {
        spawnCreature(world, "wolf", spot.x + index * 18, spot.y + index * 12);
      }
      world.events.push("howl");
    } else spawnCreature(world, species, spot.x, spot.y);
  }
  for (const creature of world.creatures) {
    const distance = Math.hypot(
      creature.x - world.player.x,
      creature.y - world.player.y,
    );
    if (distance > 1400) creature.alive = false;
    if (creature.state === "leave" && distance > 600) creature.alive = false;
  }
}

function spawnPoint(world, dark) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const angle = world.random() * Math.PI * 2;
    const distance = 520 + world.random() * 260;
    const x = world.player.x + Math.cos(angle) * distance;
    const y = world.player.y + Math.sin(angle) * distance;
    if (!isWalkable(world.tiles, x, y)) continue;
    if (tileAt(world.tiles, x, y) === WATER) continue;
    if (dark && lightAt(world, x, y) > 0) continue;
    return { x, y };
  }
  return null;
}

function regrowNodes(world, dt) {
  for (const node of world.nodes) {
    if (node.alive || node.regrow <= 0) continue;
    node.regrow -= dt;
    if (node.regrow <= 0) {
      const distance = Math.hypot(
        node.x - world.player.x,
        node.y - world.player.y,
      );
      if (distance < 300) node.regrow = 20;
      else {
        node.alive = true;
        node.hp = NODE_KINDS[node.kind].hp;
      }
    }
  }
}

export function threatsNear(world, range) {
  return world.creatures.filter(
    (creature) =>
      creature.alive &&
      isHostile(creature) &&
      Math.hypot(creature.x - world.player.x, creature.y - world.player.y) <
        range,
  );
}
