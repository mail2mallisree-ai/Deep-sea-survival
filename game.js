"use strict";

const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const oxygenMeter = document.querySelector("#oxygen-meter");
const oxygenValue = document.querySelector("#oxygen-value");
const pressureMeter = document.querySelector("#pressure-meter");
const pressureValue = document.querySelector("#pressure-value");
const countdownTime = document.querySelector("#countdown-time");
const gameOverPanel = document.querySelector("#game-over");
const gameOverTitle = document.querySelector("#game-over-title");
const gameOverCopy = document.querySelector("#game-over-copy");
const startScreen = document.querySelector("#start-screen");
const startGameButton = document.querySelector("#start-game-button");
const finalTime = document.querySelector("#final-time");
const finalScore = document.querySelector("#final-score");
const restartButton = document.querySelector("#restart-button");
const suppliesValue = document.querySelector("#supplies-value");
const scoreValue = document.querySelector("#score-value");
const depthReadout = document.querySelector("#depth");
const repairCount = document.querySelector("#repair-count");
const repairTarget = document.querySelector("#repair-target");
const repairStatus = document.querySelector("#repair-status");
const repairMeterFill = document.querySelector("#repair-meter-fill");
const repairHint = document.querySelector("#repair-hint");
const levelStepOne = document.querySelector("#level-step-one");
const levelStepTwo = document.querySelector("#level-step-two");
const stepOneProgress = document.querySelector("#step-one-progress");
const stepTwoProgress = document.querySelector("#step-two-progress");
const levelCompletePanel = document.querySelector("#level-complete");
const replayLevelButton = document.querySelector("#replay-level-button");
const nextLevelButton = document.querySelector("#next-level-button");
const guideTitle = document.querySelector("#guide-title");
const levelTwoGuide = document.querySelector("#level-two-guide");
const pressureTargetStatus = document.querySelector("#pressure-target-status");
const oxygenTargetStatus = document.querySelector("#oxygen-target-status");
const levelCompleteEyebrow = document.querySelector("#level-complete-eyebrow");
const levelCompleteTitle = document.querySelector("#level-complete-title");
const levelCompleteCopy = document.querySelector("#level-complete-copy");
const levelTitle = document.querySelector("#level-title");
const levelOneSteps = document.querySelector("#level-one-steps");
const gamePanel = document.querySelector(".game-panel");
const levelGuide = document.querySelector("#level-guide");
const initialOxygen = 72;
const levelTimeLimit = 120;
const pressureFailureLimit = 21;
const survivalPointsPerSecond = 2;
const levelTwoOxygenTarget = 40;
const levelTwoPressureRange = { min: 8, max: 11 };

const keys = new Set();
const diver = { x: 0.48, y: 0.59, collisionHalfWidth: 40, collisionHalfHeight: 22, speed: 0.26 };
const supplies = [];
const bubbles = [];
const movingHazards = [
  { x: 0.28, y: 0.32, min: 0.12, max: 0.88, speed: 0.19, direction: 1, axis: "x", radius: 17, phase: 0 },
  { x: 0.78, y: 0.61, min: 0.18, max: 0.9, speed: 0.15, direction: -1, axis: "x", radius: 20, phase: 1.8 },
  { x: 0.48, y: 0.7, min: 0.28, max: 0.78, speed: 0.12, direction: 1, axis: "y", radius: 15, phase: 3.1 }
];
const repairSystems = [
  { x: 0.16, y: 0.48, levelOnePosition: [0.16, 0.48], levelTwoPosition: [0.16, 0.51], name: "HULL SEAL", description: "Hull breach — oxygen leak", repairTime: 3.2, repaired: false },
  { x: 0.53, y: 0.29, levelOnePosition: [0.53, 0.29], levelTwoPosition: [0.53, 0.49], name: "O₂ SCRUBBER", description: "Scrubber fault — oxygen use elevated", repairTime: 2.8, repaired: false },
  { x: 0.9, y: 0.36, levelOnePosition: [0.9, 0.36], levelTwoPosition: [0.91, 0.52], name: "PRESSURE REGULATOR", description: "Regulator fault — hull strain increased", repairTime: 3.6, repaired: false }
];
const obstacles = [
  { x: 0.35, y: 0.51, radius: 28, type: "rock" },
  { x: 0.68, y: 0.39, radius: 23, type: "vent" },
  { x: 0.79, y: 0.73, radius: 38, type: "wreck" }
];
let width = 0;
let height = 0;
let pixelRatio = 1;
let backgroundGradient = null;
let backgroundGlow = null;
let oxygen = initialOxygen;
let pressure = 13;
let elapsed = 0;
let score = 0;
let lastFrame = 0;
let renderFramePending = false;
let gameState = "start";
let supplyCount = 0;
let repairingSystem = null;
let repairProgress = 0;
let tutorialStep = 1;
let currentLevel = 1;
let hazardCooldown = 0;
let hazardNotice = 0;
let obstacleNotice = 0;
let obstacleDamageCooldown = 0;

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  width = bounds.width;
  height = bounds.height;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  backgroundGradient = null;
  backgroundGlow = null;
  seedEnvironment();
  scheduleRender();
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

  const supplyPositions = currentLevel === 2
    ? [[0.27, 0.49], [0.56, 0.51], [0.92, 0.5]]
    : [[0.2, 0.4], [0.52, 0.27], [0.91, 0.48]];
  supplyPositions.forEach(([x, y]) => {
    supplies.push({ x: width * x, y: height * y, collected: false });
  });
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function initializeHud() {
  const pressureRatio = pressure / 21;
  const damagedRegulator = repairSystems.some((system) => system.name === "PRESSURE REGULATOR" && !system.repaired);
  oxygenValue.textContent = `${oxygen}%`;
  oxygenMeter.style.width = `${oxygen}%`;
  pressureValue.textContent = `${pressure.toFixed(1)} ATM`;
  pressureMeter.style.width = `${Math.min(100, pressureRatio * 100)}%`;
  pressureMeter.classList.toggle("warning", (pressureRatio >= 0.75 && pressureRatio < 1) || (damagedRegulator && pressureRatio >= 0.6));
  pressureMeter.classList.toggle("critical", pressureRatio >= 1 || (damagedRegulator && pressureRatio >= 0.85));
  countdownTime.textContent = formatTime(levelTimeLimit);
  suppliesValue.textContent = "00";
  scoreValue.textContent = Math.floor(score).toString().padStart(6, "0");
  depthReadout.textContent = `DEPTH ${Math.round(getDepth())} M`;
}

