import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createEnvironment } from './environment.js';
import { createTurbines } from './turbine.js';
import { createMonochord, COMPONENT_INFO } from './monochord.js';

// Scene & Renderer
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b10);
scene.fog = new THREE.FogExp2(0x070b10, 0.022);

const camera = new THREE.PerspectiveCamera(
  52,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
camera.position.set(0, 9.5, 19.5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 1.5, 0);
controls.maxPolarAngle = Math.PI / 2 - 0.02;

// Industrial Lighting
const ambientLight = new THREE.AmbientLight(0x334155, 1.1);
scene.add(ambientLight);

const mainSpot = new THREE.DirectionalLight(0xfef3c7, 2.2);
mainSpot.position.set(8, 18, 12);
mainSpot.castShadow = true;
mainSpot.shadow.mapSize.set(2048, 2048);
scene.add(mainSpot);

// Cool cyan water-bounce light from below
const waterLight = new THREE.PointLight(0x38bdf8, 3.5, 30);
waterLight.position.set(0, -1.5, -2);
scene.add(waterLight);

// Warm amber industrial work light over the monochord
const monoLight = new THREE.PointLight(0xf59e0b, 2.8, 18);
monoLight.position.set(0, 6.5, 5.5);
scene.add(monoLight);

// Build Scene Modules
const env = createEnvironment(scene);
const turbines = createTurbines(scene);
const assemblies = [
  createMonochord(scene, { position: [0, 2.4, 5.2], rotationY: 0 }),
  createMonochord(scene, { position: [-13.5, 2.4, -2.0], rotationY: Math.PI / 2 }),
  createMonochord(scene, { position: [13.5, 2.4, -2.0], rotationY: -Math.PI / 2 }),
];
let activeAsmIdx = 0;
let monochord = assemblies[0];

// State
let bridgeRatio = 0.35; // Start offset so player solves the 1:2 challenge
let flowRate = 0.65;
const baseFreq = 110.0; // A2 fundamental

monochord.setBridgeRatio(bridgeRatio);

// Web Audio API Pluck Synthesizer
let audioCtx = null;
function playPluck(freq) {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.28, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 1.65);
}

// UI Elements
const bridgeSlider = document.getElementById('bridge-slider');
const bridgeLeftBtn = document.getElementById('bridge-left-btn');
const bridgeRightBtn = document.getElementById('bridge-right-btn');
const flowSlider = document.getElementById('flow-slider');
const pluckBtn = document.getElementById('pluck-btn');
const ratioReadout = document.getElementById('ratio-readout');
const flowReadout = document.getElementById('flow-readout');
const freqReadout = document.getElementById('freq-readout');
const lenReadout = document.getElementById('len-readout');
const rpmReadout = document.getElementById('rpm-readout');
const ratioBtns = document.querySelectorAll('.ratio-btn');
const camBtns = document.querySelectorAll('.cam-btn');
const inspTitle = document.getElementById('insp-title');
const inspDesc = document.getElementById('insp-desc');
const challengeBox = document.getElementById('challenge-box');
const puzzleNumEl = document.getElementById('puzzle-num');
const targetNameEl = document.getElementById('target-name');
const scoreReadoutEl = document.getElementById('score-readout');
const challengeStatusEl = document.getElementById('challenge-status');
const torqueReadoutEl = document.getElementById('torque-readout');
const torqueFillEl = document.getElementById('torque-fill');
const fogReadoutEl = document.getElementById('fog-readout');
const stabilizeBtn = document.getElementById('stabilize-btn');
const verifyBtn = document.getElementById('verify-btn');
let currentTorque = 0.48;
let currentVisibility = 1.0;
let isSpikeActive = false;
let nextSpikeTime = 6.0;

function triggerSpike() {
  isSpikeActive = true;
  stabilizeBtn.disabled = false;
  stabilizeBtn.textContent = 'STABILIZE INSTRUMENT (SPACE)';
  stabilizeBtn.classList.add('primary-btn');
}

function stabilizeInstrument() {
  if (!isSpikeActive) return;
  isSpikeActive = false;
  stabilizeBtn.disabled = true;
  stabilizeBtn.textContent = 'STABILIZED';
  stabilizeBtn.classList.remove('primary-btn');
  nextSpikeTime = clock.getElapsedTime() + 10.0;
}

