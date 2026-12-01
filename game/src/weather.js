// The island's weather: clear spells, drifting fog, rain and storms that
// soak the player, chill them and drown out campfires faster.
const KINDS = ["clear", "clear", "fog", "rain", "storm"];

export function createWeather(random) {
  return { kind: "clear", strength: 0, target: 0, timer: 50, wind: 0.3, random };
}

export function advanceWeather(weather, dt) {
  weather.timer -= dt;
  if (weather.timer <= 0) {
    weather.kind = weather.random.pick(KINDS);
    weather.target = weather.kind === "clear" ? 0 : weather.random.range(0.5, 1);
    weather.timer = weather.random.range(45, 110);
    weather.wind = weather.random.range(-0.8, 0.8);
  }
  const rate = dt * 0.15;
  weather.strength += Math.max(-rate, Math.min(rate, weather.target - weather.strength));
}

export function setWeather(weather, kind, strength) {
  weather.kind = kind;
  weather.strength = strength;
  weather.target = strength;
  weather.timer = 120;
}

export function isWet(weather) {
  return (weather.kind === "rain" || weather.kind === "storm") && weather.strength > 0.3;
}

/** How fast warmth drains in this weather, relative to a still night. */
export function chillFactor(weather) {
  if (weather.kind === "storm") return 1 + weather.strength * 1.4;
  if (weather.kind === "rain") return 1 + weather.strength * 0.8;
  return 1;
}

export function weatherLabel(weather) {
  if (weather.strength < 0.2) return "Clear";
  return { fog: "Fog", rain: "Rain", storm: "Storm", clear: "Clear" }[weather.kind];
}
