// Every tuning number in one place. The view is a fixed 1280x720 logical
// area that the renderer scales to the window.
export const VIEW = { width: 1280, height: 720 };
/** How much the world is magnified on screen, and how much of it shows. */
export const ZOOM = 1.3;
export const SIGHT = { width: VIEW.width / ZOOM, height: VIEW.height / ZOOM };
export const STEP = 1 / 60;
export const TILE = 32;
export const WORLD_TILES = 112;
export const WORLD_SIZE = TILE * WORLD_TILES;

/** One full day and night, in seconds of play. */
export const DAY_LENGTH = 240;
/** The fraction of the day when dusk begins and when dawn ends. */
export const DUSK = 0.62;
export const DAWN = 0.08;
export const NIGHTS_TO_WIN = 7;

export const PLAYER = {
  radius: 11,
  speed: 150,
  sprintSpeed: 235,
  maxHealth: 100,
  maxHunger: 100,
  maxWarmth: 100,
  maxStamina: 100,
  hungerPerSecond: 0.32,
  starveDamage: 2.5,
  coldDamage: 1.8,
  reach: 46,
  swingTime: 0.36,
  invulnerable: 0.6,
};

export const LIGHT = {
  campfire: 210,
  torch: 150,
  lantern: 120,
};

export const PALETTE = {
  deepWater: "#1d4a63",
  water: "#2f6f8a",
  shallow: "#4f97a6",
  sand: "#d8c08a",
  grass: "#5f8f3e",
  meadow: "#79a447",
  forest: "#3f6b34",
  rock: "#7d7a72",
  snow: "#dfe6ea",
  ink: "#1b1612",
  parchment: "#efe1c0",
  ember: "#ffb347",
  blood: "#d9463b",
  hunger: "#e5a13a",
  warmth: "#ff7b4a",
  stamina: "#7fd0e8",
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const SAVE_KEY = "lanternwild.best";
