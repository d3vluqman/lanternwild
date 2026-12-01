// Night and firelight: a darkness layer with holes cut by every fire,
// torch and the castaway's own glow, then warm light added on top.
import { VIEW } from "./config.js";
import { skyTint } from "./daycycle.js";
import { lightSources } from "./world.js";

export function createLighting() {
  const canvas = document.createElement("canvas");
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  return { canvas, ctx: canvas.getContext("2d") };
}

export function drawLighting(lighting, ctx, world, camera, time) {
  const tint = skyTint(world.clock.time);
  ctx.fillStyle = tint.color;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const fog = world.weather.kind === "fog" ? world.weather.strength : 0;
  const storm = world.weather.kind === "storm" ? world.weather.strength : 0;
  const dark = Math.min(0.86, tint.dark * 0.78 + storm * 0.1 + fog * 0.05);
  if (dark < 0.02) return;
  const layer = lighting.ctx;
  layer.globalCompositeOperation = "source-over";
  layer.clearRect(0, 0, VIEW.width, VIEW.height);
  layer.fillStyle = `rgba(4,6,20,${dark})`;
  layer.fillRect(0, 0, VIEW.width, VIEW.height);
  layer.globalCompositeOperation = "destination-out";
  const sources = lightSources(world);
  for (const source of sources) {
    const flicker = 1 + Math.sin(time * 11 + source.x) * 0.03;
    const radius = source.radius * flicker * 1.2;
    const x = source.x - camera.x;
    const y = source.y - camera.y;
    const gradient = layer.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, "rgba(0,0,0,1)");
    gradient.addColorStop(0.55, "rgba(0,0,0,0.85)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    layer.fillStyle = gradient;
    layer.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  ctx.drawImage(lighting.canvas, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const source of sources) {
    if (source.kind === "self") continue;
    const x = source.x - camera.x;
    const y = source.y - camera.y;
    const radius = source.radius * 1.1;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    const strength = 0.3 * dark + 0.04;
    glow.addColorStop(0, `rgba(255,150,60,${strength})`);
    glow.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  ctx.restore();
}