function getDepth() {
  return Math.max(20, 120 + (diver.y - 0.59) * 400);
}

function getSpriteBounds(x, y, halfWidth, halfHeight) {
  return {
    left: x - halfWidth,
    right: x + halfWidth,
    top: y - halfHeight,
    bottom: y + halfHeight
  };
}

function boundsOverlap(first, second) {
  return first.left <= second.right
    && first.right >= second.left
    && first.top <= second.bottom
    && first.bottom >= second.top;
}

function getSubmarineBounds(x, y, scale) {
  return getSpriteBounds(
    x * width,
    y * height,
    diver.collisionHalfWidth * scale,
    diver.collisionHalfHeight * scale
  );
}

function getObstacleBounds(obstacle, scale) {
  const halfWidth = obstacle.type === "wreck" ? 52 : obstacle.radius;
  const halfHeight = obstacle.type === "wreck" ? 24 : obstacle.radius * 0.68;
  return getSpriteBounds(
    obstacle.x * width,
    obstacle.y * height,
    halfWidth * scale,
    halfHeight * scale
  );
}

function getHazardBounds(hazard, scale) {
  return getSpriteBounds(
    hazard.x * width,
    hazard.y * height,
    hazard.radius * scale,
    (hazard.radius + 20) * scale
  );
}

function getCollisionsAt(x, y, scale) {
  const submarineBounds = getSubmarineBounds(x, y, scale);
  return {
    obstacle: obstacles.some((obstacle) => boundsOverlap(submarineBounds, getObstacleBounds(obstacle, scale))),
    hazard: currentLevel === 2 && movingHazards.some((hazard) => boundsOverlap(submarineBounds, getHazardBounds(hazard, scale)))
  };
}

function updateMovingHazards(delta) {
  if (currentLevel !== 2) return;

  movingHazards.forEach((hazard) => {
    const position = hazard.axis === "x" ? "x" : "y";
    hazard[position] += hazard.direction * hazard.speed * delta;
    if (hazard[position] <= hazard.min || hazard[position] >= hazard.max) {
      hazard[position] = Math.min(hazard.max, Math.max(hazard.min, hazard[position]));
      hazard.direction *= -1;
    }
  });
}

function isWithinLevelTwoTargets() {
  return pressure >= levelTwoPressureRange.min
    && pressure <= levelTwoPressureRange.max
    && oxygen >= levelTwoOxygenTarget;
}

