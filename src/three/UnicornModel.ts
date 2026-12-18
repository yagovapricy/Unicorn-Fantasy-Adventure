import * as THREE from 'three';
import { UnicornAppearance } from '../types/game';
import { ProceduralTexturePack } from './textures';

export interface UnicornRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  neckPivot: THREE.Group;
  headPivot: THREE.Group;
  tailPivot: THREE.Group;
  maneStrands: THREE.Mesh[];
  tailStrands: THREE.Mesh[];
  hornMesh: THREE.Mesh;
  hornLight: THREE.PointLight;
  leftWingPivot: THREE.Group;
  rightWingPivot: THREE.Group;
  legs: {
    fl: { hip: THREE.Group; knee: THREE.Group; hoof: THREE.Group };
    fr: { hip: THREE.Group; knee: THREE.Group; hoof: THREE.Group };
    bl: { hip: THREE.Group; knee: THREE.Group; hoof: THREE.Group };
    br: { hip: THREE.Group; knee: THREE.Group; hoof: THREE.Group };
  };
  contactShadow: THREE.Mesh;
  auraPoints: THREE.Points;
  shieldMesh: THREE.Mesh;
  materials: {
    coat: THREE.MeshPhysicalMaterial;
    coatSecondary: THREE.MeshPhysicalMaterial;
    mane: THREE.MeshPhysicalMaterial;
    maneTip: THREE.MeshPhysicalMaterial;
    horn: THREE.MeshPhysicalMaterial;
    iris: THREE.MeshStandardMaterial;
    hoof: THREE.MeshStandardMaterial;
    wing: THREE.MeshPhysicalMaterial;
    aura: THREE.PointsMaterial;
  };
  updateAppearance: (app: UnicornAppearance) => void;
  animate: (
    time: number,
    dt: number,
    opts: {
      mode: 'idle' | 'gallop' | 'jump' | 'double-jump' | 'surge';
      speedFactor?: number;
      jumpHeight?: number;
      shieldActive?: boolean;
      laneTilt?: number;
    }
  ) => void;
  dispose: () => void;
}

function createSculptedTorsoGeometry(): THREE.BufferGeometry {
  // Lathe profile along Y then rotated so spine runs along Z (-Z front, +Z rear)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -0.78), // croup rear cap
    new THREE.Vector2(0.24, -0.72),
    new THREE.Vector2(0.36, -0.52), // hindquarters
    new THREE.Vector2(0.34, -0.18), // flank taper
    new THREE.Vector2(0.38, 0.14),  // deep barrel ribcage
    new THREE.Vector2(0.37, 0.48),  // muscular chest / withers
    new THREE.Vector2(0.26, 0.72),  // brisket front
    new THREE.Vector2(0.01, 0.80),  // front cap
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  // Rotate so axis aligns with Z (front chest toward -Z, rear croup toward +Z)
  geo.rotateX(-Math.PI / 2);
  // Narrow laterally & deepen vertically for authentic athletic equine ribcage
  geo.scale(0.84, 1.08, 1.0);
  geo.computeVertexNormals();
  return geo;
}