const asmBtns = document.querySelectorAll('.asm-btn');
const asmCameras = [
  { pos: [0, 5.8, 12.2], target: [0, 3.1, 5.2] },
  { pos: [-7.0, 5.8, -2.0], target: [-13.5, 3.1, -2.0] },
  { pos: [7.0, 5.8, -2.0], target: [13.5, 3.1, -2.0] },
];

asmBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeAsmIdx = parseInt(btn.dataset.asm, 10);
    monochord = assemblies[activeAsmIdx];
    asmBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const cam = asmCameras[activeAsmIdx];
    camera.position.set(...cam.pos);
    controls.target.set(...cam.target);
    bridgeRatio = monochord.setActiveString(challengeIdx);
    bridgeSlider.value = bridgeRatio;
    updateTelemetry();
  });
});

const stringBtns = document.querySelectorAll('.string-btn');

function selectString(idx) {
  stringBtns.forEach((b) => b.classList.remove('active'));
  if (stringBtns[idx]) stringBtns[idx].classList.add('active');
  bridgeRatio = monochord.setActiveString(idx);
  bridgeSlider.value = bridgeRatio;
  challengeIdx = idx;
  loadChallenge(idx);
  updateTelemetry();
}

stringBtns.forEach((btn) => {
  btn.addEventListener('click', () => selectString(parseInt(btn.dataset.str, 10)));
});

window.addEventListener('keydown', (e) => {
  if (e.key === '1' || e.key === '2' || e.key === '3') {
    selectString(parseInt(e.key, 10) - 1);
  }
});

stabilizeBtn.addEventListener('click', stabilizeInstrument);
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && isSpikeActive) {
    e.preventDefault();
    stabilizeInstrument();
  }
});
const nextChallengeBtn = document.getElementById('next-challenge-btn');

const CHALLENGES = [
  { ratio: 0.5, name: '1 : 2 (Octave)' },
  { ratio: 0.6667, name: '2 : 3 (Fifth)' },
  { ratio: 0.75, name: '3 : 4 (Fourth)' },
];
let challengeIdx = 0;
let totalScore = 0;
let puzzleSolved = false;
const solvedStrings = [false, false, false];

function loadChallenge(idx) {
  const c = CHALLENGES[idx];
  puzzleSolved = solvedStrings[idx];
  challengeBox.classList.toggle('solved', puzzleSolved);
  puzzleNumEl.textContent = `S${idx + 1}/3`;
  targetNameEl.textContent = c.name;
  scoreReadoutEl.textContent = `SCORE: ${totalScore}`;
  challengeStatusEl.innerHTML = puzzleSolved
    ? `<strong>String ${idx + 1} Locked!</strong> Select another string (<code>1-3</code>) to continue.`
    : `Move String ${idx + 1} bridge to <code>${c.ratio.toFixed(3)} L</code> (&plusmn;0.015 L) and press <strong>Verify Ratio</strong>.`;
  verifyBtn.style.display = puzzleSolved ? 'none' : 'inline-block';
  nextChallengeBtn.style.display = 'none';
}