function setLevelComplete() {
  const timeBonus = Math.floor(Math.max(0, levelTimeLimit - elapsed)) * 10;
  score += timeBonus;
  scoreValue.textContent = Math.floor(score).toString().padStart(6, "0");
  gameState = currentLevel === 2 ? "won" : "levelComplete";
  levelCompletePanel.hidden = false;
  nextLevelButton.hidden = currentLevel !== 1;
  levelCompleteEyebrow.textContent = currentLevel === 1 ? "ALL SYSTEMS NOMINAL" : "MISSION COMPLETE";
  levelCompleteTitle.textContent = currentLevel === 1 ? "Level 1 complete" : "You survived the deep";
  levelCompleteCopy.textContent = currentLevel === 1
    ? `You balanced your gauges and repaired the submarine. Time bonus: +${timeBonus}.`
    : `Both levels complete. You held your survival targets and repaired the submarine. Time bonus: +${timeBonus}.`;
  replayLevelButton.textContent = currentLevel === 1 ? "Replay Level 1 ↻" : "Play again ↻";
}

function endGame(reason) {
  gameState = "lost";
  const failureMessages = {
    oxygen: ["Out of oxygen", "The submarine ran out of breathable air."],
    pressure: ["Hull pressure critical", "Pressure exceeded the submarine's safe operating limit."],
    time: ["Time expired", "The mission countdown reached zero."]
  };
  [gameOverTitle.textContent, gameOverCopy.textContent] = failureMessages[reason];
  finalTime.textContent = formatTime(elapsed);
  finalScore.textContent = Math.floor(score).toString().padStart(6, "0");
  gameOverPanel.hidden = false;
}

