const app = document.getElementById("app");
const controlPanel = document.getElementById("controlPanel");
const menuToggle = document.getElementById("menuToggle");
const minimizeButton = document.getElementById("minimizeButton");
const toggleButton = document.getElementById("toggleButton");
const fullscreenButton = document.getElementById("fullscreenButton");
const flameColorInput = document.getElementById("flameColor");
const shadowColorInput = document.getElementById("shadowColor");
const speedInput = document.getElementById("speed");
const intensityInput = document.getElementById("intensity");
const glowSizeInput = document.getElementById("glowSize");
const speedValue = document.getElementById("speedValue");
const intensityValue = document.getElementById("intensityValue");
const glowValue = document.getElementById("glowValue");

let isRunning = false;
let animationFrameId = null;
let lastTimestamp = 0;
let jitter = 0;
let jitterTarget = 0;
let nextJitterAt = 0;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function collapsePanel() {
  app.classList.add("panel-collapsed");
  menuToggle.hidden = false;
  menuToggle.setAttribute("aria-expanded", "false");
  controlPanel.setAttribute("aria-hidden", "true");
  menuToggle.focus();
}

function expandPanel() {
  app.classList.remove("panel-collapsed");
  menuToggle.hidden = true;
  menuToggle.setAttribute("aria-expanded", "true");
  controlPanel.removeAttribute("aria-hidden");
  minimizeButton.focus();
}

function applyPalette() {
  document.documentElement.style.setProperty("--flame-color", flameColorInput.value);
  document.documentElement.style.setProperty("--shadow-color", shadowColorInput.value);
  document.documentElement.style.setProperty("--accent", flameColorInput.value);
}

function updateLabels() {
  speedValue.textContent = Number(speedInput.value).toFixed(1);
  intensityValue.textContent = Number(intensityInput.value).toFixed(2);
  glowValue.textContent = String(Math.round(Number(glowSizeInput.value)));
  document.documentElement.style.setProperty("--glow-size", `${glowSizeInput.value}%`);
}

function resetVisualState() {
  document.documentElement.style.setProperty("--screen-brightness", "0.86");
  document.documentElement.style.setProperty("--glow-opacity", "0.72");
  document.documentElement.style.setProperty("--halo-opacity", "0.38");
  document.documentElement.style.setProperty("--core-scale", "1");
  document.documentElement.style.setProperty("--drift-x", "0px");
  document.documentElement.style.setProperty("--drift-y", "0px");
}

function animate(timestamp) {
  if (!isRunning) {
    return;
  }

  if (!lastTimestamp) {
    lastTimestamp = timestamp;
  }

  const dt = timestamp - lastTimestamp;
  lastTimestamp = timestamp;

  const speed = Number(speedInput.value);
  const intensity = Number(intensityInput.value);
  const time = timestamp / 1000;

  if (timestamp >= nextJitterAt) {
    jitterTarget = (Math.random() * 2 - 1) * intensity;
    nextJitterAt = timestamp + 90 + Math.random() * (220 / speed);
  }

  const smoothing = clamp((dt / 1000) * (5 + speed * 2.4), 0, 1);
  jitter += (jitterTarget - jitter) * smoothing;

  const rhythm =
    Math.sin(time * speed * 1.6) * 0.12 +
    Math.sin(time * speed * 2.8 + 1.2) * 0.07 +
    Math.sin(time * speed * 5.1 + 2.4) * 0.03;

  const flicker = clamp(0.84 + rhythm * intensity + jitter * 0.16, 0.48, 1.18);
  const glowOpacity = clamp(0.44 + flicker * 0.34, 0.34, 0.9);
  const haloOpacity = clamp(0.18 + flicker * 0.26, 0.12, 0.54);
  const scale = clamp(0.94 + flicker * 0.09, 0.92, 1.08);
  const driftX = Math.sin(time * speed * 1.15 + jitter * 1.8) * (10 + intensity * 18);
  const driftY = Math.cos(time * speed * 0.92 + 0.8) * (8 + intensity * 14);
  const brightness = clamp(0.66 + flicker * 0.28, 0.58, 1.02);

  document.documentElement.style.setProperty("--screen-brightness", brightness.toFixed(3));
  document.documentElement.style.setProperty("--glow-opacity", glowOpacity.toFixed(3));
  document.documentElement.style.setProperty("--halo-opacity", haloOpacity.toFixed(3));
  document.documentElement.style.setProperty("--core-scale", scale.toFixed(3));
  document.documentElement.style.setProperty("--drift-x", `${driftX.toFixed(1)}px`);
  document.documentElement.style.setProperty("--drift-y", `${driftY.toFixed(1)}px`);

  animationFrameId = window.requestAnimationFrame(animate);
}

function startFlicker() {
  if (isRunning) {
    return;
  }

  isRunning = true;
  toggleButton.textContent = "Pause";
  lastTimestamp = 0;
  nextJitterAt = 0;
  animationFrameId = window.requestAnimationFrame(animate);
}

function stopFlicker() {
  if (animationFrameId) {
    window.cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }

  isRunning = false;
  toggleButton.textContent = "Start";
  resetVisualState();
}

function toggleFlicker() {
  if (isRunning) {
    stopFlicker();
    return;
  }

  startFlicker();
  collapsePanel();
}

async function toggleFullscreen() {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
    return;
  }

  await document.documentElement.requestFullscreen();
  collapsePanel();
}

flameColorInput.addEventListener("input", applyPalette);
shadowColorInput.addEventListener("input", applyPalette);
speedInput.addEventListener("input", updateLabels);
intensityInput.addEventListener("input", updateLabels);
glowSizeInput.addEventListener("input", updateLabels);
toggleButton.addEventListener("click", toggleFlicker);
menuToggle.addEventListener("click", expandPanel);
minimizeButton.addEventListener("click", collapsePanel);
fullscreenButton.addEventListener("click", () => {
  toggleFullscreen().catch(() => {
    window.alert("Fullscreen に切り替えられませんでした。ブラウザ設定を確認してください。");
  });
});

updateLabels();
applyPalette();
resetVisualState();

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get("autostart") === "1") {
  startFlicker();
  collapsePanel();
}
