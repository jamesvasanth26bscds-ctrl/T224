import * as THREE from 'three';

export const COMPONENT_INFO = {
  flywheel: {
    title: 'Brass Flywheel',
    desc: 'Coupled to the hydroelectric turbine, the flywheel stores rotational inertia and regulates the magnetic pulse rate that drives the string.',
  },
  coils: {
    title: 'Electromagnetic Pickup Coils',
    desc: 'Copper-wound coils convert the flywheel’s rotation into oscillating magnetic fields, continuously exciting standing waves in the string.',
  },
  bridge: {
    title: 'Movable Bridge',
    desc: 'Slides along the graduated rail to pin a vibrational node, dividing the string into exact ratios (1:2, 2:3, 3:4) and changing its pitch.',
  },
  string: {
    title: 'Vibrating String',
    desc: 'Tensioned steel string that oscillates in standing-wave harmonics driven by the flywheel-coil assembly. Click to pluck!',
  },
  bed: {
    title: 'Resonator Bed & Rail',
    desc: 'Heavy steel frame that anchors the nut posts, graduated ratio rail, and flywheel-coil housing on the catwalk platform.',
  },
};

/**
 * Builds the Flywheel-Coil Monochord Assemblies on the main platform:
 * - Heavy brass/iron flywheel coupled to electromagnetic copper coils
 * - Tensioned vibrating string with real-time standing-wave animation
 * - Movable bridge that slides along a graduated rail to divide the string
 */
