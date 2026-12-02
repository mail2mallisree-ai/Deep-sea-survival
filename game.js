"use strict";

const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const oxygenMeter = document.querySelector("#oxygen-meter");
const oxygenValue = document.querySelector("#oxygen-value");
const elapsedTime = document.querySelector("#elapsed-time");
const gameOverPanel = document.querySelector("#game-over");
const finalTime = document.querySelector("#final-time");
const restartButton = document.querySelector("#restart-button");
const suppliesValue = document.querySelector("#supplies-value");
const depthReadout = document.querySelector("#depth");

const keys = new Set();
const diver = { x: 0.5, y: 0.54, radius: 15, speed: 0.26 };
const supplies = [];
const bubbles = [];
let width = 0;
let height = 0;
let pixelRatio = 1;
let oxygen = 100;
let elapsed = 0;
let lastFrame = 0;
let running = true;
let supplyCount = 0;

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  width = bounds.width;
  height = bounds.height;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  seedEnvironment();
}

function seedEnvironment() {
  bubbles.length = 0;
  supplies.length = 0;

  for (let i = 0; i < 36; i += 1) {
    bubbles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1 + Math.random() * 3,
      speed: 8 + Math.random() * 19,
      drift: (Math.random() - 0.5) * 7,
      alpha: 0.12 + Math.random() * 0.3
    });
  }

  for (let i = 0; i < 3; i += 1) {
    supplies.push({
      x: width * (0.28 + Math.random() * 0.62),
      y: height * (0.3 + Math.random() * 0.5),
      collected: false
    });
  }
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function update(delta) {
  if (!running) return;

  elapsed += delta;
  oxygen = Math.max(0, oxygen - delta * 1.15);

  let dx = 0;
  let dy = 0;
  if (keys.has("arrowleft") || keys.has("a")) dx -= 1;
  if (keys.has("arrowright") || keys.has("d")) dx += 1;
  if (keys.has("arrowup") || keys.has("w")) dy -= 1;
  if (keys.has("arrowdown") || keys.has("s")) dy += 1;

  const magnitude = Math.hypot(dx, dy) || 1;
  diver.x = Math.min(0.94, Math.max(0.06, diver.x + (dx / magnitude) * diver.speed * delta));
  diver.y = Math.min(0.88, Math.max(0.17, diver.y + (dy / magnitude) * diver.speed * delta));

  const diverX = diver.x * width;
  const diverY = diver.y * height;
  supplies.forEach((supply) => {
    if (!supply.collected && Math.hypot(diverX - supply.x, diverY - supply.y) < 27) {
      supply.collected = true;
      supplyCount += 1;
      oxygen = Math.min(100, oxygen + 18);
    }
  });

  if (oxygen === 0) {
    running = false;
    finalTime.textContent = formatTime(elapsed);
    gameOverPanel.hidden = false;
  }

  oxygenMeter.style.width = `${oxygen}%`;
  oxygenMeter.classList.toggle("low", oxygen < 30);
  oxygenValue.textContent = `${Math.ceil(oxygen)}%`;
  elapsedTime.textContent = formatTime(elapsed);
  suppliesValue.textContent = supplyCount.toString().padStart(2, "0");
  depthReadout.textContent = `DEPTH ${Math.round(120 + (diver.y - 0.54) * 80)} M`;
}

