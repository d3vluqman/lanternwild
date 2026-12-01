// Hand-drawn canvas art for everything on the island: trees, rocks and
// bushes, the castaway, each creature, each building and every item icon.
// No image files: each sprite is a few paths, shaded and outlined.

const OUTLINE = "rgba(20,14,10,0.85)";

export function shadow(ctx, x, y, width, height = width * 0.4) {
  ctx.fillStyle = "rgba(10,8,6,0.28)";
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
  ctx.fill();
}

function blob(ctx, x, y, radius, fill, stroke = OUTLINE) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function drawTree(ctx, x, y, sway, shake) {
  const jitter = Math.sin(shake * 40) * shake * 3;
  shadow(ctx, x + 4, y + 2, 22, 9);
  ctx.fillStyle = "#6b4527";
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.fillRect(x - 4, y - 22, 8, 24);
  ctx.strokeRect(x - 4, y - 22, 8, 24);
  const top = y - 34;
  const lean = sway * 3 + jitter;
  blob(ctx, x - 10 + lean, top + 6, 14, "#4e8a3a");
  blob(ctx, x + 11 + lean, top + 4, 13, "#4e8a3a");
  blob(ctx, x + lean, top - 8, 17, "#5f9c42");
  blob(ctx, x - 5 + lean, top - 13, 7, "#8cc45a", null);
  blob(ctx, x + 9 + lean, top - 2, 4, "#8cc45a", null);
}

export function drawPine(ctx, x, y, sway, shake) {
  const lean = sway * 4 + Math.sin(shake * 40) * shake * 3;
  shadow(ctx, x + 5, y + 2, 20, 8);
  ctx.fillStyle = "#5a3a22";
  ctx.fillRect(x - 3, y - 12, 6, 14);
  const layers = [
    [y - 6, 22, "#2f5a34"],
    [y - 22, 18, "#376a3b"],
    [y - 37, 13, "#427a44"],
  ];
  for (const [base, half, color] of layers) {
    ctx.beginPath();
    ctx.moveTo(x - half, base);
    ctx.lineTo(x + half, base);
    ctx.lineTo(x + lean, base - half * 1.25);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.beginPath();
  ctx.moveTo(x + lean, y - 53);
  ctx.lineTo(x - 6, y - 40);
  ctx.lineTo(x + 1, y - 40);
  ctx.fill();
}

export function drawRock(ctx, x, y, shake, ember = false) {
  const jitter = Math.sin(shake * 50) * shake * 2;
  x += jitter;
  shadow(ctx, x + 3, y + 3, 18, 7);
  ctx.beginPath();
  ctx.moveTo(x - 17, y + 2);
  ctx.lineTo(x - 13, y - 12);
  ctx.lineTo(x - 2, y - 19);
  ctx.lineTo(x + 12, y - 14);
  ctx.lineTo(x + 18, y - 1);
  ctx.lineTo(x + 8, y + 5);
  ctx.lineTo(x - 9, y + 5);
  ctx.closePath();
  ctx.fillStyle = ember ? "#3b3434" : "#8d8a81";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.fillStyle = ember ? "#544a48" : "#aeaba1";
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 10);
  ctx.lineTo(x - 2, y - 16);
  ctx.lineTo(x + 8, y - 12);
  ctx.lineTo(x - 2, y - 7);
  ctx.closePath();
  ctx.fill();
  if (ember) {
    ctx.strokeStyle = "#ff8a3a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.lineTo(x - 3, y - 8);
    ctx.lineTo(x + 6, y - 3);
    ctx.lineTo(x + 12, y - 9);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#6f9a48";
    ctx.fillRect(x - 12, y - 1, 7, 3);
  }
}

export function drawBush(ctx, x, y, sway, ripe) {
  shadow(ctx, x + 2, y + 2, 14, 6);
  blob(ctx, x - 7 + sway, y - 6, 9, "#3f7a35");
  blob(ctx, x + 7 + sway, y - 6, 9, "#3f7a35");
  blob(ctx, x + sway, y - 12, 10, "#4d8d3e");
  if (!ripe) return;
  const berries = [
    [-6, -9],
    [4, -14],
    [8, -5],
    [-1, -4],
    [-9, -13],
  ];
  for (const [bx, by] of berries)
    blob(ctx, x + bx + sway, y + by, 3, "#d0365a", null);
}

