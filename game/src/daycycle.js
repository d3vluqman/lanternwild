// The sun's clock: where in the day it is, how dark it is, what colour the
// light takes, and what the phase is called on the HUD.
import { DAWN, DAY_LENGTH, DUSK } from "./config.js";

const DUSK_START = DUSK - 0.08;

export function advanceClock(clock, dt) {
  clock.time += dt / DAY_LENGTH;
  if (clock.time >= 1) {
    clock.time -= 1;
    clock.day += 1;
    return true;
  }
  return false;
}

/** 0 in full day, 1 in deep night. */
export function darkness(time) {
  if (time < DAWN) return 1 - time / DAWN;
  if (time < DUSK_START) return 0;
  if (time < DUSK) return (time - DUSK_START) / (DUSK - DUSK_START);
  return 1;
}

export function isNight(time) {
  return time >= DUSK || time < DAWN * 0.5;
}

export function phaseName(time) {
  if (time < DAWN) return "Dawn";
  if (time < DUSK_START) return "Day";
  if (time < DUSK) return "Dusk";
  return "Night";
}

/** The colour laid over the world: warm at the edges of night, blue in it. */
export function skyTint(time) {
  const dark = darkness(time);
  const warm = time > DUSK_START - 0.06 && time < DUSK + 0.04;
  const dawn = time < DAWN * 1.5;
  if (dark < 0.05 && !warm) return { color: "rgba(255,240,200,0.04)", dark };
  if ((warm || dawn) && dark < 0.6) {
    return { color: `rgba(255,120,60,${0.12 + dark * 0.2})`, dark };
  }
  return { color: `rgba(24,36,92,${0.16 + dark * 0.18})`, dark };
}

/** Seconds of play until the sky lightens again. */
export function secondsToDawn(time) {
  const until = time >= 0.5 ? 1 - time + DAWN * 0.5 : DAWN * 0.5 - time;
  return Math.max(0, until) * DAY_LENGTH;
}

/** Seconds of play until night begins, or 0 during it. */
export function secondsToNight(time) {
  if (isNight(time)) return 0;
  return (DUSK - time) * DAY_LENGTH;
}