function drawBackground(time) {
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#0b3e50");
  gradient.addColorStop(0.48, "#082d3d");
  gradient.addColorStop(1, "#041b2b");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  const glow = context.createRadialGradient(width * 0.69, height * 0.34, 3, width * 0.69, height * 0.34, width * 0.55);
  glow.addColorStop(0, "rgba(91, 196, 180, 0.16)");
  glow.addColorStop(1, "rgba(31, 110, 125, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  context.save();
  context.globalAlpha = 0.08;
  context.fillStyle = "#b9eee0";
  for (let i = 0; i < 5; i += 1) {
    const sway = Math.sin(time * 0.00028 + i * 1.6) * 38;
    context.beginPath();
    context.moveTo(width * (0.48 + i * 0.12) + sway, 0);
    context.lineTo(width * (0.53 + i * 0.12) + sway, 0);
    context.lineTo(width * (0.68 + i * 0.1), height * 0.78);
    context.lineTo(width * (0.61 + i * 0.1), height * 0.78);
    context.closePath();
    context.fill();
  }
  context.restore();

  context.fillStyle = "#061722";
  context.beginPath();
  context.moveTo(0, height * 0.91);
  for (let x = 0; x <= width + 15; x += 15) {
    context.lineTo(x, height * 0.91 + Math.sin(x * 0.018) * 8 + Math.cos(x * 0.042) * 4);
  }
  context.lineTo(width, height);
  context.lineTo(0, height);
  context.closePath();
  context.fill();

  context.fillStyle = "rgba(8, 29, 37, 0.86)";
  for (let i = 0; i < 7; i += 1) {
    const x = width * (0.08 + i * 0.15);
    const baseY = height * (0.91 + Math.sin(i * 5) * 0.015);
    context.beginPath();
    context.ellipse(x, baseY + 9, 26 + (i % 3) * 12, 12, 0, Math.PI, 0);
    context.fill();
    for (let frond = 0; frond < 3; frond += 1) {
      const bend = Math.sin(time * 0.001 + i + frond) * 9;
      context.beginPath();
      context.moveTo(x + (frond - 1) * 7, baseY + 5);
      context.quadraticCurveTo(x + bend + (frond - 1) * 14, baseY - 20, x + bend * 1.7 + (frond - 1) * 10, baseY - 43 - frond * 5);
      context.lineWidth = 2;
      context.strokeStyle = "rgba(37, 116, 105, 0.55)";
      context.stroke();
    }
  }
}

function drawBubbles(delta) {
  bubbles.forEach((bubble) => {
    bubble.y -= bubble.speed * delta;
    bubble.x += Math.sin(bubble.y * 0.018) * bubble.drift * delta;
    if (bubble.y < -8) {
      bubble.y = height + 8;
      bubble.x = Math.random() * width;
    }

    context.beginPath();
    context.arc(bubble.x, bubble.y, bubble.radius, 0, Math.PI * 2);
    context.strokeStyle = `rgba(174, 237, 223, ${bubble.alpha})`;
    context.lineWidth = 1;
    context.stroke();
  });
}

function drawSupplies(time) {
  supplies.forEach((supply) => {
    if (supply.collected) return;
    const bob = Math.sin(time * 0.002 + supply.x) * 4;
    context.save();
    context.translate(supply.x, supply.y + bob);
    context.shadowColor = "rgba(120, 235, 203, 0.7)";
    context.shadowBlur = 14;
    context.fillStyle = "rgba(120, 235, 203, 0.17)";
    context.strokeStyle = "rgba(142, 246, 216, 0.9)";
    context.lineWidth = 1;
    context.beginPath();
    context.arc(0, 0, 9, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = "#b4ffe5";
    context.font = "12px sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("+", 0, -0.5);
    context.restore();
  });
}

function drawDiver(time) {
  const x = diver.x * width;
  const y = diver.y * height + Math.sin(time * 0.0025) * 3;
  const facingLeft = keys.has("arrowleft") || keys.has("a");

  context.save();
  context.translate(x, y);
  context.scale(facingLeft ? -1 : 1, 1);
  context.shadowColor = "rgba(2, 12, 20, 0.6)";
  context.shadowBlur = 15;

  context.fillStyle = "#1a3c48";
  context.beginPath();
  context.ellipse(-18, 2, 11, 4, -0.25, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#9cebd4";
  context.beginPath();
  context.ellipse(-18, 2, 6, 2.2, -0.25, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#c9e8d9";
  context.beginPath();
  context.ellipse(0, 4, 12, 9, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#65c8b7";
  context.fillRect(-6, -6, 13, 14);
  context.fillStyle = "#bddfd0";
  context.beginPath();
  context.arc(9, -4, 8, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgba(107, 226, 218, 0.9)";
  context.beginPath();
  context.ellipse(12, -4, 5, 4.5, 0, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "#d8efe0";
  context.lineWidth = 3;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-2, 10);
  context.lineTo(-8, 16);
  context.moveTo(6, 10);
  context.lineTo(3, 17);
  context.stroke();
  context.restore();
}

function render(time) {
  const delta = Math.min((time - lastFrame) / 1000 || 0, 0.05);
  lastFrame = time;
  update(delta);
  drawBackground(time);
  drawBubbles(delta);
  drawSupplies(time);
  drawDiver(time);
  window.requestAnimationFrame(render);
}

function restartGame() {
  oxygen = 100;
  elapsed = 0;
  supplyCount = 0;
  diver.x = 0.5;
  diver.y = 0.54;
  running = true;
  gameOverPanel.hidden = true;
  seedEnvironment();
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
    event.preventDefault();
  }
  keys.add(key);
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());
restartButton.addEventListener("click", restartGame);

resizeCanvas();
window.requestAnimationFrame(render);
