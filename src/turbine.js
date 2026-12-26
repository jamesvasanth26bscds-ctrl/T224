import * as THREE from 'three';

/**
 * Builds two large rotating hydroelectric turbine runners with curved blades,
 * central drive shafts, and generator housings.
 */
export function createTurbines(scene) {
  const turbineGroup = new THREE.Group();
  const runners = [];

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.35,
    metalness: 0.85,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.3,
    metalness: 0.8,
  });

  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.5,
    metalness: 0.75,
  });

  const positions = [-7, 7];

  positions.forEach((px) => {
    const unit = new THREE.Group();
    unit.position.set(px, -0.8, -2.8);

    // Rotating Runner Assembly
    const runner = new THREE.Group();

    // Central Hub
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 2.2, 24),
      bronzeMat
    );
    hub.rotation.z = Math.PI / 2;
    hub.castShadow = true;
    runner.add(hub);

    // Outer Shroud Rings
    [-1.0, 1.0].forEach((offsetX) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.1, 0.18, 12, 36),
        steelMat
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.x = offsetX;
      runner.add(ring);
    });

    // 14 Curved Turbine Blades
    const bladeCount = 14;
    for (let i = 0; i < bladeCount; i++) {
      const angle = (i / bladeCount) * Math.PI * 2;
      const bladePivot = new THREE.Group();
      bladePivot.rotation.x = angle;

      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 1.4, 0.16),
        steelMat
      );
      blade.position.set(0, 2.25, 0);
      blade.rotation.y = 0.35;
      blade.castShadow = true;
      bladePivot.add(blade);

      runner.add(bladePivot);
    }

    unit.add(runner);
    runners.push(runner);

    // Drive Shaft & Generator Housing
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 4.2, 16),
      steelMat
    );
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0, 0, 0);
    unit.add(shaft);

    const generator = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.4, 2.0, 24),
      housingMat
    );
    generator.rotation.z = Math.PI / 2;
    generator.position.set(px < 0 ? -2.8 : 2.8, 0, 0);
    generator.castShadow = true;
    unit.add(generator);

    turbineGroup.add(unit);
  });

  scene.add(turbineGroup);

  return {
    update(dt, flowRate) {
      // Angular velocity proportional to water flow rate
      const speed = 1.2 + flowRate * 4.5;
      runners.forEach((runner) => {
        runner.rotation.x -= speed * dt;
      });
    },
  };
}