function update(delta) {
  if (gameState !== "playing") return;

  const activeDelta = Math.min(delta, levelTimeLimit - elapsed);
  elapsed += activeDelta;
  score += activeDelta * survivalPointsPerSecond;
  hazardCooldown = Math.max(0, hazardCooldown - delta);
  hazardNotice = Math.max(0, hazardNotice - delta);
  obstacleNotice = Math.max(0, obstacleNotice - delta);
  obstacleDamageCooldown = Math.max(0, obstacleDamageCooldown - delta);
  updateMovingHazards(delta);

  let dx = 0;
  let dy = 0;
  if (keys.has("arrowleft") || keys.has("a")) dx -= 1;
  if (keys.has("arrowright") || keys.has("d")) dx += 1;
  if (keys.has("arrowup") || keys.has("w")) dy -= 1;
  if (keys.has("arrowdown") || keys.has("s")) dy += 1;

  const magnitude = Math.hypot(dx, dy) || 1;
  const scale = Math.min(width, height) / 600;
  const halfWidth = (diver.collisionHalfWidth * scale) / width;
  const halfHeight = (diver.collisionHalfHeight * scale) / height;
  const nextX = Math.min(1 - halfWidth, Math.max(halfWidth, diver.x + (dx / magnitude) * diver.speed * delta));
  const nextY = Math.min(1 - halfHeight, Math.max(halfHeight, diver.y + (dy / magnitude) * diver.speed * delta));
  let resolvedX = diver.x;
  let resolvedY = diver.y;
  let obstacleCollision = false;
  let hazardCollision = false;

  if (nextX !== diver.x) {
    const horizontalCollisions = getCollisionsAt(nextX, diver.y, scale);
    if (horizontalCollisions.obstacle) {
      obstacleCollision = true;
    } else if (horizontalCollisions.hazard) {
      hazardCollision = true;
    } else {
      resolvedX = nextX;
    }
  }
  if (nextY !== diver.y) {
    const verticalCollisions = getCollisionsAt(resolvedX, nextY, scale);
    if (verticalCollisions.obstacle) {
      obstacleCollision = true;
    } else if (verticalCollisions.hazard) {
      hazardCollision = true;
    } else {
      resolvedY = nextY;
    }
  }

  diver.x = resolvedX;
  diver.y = resolvedY;
  const currentCollisions = getCollisionsAt(diver.x, diver.y, scale);
  hazardCollision = hazardCollision || currentCollisions.hazard;
  obstacleNotice = obstacleCollision ? 0.65 : obstacleNotice;
  if (obstacleCollision && obstacleDamageCooldown === 0) {
    oxygen = Math.max(0, oxygen - 5);
    score = Math.max(0, score - 25);
    obstacleDamageCooldown = 1.25;
    repairingSystem = null;
    repairProgress = 0;
  }
  if (hazardCollision && hazardCooldown === 0) {
    oxygen = Math.max(0, oxygen - 14);
    score = Math.max(0, score - 100);
    hazardCooldown = 1.5;
    hazardNotice = 2.5;
    repairingSystem = null;
    repairProgress = 0;
  }

  const depth = getDepth();
  pressure = 1 + depth / 10;
  const pressureStress = Math.max(0, depth - 180) / 180;
  const damagedHull = repairSystems.some((system) => system.name === "HULL SEAL" && !system.repaired);
  const damagedScrubber = repairSystems.some((system) => system.name === "O₂ SCRUBBER" && !system.repaired);
  const damagedRegulator = repairSystems.some((system) => system.name === "PRESSURE REGULATOR" && !system.repaired);
  const levelDrain = currentLevel === 2 ? 1.35 : 1;
  const oxygenDrain = 1.15 * levelDrain * (1 + pressureStress * (damagedRegulator ? 1.8 : 0.6)) * (damagedHull ? 1.5 : 1) * (damagedScrubber ? 1.35 : 1);
  oxygen = Math.max(0, oxygen - delta * oxygenDrain);

  const diverX = diver.x * width;
  const diverY = diver.y * height;
  supplies.forEach((supply) => {
    if (!supply.collected && Math.hypot(diverX - supply.x, diverY - supply.y) < 27) {
      supply.collected = true;
      supplyCount += 1;
      oxygen = Math.min(100, oxygen + 18);
      score += 100;
    }
  });

  if (tutorialStep === 1 && supplyCount > 0 && depth <= 100) {
    tutorialStep = 2;
  }

  const nearbySystem = repairSystems
    .filter((system) => !system.repaired)
    .map((system) => ({
      system,
      distance: Math.hypot(diverX - system.x * width, diverY - system.y * height)
    }))
    .filter(({ distance }) => distance < 78)
    .sort((a, b) => a.distance - b.distance)[0];
  const targetsMet = currentLevel === 1 || isWithinLevelTwoTargets();
  if (nearbySystem && keys.has("e") && targetsMet) {
    if (repairingSystem !== nearbySystem.system) {
      repairingSystem = nearbySystem.system;
      repairProgress = 0;
    }
    const repairDuration = repairingSystem.repairTime * (currentLevel === 2 ? 1.25 : 1);
    repairProgress = Math.min(1, repairProgress + delta / repairDuration);
    if (repairProgress === 1) {
      repairingSystem.repaired = true;
      score += 250;
      repairingSystem = null;
      repairProgress = 0;
    }
  } else {
    repairingSystem = null;
    repairProgress = 0;
  }

  const timeRemaining = Math.max(0, levelTimeLimit - elapsed);
  if (oxygen === 0) {
    endGame("oxygen");
  } else if (pressure >= pressureFailureLimit) {
    endGame("pressure");
  } else if (timeRemaining === 0) {
    endGame("time");
  }

  const damagedCount = repairSystems.filter((system) => !system.repaired).length;
  const repairedCount = repairSystems.length - damagedCount;
  const pressureRatio = pressure / 21;
  oxygenMeter.style.width = `${oxygen}%`;
  oxygenMeter.classList.toggle("low", oxygen < 30);
  oxygenMeter.classList.toggle("target-low", currentLevel === 2 && oxygen >= 30 && oxygen < levelTwoOxygenTarget);
  oxygenValue.textContent = `${Math.ceil(oxygen)}%`;
  pressureMeter.style.width = `${Math.min(100, pressureRatio * 100)}%`;
  pressureMeter.classList.toggle("warning", (pressureRatio >= 0.75 && pressureRatio < 1) || (damagedRegulator && pressureRatio >= 0.6));
  pressureMeter.classList.toggle("critical", pressureRatio >= 1 || (damagedRegulator && pressureRatio >= 0.85));
  pressureValue.textContent = `${pressure.toFixed(1)} ATM`;
  countdownTime.textContent = formatTime(Math.ceil(timeRemaining));
  countdownTime.classList.toggle("urgent", timeRemaining <= 15);
  suppliesValue.textContent = supplyCount.toString().padStart(2, "0");
  scoreValue.textContent = Math.floor(score).toString().padStart(6, "0");
  depthReadout.textContent = `DEPTH ${Math.round(depth)} M`;
  repairCount.textContent = damagedCount === 0 ? "ALL SYSTEMS ONLINE" : `${damagedCount} SYSTEM${damagedCount === 1 ? "" : "S"} OFFLINE`;
  repairCount.classList.toggle("systems-online", damagedCount === 0);
  stepOneProgress.textContent = `CACHE ${Math.min(supplyCount, 1)}/1 • ${pressure.toFixed(1)} / 11 ATM`;
  stepOneProgress.setAttribute("aria-label", `${supplyCount > 0 ? "Oxygen cache collected" : "Oxygen cache needed"}; current pressure ${pressure.toFixed(1)} atmospheres, target 11 atmospheres`);
  levelStepOne.classList.toggle("complete", tutorialStep > 1);
  levelStepOne.classList.toggle("active", tutorialStep === 1);
  levelStepTwo.classList.toggle("active", tutorialStep === 2);
  stepTwoProgress.textContent = `SYSTEMS ${repairedCount}/3 REPAIRED`;
  if (currentLevel === 2) {
    const pressureTargetMet = pressure >= levelTwoPressureRange.min && pressure <= levelTwoPressureRange.max;
    pressureTargetStatus.textContent = pressureTargetMet ? "IN RANGE" : pressure < levelTwoPressureRange.min ? "TOO SHALLOW" : "TOO DEEP";
    pressureTargetStatus.classList.toggle("in-range", pressureTargetMet);
    oxygenTargetStatus.textContent = oxygen >= levelTwoOxygenTarget ? "IN RANGE" : "LOW";
    oxygenTargetStatus.classList.toggle("in-range", oxygen >= levelTwoOxygenTarget);
  }
  repairMeterFill.style.width = `${repairProgress * 100}%`;
  if (hazardNotice > 0) {
    repairTarget.textContent = "HAZARD IMPACT";
    repairStatus.textContent = "−14% O₂ • repair interrupted";
    repairHint.textContent = `EVADE • ${hazardCooldown.toFixed(1)}s SHIELD`;
  } else if (obstacleNotice > 0) {
    repairTarget.textContent = "OBSTACLE BLOCKED";
    repairStatus.textContent = "Hull impact • oxygen lost; route around it.";
    repairHint.textContent = "MOVEMENT BLOCKED";
  } else if (repairingSystem) {
    repairTarget.textContent = repairingSystem.name;
    repairStatus.textContent = `Repairing ${Math.round(repairProgress * 100)}%`;
    repairHint.textContent = "KEEP HOLDING E";
  } else if (nearbySystem) {
    repairTarget.textContent = nearbySystem.system.name;
    if (!targetsMet) {
      repairStatus.textContent = currentLevel === 2 && oxygen < levelTwoOxygenTarget
        ? `Oxygen below ${levelTwoOxygenTarget}% target; find a cache.`
        : `Hold pressure between ${levelTwoPressureRange.min}–${levelTwoPressureRange.max} ATM.`;
      repairHint.textContent = "BOTH TARGETS REQUIRED";
    } else {
      repairStatus.textContent = nearbySystem.system.description;
      repairHint.textContent = "HOLD E TO REPAIR";
    }
  } else {
    repairTarget.textContent = damagedCount ? "SCAN FOR DAMAGE" : "SUBMARINE STABLE";
    repairStatus.textContent = damagedCount
      ? currentLevel === 2 && !targetsMet
        ? oxygen < levelTwoOxygenTarget
          ? `Collect oxygen to reach ${levelTwoOxygenTarget}% or more.`
          : `Adjust depth to ${levelTwoPressureRange.min}–${levelTwoPressureRange.max} ATM.`
        : "Swim to a marked system to inspect it."
      : "All damaged components repaired.";
    repairHint.textContent = damagedCount ? currentLevel === 2 ? "AVOID MOVING HAZARDS" : "FOLLOW THE AMBER MARKERS" : "SYSTEMS NOMINAL";
  }

  levelOneSteps.hidden = currentLevel === 2;
  levelTwoGuide.hidden = currentLevel !== 2;
  levelGuide.setAttribute("aria-label", `Level ${currentLevel} objectives`);
  guideTitle.textContent = currentLevel === 2 ? "LEVEL 2 • PRESSURE RUN" : "LEVEL 1 • FIELD GUIDE";
  levelTitle.textContent = currentLevel === 2 ? "LEVEL 2 • THE TRENCH" : "LEVEL 1 • THE ABYSS";
  if (gameState === "playing" && currentLevel === 1 && tutorialStep === 2 && damagedCount === 0 && oxygen > 0) {
    setLevelComplete();
  }
  if (gameState === "playing" && currentLevel === 2 && damagedCount === 0 && targetsMet && oxygen > 0) {
    setLevelComplete();
  }
}