function createHelicalHornGeometry(length = 0.62, baseRadius = 0.055): THREE.BufferGeometry {
  const segY = 36;
  const segR = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    const y = v * length;
    // Graceful organic taper
    const radius = baseRadius * Math.pow(1 - v, 0.82) + 0.002;
    const twist = v * Math.PI * 8.5;
    for (let ir = 0; ir <= segR; ir++) {
      const u = ir / segR;
      const theta = u * Math.PI * 2;
      // 3 spiral ridges along circumference
      const flute = 1 + 0.18 * Math.sin(theta * 3 - twist) * (1 - v * 0.6);
      const r = radius * flute;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < segY; iy++) {
    for (let ir = 0; ir < segR; ir++) {
      const a = iy * (segR + 1) + ir;
      const b = a + segR + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c);
      indices.push(c, b, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createWingFeatherShape(length: number, width: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width * 0.55, length * 0.35, width * 0.32, length * 0.88);
  shape.quadraticCurveTo(width * 0.05, length, -width * 0.18, length * 0.9);
  shape.quadraticCurveTo(-width * 0.35, length * 0.4, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.computeVertexNormals();
  return geo;
}

export function createRealisticUnicorn(
  initialAppearance: UnicornAppearance,
  textures: ProceduralTexturePack
): UnicornRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  // Materials
  const coatMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialAppearance.coatColor),
    map: textures.furAlbedo,
    bumpMap: textures.furBump,
    bumpScale: 0.012,
    roughness: 0.56,
    metalness: 0.04,
    sheen: 0.85,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(initialAppearance.coatSecondaryColor),
  });

  const coatSecondaryMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialAppearance.coatSecondaryColor),
    map: textures.furAlbedo,
    bumpMap: textures.furBump,
    bumpScale: 0.01,
    roughness: 0.62,
    metalness: 0.05,
    sheen: 0.65,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(initialAppearance.coatColor),
  });

  const maneMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialAppearance.maneColor),
    roughness: 0.34,
    metalness: 0.12,
    sheen: 0.95,
    sheenRoughness: 0.25,
    sheenColor: new THREE.Color(initialAppearance.maneTipColor),
    emissive: new THREE.Color(initialAppearance.maneColor),
    emissiveIntensity: 0.14,
  });

  const maneTipMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialAppearance.maneTipColor),
    roughness: 0.28,
    metalness: 0.15,
    emissive: new THREE.Color(initialAppearance.maneTipColor),
    emissiveIntensity: 0.25,
  });

  const hornMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialAppearance.hornColor),
    bumpMap: textures.hornBump,
    bumpScale: 0.018,
    roughness: 0.14,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    iridescence: 0.95,
    iridescenceIOR: 1.45,
    emissive: new THREE.Color(initialAppearance.hornGlowColor),
    emissiveIntensity: 0.65,
  });

  const irisMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialAppearance.eyeColor),
    emissive: new THREE.Color(initialAppearance.eyeColor),
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });

  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0x090b12,
    roughness: 0.04,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const hoofMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialAppearance.hoofColor),
    roughness: 0.28,
    metalness: 0.45,
  });

  const wingMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialAppearance.wingColor),
    roughness: 0.36,
    metalness: 0.12,
    sheen: 0.9,
    sheenColor: new THREE.Color(initialAppearance.hornGlowColor),
    side: THREE.DoubleSide,
  });

  const auraMat = new THREE.PointsMaterial({
    color: new THREE.Color(initialAppearance.auraColor),
    map: textures.sparkleSprite,
    size: 0.13,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  // Standing height places hooves flush on y=0
  bodyGroup.position.set(0, 1.06, 0);
  root.add(bodyGroup);

  // 1. Torso + Musculature
  const torsoMesh = new THREE.Mesh(trackGeo(createSculptedTorsoGeometry()), coatMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyGroup.add(torsoMesh);

  // Muscular Chest / Shoulders
  const chestGeo = trackGeo(new THREE.SphereGeometry(0.32, 22, 18));
  chestGeo.scale(0.86, 1.05, 0.95);
  const chestMesh = new THREE.Mesh(chestGeo, coatMat);
  chestMesh.position.set(0, -0.02, -0.52);
  chestMesh.castShadow = true;
  bodyGroup.add(chestMesh);

  // Muscular Hindquarters / Croup
  const croupGeo = trackGeo(new THREE.SphereGeometry(0.33, 22, 18));
  croupGeo.scale(0.88, 1.02, 1.02);
  const croupMesh = new THREE.Mesh(croupGeo, coatMat);
  croupMesh.position.set(0, 0.03, 0.48);
  croupMesh.castShadow = true;
  bodyGroup.add(croupMesh);

  // 2. Arched Neck & Sculpted Equine Head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.18, -0.56);
  bodyGroup.add(neckPivot);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, 0.05),
    new THREE.Vector3(0, 0.25, -0.14),
    new THREE.Vector3(0, 0.56, -0.28),
  ]);
  const neckGeo = trackGeo(new THREE.TubeGeometry(neckCurve, 18, 0.19, 18, false));
  // Taper upper neck naturally
  const neckPos = neckGeo.attributes.position;
  for (let i = 0; i < neckPos.count; i++) {
    const y = neckPos.getY(i);
    const t = THREE.MathUtils.clamp((y + 0.05) / 0.65, 0, 1);
    const taper = THREE.MathUtils.lerp(1.12, 0.64, t);
    neckPos.setX(i, neckPos.getX(i) * taper * 0.78);
  }
  neckGeo.computeVertexNormals();
  const neckMesh = new THREE.Mesh(neckGeo, coatMat);
  neckMesh.castShadow = true;
  neckPivot.add(neckMesh);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.58, -0.30);
  neckPivot.add(headPivot);

  // Cranium / Cheek
  const craniumGeo = trackGeo(new THREE.SphereGeometry(0.165, 22, 18));
  craniumGeo.scale(0.82, 0.96, 1.18);
  const craniumMesh = new THREE.Mesh(craniumGeo, coatMat);
  craniumMesh.position.set(0, 0.02, -0.04);
  craniumMesh.castShadow = true;
  headPivot.add(craniumMesh);

  // Sculpted Nasal Bridge & Tapered Muzzle
  const muzzleGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.125, 0.34, 18));
  muzzleGeo.rotateX(Math.PI / 2 + 0.34);
  muzzleGeo.scale(0.85, 0.92, 1.0);
  const muzzleMesh = new THREE.Mesh(muzzleGeo, coatMat);
  muzzleMesh.position.set(0, -0.09, -0.22);
  muzzleMesh.castShadow = true;
  headPivot.add(muzzleMesh);

  // Soft Velvety Nose Tip & Nostrils
  const noseGeo = trackGeo(new THREE.SphereGeometry(0.072, 16, 14));
  noseGeo.scale(0.9, 0.76, 0.88);
  const noseMesh = new THREE.Mesh(noseGeo, coatSecondaryMat);
  noseMesh.position.set(0, -0.15, -0.36);
  headPivot.add(noseMesh);

  // Mandible / Jawline
  const jawGeo = trackGeo(new THREE.SphereGeometry(0.095, 16, 12));
  jawGeo.scale(0.75, 0.7, 1.25);
  const jawMesh = new THREE.Mesh(jawGeo, coatMat);
  jawMesh.position.set(0, -0.09, -0.12);
  headPivot.add(jawMesh);

  // Pointed Equine Ears
  const earGeo = trackGeo(new THREE.ConeGeometry(0.045, 0.16, 12));
  earGeo.scale(0.72, 1.0, 0.55);
  const leftEar = new THREE.Mesh(earGeo, coatMat);
  leftEar.position.set(-0.085, 0.18, 0.04);
  leftEar.rotation.set(0.24, 0.15, 0.28);
  headPivot.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, coatMat);
  rightEar.position.set(0.085, 0.18, 0.04);
  rightEar.rotation.set(0.24, -0.15, -0.28);
  headPivot.add(rightEar);

  // Detailed Multi-Part Eyes (Cornea, Iris, Pupil, Catchlight)
  const buildEye = (side: -1 | 1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.115, 0.035, -0.13);
    eyeGroup.rotation.y = side * 0.42;

    const sclera = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.033, 16, 14)), corneaMat);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.011, 0.025, 16)), irisMat);
    iris.position.set(side * 0.008, 0, -0.027);
    iris.rotation.y = side * -0.15;
    eyeGroup.add(iris);

    const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    disposables.push(catchlightMat);
    const catchlight = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.006, 8, 8)), catchlightMat);
    catchlight.position.set(side * 0.012, 0.012, -0.031);
    eyeGroup.add(catchlight);

    headPivot.add(eyeGroup);
  };
  buildEye(-1);
  buildEye(1);

  // Spiraled Helical Horn + Luminous Point Light
  const hornMesh = new THREE.Mesh(trackGeo(createHelicalHornGeometry(0.62, 0.052)), hornMat);
  hornMesh.position.set(0, 0.13, -0.11);
  hornMesh.rotation.x = -0.68;
  hornMesh.castShadow = true;
  headPivot.add(hornMesh);

  const hornLight = new THREE.PointLight(
    new THREE.Color(initialAppearance.hornGlowColor),
    1.1,
    4.5,
    2
  );
  hornLight.position.set(0, 0.48, -0.34);
  headPivot.add(hornLight);

  // 3. Flowing Multi-Strand Mane, Forelock & Tail
  const maneStrands: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const baseY = THREE.MathUtils.lerp(0.55, 0.04, t);
    const baseZ = THREE.MathUtils.lerp(-0.26, 0.04, t);
    const sideOffset = (i % 2 === 0 ? -1 : 1) * (0.04 + (i % 3) * 0.025);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, baseY, baseZ),
      new THREE.Vector3(sideOffset * 1.4, baseY - 0.06, baseZ + 0.12),
      new THREE.Vector3(sideOffset * 2.2, baseY - 0.18, baseZ + 0.28),
      new THREE.Vector3(sideOffset * 1.8, baseY - 0.30, baseZ + 0.42),
    ]);
    const strandGeo = trackGeo(new THREE.TubeGeometry(curve, 12, 0.036 - t * 0.008, 8, false));
    const strand = new THREE.Mesh(strandGeo, i % 3 === 0 ? maneTipMat : maneMat);
    strand.castShadow = true;
    neckPivot.add(strand);
    maneStrands.push(strand);
  }

  // Sweeping Forelock beside the Horn
  const forelockCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.15, -0.08),
    new THREE.Vector3(-0.07, 0.08, -0.18),
    new THREE.Vector3(-0.11, -0.04, -0.25),
  ]);
  const forelock = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(forelockCurve, 10, 0.028, 8, false)),
    maneTipMat
  );
  headPivot.add(forelock);
  maneStrands.push(forelock);

  // Flowing Multi-Strand Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.18, 0.72);
  bodyGroup.add(tailPivot);

  const tailStrands: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const spreadX = (i - 2.5) * 0.032;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(spreadX * 1.2, -0.08, 0.24),
      new THREE.Vector3(spreadX * 2.2, -0.28, 0.48),
      new THREE.Vector3(spreadX * 2.6, -0.56, 0.66),
    ]);
    const tGeo = trackGeo(new THREE.TubeGeometry(curve, 14, 0.044 - Math.abs(i - 2.5) * 0.005, 8, false));
    const strand = new THREE.Mesh(tGeo, i % 2 === 0 ? maneMat : maneTipMat);
    strand.castShadow = true;
    tailPivot.add(strand);
    tailStrands.push(strand);
  }

  // 4. Articulated 4-Leg Skeletal Hierarchy
  const buildLeg = (x: number, z: number, isFront: boolean) => {
    const hip = new THREE.Group();
    hip.position.set(x, -0.14, z);
    bodyGroup.add(hip);

    // Muscular upper leg (thigh / forearm)
    const upperLen = 0.44;
    const upperGeo = trackGeo(
      new THREE.CylinderGeometry(isFront ? 0.095 : 0.115, 0.062, upperLen, 14)
    );
    upperGeo.translate(0, -upperLen / 2, 0);
    const upperMesh = new THREE.Mesh(upperGeo, coatMat);
    upperMesh.castShadow = true;
    hip.add(upperMesh);

    const knee = new THREE.Group();
    knee.position.set(0, -upperLen, 0);
    hip.add(knee);

    // Lower cannon bone
    const lowerLen = 0.42;
    const lowerGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.042, lowerLen, 12));
    lowerGeo.translate(0, -lowerLen / 2, 0);
    const lowerMesh = new THREE.Mesh(lowerGeo, coatSecondaryMat);
    lowerMesh.castShadow = true;
    knee.add(lowerMesh);

    // Fetlock feather tuft
    const tuftGeo = trackGeo(new THREE.ConeGeometry(0.058, 0.12, 10));
    const tuftMesh = new THREE.Mesh(tuftGeo, maneTipMat);
    tuftMesh.position.set(0, -lowerLen + 0.04, 0.025);
    tuftMesh.rotation.x = 0.35;
    knee.add(tuftMesh);

    const hoof = new THREE.Group();
    hoof.position.set(0, -lowerLen, 0);
    knee.add(hoof);

    // Beveled equine hoof
    const hoofGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.064, 0.09, 14));
    hoofGeo.translate(0, -0.045, -0.01);
    const hoofMesh = new THREE.Mesh(hoofGeo, hoofMat);
    hoofMesh.castShadow = true;
    hoof.add(hoofMesh);

    return { hip, knee, hoof };
  };

  const legs = {
    fl: buildLeg(-0.21, -0.48, true),
    fr: buildLeg(0.21, -0.48, true),
    bl: buildLeg(-0.22, 0.48, false),
    br: buildLeg(0.22, 0.48, false),
  };

  // 5. Optional Feathered Pegasus Wings
  const buildWing = (side: -1 | 1) => {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(side * 0.24, 0.22, -0.25);
    wingPivot.visible = initialAppearance.hasWings;
    bodyGroup.add(wingPivot);

    const bladeCounts = 5;
    for (let i = 0; i < bladeCounts; i++) {
      const len = 0.88 - i * 0.11;
      const wid = 0.22 - i * 0.015;
      const featherGeo = trackGeo(createWingFeatherShape(len, wid));
      const feather = new THREE.Mesh(featherGeo, i === 0 ? wingMat : coatMat);
      feather.rotation.z = side * (1.15 + i * 0.16);
      feather.rotation.x = 0.35 + i * 0.08;
      feather.position.set(side * 0.05, 0, i * 0.06);
      feather.castShadow = true;
      wingPivot.add(feather);
    }
    return wingPivot;
  };

  const leftWingPivot = buildWing(-1);
  const rightWingPivot = buildWing(1);

  // 6. Soft Contact Shadow Plane (grounded at y=0.02)
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  disposables.push(shadowMat);
  const contactShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.75, 2.35)), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // 7. Magical Aura Particle Ring around Unicorn
  const auraCount = 36;
  const auraPositions = new Float32Array(auraCount * 3);
  for (let i = 0; i < auraCount; i++) {
    const a = (i / auraCount) * Math.PI * 2;
    const rad = 0.75 + Math.random() * 0.55;
    auraPositions[i * 3] = Math.cos(a) * rad;
    auraPositions[i * 3 + 1] = 0.5 + Math.random() * 1.4;
    auraPositions[i * 3 + 2] = Math.sin(a) * rad;
  }
  const auraGeo = trackGeo(new THREE.BufferGeometry());
  auraGeo.setAttribute('position', new THREE.BufferAttribute(auraPositions, 3));
  const auraPoints = new THREE.Points(auraGeo, auraMat);
  root.add(auraPoints);

  // 8. Aegis Shield Bubble (hidden unless active)
  const shieldGeo = trackGeo(new THREE.SphereGeometry(1.38, 24, 20));
  const shieldMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.4,
    transparent: true,
    opacity: 0.24,
    roughness: 0.1,
    metalness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(shieldMat);
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.set(0, 1.15, -0.1);
  shieldMesh.visible = false;
  root.add(shieldMesh);

  const updateAppearance = (app: UnicornAppearance) => {
    coatMat.color.set(app.coatColor);
    coatMat.sheenColor.set(app.coatSecondaryColor);
    coatSecondaryMat.color.set(app.coatSecondaryColor);
    coatSecondaryMat.sheenColor.set(app.coatColor);

    if (app.coatFinish === 'pearlescent') {
      coatMat.roughness = 0.42;
      coatMat.metalness = 0.12;
      coatMat.iridescence = 0.65;
      coatMat.clearcoat = 0.35;
    } else if (app.coatFinish === 'obsidian-satin') {
      coatMat.roughness = 0.34;
      coatMat.metalness = 0.28;
      coatMat.iridescence = 0.2;
      coatMat.clearcoat = 0.55;
    } else if (app.coatFinish === 'celestial-sheen') {
      coatMat.roughness = 0.38;
      coatMat.metalness = 0.18;
      coatMat.iridescence = 0.85;
      coatMat.clearcoat = 0.45;
    } else {
      // velvet-fur
      coatMat.roughness = 0.64;
      coatMat.metalness = 0.02;
      coatMat.iridescence = 0.0;
      coatMat.clearcoat = 0.0;
    }

    maneMat.color.set(app.maneColor);
    maneMat.emissive.set(app.maneColor);
    maneMat.sheenColor.set(app.maneTipColor);
    maneTipMat.color.set(app.maneTipColor);
    maneTipMat.emissive.set(app.maneTipColor);

    hornMat.color.set(app.hornColor);
    hornMat.emissive.set(app.hornGlowColor);
    hornMat.emissiveIntensity =
      app.hornStyle === 'starforged-gold' ? 0.55 : app.hornStyle === 'obsidian-prism' ? 0.85 : 0.7;
    hornLight.color.set(app.hornGlowColor);

    irisMat.color.set(app.eyeColor);
    irisMat.emissive.set(app.eyeColor);
    hoofMat.color.set(app.hoofColor);

    leftWingPivot.visible = app.hasWings;
    rightWingPivot.visible = app.hasWings;
    wingMat.color.set(app.wingColor);
    wingMat.sheenColor.set(app.hornGlowColor);

    auraMat.color.set(app.auraColor);
  };

  updateAppearance(initialAppearance);

  const animate: UnicornRig['animate'] = (time, _dt, opts) => {
    const {
      mode,
      speedFactor = 1,
      jumpHeight = 0,
      shieldActive = false,
      laneTilt = 0,
    } = opts;

    // Grounded height & squash/stretch
    const baseY = 1.06;
    shieldMesh.visible = shieldActive;
    if (shieldActive) {
      shieldMesh.rotation.y = time * 1.4;
      const pulse = 1 + Math.sin(time * 5) * 0.03;
      shieldMesh.scale.setScalar(pulse);
    }

    // Contact shadow adapts to height above track
    const shadowScale = THREE.MathUtils.clamp(1 - jumpHeight * 0.16, 0.38, 1);
    contactShadow.scale.setScalar(shadowScale);
    contactShadow.position.y = -jumpHeight + 0.02;
    (contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.52 * shadowScale;

    // Aura orbit
    auraPoints.rotation.y = time * 0.65;
    const auraAttr = auraGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < auraCount; i++) {
      const y = auraAttr.getY(i) + Math.sin(time * 2.5 + i) * 0.004;
      auraAttr.setY(i, y > 2.1 ? 0.35 : y < 0.3 ? 1.9 : y);
    }
    auraAttr.needsUpdate = true;

    // Mane & tail wind undulation
    const windSpeed = mode === 'idle' ? 2.4 : 8.5 * speedFactor;
    maneStrands.forEach((m, idx) => {
      m.rotation.z = Math.sin(time * windSpeed + idx * 0.7) * (mode === 'idle' ? 0.04 : 0.11);
      m.rotation.x = Math.cos(time * windSpeed * 0.8 + idx) * (mode === 'idle' ? 0.03 : 0.08);
    });
    tailStrands.forEach((t, idx) => {
      t.rotation.x = Math.sin(time * windSpeed + idx * 0.5) * (mode === 'idle' ? 0.07 : 0.18);
      t.rotation.z = Math.cos(time * windSpeed * 0.7 + idx) * (mode === 'idle' ? 0.05 : 0.12);
    });

    if (mode === 'idle') {
      // Gentle equine breathing, subtle head poise, relaxed stance
      bodyGroup.position.y = baseY + Math.sin(time * 2.1) * 0.015;
      bodyGroup.rotation.set(Math.sin(time * 2.1) * 0.012, 0, laneTilt * 0.25);
      neckPivot.rotation.x = Math.sin(time * 1.4) * 0.04;
      headPivot.rotation.x = Math.sin(time * 1.4 - 0.5) * 0.05;
      headPivot.rotation.y = Math.sin(time * 0.7) * 0.08;
      tailPivot.rotation.x = 0.12 + Math.sin(time * 2.0) * 0.06;

      // Grounded stance
      legs.fl.hip.rotation.x = 0.04;
      legs.fl.knee.rotation.x = -0.05;
      legs.fr.hip.rotation.x = -0.04;
      legs.fr.knee.rotation.x = 0.03;
      legs.bl.hip.rotation.x = -0.05;
      legs.bl.knee.rotation.x = 0.08;
      legs.br.hip.rotation.x = 0.05;
      legs.br.knee.rotation.x = -0.04;

      if (leftWingPivot.visible) {
        const fold = Math.sin(time * 2.0) * 0.04;
        leftWingPivot.rotation.set(0.15, 0.25, -0.35 + fold);
        rightWingPivot.rotation.set(0.15, -0.25, 0.35 - fold);
      }
      return;
    }

    if (mode === 'jump' || mode === 'double-jump' || mode === 'surge') {
      const surgeMode = mode === 'surge';
      const pitch = mode === 'double-jump' ? -0.24 : surgeMode ? -0.14 : -0.16;
      bodyGroup.position.y = baseY;
      bodyGroup.rotation.set(pitch, 0, laneTilt);
      neckPivot.rotation.x = -0.14;
      headPivot.rotation.x = 0.18;
      headPivot.rotation.y = 0;
      tailPivot.rotation.x = 0.55 + Math.sin(time * 12) * 0.1;

      // Forelegs tucked cleanly, hindlegs gracefully extended
      legs.fl.hip.rotation.x = -0.85;
      legs.fl.knee.rotation.x = 1.25;
      legs.fr.hip.rotation.x = -0.72;
      legs.fr.knee.rotation.x = 1.15;

      legs.bl.hip.rotation.x = 0.72;
      legs.bl.knee.rotation.x = -0.35;
      legs.br.hip.rotation.x = 0.62;
      legs.br.knee.rotation.x = -0.28;

      if (leftWingPivot.visible) {
        const flap = Math.sin(time * (surgeMode ? 18 : 14)) * 0.55;
        leftWingPivot.rotation.set(0.1, 0.05, 0.15 + flap);
        rightWingPivot.rotation.set(0.1, -0.05, -0.15 - flap);
      }
      return;
    }

    // Authentic 4-beat gallop cycle
    const g = time * 11.5 * speedFactor;
    const bounce = Math.sin(g * 2) * 0.055;
    bodyGroup.position.y = baseY + bounce;
    bodyGroup.rotation.set(Math.cos(g) * 0.065, 0, laneTilt);

    neckPivot.rotation.x = -0.05 + Math.sin(g - 0.5) * 0.08;
    headPivot.rotation.x = 0.08 - Math.sin(g - 0.5) * 0.06;
    headPivot.rotation.y = 0;
    tailPivot.rotation.x = 0.42 + Math.sin(g) * 0.12;

    const animLeg = (
      leg: { hip: THREE.Group; knee: THREE.Group; hoof: THREE.Group },
      phase: number,
      isFront: boolean
    ) => {
      const s = Math.sin(g + phase);
      const c = Math.cos(g + phase);
      leg.hip.rotation.x = s * 0.62;
      leg.knee.rotation.x = isFront
        ? Math.max(0, -c) * 0.95
        : -Math.max(0, c) * 0.78;
      leg.hoof.rotation.x = s * -0.25;
    };

    animLeg(legs.fl, 0, true);
    animLeg(legs.fr, 0.75, true);
    animLeg(legs.bl, Math.PI, false);
    animLeg(legs.br, Math.PI + 0.75, false);

    if (leftWingPivot.visible) {
      const flap = Math.sin(g) * 0.22;
      leftWingPivot.rotation.set(0.2, 0.2, -0.22 + flap);
      rightWingPivot.rotation.set(0.2, -0.2, 0.22 - flap);
    }
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    coatMat.dispose();
    coatSecondaryMat.dispose();
    maneMat.dispose();
    maneTipMat.dispose();
    hornMat.dispose();
    irisMat.dispose();
    corneaMat.dispose();
    hoofMat.dispose();
    wingMat.dispose();
    auraMat.dispose();
  };

  return {
    root,
    bodyGroup,
    neckPivot,
    headPivot,
    tailPivot,
    maneStrands,
    tailStrands,
    hornMesh,
    hornLight,
    leftWingPivot,
    rightWingPivot,
    legs,
    contactShadow,
    auraPoints,
    shieldMesh,
    materials: {
      coat: coatMat,
      coatSecondary: coatSecondaryMat,
      mane: maneMat,
      maneTip: maneTipMat,
      horn: hornMat,
      iris: irisMat,
      hoof: hoofMat,
      wing: wingMat,
      aura: auraMat,
    },
    updateAppearance,
    animate,
    dispose,
  };
}
