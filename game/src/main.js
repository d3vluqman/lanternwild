// Boot and the loop: input is read each frame, the island advances in
// fixed 1/60 s steps, sounds follow the world's events, and the renderer
// paints the frame. Screens: title, play, paused, dead and won.
//
// ?seed=N fixes the island. ?shot=night|day|dusk|title stages that scene,
// paints it and sets window.__shotReady for a screenshot.
import { SAVE_KEY, STEP, VIEW, ZOOM } from "./config.js";
import { createWorld } from "./world.js";
import { createInput } from "./input.js";
import { createRenderer } from "./render.js";
import { createCamera, snapCamera, updateCamera } from "./camera.js";
import { createAudio } from "./audio.js";
import { recipeAt, slotAt } from "./hud.js";
import { scoreOf } from "./screens.js";
import { stageShot } from "./shots.js";

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
const seedParam = Number.parseInt(params.get("seed") ?? "", 10);
const seed = Number.isInteger(seedParam)
  ? seedParam
  : Math.floor(Math.random() * 4294967296);
const canvas = document.getElementById("game");
const status = document.getElementById("status");
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const camera = createCamera();

function readBest() {
  try {
    return (
      Number.parseInt(window.localStorage.getItem(SAVE_KEY) ?? "0", 10) || 0
    );
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(SAVE_KEY, String(value));
  } catch {
    // Storage may be off; the best score then lasts this visit only.
  }
}

function runShot(name) {
  const ui = stageShot(name, world);
  ui.best = 0;
  ui.score = 0;
  snapCamera(camera, world);
  const aim = { aimX: world.player.x + 60, aimY: world.player.y };
  for (let index = 0; index < 90; index += 1) {
    updateCamera(camera, world, aim, STEP);
  }
  camera.shakeX = 0;
  camera.shakeY = 0;
  const time = world.elapsed;
  let painted = 0;
  function paint() {
    renderer.draw(world, camera, ui, time);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  const audio = createAudio();
  const ui = { screen: "title", craftOpen: false, craftHover: -1 };
  ui.best = readBest();
  ui.score = 0;
  let accumulator = 0;
  let last = performance.now();
  let clock = 0;
  let mouseDown = false;
  canvas.addEventListener("pointerdown", () => {
    mouseDown = true;
    audio.unlock();
  });
  window.addEventListener("pointerup", () => {
    mouseDown = false;
  });
  window.addEventListener("keydown", () => audio.unlock());

  stageShot("title", world);
  snapCamera(camera, world);

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset(Math.floor(Math.random() * 4294967296));
    snapCamera(camera, world);
    accumulator = 0;
    ui.screen = "play";
    ui.craftOpen = false;
    announce("Day 1. Gather wood and stone before the sun goes down.");
  }

  function finish(screen) {
    ui.screen = screen;
    ui.score = scoreOf(world);
    if (ui.score > ui.best) {
      ui.best = ui.score;
      saveBest(ui.best);
    }
    announce(screen === "won" ? "You survived." : "You have fallen.");
  }

  function worldPointer() {
    return {
      aimX: input.pointer.x / ZOOM + camera.x,
      aimY: input.pointer.y / ZOOM + camera.y,
    };
  }

  function readControls(presses) {
    const axis = input.axis();
    const aim = worldPointer();
    const result = {
      moveX: axis.x,
      moveY: axis.y,
      sprint: input.isHeld("ShiftLeft") || input.isHeld("ShiftRight"),
      aimX: aim.aimX,
      aimY: aim.aimY,
      use: false,
      interact: false,
      slot: null,
      craft: null,
    };
    let clicked = false;
    for (const press of presses) {
      if (press.type === "key") {
        const digit = /^Digit([1-8])$/.exec(press.code);
        if (digit) result.slot = Number(digit[1]) - 1;
        if (press.code === "KeyF" || press.code === "KeyE")
          result.interact = true;
        if (press.code === "KeyC" || press.code === "Tab") {
          ui.craftOpen = !ui.craftOpen;
        }
      } else if (press.type === "wheel") {
        result.slot = (world.inventory.selected + press.delta + 8) % 8;
      } else if (press.type === "alt") result.interact = true;
      else if (press.type === "click") {
        const slot = slotAt(input.pointer.x, input.pointer.y);
        const recipe = ui.craftOpen
          ? recipeAt(input.pointer.x, input.pointer.y)
          : -1;
        if (slot >= 0) result.slot = slot;
        else if (recipe >= 0) result.craft = recipe;
        else clicked = true;
      }
    }
    const overHud =
      slotAt(input.pointer.x, input.pointer.y) >= 0 ||
      (ui.craftOpen && recipeAt(input.pointer.x, input.pointer.y) >= 0);
    result.use = clicked || (mouseDown && !overHud);
    ui.craftHover = ui.craftOpen
      ? recipeAt(input.pointer.x, input.pointer.y)
      : -1;
    return result;
  }

  function handleScreens(presses) {
    for (const press of presses) {
      const confirm =
        press.type === "click" ||
        (press.type === "key" &&
          (press.code === "Enter" || press.code === "Space"));
      const pause =
        press.type === "key" &&
        (press.code === "KeyP" || press.code === "Escape");
      if (
        ui.screen === "title" ||
        ui.screen === "dead" ||
        ui.screen === "won"
      ) {
        if (confirm) {
          startGame();
          return true;
        }
      } else if (ui.screen === "play" && pause) {
        if (ui.craftOpen && press.code === "Escape") ui.craftOpen = false;
        else ui.screen = "paused";
        return true;
      } else if (ui.screen === "paused" && (pause || confirm)) {
        ui.screen = "play";
        return true;
      }
    }
    return false;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    clock += elapsed;
    const presses = input.takePresses();
    const changed = handleScreens(presses);
    let controls = readControls(changed ? [] : presses);
    if (ui.screen === "play" || ui.screen === "title") {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        if (ui.screen !== "title") {
          world.step(STEP, controls);
          for (const event of world.events) audio.play(event);
        }
        controls = { ...controls, use: controls.use && mouseDown, slot: null };
        controls.interact = false;
        controls.craft = null;
        accumulator -= STEP;
        if (ui.screen === "play" && world.status === "dead") finish("dead");
        if (ui.screen === "play" && world.status === "won") finish("won");
      }
      audio.setWind(world.weather.strength);
      updateCamera(camera, world, controls, elapsed);
    } else accumulator = 0;
    renderer.draw(world, camera, ui, clock);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && ui.screen === "play") ui.screen = "paused";
  });
  announce("Lanternwild. Press Enter or click to begin.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