function drawBackground(time) {
  if (!backgroundGradient) {
    backgroundGradient = context.createLinearGradient(0, 0, 0, height);
    backgroundGradient.addColorStop(0, "#0a3446");
    backgroundGradient.addColorStop(0.42, "#062638");
    backgroundGradient.addColorStop(1, "#020c18");
  }
  context.fillStyle = backgroundGradient;
  context.fillRect(0, 0, width, height);

  if (!backgroundGlow) {
    backgroundGlow = context.createRadialGradient(width * 0.51, height * 0.04, 0, width * 0.51, height * 0.12, width * 0.65);
    backgroundGlow.addColorStop(0, "rgba(103, 205, 198, 0.19)");
    backgroundGlow.addColorStop(1, "rgba(31, 110, 125, 0)");
  }
  context.fillStyle = backgroundGlow;
  context.fillRect(0, 0, width, height);

  context.save();
  context.globalAlpha = 0.075;
  context.fillStyle = "#b9eee0";
  for (let i = 0; i < 6; i += 1) {
    const startX = width * (0.16 + i * 0.14);
    const sway = Math.sin(time * 0.0002 + i) * 18;
    context.beginPath();
    context.moveTo(startX, 0);
    context.lineTo(startX + width * 0.035, 0);
    context.lineTo(startX + width * 0.2 + sway, height * 0.72);
    context.lineTo(startX + width * 0.12 + sway, height * 0.72);
    context.closePath();
    context.fill();
  }

  context.globalAlpha = 0.34;
  context.fillStyle = "#0a2737";
  context.beginPath();
  context.moveTo(0, height * 0.76);
  for (let x = 0; x <= width + 18; x += 18) {
    context.lineTo(x, height * 0.76 + Math.sin(x * 0.009) * 18 + Math.cos(x * 0.021) * 9);
  }
  context.lineTo(width, height);
  context.lineTo(0, height);
  context.closePath();
  context.fill();

  context.globalAlpha = 0.76;
  context.fillStyle = "#03111c";
  context.beginPath();
  context.moveTo(0, height * 0.9);
  for (let x = 0; x <= width + 14; x += 14) {
    context.lineTo(x, height * 0.9 + Math.sin(x * 0.016) * 9 + Math.cos(x * 0.037) * 5);
  }
  context.lineTo(width, height);
  context.lineTo(0, height);
  context.closePath();
  context.fill();

  for (let i = 0; i < 7; i += 1) {
    const x = width * (0.06 + i * 0.15);
    const baseY = height * (0.91 + Math.sin(i * 5) * 0.015);
    for (let frond = 0; frond < 3; frond += 1) {
      const bend = Math.sin(time * 0.0007 + i + frond) * 7;
      context.beginPath();
      context.moveTo(x + (frond - 1) * 6, baseY + 5);
      context.quadraticCurveTo(x + bend + (frond - 1) * 12, baseY - 18, x + bend * 1.5 + (frond - 1) * 9, baseY - 38 - frond * 4);
      context.lineWidth = 2;
      context.strokeStyle = "rgba(35, 122, 112, 0.65)";
      context.stroke();
    }
  }
  context.restore();
}

