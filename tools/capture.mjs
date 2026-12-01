// Takes the game's screenshots in headless Chrome over the DevTools
// protocol: serves game/, opens each scene in shots.json at 1280x720,
// waits for window.__shotReady and saves a JPEG under screenshots/,
// lowering the quality until it fits the 256 KiB cap. Console errors are
// printed so a broken scene is caught here.
//   node tools/capture.mjs [--only name]
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = process.env.CHROME ?? "google-chrome";
const PORT = 9333;
const GAME_PORT = 8765;
const MAX_BYTES = 250 * 1024;
const shots = JSON.parse(readFileSync("shots.json", "utf8"));
const only = process.argv.includes("--only")
  ? process.argv[process.argv.indexOf("--only") + 1]
  : null;

const server = spawn("node", ["serve.ts", "--port", String(GAME_PORT)], {
  stdio: "ignore",
});
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    `--remote-debugging-port=${PORT}`,
    "--window-size=1280,720",
    "--hide-scrollbars",
    "--mute-audio",
    "--user-data-dir=/tmp/lanternwild-chrome",
    "about:blank",
  ],
  { stdio: "ignore" },
);

async function target() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((entry) => entry.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(200);
  }
  throw new Error("Chrome did not start");
}

function connect(url) {
  const socket = new WebSocket(url);
  let id = 0;
  const waiting = new Map();
  const listeners = [];
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && waiting.has(message.id)) {
      waiting.get(message.id)(message);
      waiting.delete(message.id);
    } else for (const listener of listeners) listener(message);
  };
  return new Promise((resolve) => {
    socket.onopen = () =>
      resolve({
        send(method, params = {}) {
          id += 1;
          socket.send(JSON.stringify({ id, method, params }));
          return new Promise((done) => waiting.set(id, done));
        },
        on(listener) {
          listeners.push(listener);
        },
        close() {
          socket.close();
        },
      });
  });
}

try {
  await sleep(500);
  const cdp = await connect(await target());
  cdp.on((message) => {
    if (message.method === "Runtime.exceptionThrown") {
      console.error("page error:", message.params.exceptionDetails.exception?.description);
    }
    if (message.method === "Runtime.consoleAPICalled") {
      const args = message.params.args.map((arg) => arg.value ?? arg.description);
      console.log(`console.${message.params.type}:`, ...args);
    }
  });
  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false,
  });
  mkdirSync("screenshots", { recursive: true });
  for (const shot of shots) {
    if (only && !shot.name.includes(only)) continue;
    const url = `http://127.0.0.1:${GAME_PORT}/${shot.query}`;
    await cdp.send("Page.navigate", { url });
    let ready = false;
    for (let attempt = 0; attempt < 100 && !ready; attempt += 1) {
      await sleep(100);
      const answer = await cdp.send("Runtime.evaluate", {
        expression: "window.__shotReady === true",
        returnByValue: true,
      });
      ready = answer.result?.result?.value === true;
    }
    if (!ready) {
      console.error(`${shot.name}: never became ready`);
      continue;
    }
    let quality = 90;
    let bytes = null;
    while (quality >= 40) {
      const answer = await cdp.send("Page.captureScreenshot", {
        format: "jpeg",
        quality,
      });
      bytes = Buffer.from(answer.result.data, "base64");
      if (bytes.length <= MAX_BYTES) break;
      quality -= 5;
    }
    writeFileSync(`screenshots/${shot.name}`, bytes);
    console.log(`${shot.name}: ${bytes.length} bytes at quality ${quality}`);
  }
  cdp.close();
} finally {
  chrome.kill();
  server.kill();
}