verifyBtn.addEventListener('click', () => {
  if (puzzleSolved) return;
  const target = CHALLENGES[challengeIdx];
  const diff = bridgeRatio - target.ratio;
  const absDiff = Math.abs(diff);

  if (absDiff <= 0.015) {
    puzzleSolved = true;
    solvedStrings[challengeIdx] = true;
    const accuracy = Math.round(Math.max(70, 100 - (absDiff / 0.015) * 30));
    const visBonus = currentVisibility >= 0.5 ? 50 : currentVisibility >= 0.35 ? 25 : 0;
    const earned = accuracy + visBonus;
    totalScore += earned;
    scoreReadoutEl.textContent = `SCORE: ${totalScore}`;
    challengeBox.classList.add('solved');
    monochord.pluck();
    playPluck(baseFreq / bridgeRatio);

    const allSolved = solvedStrings.every(Boolean);
    const bonusText = visBonus > 0 ? ` (+${visBonus} Fog Bonus!)` : '';
    if (allSolved) {
      challengeStatusEl.innerHTML = `<strong>Level 2 Complete!</strong> All 3 strings locked! Final Score: <code>${totalScore}</code>${bonusText}`;
      verifyBtn.style.display = 'none';
      nextChallengeBtn.textContent = 'PLAY AGAIN';
      nextChallengeBtn.style.display = 'inline-block';
    } else {
      challengeStatusEl.innerHTML = `<strong>String ${challengeIdx + 1} Locked!</strong> +${earned} pts${bonusText}. Switch to another string (<code>1-3</code>).`;
      verifyBtn.style.display = 'none';
    }
  } else {
    const dir = diff > 0 ? 'left (shorter)' : 'right (longer)';
    challengeStatusEl.innerHTML = `Off by <code>${absDiff.toFixed(3)} L</code> — move the bridge <strong>${dir}</strong> toward <code>${target.ratio.toFixed(3)} L</code>.`;
  }
});

nextChallengeBtn.addEventListener('click', () => {
  solvedStrings.fill(false);
  totalScore = 0;
  selectString(0);
});

loadChallenge(0);

// Raycaster for Phase 2 Monochord Component Inspection
const raycaster = new THREE.Raycaster();
raycaster.params.Line.threshold = 0.25;
const pointer = new THREE.Vector2();
let hoveredId = null;
let selectedId = null;

function getHitComponentId(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(monochord.getInteractiveObjects(), false);
  return hits.length > 0 ? hits[0].object.userData.componentId : null;
}

let isDraggingBridge = false;
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -3.1);
const dragIntersect = new THREE.Vector3();

function setBridgePosition(newRatio) {
  if (isSpikeActive) {
    challengeStatusEl.innerHTML =
      '<strong>Backspin Spike Active!</strong> Stabilize the instrument (<code>Space</code>) before moving the bridge.';
    return;
  }
  // Excessive backspin torque (>75%) resists bridge movement
  const resistance = currentTorque > 0.75 ? 0.45 : 1.0;
  const delta = (newRatio - bridgeRatio) * resistance;
  bridgeRatio = Math.min(0.9, Math.max(0.2, bridgeRatio + delta));
  bridgeSlider.value = bridgeRatio;
  monochord.setBridgeRatio(bridgeRatio);
  ratioBtns.forEach((b) => b.classList.remove('active'));
  updateTelemetry();
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  const hitId = getHitComponentId(e);
  if (hitId === 'bridge') {
    isDraggingBridge = true;
    controls.enabled = false;
    renderer.domElement.style.cursor = 'grabbing';
  }
});

window.addEventListener('pointerup', () => {
  if (isDraggingBridge) {
    isDraggingBridge = false;
    controls.enabled = true;
    renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'default';
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  if (isDraggingBridge) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.ray.intersectPlane(dragPlane, dragIntersect)) {
      setBridgePosition(monochord.getWorldXToRatio(dragIntersect.x));
    }
    return;
  }
  const hitId = getHitComponentId(e);
  if (hitId !== hoveredId) {
    hoveredId = hitId;
    renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'default';
    monochord.setHighlight(selectedId, hoveredId);
  }
});

// Keyboard Arrow Controls
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    setBridgePosition(bridgeRatio - (e.shiftKey ? 0.005 : 0.02));
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    setBridgePosition(bridgeRatio + (e.shiftKey ? 0.005 : 0.02));
  }
});

// Nudge Buttons
bridgeLeftBtn.addEventListener('click', () => setBridgePosition(bridgeRatio - 0.025));
bridgeRightBtn.addEventListener('click', () => setBridgePosition(bridgeRatio + 0.025));

renderer.domElement.addEventListener('click', (e) => {
  const hitId = getHitComponentId(e);
  if (!hitId) return;
  selectedId = hitId;
  monochord.setHighlight(selectedId, hoveredId);
  const info = COMPONENT_INFO[selectedId];
  if (info) {
    inspTitle.textContent = info.title;
    inspDesc.textContent = info.desc;
  }
  if (selectedId === 'string' || selectedId === 'flywheel') {
    monochord.pluck();
    playPluck(baseFreq / bridgeRatio);
  }
});