export function drawReeds(ctx, x, y, sway) {
  ctx.strokeStyle = "#a9b956";
  ctx.lineWidth = 2;
  for (let index = -3; index <= 3; index += 1) {
    ctx.beginPath();
    ctx.moveTo(x + index * 3, y);
    ctx.quadraticCurveTo(
      x + index * 4,
      y - 10,
      x + index * 5 + sway * 4,
      y - 18 - Math.abs(index) * -1,
    );
    ctx.stroke();
  }
  ctx.fillStyle = "#7a5a2c";
  ctx.fillRect(x - 1 + sway * 4, y - 22, 3, 6);
}

export function drawPlayer(ctx, player, heldItem, time) {
  const { x, y } = player;
  const bob = Math.sin(player.walk) * 2;
  const facing = Math.cos(player.aim) >= 0 ? 1 : -1;
  shadow(ctx, x, y + 10, 13, 5);
  if (player.invulnerable > 0 && Math.floor(time * 20) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }
  const legSwing = Math.sin(player.walk) * 4;
  ctx.fillStyle = "#3a2e26";
  ctx.fillRect(x - 6 + legSwing * 0.5, y + 2, 5, 9);
  ctx.fillRect(x + 1 - legSwing * 0.5, y + 2, 5, 9);
  if (player.cloak) {
    ctx.fillStyle = "#7a5a3c";
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 6 + bob);
    ctx.lineTo(x + 12, y + 6 + bob);
    ctx.lineTo(x + 8, y - 14 + bob);
    ctx.lineTo(x - 8, y - 14 + bob);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#3f6f8f";
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  roundRect(ctx, x - 9, y - 14 + bob, 18, 18, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c9a46a";
  ctx.fillRect(x - 9, y - 2 + bob, 18, 3);
  blob(ctx, x, y - 22 + bob, 9, "#f0c79a");
  ctx.fillStyle = "#6b3a1f";
  ctx.beginPath();
  ctx.arc(x - facing * 2, y - 25 + bob, 9, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
  ctx.fillStyle = "#1b1612";
  ctx.fillRect(x + facing * 3 - 1, y - 23 + bob, 2, 3);
  drawHeld(ctx, player, heldItem, bob);
  ctx.globalAlpha = 1;
}

function drawHeld(ctx, player, item, bob) {
  const swingProgress = player.swing > 0 ? player.swing / 0.36 : 0;
  const arc = Math.sin(swingProgress * Math.PI) * 1.6;
  const angle = player.aim - 0.8 + arc;
  const handX = player.x + Math.cos(player.aim) * 10;
  const handY = player.y - 8 + bob + Math.sin(player.aim) * 6;
  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(angle);
  if (item) drawItemIcon(ctx, item, 12, 0, 20, true);
  blob(ctx, 0, 0, 4, "#f0c79a");
  ctx.restore();
  if (player.swing > 0.15) {
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y - 8, 34, player.aim - 0.9, player.aim + 0.9);
    ctx.stroke();
  }
}

export function drawHare(ctx, creature) {
  const { x, y, facing } = creature;
  const hop = Math.abs(Math.sin(creature.phase)) * 4;
  shadow(ctx, x, y + 4, 9, 4);
  blob(ctx, x, y - 4 - hop, 8, "#c8b49a");
  blob(ctx, x + facing * 7, y - 9 - hop, 5, "#d4c2a8");
  ctx.fillStyle = "#d4c2a8";
  ctx.fillRect(x + facing * 5, y - 22 - hop, 3, 10);
  ctx.fillRect(x + facing * 8, y - 21 - hop, 3, 9);
  blob(ctx, x - facing * 8, y - 5 - hop, 3, "#f4efe6", null);
  ctx.fillStyle = "#1b1612";
  ctx.fillRect(x + facing * 9, y - 10 - hop, 2, 2);
}

export function drawBoar(ctx, creature) {
  const { x, y, facing } = creature;
  const step = Math.sin(creature.phase) * 2;
  shadow(ctx, x, y + 6, 18, 6);
  ctx.fillStyle = "#3d2a1e";
  ctx.fillRect(x - 11, y + step, 4, 8);
  ctx.fillRect(x + 7, y - step, 4, 8);
  ctx.beginPath();
  ctx.ellipse(x, y - 6, 18, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = creature.state === "charge" ? "#7a3f2a" : "#6a4a35";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.fillStyle = "#4a3022";
  for (let index = -2; index <= 2; index += 1) {
    ctx.fillRect(x + index * 5 - 1, y - 20, 2, 6);
  }
  blob(ctx, x + facing * 17, y - 4, 7, "#7d5a42");
  ctx.fillStyle = "#f2ead8";
  ctx.beginPath();
  ctx.moveTo(x + facing * 20, y);
  ctx.lineTo(x + facing * 28, y - 8);
  ctx.lineTo(x + facing * 22, y - 2);
  ctx.fill();
  ctx.fillStyle = creature.state === "charge" ? "#ff4a3a" : "#1b1612";
  ctx.fillRect(x + facing * 15, y - 9, 3, 3);
}

export function drawWolf(ctx, creature) {
  const { x, y, facing } = creature;
  const stride = Math.sin(creature.phase * 1.4) * 4;
  shadow(ctx, x, y + 6, 17, 5);
  ctx.fillStyle = "#2c2a2e";
  ctx.fillRect(x - 10 + stride, y, 4, 9);
  ctx.fillRect(x + 7 - stride, y, 4, 9);
  ctx.beginPath();
  ctx.ellipse(x, y - 5, 16, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#8a8490";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.fillStyle = "#a59fab";
  ctx.beginPath();
  ctx.moveTo(x - facing * 14, y - 8);
  ctx.lineTo(x - facing * 28, y - 16 + stride * 0.5);
  ctx.lineTo(x - facing * 16, y - 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + facing * 12, y - 14);
  ctx.lineTo(x + facing * 28, y - 8);
  ctx.lineTo(x + facing * 13, y);
  ctx.closePath();
  ctx.fillStyle = "#7a7480";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#6a6470";
  ctx.beginPath();
  ctx.moveTo(x + facing * 12, y - 13);
  ctx.lineTo(x + facing * 15, y - 23);
  ctx.lineTo(x + facing * 19, y - 12);
  ctx.fill();
  ctx.fillStyle = "#ffcc33";
  ctx.shadowColor = "#ffcc33";
  ctx.shadowBlur = 8;
  ctx.fillRect(x + facing * 18 - 1, y - 11, 3, 3);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ff8a3a";
  for (let index = 0; index < 3; index += 1) {
    ctx.fillRect(x - 8 + index * 6, y - 13, 2, 3);
  }
}

export function drawGloam(ctx, creature) {
  const { x, y } = creature;
  const float = Math.sin(creature.phase * 0.5) * 4;
  const top = y - 26 + float;
  const gradient = ctx.createRadialGradient(x, top + 8, 2, x, top + 8, 32);
  gradient.addColorStop(0, "rgba(150,100,255,0.8)");
  gradient.addColorStop(1, "rgba(40,20,80,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(x - 32, top - 24, 64, 64);
  ctx.beginPath();
  ctx.moveTo(x - 14, top + 6);
  ctx.quadraticCurveTo(x - 15, top - 16, x, top - 16);
  ctx.quadraticCurveTo(x + 15, top - 16, x + 14, top + 6);
  for (let index = 0; index < 5; index += 1) {
    const wave = Math.sin(creature.phase + index) * 3;
    ctx.lineTo(x + 14 - index * 7, top + 22 + wave);
    ctx.lineTo(x + 10 - index * 7, top + 14);
  }
  ctx.closePath();
  ctx.fillStyle = "#1e1530";
  ctx.fill();
  ctx.strokeStyle = "#7a5ac8";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#b8f7ff";
  ctx.shadowColor = "#7af0ff";
  ctx.shadowBlur = 12;
  ctx.fillRect(x - 7, top - 6, 4, 5);
  ctx.fillRect(x + 3, top - 6, 4, 5);
  ctx.shadowBlur = 0;
}

export function drawCampfire(ctx, structure, time) {
  const { x, y } = structure;
  shadow(ctx, x, y + 4, 20, 7);
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    blob(ctx, x + Math.cos(angle) * 16, y + Math.sin(angle) * 8, 5, "#8a8780");
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#5a3a22";
  ctx.rotate(0.5);
  ctx.fillRect(-14, -3, 28, 6);
  ctx.rotate(-1);
  ctx.fillRect(-14, -3, 28, 6);
  ctx.restore();
  if (structure.fuel <= 0) {
    ctx.fillStyle = "#3a3330";
    ctx.fillRect(x - 6, y - 3, 12, 4);
    return;
  }
  const size = 0.6 + Math.min(1, structure.fuel / 60) * 0.5;
  const lick = Math.sin(time * 14) * 2;
  flame(ctx, x, y, 16 * size, 30 * size + lick, "#ff6a1f");
  flame(ctx, x, y, 11 * size, 22 * size - lick, "#ffb347");
  flame(ctx, x, y, 6 * size, 13 * size, "#fff1a8");
}

function flame(ctx, x, y, width, height, color) {
  ctx.beginPath();
  ctx.moveTo(x - width, y);
  ctx.quadraticCurveTo(x - width, y - height * 0.6, x, y - height);
  ctx.quadraticCurveTo(x + width, y - height * 0.6, x + width, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawTorch(ctx, structure, time) {
  const { x, y } = structure;
  shadow(ctx, x, y + 3, 6, 3);
  ctx.fillStyle = "#6b4527";
  ctx.fillRect(x - 2, y - 26, 4, 28);
  if (structure.fuel > 0) {
    const lick = Math.sin(time * 16 + x) * 1.5;
    flame(ctx, x, y - 24, 6, 14 + lick, "#ff7b2a");
    flame(ctx, x, y - 24, 3, 8, "#fff1a8");
  }
}

export function drawWall(ctx, structure) {
  const { x, y } = structure;
  const damaged = structure.hp < 45;
  shadow(ctx, x, y + 12, 18, 6);
  for (let index = 0; index < 4; index += 1) {
    const left = x - 16 + index * 8;
    const height = 36 + ((index * 7) % 5);
    ctx.fillStyle = index % 2 ? "#8b5a2b" : "#9a6a35";
    ctx.beginPath();
    ctx.moveTo(left, y + 12);
    ctx.lineTo(left, y + 12 - height);
    ctx.lineTo(left + 4, y + 6 - height);
    ctx.lineTo(left + 8, y + 12 - height);
    ctx.lineTo(left + 8, y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  }
  ctx.fillStyle = "#5a3a22";
  ctx.fillRect(x - 16, y - 8, 32, 4);
  if (damaged) {
    ctx.strokeStyle = "#2a1a10";
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 14);
    ctx.lineTo(x + 2, y - 2);
    ctx.stroke();
  }
}

export function drawSpikes(ctx, structure) {
  const { x, y } = structure;
  ctx.fillStyle = "#5a3a22";
  ctx.fillRect(x - 14, y - 2, 28, 6);
  for (let index = 0; index < 5; index += 1) {
    const left = x - 14 + index * 6;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + 3, y - 14);
    ctx.lineTo(left + 6, y);
    ctx.fillStyle = "#d8ceb2";
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export function drawBedroll(ctx, structure) {
  const { x, y } = structure;
  shadow(ctx, x, y + 4, 16, 5);
  ctx.fillStyle = "#5a77a8";
  roundRect(ctx, x - 15, y - 9, 30, 16, 6);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#e8dcc0";
  roundRect(ctx, x - 13, y - 7, 8, 12, 3);
  ctx.fill();
}

export function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

/** An item's icon centred on (x, y) in a box `size` wide. */
export function drawItemIcon(ctx, item, x, y, size, inHand = false) {
  const s = size / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  const icon = ICONS[item];
  if (icon) icon(ctx, inHand);
  ctx.restore();
}

const ICONS = {
  wood(ctx) {
    ctx.fillStyle = "#9a6a35";
    roundRect(ctx, -10, -2, 20, 7, 3);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -8, -9, 18, 7, 3);
    ctx.fill();
    ctx.stroke();
    blob(ctx, 9, -5, 3, "#e0b77a");
  },
  stone(ctx) {
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(-7, -6);
    ctx.lineTo(3, -9);
    ctx.lineTo(10, -2);
    ctx.lineTo(7, 7);
    ctx.closePath();
    ctx.fillStyle = "#a5a39b";
    ctx.fill();
    ctx.stroke();
  },
  fiber(ctx) {
    ctx.strokeStyle = "#c2d16a";
    ctx.lineWidth = 3;
    for (let index = -1; index <= 1; index += 1) {
      ctx.beginPath();
      ctx.moveTo(index * 4, 10);
      ctx.quadraticCurveTo(index * 6, 0, index * 8, -10);
      ctx.stroke();
    }
  },
  berries(ctx) {
    blob(ctx, -4, 2, 5, "#d0365a");
    blob(ctx, 4, 3, 5, "#b82a4c");
    blob(ctx, 0, -4, 5, "#e0466a");
    ctx.fillStyle = "#4d8d3e";
    ctx.fillRect(-1, -12, 3, 6);
  },
  meat(ctx) {
    ctx.fillStyle = "#d0605a";
    ctx.beginPath();
    ctx.ellipse(-2, 0, 9, 7, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f2ead8";
    ctx.fillRect(5, -7, 6, 4);
  },
  cooked(ctx) {
    ctx.fillStyle = "#9a4a22";
    ctx.beginPath();
    ctx.ellipse(-2, 0, 9, 7, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f2ead8";
    ctx.fillRect(5, -7, 6, 4);
    ctx.fillStyle = "#d4823a";
    ctx.fillRect(-7, -3, 8, 2);
  },
  pelt(ctx) {
    ctx.fillStyle = "#8a6a4a";
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(10, -8);
    ctx.lineTo(8, 8);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },
  ember(ctx) {
    blob(ctx, 0, 0, 8, "#5a2a1a");
    blob(ctx, 0, 0, 4, "#ff9a3a", null);
  },
  axe(ctx) {
    ctx.fillStyle = "#7a5230";
    ctx.fillRect(-2, -10, 4, 22);
    ctx.fillStyle = "#b0b2b4";
    ctx.beginPath();
    ctx.moveTo(2, -10);
    ctx.lineTo(11, -12);
    ctx.lineTo(11, -1);
    ctx.lineTo(2, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },
  pick(ctx) {
    ctx.fillStyle = "#7a5230";
    ctx.fillRect(-2, -8, 4, 20);
    ctx.strokeStyle = "#c0c4c8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 2, 12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  },
  spear(ctx) {
    ctx.fillStyle = "#7a5230";
    ctx.fillRect(-1.5, -6, 3, 20);
    ctx.fillStyle = "#c9c5bc";
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(4, -5);
    ctx.lineTo(-4, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },
  torch(ctx) {
    ctx.fillStyle = "#6b4527";
    ctx.fillRect(-2, -4, 4, 16);
    flame(ctx, 0, -4, 5, 10, "#ff7b2a");
    flame(ctx, 0, -4, 2.5, 6, "#fff1a8");
  },
  campfire(ctx) {
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(-10, 4, 20, 4);
    flame(ctx, 0, 5, 8, 16, "#ff6a1f");
    flame(ctx, 0, 5, 4, 9, "#ffd27a");
  },
  wall(ctx) {
    for (let index = 0; index < 3; index += 1) {
      ctx.fillStyle = index % 2 ? "#8b5a2b" : "#a06d38";
      ctx.beginPath();
      ctx.moveTo(-9 + index * 6, 10);
      ctx.lineTo(-9 + index * 6, -6);
      ctx.lineTo(-6 + index * 6, -11);
      ctx.lineTo(-3 + index * 6, -6);
      ctx.lineTo(-3 + index * 6, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  },
  spikes(ctx) {
    ctx.fillStyle = "#d8ceb2";
    for (let index = 0; index < 3; index += 1) {
      ctx.beginPath();
      ctx.moveTo(-10 + index * 7, 8);
      ctx.lineTo(-6.5 + index * 7, -9);
      ctx.lineTo(-3 + index * 7, 8);
      ctx.fill();
      ctx.stroke();
    }
  },
  bedroll(ctx) {
    ctx.fillStyle = "#5a77a8";
    roundRect(ctx, -11, -6, 22, 12, 5);
    ctx.fill();
    ctx.stroke();
  },
  cloak(ctx) {
    ctx.fillStyle = "#9b7653";
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(6, -10);
    ctx.lineTo(10, 10);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },
};
