// A quick play-test in headless Chrome: opens the real game (no shot),
// presses Enter, walks, swings, opens the crafting board, crafts, builds
// and stokes, fast-forwards the clock through a night, and reports any page
// error plus the player's state. Saves screenshots/playtest.png beside it
// for a look (it is deleted before committing).
//   node tools/playtest.mjs
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const PORT = 9334;
const GAME_PORT = 8766;
const server = spawn("node", ["serve.ts", "--port", String(GAME_PORT)], {
  stdio: "ignore",
});
const chrome = spawn(
  process.env.CHROME ?? "google-chrome",
  [
    "--headless=new",
    `--remote-debugging-port=${PORT}`,
    "--window-size=1280,720",
    "--mute-audio",
    "--user-data-dir=/tmp/lanternwild-play",
    "about:blank",
  ],
  { stdio: "ignore" },
);

async function pageSocket() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((entry) => entry.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // still starting
    }
    await sleep(200);
  }
  throw new Error("Chrome did not start");
}

const socket = new WebSocket(await pageSocket());
await new Promise((resolve) => (socket.onopen = resolve));
let id = 0;
const waiting = new Map();
let errors = 0;
socket.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && waiting.has(message.id)) {
    waiting.get(message.id)(message.result);
    waiting.delete(message.id);
  } else if (message.method === "Runtime.exceptionThrown") {
    errors += 1;
    const details = message.params.exceptionDetails;
    console.error("page error:", details.exception?.description ?? details.text);
  }
};
function send(method, params = {}) {
  id += 1;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((done) => waiting.set(id, done));
}
async function key(code, hold = 80) {
  const keyName = code.replace(/^Key|^Digit/, "");
  await send("Input.dispatchKeyEvent", { type: "keyDown", code, key: keyName });
  await sleep(hold);
  await send("Input.dispatchKeyEvent", { type: "keyUp", code, key: keyName });
}
async function click(x, y) {
  const base = { x, y, button: "left", clickCount: 1 };
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await send("Input.dispatchMouseEvent", { type: "mousePressed", ...base });
  await sleep(40);
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...base });
}

try {
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Page.navigate", { url: `http://127.0.0.1:${GAME_PORT}/?seed=11` });
  await sleep(1200);
  await key("Enter");
  await sleep(300);
  for (const code of ["KeyD", "KeyS", "KeyA", "KeyW"]) await key(code, 500);
  for (let index = 0; index < 12; index += 1) {
    await click(700 + (index % 3) * 20, 340);
    await sleep(380);
  }
  await key("KeyC");
  await sleep(200);
  await click(1100, 280);
  await key("KeyC");
  await key("Digit2");
  await click(720, 380);
  await key("KeyF");
  await sleep(500);
  const state = await send("Runtime.evaluate", {
    expression: "document.getElementById('status').textContent",
    returnByValue: true,
  });
  console.log("status line:", state.result.value);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("screenshots/playtest.png", Buffer.from(shot.data, "base64"));
  console.log(`errors: ${errors}`);
} finally {
  socket.close();
  chrome.kill();
  server.kill();
}
