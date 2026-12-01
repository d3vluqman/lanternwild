// The island's animals and night things, each with its own temper: hares
// bolt, boars charge when crowded, ashwolves hunt in packs after dusk, and
// gloamlings drift out of the dark but will not cross firelight.

export const SPECIES = {
  hare: {
    name: "Hare",
    hp: 12,
    speed: 170,
    radius: 9,
    damage: 0,
    drops: { meat: 1 },
    sight: 140,
  },
  boar: {
    name: "Tusk Boar",
    hp: 50,
    speed: 120,
    radius: 15,
    damage: 12,
    drops: { meat: 2, pelt: 1 },
    sight: 110,
  },
  wolf: {
    name: "Ashwolf",
    hp: 36,
    speed: 168,
    radius: 13,
    damage: 9,
    drops: { pelt: 1, meat: 1 },
    sight: 420,
  },
  gloam: {
    name: "Gloamling",
    hp: 30,
    speed: 120,
    radius: 14,
    damage: 15,
    drops: { ember: 1 },
    sight: 520,
  },
};

export function createCreature(species, x, y, random) {
  const spec = SPECIES[species];
  return {
    species,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: spec.hp,
    alive: true,
    state: "wander",
    timer: 0,
    cooldown: 0,
    hurt: 0,
    facing: 1,
    phase: random() * 6.28,
    heading: random() * 6.28,
  };
}

export function isHostile(creature) {
  if (creature.species === "wolf" || creature.species === "gloam") return true;
  return creature.species === "boar" && creature.state === "charge";
}

/** Advance one creature by `dt`; `world` gives it the player and the light. */
export function updateCreature(creature, world, dt) {
  const spec = SPECIES[creature.species];
  const player = world.player;
  const dx = player.x - creature.x;
  const dy = player.y - creature.y;
  const distance = Math.hypot(dx, dy) || 1;
  creature.phase += dt * 8;
  creature.cooldown = Math.max(0, creature.cooldown - dt);
  creature.hurt = Math.max(0, creature.hurt - dt);
  creature.timer -= dt;
  let speed = spec.speed;
  let goalX = Math.cos(creature.heading);
  let goalY = Math.sin(creature.heading);

  if (creature.species === "hare") {
    if (distance < spec.sight) {
      goalX = -dx / distance;
      goalY = -dy / distance;
    } else speed *= 0.3;
  } else if (creature.species === "boar") {
    if (creature.state !== "charge" && distance < 70) creature.state = "charge";
    if (creature.state === "charge") {
      goalX = dx / distance;
      goalY = dy / distance;
      speed *= 1.5;
      if (distance > 320) creature.state = "wander";
    } else speed *= 0.25;
  } else if (!player.dead) {
    const light = world.lightAt(creature.x, creature.y);
    const hunting = distance < spec.sight;
    if (creature.species === "gloam" && light > 0.55) {
      const away = world.awayFromLight(creature.x, creature.y);
      goalX = away.x;
      goalY = away.y;
      creature.state = "recoil";
    } else if (hunting) {
      creature.state = "hunt";
      const circle = creature.species === "wolf" && distance < 120 ? 0.6 : 0;
      const angle = Math.atan2(dy, dx) + circle * Math.sin(creature.phase / 6);
      goalX = Math.cos(angle);
      goalY = Math.sin(angle);
    } else speed *= 0.4;
  }

  if (creature.timer <= 0) {
    creature.heading += (world.random() - 0.5) * 2.4;
    creature.timer = 1 + world.random() * 2;
  }
  const blend = Math.min(1, dt * 6);
  creature.vx += (goalX * speed - creature.vx) * blend;
  creature.vy += (goalY * speed - creature.vy) * blend;
  if (creature.hurt > 0.25) {
    creature.vx *= 0.4;
    creature.vy *= 0.4;
  }
  world.moveBody(creature, spec.radius, dt);
  if (Math.abs(creature.vx) > 5) creature.facing = Math.sign(creature.vx);

  const reach = spec.radius + 14;
  if (spec.damage > 0 && isHostile(creature) && distance < reach) {
    if (creature.cooldown === 0) {
      world.hurtPlayer(spec.damage, creature);
      creature.cooldown = creature.species === "boar" ? 1.4 : 1;
      if (creature.species === "boar") creature.state = "wander";
    }
  }
}
