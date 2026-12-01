// The screens drawn over the island: the title with its controls, pause,
// the fallen screen with the run's tally, and the dawn of the eighth day.
import { FONT, NIGHTS_TO_WIN, VIEW } from "./config.js";
import { roundRect } from "./sprites.js";

export function drawScreen(ctx, world, ui, time) {
  if (ui.screen === "title") drawTitle(ctx, ui, time);
  else if (ui.screen === "paused") drawCard(ctx, "PAUSED", pausedLines());
  else if (ui.screen === "dead") drawCard(ctx, "YOU HAVE FALLEN", tally(world, ui));
  else if (ui.screen === "won") drawCard(ctx, "YOU SAW THE EIGHTH DAWN", tally(world, ui));
}

function heading(ctx, value, x, y, size, color) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 10;
  ctx.strokeStyle = "rgba(20,10,4,0.95)";
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function line(ctx, value, x, y, size, color, weight = "bold") {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(15,9,5,0.85)";
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function drawTitle(ctx, ui, time) {
  const centre = VIEW.width / 2;
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  shade.addColorStop(0, "rgba(8,6,20,0.75)");
  shade.addColorStop(0.5, "rgba(8,6,20,0.25)");
  shade.addColorStop(1, "rgba(8,6,20,0.8)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const glow = 0.8 + Math.sin(time * 2) * 0.2;
  ctx.shadowColor = `rgba(255,150,60,${glow})`;
  ctx.shadowBlur = 40;
  heading(ctx, "LANTERNWILD", centre, 140, 104, "#ffcf7a");
  ctx.shadowBlur = 0;
  line(ctx, `Seven nights on the Isle of Ashwood. Keep the fire alive.`, centre, 214, 24, "#f4e6c8");
  roundRect(ctx, centre - 330, 262, 660, 250, 14);
  ctx.fillStyle = "rgba(40,26,16,0.88)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#c89a5a";
  ctx.stroke();
  const rows = [
    ["GATHER", "Chop trees, break stone, pick berries and reeds"],
    ["CRAFT", "Axe, pickaxe, spear, torches, a fur cloak"],
    ["BUILD", "Campfires, palisade walls, spike traps, a bedroll"],
    ["ENDURE", "Hunger, cold, rain and storms drain you"],
    ["DEFEND", "Ashwolves hunt by night. Gloamlings fear the fire"],
  ];
  rows.forEach(([key, value], index) => {
    const y = 296 + index * 42;
    ctx.font = `900 18px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffb347";
    ctx.fillText(key, centre - 170, y);
    ctx.font = `600 17px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillStyle = "#efe1c0";
    ctx.fillText(value, centre - 150, y);
  });
  const blink = Math.sin(time * 4) > -0.3;
  if (blink) line(ctx, "Press ENTER or click to begin", centre, 560, 26, "#fff4d6");
  line(
    ctx,
    "WASD move · Shift sprint · Mouse aim · Click use · 1-8 satchel · C craft · F stoke, cook, sleep · P pause",
    centre,
    604,
    15,
    "#d8c8a8",
    "600",
  );
  if (ui.best > 0) line(ctx, `Best: ${ui.best} points`, centre, 640, 16, "#ffd27a");
}

function pausedLines() {
  return ["Press P or Enter to keep going.", "The night waits for you."];
}

function tally(world, ui) {
  const days = world.clock.day;
  return [
    `Days survived: ${days - (world.status === "dead" ? 1 : 0)} of ${NIGHTS_TO_WIN} nights`,
    `Creatures slain: ${world.stats.kills}   ·   Things built: ${world.stats.built}`,
    `Resources gathered: ${world.stats.gathered}   ·   Items crafted: ${world.stats.crafted}`,
    `Score: ${ui.score}${ui.best > 0 ? `   ·   Best: ${ui.best}` : ""}`,
    "Press ENTER to try again",
  ];
}

function drawCard(ctx, title, lines) {
  const centre = VIEW.width / 2;
  ctx.fillStyle = "rgba(6,4,14,0.6)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  roundRect(ctx, centre - 340, 190, 680, 120 + lines.length * 38, 16);
  ctx.fillStyle = "rgba(40,26,16,0.92)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#c89a5a";
  ctx.stroke();
  heading(ctx, title, centre, 250, 48, "#ffcf7a");
  lines.forEach((value, index) => {
    line(ctx, value, centre, 320 + index * 38, 20, "#efe1c0");
  });
}

export function scoreOf(world) {
  const stats = world.stats;
  return (world.clock.day - 1) * 100 + stats.kills * 10 + stats.built * 5 + stats.gathered;
}
