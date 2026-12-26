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
const monochord = createMonochord(scene);

// State
let bridgeRatio = 0.5;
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
const tutorialFeedback = document.getElementById('tutorial-feedback');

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
  bridgeRatio = Math.min(0.9, Math.max(0.2, newRatio));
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
  if (tutorialFeedback) {
    const pitchNote =
      bridgeRatio <= 0.55
        ? 'Shorter active length vibrates faster, producing a higher-pitched standing wave.'
        : 'Longer active length vibrates slower, producing a lower-pitched standing wave.';
    tutorialFeedback.innerHTML = `Active length <code>${bridgeRatio.toFixed(3)} L</code> oscillates at <code>${freq.toFixed(1)} Hz</code>. ${pitchNote}`;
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
  monochord.update(elapsed, dt, flowRate);

  controls.update();
  renderer.render(scene, camera);
}

animate();