export function createMonochord(scene, options = {}) {
  const monoGroup = new THREE.Group();
  const pos = options.position || [0, 2.4, 5.2];
  const rotY = options.rotationY || 0;
  monoGroup.position.set(pos[0], pos[1], pos[2]);
  monoGroup.rotation.y = rotY;

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.8,
  });

  const flywheelMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.25,
    metalness: 0.88,
  });

  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.25,
    metalness: 0.88,
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.3,
    metalness: 0.85,
  });

  const railMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.25,
    metalness: 0.9,
  });

  const interactiveMeshes = [];
  function tagInteractive(obj, componentId) {
    obj.traverse((child) => {
      if (child.isMesh || child.isLine) {
        child.userData.componentId = componentId;
        interactiveMeshes.push(child);
      }
    });
  }

  // 1. Monochord Bed / Resonator Frame (Length L = 10 units, from x = -5 to +5)
  const stringLength = 10.0;
  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(stringLength + 2.2, 0.35, 1.8),
    baseMat
  );
  bed.position.set(0, 0.2, 0);
  bed.castShadow = true;
  bed.receiveShadow = true;
  monoGroup.add(bed);

  // Graduated Guide Rail for the Movable Bridge
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(stringLength, 0.1, 0.25),
    railMat
  );
  rail.position.set(0, 0.42, 0);
  monoGroup.add(rail);

  // Position Indicator Tick Marks along the rail (0.2 to 0.9)
  const tickMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.4,
  });
  for (let r = 0.2; r <= 0.91; r += 0.1) {
    const tickX = -stringLength / 2 + r * stringLength;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.04, 0.42),
      tickMat
    );
    tick.position.set(tickX, 0.48, 0);
    monoGroup.add(tick);
  }

  // Fixed Left & Right Nut/Anchor Posts
  [-stringLength / 2, stringLength / 2].forEach((nx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.9, 16),
      railMat
    );
    post.position.set(nx, 0.8, 0);
    post.castShadow = true;
    monoGroup.add(post);
  });
  tagInteractive(bed, 'bed');

  // 2. Flywheel-Coil Assembly (at the left end, coupled to the string)
  const flywheelGroup = new THREE.Group();
  flywheelGroup.position.set(-stringLength / 2 - 0.7, 1.1, 0);

  const flywheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.12, 16, 36),
    flywheelMat
  );
  flywheelRim.castShadow = true;
  flywheelGroup.add(flywheelRim);

  // Flywheel spokes
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.08, 0.06),
      flywheelMat
    );
    spoke.rotation.z = (i / 4) * Math.PI;
    flywheelGroup.add(spoke);
  }

  tagInteractive(flywheelGroup, 'flywheel');
  monoGroup.add(flywheelGroup);

  // Electromagnetic Pickup Coils under the string
  [-2.5, 2.5].forEach((cx) => {
    const coil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.45, 20),
      copperMat
    );
    coil.position.set(cx, 0.62, 0);
    tagInteractive(coil, 'coils');
    monoGroup.add(coil);
  });

  // 3. Movable Bridge (slides along X from -5 to +5)
  const bridgeGroup = new THREE.Group();
  const bridgeBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.45, 0.9),
    bridgeMat
  );
  bridgeBase.position.set(0, 0.65, 0);
  bridgeBase.castShadow = true;
  bridgeGroup.add(bridgeBase);

  const bridgeSaddle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.5, 12),
    railMat
  );
  bridgeSaddle.rotation.x = Math.PI / 2;
  bridgeSaddle.position.set(0, 0.95, 0);
  bridgeGroup.add(bridgeSaddle);

  tagInteractive(bridgeGroup, 'bridge');
  monoGroup.add(bridgeGroup);

  // 4. Vibrating Strings (3 parallel strings: z = -0.35, 0, +0.35)
  const segments = 120;
  const stringOffsetsZ = [-0.35, 0, 0.35];
  const stringRatios = [0.35, 0.5, 0.6];
  const stringGeos = [];
  const stringMats = [];
  const bridgeMarkers = [];

  stringOffsetsZ.forEach((zOff, idx) => {
    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = -stringLength / 2 + t * stringLength;
      pts.push(new THREE.Vector3(x, 1.0, zOff));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: idx === 0 ? 0xfbbf24 : 0x38bdf8,
      linewidth: 2,
    });
    const line = new THREE.Line(geo, mat);
    tagInteractive(line, 'string');
    monoGroup.add(line);
    stringGeos.push(geo);
    stringMats.push(mat);

    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 12),
      railMat
    );
    marker.position.set(-stringLength / 2 + stringRatios[idx] * stringLength, 1.0, zOff);
    monoGroup.add(marker);
    bridgeMarkers.push(marker);
  });

  const stringGeo = stringGeos[0];
  const stringMat = stringMats[0];

  // Active-length indicator bar (shows the divided segment from left nut to bridge)
  const activeBarGeo = new THREE.BoxGeometry(1, 0.06, 0.14);
  const activeBarMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.7,
  });
  const activeBar = new THREE.Mesh(activeBarGeo, activeBarMat);
  activeBar.position.set(0, 0.5, 0.25);
  monoGroup.add(activeBar);

  // Node markers at left nut, movable bridge, and right nut
  const nodeGeo = new THREE.SphereGeometry(0.11, 16, 16);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.8,
  });
  const leftNode = new THREE.Mesh(nodeGeo, nodeMat);
  leftNode.position.set(-stringLength / 2, 1.0, 0);
  const bridgeNode = new THREE.Mesh(nodeGeo, nodeMat);
  bridgeNode.position.set(0, 1.0, 0);
  const rightNode = new THREE.Mesh(nodeGeo, nodeMat);
  rightNode.position.set(stringLength / 2, 1.0, 0);
  monoGroup.add(leftNode, bridgeNode, rightNode);

  // Target Ratio Indicator (fades as drifting fog approaches)
  const targetIndicatorMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.95,
  });
  const targetIndicator = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.28, 24),
    targetIndicatorMat
  );
  targetIndicator.rotation.x = -Math.PI / 2;
  targetIndicator.position.set(0, 0.52, 0.55);
  monoGroup.add(targetIndicator);

  scene.add(monoGroup);

  let activeStringIdx = 0;
  let bridgeRatio = stringRatios[0];
  let pluckAmplitude = 0.25;

  const materialMap = {
    flywheel: flywheelMat,
    coils: copperMat,
    bridge: bridgeMat,
    bed: baseMat,
  };

  return {
    getInteractiveObjects() {
      return interactiveMeshes;
    },
    getWorldXToRatio(worldX) {
      const localX = worldX - monoGroup.position.x;
      const ratio = (localX + stringLength / 2) / stringLength;
      return Math.min(0.9, Math.max(0.2, ratio));
    },
    setHighlight(selectedId, hoveredId) {
      Object.entries(materialMap).forEach(([id, mat]) => {
        if (id === selectedId) {
          mat.emissive.setHex(0x0284c7);
          mat.emissiveIntensity = 0.75;
        } else if (id === hoveredId) {
          mat.emissive.setHex(0x38bdf8);
          mat.emissiveIntensity = 0.35;
        } else {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      });
      stringMat.color.setHex(
        selectedId === 'string' || hoveredId === 'string' ? 0xfbbf24 : 0x38bdf8
      );
    },
    setTargetIndicator(ratio, visibility) {
      const targetX = -stringLength / 2 + ratio * stringLength;
      targetIndicator.position.x = targetX;
      targetIndicatorMat.opacity = 0.08 + visibility * 0.87;
      targetIndicatorMat.emissiveIntensity = 0.1 + visibility * 0.85;
    },
    setActiveString(idx) {
      activeStringIdx = idx;
      stringMats.forEach((m, i) => {
        m.color.setHex(i === activeStringIdx ? 0xfbbf24 : 0x38bdf8);
      });
      this.setBridgeRatio(stringRatios[activeStringIdx]);
      return stringRatios[activeStringIdx];
    },
    setBridgeRatio(ratio) {
      bridgeRatio = ratio;
      stringRatios[activeStringIdx] = ratio;
      // Map ratio (0..1 of stringLength from left nut)
      const bridgeX = -stringLength / 2 + bridgeRatio * stringLength;
      bridgeGroup.position.x = bridgeX;
      bridgeNode.position.x = bridgeX;
      bridgeNode.position.z = stringOffsetsZ[activeStringIdx];
      bridgeMarkers[activeStringIdx].position.x = bridgeX;

      // Update active-length indicator bar
      const activeLen = bridgeRatio * stringLength;
      activeBar.scale.x = activeLen;
      activeBar.position.x = -stringLength / 2 + activeLen / 2;
    },
    pluck() {
      pluckAmplitude = 0.32;
    },
    update(time, dt, flowRate) {
      // Spin flywheel proportional to turbine flow
      flywheelGroup.rotation.z -= (1.5 + flowRate * 5.0) * dt;

      // Decay pluck amplitude gently, but keep subtle turbine-driven resonance
      const minResonance = 0.03 + flowRate * 0.04;
      pluckAmplitude = Math.max(minResonance, pluckAmplitude * Math.pow(0.25, dt));

      // Update standing-wave vertices for all 3 strings
      stringGeos.forEach((geo, sIdx) => {
        const posAttr = geo.attributes.position;
        const r = stringRatios[sIdx];
        const bX = -stringLength / 2 + r * stringLength;

        for (let i = 0; i <= segments; i++) {
          const t = i / segments;
          const x = -stringLength / 2 + t * stringLength;

          let yOffset = 0;
          if (x <= bX) {
            const localT = t / r;
            const freq = (1 / r) * 28.0;
            yOffset =
              Math.sin(localT * Math.PI) *
              Math.sin(time * freq) *
              pluckAmplitude;
          } else {
            const localT = (t - r) / Math.max(0.01, 1 - r);
            const freq = (1 / Math.max(0.1, 1 - r)) * 28.0;
            yOffset =
              Math.sin(localT * Math.PI) *
              Math.sin(time * freq) *
              pluckAmplitude *
              0.35;
          }
          posAttr.setY(i, 1.0 + yOffset);
        }
        posAttr.needsUpdate = true;
      });
    },
  };
}
