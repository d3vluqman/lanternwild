// Weather on screen: slanted rain, storm lightning, and banks of fog that
// drift with the wind across the island.
import { VIEW } from "./config.js";
import { hash2 } from "./random.js";

const DROPS = 420;

export function drawWeather(ctx, weather, camera, time) {
  const strength = weather.strength;
  if (strength < 0.05) return;
  if (weather.kind === "fog") drawFog(ctx, strength, camera, time, weather.wind);
  if (weather.kind === "rain" || weather.kind === "storm") {
    drawRain(ctx, strength, camera, time, weather.wind);
  }
  if (weather.kind === "storm") drawLightning(ctx, strength, time);
}

function drawRain(ctx, strength, camera, time, wind) {
  const count = Math.floor(DROPS * strength);
  const slant = 6 + wind * 10;
  ctx.strokeStyle = "rgba(190,215,255,0.45)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let index = 0; index < count; index += 1) {
    const speed = 700 + hash2(index, 3, 9) * 300;
    const baseX = hash2(index, 1, 9) * (VIEW.width + 200) - 100;
    const baseY = hash2(index, 2, 9) * VIEW.height;
    const x = mod(baseX - camera.x * 0.2 + time * slant * 20, VIEW.width + 200) - 100;
    const y = mod(baseY - camera.y * 0.2 + time * speed, VIEW.height);
    ctx.moveTo(x, y);
    ctx.lineTo(x - slant, y - 16);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(200,220,255,0.35)";
  for (let index = 0; index < count / 6; index += 1) {
    const phase = (time * 3 + hash2(index, 5, 9)) % 1;
    const x = hash2(index, 6, Math.floor(time * 3 + hash2(index, 5, 9))) * VIEW.width;
    const y = hash2(index, 7, Math.floor(time * 3 + hash2(index, 5, 9))) * VIEW.height;
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + phase * 6, 1 + phase * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = `rgba(40,60,90,${0.18 * strength})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawFog(ctx, strength, camera, time, wind) {
  for (let index = 0; index < 9; index += 1) {
    const drift = time * (12 + index * 3) * (wind >= 0 ? 1 : -1);
    const x = mod(hash2(index, 1, 4) * 1800 + drift - camera.x * 0.6, 1800) - 260;
    const y = mod(hash2(index, 2, 4) * 1100 - camera.y * 0.6, 1100) - 190;
    const radius = 220 + hash2(index, 3, 4) * 160;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(215,225,230,${0.42 * strength})`);
    gradient.addColorStop(1, "rgba(215,225,230,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
}

function drawLightning(ctx, strength, time) {
  const beat = Math.floor(time / 4.3);
  const local = time - beat * 4.3;
  if (hash2(beat, 1, 12) > 0.45 * strength || local > 0.35) return;
  const flash = local < 0.08 || (local > 0.16 && local < 0.24) ? 0.35 : 0.1;
  ctx.fillStyle = `rgba(230,235,255,${flash})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function mod(value, size) {
  return ((value % size) + size) % size;
}
