import * as THREE from 'three';

/**
 * Builds the Flywheel-Coil Monochord Assemblies on the main platform:
 * - Heavy brass/iron flywheel coupled to electromagnetic copper coils
 * - Tensioned vibrating string with real-time standing-wave animation
 * - Movable bridge that slides along a graduated rail to divide the string
 */
export function createMonochord(scene) {
  const monoGroup = new THREE.Group();
  // Positioned on the main observation platform
  monoGroup.position.set(0, 2.4, 5.2);

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.8,
  });

  const brassMat = new THREE.MeshStandardMaterial({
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

  // Fixed Left & Right Nut/Anchor Posts
  [-stringLength / 2, stringLength / 2].forEach((nx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.9, 16),
      brassMat
    );
    post.position.set(nx, 0.8, 0);
    post.castShadow = true;
    monoGroup.add(post);
  });

  // 2. Flywheel-Coil Assembly (at the left end, coupled to the string)
  const flywheelGroup = new THREE.Group();
  flywheelGroup.position.set(-stringLength / 2 - 0.7, 1.1, 0);

  const flywheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.12, 16, 36),
    brassMat
  );
  flywheelRim.castShadow = true;
  flywheelGroup.add(flywheelRim);

  // Flywheel spokes
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.08, 0.06),
      brassMat
    );
    spoke.rotation.z = (i / 4) * Math.PI;
    flywheelGroup.add(spoke);
  }

  monoGroup.add(flywheelGroup);

  // Electromagnetic Pickup Coils under the string
  [-2.5, 2.5].forEach((cx) => {
    const coil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.45, 20),
      copperMat
    );
    coil.position.set(cx, 0.62, 0);
    monoGroup.add(coil);
  });

  // 3. Movable Bridge (slides along X from -5 to +5)
  const bridgeGroup = new THREE.Group();
  const bridgeBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.45, 0.9),
    brassMat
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

  monoGroup.add(bridgeGroup);

  // 4. Vibrating String (120 segments for smooth standing wave)
  const segments = 120;
  const stringPoints = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = -stringLength / 2 + t * stringLength;
    stringPoints.push(new THREE.Vector3(x, 1.0, 0));
  }
  const stringGeo = new THREE.BufferGeometry().setFromPoints(stringPoints);
  const stringMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    linewidth: 2,
  });
  const stringLine = new THREE.Line(stringGeo, stringMat);
  monoGroup.add(stringLine);

  scene.add(monoGroup);

  let bridgeRatio = 0.5; // 0.2 .. 0.9
  let pluckAmplitude = 0.25;

  return {
    setBridgeRatio(ratio) {
      bridgeRatio = ratio;
      // Map ratio (0..1 of stringLength from left nut)
      const bridgeX = -stringLength / 2 + bridgeRatio * stringLength;
      bridgeGroup.position.x = bridgeX;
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

      // Update standing-wave string vertices
      const posAttr = stringGeo.attributes.position;
      const bridgeX = -stringLength / 2 + bridgeRatio * stringLength;

      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const x = -stringLength / 2 + t * stringLength;

        let yOffset = 0;
        if (x <= bridgeX) {
          // Active vibrating segment: [0, bridgeRatio]
          const localT = t / bridgeRatio;
          const freq = (1 / bridgeRatio) * 28.0;
          yOffset =
            Math.sin(localT * Math.PI) *
            Math.sin(time * freq) *
            pluckAmplitude;
        } else {
          // Secondary sympathetic segment: [bridgeRatio, 1]
          const localT = (t - bridgeRatio) / Math.max(0.01, 1 - bridgeRatio);
          const freq = (1 / Math.max(0.1, 1 - bridgeRatio)) * 28.0;
          yOffset =
            Math.sin(localT * Math.PI) *
            Math.sin(time * freq) *
            pluckAmplitude *
            0.35;
        }

        posAttr.setY(i, 1.0 + yOffset);
      }
      posAttr.needsUpdate = true;
    },
  };
}
