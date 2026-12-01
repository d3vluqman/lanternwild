// Night and firelight: a darkness layer with holes cut by every fire,
// torch and the castaway's own glow, warm light added on top, and a
// vignette that closes in at night. Drawn in screen pixels.
import { VIEW, ZOOM } from "./config.js";
import { skyTint } from "./daycycle.js";
import { lightSources } from "./world.js";

export function createLighting() {
  const canvas = document.createElement("canvas");
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  return { canvas, ctx: canvas.getContext("2d") };
}

function onScreen(source, camera) {
  return {
    x: (source.x - camera.x) * ZOOM,
    y: (source.y - camera.y) * ZOOM,
    radius: source.radius * ZOOM,
  };
}

export function drawLighting(lighting, ctx, world, camera, time) {
  const tint = skyTint(world.clock.time);
  ctx.fillStyle = tint.color;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const fog = world.weather.kind === "fog" ? world.weather.strength : 0;
  const storm = world.weather.kind === "storm" ? world.weather.strength : 0;
  const dark = Math.min(0.88, tint.dark * 0.8 + storm * 0.12 + fog * 0.05);
  if (dark < 0.02) return;
  const layer = lighting.ctx;
  layer.globalCompositeOperation = "source-over";
  layer.clearRect(0, 0, VIEW.width, VIEW.height);
  layer.fillStyle = `rgba(4,6,22,${dark})`;
  layer.fillRect(0, 0, VIEW.width, VIEW.height);
  layer.globalCompositeOperation = "destination-out";
  const sources = lightSources(world);
  for (const source of sources) {
    const spot = onScreen(source, camera);
    const flicker = 1 + Math.sin(time * 11 + source.x) * 0.03;
    const radius = spot.radius * flicker * 1.2;
    const gradient = layer.createRadialGradient(
      spot.x,
      spot.y,
      0,
      spot.x,
      spot.y,
      radius,
    );
    gradient.addColorStop(0, "rgba(0,0,0,1)");
    gradient.addColorStop(0.5, "rgba(0,0,0,0.88)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    layer.fillStyle = gradient;
    layer.fillRect(spot.x - radius, spot.y - radius, radius * 2, radius * 2);
  }
  ctx.drawImage(lighting.canvas, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const source of sources) {
    if (source.kind === "self") continue;
    const spot = onScreen(source, camera);
    const radius = spot.radius * 1.1;
    const glow = ctx.createRadialGradient(
      spot.x,
      spot.y,
      0,
      spot.x,
      spot.y,
      radius,
    );
    const strength = 0.32 * dark + 0.04;
    glow.addColorStop(0, `rgba(255,150,60,${strength})`);
    glow.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(spot.x - radius, spot.y - radius, radius * 2, radius * 2);
  }
  ctx.restore();
  drawVignette(ctx, dark);
}

function drawVignette(ctx, dark) {
  const gradient = ctx.createRadialGradient(
    VIEW.width / 2,
    VIEW.height / 2,
    VIEW.height * 0.4,
    VIEW.width / 2,
    VIEW.height / 2,
    VIEW.width * 0.7,
  );
  gradient.addColorStop(0, "rgba(2,3,12,0)");
  gradient.addColorStop(1, `rgba(2,3,12,${dark * 0.55})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
