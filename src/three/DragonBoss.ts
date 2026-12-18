import * as THREE from 'three';

export interface DragonBossRig {
  root: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  headPivot: THREE.Group;
  tailPivot: THREE.Group;
  mawLight: THREE.PointLight;
  animate: (time: number, hitFlash: number) => void;
  setPalette: (bodyColor: string, emissiveColor: string) => void;
  dispose: () => void;
}

export function createDragonBoss(bodyColor: string, emissiveColor: string): DragonBossRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const scaleMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bodyColor),
    roughness: 0.42,
    metalness: 0.35,
  });

  const membraneMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(bodyColor).multiplyScalar(0.7),
    emissive: new THREE.Color(emissiveColor),
    emissiveIntensity: 0.25,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(emissiveColor),
    emissive: new THREE.Color(emissiveColor),
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  const root = new THREE.Group();

  // Armored Draconic Torso
  const torsoGeo = track(new THREE.SphereGeometry(0.95, 18, 16));
  torsoGeo.scale(0.85, 0.78, 1.55);
  const torso = new THREE.Mesh(torsoGeo, scaleMat);
  torso.castShadow = true;
  root.add(torso);

  // Dorsal Spines
  for (let i = 0; i < 5; i++) {
    const spine = new THREE.Mesh(track(new THREE.ConeGeometry(0.11, 0.42, 6)), glowMat);
    spine.position.set(0, 0.75 - i * 0.05, -0.7 + i * 0.42);
    spine.rotation.x = -0.35;
    root.add(spine);
  }

  // Serpentine Neck & Horned Skull
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.45, 1.15);
  root.add(headPivot);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.25, -0.15),
    new THREE.Vector3(0, 0.22, 0.25),
    new THREE.Vector3(0, 0.5, 0.65),
  ]);
  const neckMesh = new THREE.Mesh(track(new THREE.TubeGeometry(neckCurve, 12, 0.34, 10, false)), scaleMat);
  headPivot.add(neckMesh);

  const skullGeo = track(new THREE.ConeGeometry(0.45, 1.15, 7));
  skullGeo.rotateX(Math.PI / 2);
  const skull = new THREE.Mesh(skullGeo, scaleMat);
  skull.position.set(0, 0.54, 1.1);
  headPivot.add(skull);

  // Swept Draconic Horns
  const hornGeo = track(new THREE.ConeGeometry(0.08, 0.78, 8));
  const hornL = new THREE.Mesh(hornGeo, glowMat);
  hornL.position.set(-0.24, 0.85, 0.72);
  hornL.rotation.set(-0.95, 0, 0.3);
  headPivot.add(hornL);

  const hornR = new THREE.Mesh(hornGeo, glowMat);
  hornR.position.set(0.24, 0.85, 0.72);
  hornR.rotation.set(-0.95, 0, -0.3);
  headPivot.add(hornR);

  // Glowing Eyes & Maw Light
  const eyeGeo = track(new THREE.SphereGeometry(0.075, 10, 10));
  const eyeL = new THREE.Mesh(eyeGeo, glowMat);
  eyeL.position.set(-0.22, 0.62, 1.05);
  headPivot.add(eyeL);
  const eyeR = new THREE.Mesh(eyeGeo, glowMat);
  eyeR.position.set(0.22, 0.62, 1.05);
  headPivot.add(eyeR);

  const mawLight = new THREE.PointLight(new THREE.Color(emissiveColor), 2.5, 9, 2);
  mawLight.position.set(0, 0.35, 1.4);
  headPivot.add(mawLight);

  // Sweeping Bat-Like Dragon Wings
  const buildDragonWing = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.65, 0.35, 0.15);
    root.add(pivot);

    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(side * 2.9, 1.15);
    shape.lineTo(side * 3.4, -0.15);
    shape.quadraticCurveTo(side * 2.1, -0.3, side * 1.5, -0.85);
    shape.quadraticCurveTo(side * 0.7, -0.35, 0, -0.65);
    shape.closePath();

    const wingGeo = track(
      new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false })
    );
    wingGeo.rotateX(Math.PI / 2);
    const wingMesh = new THREE.Mesh(wingGeo, membraneMat);
    wingMesh.castShadow = true;
    pivot.add(wingMesh);
    return pivot;
  };

  const leftWing = buildDragonWing(-1);
  const rightWing = buildDragonWing(1);

  // Whip Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.05, -1.2);
  root.add(tailPivot);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.2, -0.15, -1.0),
    new THREE.Vector3(-0.15, 0.08, -2.1),
  ]);
  const tailMesh = new THREE.Mesh(track(new THREE.TubeGeometry(tailCurve, 14, 0.16, 8, false)), scaleMat);
  tailPivot.add(tailMesh);

  const animate = (time: number, hitFlash: number) => {
    const flap = Math.sin(time * 5.8) * 0.48;
    leftWing.rotation.z = flap;
    rightWing.rotation.z = -flap;
    headPivot.rotation.x = Math.sin(time * 2.4) * 0.1;
    headPivot.rotation.y = Math.cos(time * 1.8) * 0.12;
    tailPivot.rotation.y = Math.sin(time * 3.6) * 0.25;

    if (hitFlash > 0) {
      scaleMat.emissive.setHex(0xffffff);
      scaleMat.emissiveIntensity = hitFlash * 0.9;
    } else {
      scaleMat.emissive.setHex(0x000000);
      scaleMat.emissiveIntensity = 0;
    }
  };

  const setPalette = (bColor: string, eColor: string) => {
    scaleMat.color.set(bColor);
    membraneMat.color.set(bColor).multiplyScalar(0.7);
    membraneMat.emissive.set(eColor);
    glowMat.color.set(eColor);
    glowMat.emissive.set(eColor);
    mawLight.color.set(eColor);
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    scaleMat.dispose();
    membraneMat.dispose();
    glowMat.dispose();
  };

  return { root, leftWing, rightWing, headPivot, tailPivot, mawLight, animate, setPalette, dispose };
}
