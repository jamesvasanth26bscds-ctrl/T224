import * as THREE from 'three';

/**
 * Builds the hydroelectric turbine pit chamber, mechanical platforms,
 * penstock intake pipes, and animated flowing water + water jets.
 */
export function createEnvironment(scene) {
  const envGroup = new THREE.Group();

  // Shared industrial materials
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x2a323d,
    roughness: 0.9,
    metalness: 0.1,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e2630,
    roughness: 0.45,
    metalness: 0.8,
  });

  const gratingMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.55,
    metalness: 0.75,
  });

  const hazardYellowMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.4,
    metalness: 0.3,
  });

  // 1. Turbine Pit Floor & Retaining Walls
  const pitFloor = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 32), concreteMat);
  pitFloor.position.set(0, -5.5, 0);
  pitFloor.receiveShadow = true;
  envGroup.add(pitFloor);

  // Back & Side Pit Walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(40, 22, 1.5), concreteMat);
  backWall.position.set(0, 5, -15);
  backWall.receiveShadow = true;
  envGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 22, 32), concreteMat);
  leftWall.position.set(-19.5, 5, 0);
  leftWall.receiveShadow = true;
  envGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 22, 32), concreteMat);
  rightWall.position.set(19.5, 5, 0);
  rightWall.receiveShadow = true;
  envGroup.add(rightWall);

  // Structural Concrete Buttresses along the back wall
  for (let x = -14; x <= 14; x += 7) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.2, 22, 2.2), concreteMat);
    rib.position.set(x, 5, -14);
    rib.castShadow = true;
    rib.receiveShadow = true;
    envGroup.add(rib);
  }

  // 2. Penstock Intake Pipes (feeding water onto the turbines)
  const penstockPositions = [-7, 7];
  penstockPositions.forEach((px) => {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 8, 24),
      darkSteelMat
    );
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(px, 4.5, -11.5);
    pipe.castShadow = true;
    envGroup.add(pipe);

    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 1.9, 0.4, 24),
      hazardYellowMat
    );
    flange.rotation.x = Math.PI / 2;
    flange.position.set(px, 4.5, -7.6);
    envGroup.add(flange);
  });

  // 3. Mechanical Platforms & Catwalks
  function buildPlatform(x, y, z, w, d) {
    const plat = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, d), gratingMat);
    deck.receiveShadow = true;
    deck.castShadow = true;
    plat.add(deck);

    // Support columns
    const colPositions = [
      [-w / 2 + 0.4, -d / 2 + 0.4],
      [w / 2 - 0.4, -d / 2 + 0.4],
      [-w / 2 + 0.4, d / 2 - 0.4],
      [w / 2 - 0.4, d / 2 - 0.4],
    ];
    const colHeight = y + 5.5;
    colPositions.forEach(([cx, cz]) => {
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, colHeight, 0.35),
        darkSteelMat
      );
      col.position.set(cx, -colHeight / 2, cz);
      col.castShadow = true;
      plat.add(col);
    });

    // Front safety railing
    const railTop = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.08, 0.08),
      hazardYellowMat
    );
    railTop.position.set(0, 1.05, d / 2 - 0.1);
    plat.add(railTop);

    const railMid = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.06, 0.06),
      hazardYellowMat
    );
    railMid.position.set(0, 0.55, d / 2 - 0.1);
    plat.add(railMid);

    for (let rx = -w / 2 + 0.2; rx <= w / 2 - 0.2; rx += 2.2) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 1.1, 0.08),
        darkSteelMat
      );
      post.position.set(rx, 0.55, d / 2 - 0.1);
      plat.add(post);
    }

    plat.position.set(x, y, z);
    envGroup.add(plat);
  }

  // Main Monochord & Observation Platform (foreground/midground)
  buildPlatform(0, 2.2, 5.5, 22, 5.5);
  // Side maintenance catwalks
  buildPlatform(-13.5, 2.2, -2, 6, 12);
  buildPlatform(13.5, 2.2, -2, 6, 12);

  // 4. Flowing Water Surface at the bottom of the pit
  const waterGeo = new THREE.PlaneGeometry(38, 30, 64, 48);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.35,
    transparent: true,
    opacity: 0.82,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, -3.2, 0);
  waterMesh.receiveShadow = true;
  envGroup.add(waterMesh);

  // Store base vertex Y for wave animation
  const waterPos = waterGeo.attributes.position;
  const baseWaterY = new Float32Array(waterPos.count);
  for (let i = 0; i < waterPos.count; i++) {
    baseWaterY[i] = waterPos.getY(i);
  }

  // 5. Falling Water Jets from Penstocks onto Turbines
  const jetMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.65,
    roughness: 0.1,
  });

  const jets = [];
  penstockPositions.forEach((px) => {
    const jetGeo = new THREE.CylinderGeometry(0.95, 1.35, 8.2, 16, 8, true);
    const jet = new THREE.Mesh(jetGeo, jetMat);
    jet.position.set(px, 0.8, -5.2);
    jet.rotation.x = 0.42;
    envGroup.add(jet);
    jets.push(jet);
  });

  scene.add(envGroup);

  return {
    update(time, flowRate) {
      // Animate flowing water ripples
      for (let i = 0; i < waterPos.count; i++) {
        const x = waterPos.getX(i);
        const z = waterPos.getZ(i);
        const wave =
          Math.sin(x * 0.6 + time * (2.5 + flowRate * 2.0)) * 0.14 +
          Math.cos(z * 0.8 - time * (3.0 + flowRate * 2.5)) * 0.11;
        waterPos.setY(i, baseWaterY[i] + wave * (0.5 + flowRate * 0.8));
      }
      waterPos.needsUpdate = true;
      waterGeo.computeVertexNormals();

      // Pulse water jets based on flow rate
      jets.forEach((jet, idx) => {
        const scale = 0.75 + flowRate * 0.45 + Math.sin(time * 8 + idx) * 0.04;
        jet.scale.set(scale, 1, scale);
        jet.material.opacity = 0.35 + flowRate * 0.45;
      });
    },
  };
}
