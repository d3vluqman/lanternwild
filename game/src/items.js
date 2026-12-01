// What can be carried, eaten, wielded or built, and the recipes that turn
// gathered things into tools and shelter.

export const ITEMS = {
  wood: { name: "Wood", color: "#a0703f" },
  stone: { name: "Stone", color: "#9a9a92" },
  fiber: { name: "Fiber", color: "#b9c76a" },
  berries: { name: "Berries", color: "#c23a5a", food: 14 },
  meat: { name: "Raw Meat", color: "#d0605a", food: 8, sick: 6 },
  cooked: { name: "Roast", color: "#a8552a", food: 32, heal: 12 },
  pelt: { name: "Pelt", color: "#8a6a4a" },
  ember: { name: "Emberstone", color: "#ff8a3a" },
  axe: { name: "Stone Axe", color: "#c9b48a", tool: "axe", damage: 18 },
  pick: { name: "Pickaxe", color: "#b0b6bd", tool: "pick", damage: 14 },
  spear: { name: "Spear", color: "#d7c08f", tool: "spear", damage: 34 },
  torch: { name: "Torch", color: "#ffb347", build: "torch" },
  campfire: { name: "Campfire", color: "#ff7b3a", build: "campfire" },
  wall: { name: "Palisade", color: "#8b5a2b", build: "wall" },
  spikes: { name: "Spike Trap", color: "#c8c0a8", build: "spikes" },
  bedroll: { name: "Bedroll", color: "#6f8fbf", build: "bedroll" },
  cloak: { name: "Fur Cloak", color: "#9b7653", wear: "cloak" },
};

export const RECIPES = [
  { item: "axe", count: 1, needs: { wood: 3, stone: 2 } },
  { item: "pick", count: 1, needs: { wood: 3, stone: 3 } },
  { item: "spear", count: 1, needs: { wood: 4, stone: 1, fiber: 2 } },
  { item: "campfire", count: 1, needs: { wood: 5, stone: 3 } },
  { item: "torch", count: 2, needs: { wood: 1, fiber: 1 } },
  { item: "wall", count: 2, needs: { wood: 4 } },
  { item: "spikes", count: 1, needs: { wood: 3, stone: 2 } },
  { item: "bedroll", count: 1, needs: { fiber: 6, pelt: 1 } },
  { item: "cloak", count: 1, needs: { pelt: 3, fiber: 2 } },
];

/** Whether `inventory` holds every ingredient of `recipe`. */
export function canCraft(inventory, recipe) {
  for (const [item, count] of Object.entries(recipe.needs)) {
    if (inventory.count(item) < count) return false;
  }
  return inventory.hasRoomFor(recipe.item);
}

/** Spend the ingredients and add the product; false when it cannot. */
export function craft(inventory, recipe) {
  if (!canCraft(inventory, recipe)) return false;
  for (const [item, count] of Object.entries(recipe.needs)) {
    inventory.remove(item, count);
  }
  inventory.add(recipe.item, recipe.count);
  return true;
}