function updateTelemetry(label) {
  const freq = baseFreq / bridgeRatio;
  freqReadout.textContent = `${freq.toFixed(1)} Hz`;
  lenReadout.textContent = `${bridgeRatio.toFixed(3)} L`;
  rpmReadout.textContent = `${Math.round(45 + flowRate * 110)} RPM`;
  if (label) {
    ratioReadout.textContent = label;
  } else {
    ratioReadout.textContent = `1 : ${(1 / bridgeRatio).toFixed(2)}`;
  }
}

bridgeSlider.addEventListener('input', (e) => {
  bridgeRatio = parseFloat(e.target.value);
  monochord.setBridgeRatio(bridgeRatio);
  ratioBtns.forEach((b) => b.classList.remove('active'));
  updateTelemetry();
});

ratioBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    bridgeRatio = parseFloat(btn.dataset.ratio);
    bridgeSlider.value = Math.min(0.9, Math.max(0.2, bridgeRatio));
    monochord.setBridgeRatio(bridgeRatio);
    ratioBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    updateTelemetry(btn.dataset.name);
    monochord.pluck();
    playPluck(baseFreq / bridgeRatio);
  });
});

flowSlider.addEventListener('input', (e) => {
  flowRate = parseFloat(e.target.value);
  flowReadout.textContent = `${Math.round(flowRate * 100)}%`;
  updateTelemetry(ratioReadout.textContent);
});

pluckBtn.addEventListener('click', () => {
  monochord.pluck();
  playPluck(baseFreq / bridgeRatio);
});

// Camera Presets
const camPresets = {
  overview: { pos: [0, 9.5, 19.5], target: [0, 1.5, 0] },
  turbine: { pos: [-3.5, 3.2, 6.5], target: [-5, -0.5, -3] },
  monochord: { pos: [0, 5.8, 12.2], target: [0, 3.1, 5.2] },
  bridge: { pos: [1.5, 4.2, 8.8], target: [0, 3.2, 5.2] },
};

camBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = camPresets[btn.dataset.cam];
    if (!preset) return;
    camera.position.set(...preset.pos);
    controls.target.set(...preset.target);
    camBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

updateTelemetry('1 : 2 (Octave)');

// Animation Loop
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  env.update(elapsed, flowRate);
  turbines.update(dt, flowRate);
  assemblies.forEach((asm) => asm.update(elapsed, dt, flowRate));

  // Trigger periodic backspin torque spikes
  if (!isSpikeActive && elapsed >= nextSpikeTime) {
    triggerSpike();
  }

  // Update Backspin Torque Meter from flywheel rotation + water flow
  const baseTorque = flowRate * 0.85 + Math.sin(elapsed * 2.2) * 0.08;
  currentTorque = isSpikeActive
    ? 0.92 + Math.sin(elapsed * 18) * 0.06
    : Math.min(1.0, Math.max(0.1, baseTorque));
  const torquePct = Math.round(currentTorque * 100);
  if (torqueFillEl && torqueReadoutEl) {
    torqueFillEl.style.width = `${torquePct}%`;
    if (currentTorque > 0.75) {
      torqueFillEl.classList.add('high');
      torqueReadoutEl.textContent = `${torquePct}% (HIGH RESISTANCE)`;
    } else {
      torqueFillEl.classList.remove('high');
      torqueReadoutEl.textContent = `${torquePct}% (NOMINAL)`;
    }
  }

  // Drifting Fog: gradually thickens and recedes across the turbine pit
  const fogWave = 0.5 + 0.5 * Math.sin(elapsed * 0.35 - Math.PI / 2);
  scene.fog.density = 0.018 + fogWave * 0.055;
  const visibility = Math.max(0.08, 1.0 - fogWave * 0.88);
  currentVisibility = visibility;
  monochord.setTargetIndicator(CHALLENGES[challengeIdx].ratio, visibility);
  if (fogReadoutEl) {
    const visPct = Math.round(visibility * 100);
    fogReadoutEl.textContent =
      visPct < 35 ? `${visPct}% (DENSE FOG)` : `${visPct}% (CLEAR)`;
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();