function drawObstacles() {
  const scale = Math.min(width, height) / 600;
  obstacles.forEach((obstacle, index) => {
    const x = obstacle.x * width;
    const y = obstacle.y * height;
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);

    if (obstacle.type === "wreck") {
      context.rotate(-0.12);
      context.fillStyle = "rgba(2, 14, 23, 0.88)";
      context.beginPath();
      context.ellipse(0, 0, 39, 13, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(-33, 0);
      context.lineTo(-49, -10);
      context.lineTo(-47, 10);
      context.closePath();
      context.fill();
      context.fillRect(-5, -18, 12, 7);
      context.fillStyle = "rgba(57, 118, 119, 0.52)";
      context.beginPath();
      context.ellipse(19, -1, 5, 3, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.ellipse(5, -1, 4, 3, 0, 0, Math.PI * 2);
      context.fill();
    } else {
      const radius = obstacle.radius;
      context.fillStyle = obstacle.type === "vent" ? "#101f28" : "#101c27";
      context.beginPath();
      context.moveTo(-radius, radius * 0.48);
      context.lineTo(-radius * 0.75, -radius * 0.08);
      context.lineTo(-radius * 0.28, -radius * 0.67);
      context.lineTo(radius * 0.12, -radius * 0.5);
      context.lineTo(radius * 0.68, -radius * 0.35);
      context.lineTo(radius, radius * 0.5);
      context.closePath();
      context.fill();
      context.fillStyle = "rgba(65, 123, 123, 0.35)";
      context.fillRect(-radius * 0.48, radius * 0.02, radius * 0.42, 2);
      if (obstacle.type === "vent") {
        context.fillStyle = "rgba(103, 207, 183, 0.45)";
        context.beginPath();
        context.ellipse(0, -radius * 0.5, 5, 2, 0, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.restore();
  });
}

function drawMovingHazards(time) {
  if (currentLevel !== 2) return;

  const scale = Math.min(width, height) / 600;
  movingHazards.forEach((hazard) => {
    const x = hazard.x * width;
    const y = hazard.y * height + Math.sin(time * 0.003 + hazard.phase) * 4 * scale;
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.shadowColor = "rgba(255, 104, 120, 0.9)";
    context.shadowBlur = 15;
    context.fillStyle = "rgba(255, 105, 121, 0.18)";
    context.strokeStyle = "rgba(255, 150, 154, 0.9)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(0, 0, hazard.radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = "#ffb1a7";
    context.beginPath();
    context.arc(0, 0, 4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "rgba(255, 137, 147, 0.8)";
    context.lineWidth = 2;
    for (let tentacle = -1; tentacle <= 1; tentacle += 1) {
      const offset = tentacle * 7;
      context.beginPath();
      context.moveTo(offset, hazard.radius - 1);
      context.quadraticCurveTo(offset + Math.sin(time * 0.004 + tentacle + hazard.phase) * 4, hazard.radius + 8, offset + 2, hazard.radius + 15);
      context.stroke();
    }
    context.restore();
  });
}

function drawRepairSystems(time) {
  const scale = Math.min(width, height) / 600;
  repairSystems.forEach((system) => {
    if (system.repaired) return;
    const x = system.x * width;
    const y = system.y * height;
    const pulse = 0.72 + Math.sin(time * 0.005) * 0.2;
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.globalAlpha = pulse;
    context.strokeStyle = "#ffb56f";
    context.fillStyle = "rgba(255, 164, 92, 0.15)";
    context.lineWidth = 1.5;
    context.shadowColor = "#ff9d59";
    context.shadowBlur = 12;
    context.beginPath();
    context.arc(0, 0, 13, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.shadowBlur = 0;
    context.beginPath();
    context.moveTo(-5, 0);
    context.lineTo(5, 0);
    context.moveTo(0, -5);
    context.lineTo(0, 5);
    context.stroke();
    context.globalAlpha = 0.9;
    context.fillStyle = "#f3d9bd";
    context.font = "8px monospace";
    context.textAlign = "center";
    context.textBaseline = "top";
    context.fillText(system.name, 0, 18);
    context.restore();
  });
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
  const scale = Math.min(width, height) / 600;

  context.save();
  context.translate(x, y);
  context.scale(facingLeft ? -1 : 1, 1);
  context.scale(scale, scale);
  context.shadowColor = "rgba(2, 12, 20, 0.6)";
  context.shadowBlur = 18;

  context.fillStyle = "#071923";
  context.beginPath();
  context.ellipse(-29, 1, 11, 5, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#76e5cf";
  context.beginPath();
  context.ellipse(-30, 1, 4, 2, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#b8d9d4";
  context.beginPath();
  context.ellipse(0, 2, 29, 13, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#28515a";
  context.beginPath();
  context.moveTo(-8, -9);
  context.lineTo(-2, -19);
  context.lineTo(12, -19);
  context.lineTo(17, -9);
  context.fill();
  context.fillStyle = "#0c313e";
  context.beginPath();
  context.ellipse(13, 1, 9, 8, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgba(103, 226, 218, 0.9)";
  context.beginPath();
  context.ellipse(15, 0, 5, 5, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#7de2cb";
  context.fillRect(3, -18, 3, 9);
  context.fillRect(1, -18, 7, 2);
  context.strokeStyle = "#d8eee0";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(-18, 1);
  context.lineTo(25, 1);
  context.stroke();
  context.restore();
}

function render(time) {
  renderFramePending = false;
  const delta = Math.min((time - lastFrame) / 1000 || 0, 0.05);
  lastFrame = time;
  update(delta);
  drawBackground(time);
  drawObstacles();
  drawMovingHazards(time);
  drawRepairSystems(time);
  drawBubbles(delta);
  drawSupplies(time);
  drawDiver(time);
  if (gameState === "playing") scheduleRender();
}

function scheduleRender() {
  if (renderFramePending) return;
  renderFramePending = true;
  window.requestAnimationFrame(render);
}

function resetLevel(preserveScore = false) {
  oxygen = currentLevel === 2 ? 78 : initialOxygen;
  elapsed = 0;
  if (!preserveScore) score = 0;
  supplyCount = 0;
  diver.x = currentLevel === 2 ? 0.11 : 0.48;
  diver.y = currentLevel === 2 ? 0.5025 : 0.59;
  const depth = getDepth();
  pressure = 1 + depth / 10;
  repairSystems.forEach((system) => {
    system.repaired = false;
    [system.x, system.y] = currentLevel === 2 ? system.levelTwoPosition : system.levelOnePosition;
  });
  movingHazards.forEach((hazard) => {
    hazard.x = hazard.startX;
    hazard.y = hazard.startY;
    hazard.direction = hazard.startDirection;
  });
  repairingSystem = null;
  repairProgress = 0;
  tutorialStep = currentLevel === 2 ? 2 : 1;
  hazardCooldown = 0;
  hazardNotice = 0;
  obstacleNotice = 0;
  obstacleDamageCooldown = 0;
  keys.clear();
  levelOneSteps.hidden = currentLevel === 2;
  levelTwoGuide.hidden = currentLevel !== 2;
  guideTitle.textContent = currentLevel === 2 ? "LEVEL 2 • PRESSURE RUN" : "LEVEL 1 • FIELD GUIDE";
  levelTitle.textContent = currentLevel === 2 ? "LEVEL 2 • THE TRENCH" : "LEVEL 1 • THE ABYSS";
  levelGuide.setAttribute("aria-label", `Level ${currentLevel} objectives`);
  gamePanel.classList.toggle("level-two-active", currentLevel === 2);
  gameState = "playing";
  startScreen.hidden = true;
  gameOverPanel.hidden = true;
  levelCompletePanel.hidden = true;
  oxygenValue.textContent = `${oxygen}%`;
  pressureValue.textContent = `${pressure.toFixed(1)} ATM`;
  countdownTime.textContent = formatTime(levelTimeLimit);
  countdownTime.classList.remove("urgent");
  oxygenMeter.style.width = `${oxygen}%`;
  oxygenMeter.classList.toggle("low", oxygen < 30);
  oxygenMeter.classList.toggle("target-low", currentLevel === 2 && oxygen >= 30 && oxygen < levelTwoOxygenTarget);
  const pressureRatio = pressure / 21;
  const damagedRegulator = repairSystems.some((system) => system.name === "PRESSURE REGULATOR" && !system.repaired);
  pressureMeter.style.width = `${Math.min(100, pressureRatio * 100)}%`;
  pressureMeter.classList.toggle("warning", (pressureRatio >= 0.75 && pressureRatio < 1) || (damagedRegulator && pressureRatio >= 0.6));
  pressureMeter.classList.toggle("critical", pressureRatio >= 1 || (damagedRegulator && pressureRatio >= 0.85));
  suppliesValue.textContent = "00";
  scoreValue.textContent = Math.floor(score).toString().padStart(6, "0");
  depthReadout.textContent = `DEPTH ${Math.round(depth)} M`;
  repairCount.textContent = "3 SYSTEMS OFFLINE";
  repairCount.classList.remove("systems-online");
  repairTarget.textContent = "SCAN FOR DAMAGE";
  repairStatus.textContent = "Swim to a marked system to inspect it.";
  repairHint.textContent = currentLevel === 2 ? "AVOID MOVING HAZARDS" : "FOLLOW THE AMBER MARKERS";
  repairMeterFill.style.width = "0%";
  stepOneProgress.textContent = `CACHE 0/1 • ${pressure.toFixed(1)} / 11 ATM`;
  stepOneProgress.setAttribute("aria-label", `Oxygen cache needed; current pressure ${pressure.toFixed(1)} atmospheres, target 11 atmospheres`);
  stepTwoProgress.textContent = "SYSTEMS 0/3 REPAIRED";
  levelStepOne.classList.toggle("active", currentLevel === 1);
  levelStepOne.classList.remove("complete");
  levelStepTwo.classList.toggle("active", currentLevel === 1);
  const pressureTargetMet = pressure >= levelTwoPressureRange.min && pressure <= levelTwoPressureRange.max;
  pressureTargetStatus.textContent = pressureTargetMet ? "IN RANGE" : pressure < levelTwoPressureRange.min ? "TOO SHALLOW" : "TOO DEEP";
  pressureTargetStatus.classList.toggle("in-range", pressureTargetMet);
  oxygenTargetStatus.textContent = oxygen >= levelTwoOxygenTarget ? "IN RANGE" : "LOW";
  oxygenTargetStatus.classList.toggle("in-range", oxygen >= levelTwoOxygenTarget);
  seedEnvironment();
  scheduleRender();
}

function startNewGame() {
  currentLevel = 1;
  resetLevel();
}

function beginGame() {
  if (gameState === "start") startNewGame();
}

function replayCompletedLevel() {
  if (gameState === "won") {
    startNewGame();
  } else if (gameState === "levelComplete") {
    resetLevel();
  }
}

function startLevelTwo() {
  if (gameState !== "levelComplete" || currentLevel !== 1) return;
  currentLevel = 2;
  resetLevel(true);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "e"].includes(key)) {
    event.preventDefault();
  }
  keys.add(key);
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());
startGameButton.addEventListener("click", beginGame);
restartButton.addEventListener("click", startNewGame);
replayLevelButton.addEventListener("click", replayCompletedLevel);
nextLevelButton.addEventListener("click", startLevelTwo);

movingHazards.forEach((hazard) => {
  hazard.startX = hazard.x;
  hazard.startY = hazard.y;
  hazard.startDirection = hazard.direction;
});
initializeHud();
resizeCanvas();
