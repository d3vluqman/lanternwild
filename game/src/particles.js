// Short-lived effects: wood chips, sparks, blood, smoke, and the floating
// "+2 Wood" numbers that make every hit and pickup read at a glance.

export function createEffects() {
  return { sparks: [], labels: [] };
}

export function burst(effects, x, y, color, count, random, speed = 90) {
  for (let index = 0; index < count; index += 1) {
    const angle = random() * Math.PI * 2;
    const velocity = speed * (0.4 + random() * 0.8);
    effects.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 30,
      life: 0.4 + random() * 0.5,
      age: 0,
      color,
      size: 2 + random() * 3,
    });
  }
}

export function smoke(effects, x, y, random) {
  effects.sparks.push({
    x: x + (random() - 0.5) * 8,
    y,
    vx: (random() - 0.5) * 10,
    vy: -24 - random() * 16,
    life: 1.6,
    age: 0,
    color: "rgba(80,80,80,0.35)",
    size: 5 + random() * 5,
    grow: true,
  });
}

export function floatLabel(effects, x, y, text, color) {
  const crowd = effects.labels.filter(
    (label) => Math.abs(label.x - x) < 70 && label.age < 0.6,
  ).length;
  const lifted = y - crowd * 20;
  effects.labels.push({ x, y: lifted, text, color, age: 0, life: 1.3 });
}

export function advanceEffects(effects, dt) {
  for (const spark of effects.sparks) {
    spark.age += dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    if (!spark.grow) spark.vy += 160 * dt;
    spark.vx *= 1 - dt * 2;
  }
  for (const label of effects.labels) {
    label.age += dt;
    label.y -= 28 * dt;
  }
  effects.sparks = effects.sparks.filter((spark) => spark.age < spark.life);
  effects.labels = effects.labels.filter((label) => label.age < label.life);
}
