// Keyboard and mouse. Held keys steer; presses (a click, a number key,
// C, F, P, Enter) are queued and taken once per step, so none is lost.
export function createInput(canvas, view) {
  const held = new Set();
  const pointer = { x: view.width / 2, y: view.height / 2 };
  let presses = [];
  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    held.add(event.code);
    presses.push({ type: "key", code: event.code });
    if (event.code.startsWith("Arrow") || event.code === "Space") {
      event.preventDefault();
    }
  });
  window.addEventListener("keyup", (event) => held.delete(event.code));
  window.addEventListener("blur", () => held.clear());
  canvas.addEventListener("pointermove", (event) => {
    const box = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - box.left) / box.width) * view.width;
    pointer.y = ((event.clientY - box.top) / box.height) * view.height;
  });
  canvas.addEventListener("pointerdown", (event) => {
    const box = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - box.left) / box.width) * view.width;
    pointer.y = ((event.clientY - box.top) / box.height) * view.height;
    presses.push({ type: event.button === 2 ? "alt" : "click" });
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("wheel", (event) => {
    presses.push({ type: "wheel", delta: Math.sign(event.deltaY) });
  });
  return {
    pointer,
    isHeld: (code) => held.has(code),
    takePresses() {
      const taken = presses;
      presses = [];
      return taken;
    },
    axis() {
      const x =
        (held.has("KeyD") || held.has("ArrowRight") ? 1 : 0) -
        (held.has("KeyA") || held.has("ArrowLeft") ? 1 : 0);
      const y =
        (held.has("KeyS") || held.has("ArrowDown") ? 1 : 0) -
        (held.has("KeyW") || held.has("ArrowUp") ? 1 : 0);
      return { x, y };
    },
  };
}
