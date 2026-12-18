import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/MusicEngine';
import { getPowerUpDuration } from '../data/progression';
import {
  GraphicsQuality,
  PowerUpId,
  RunSummary,
  UnicornAppearance,
  UnicornStats,
  WorldConfig,
} from '../types/game';
import { createDragonBoss, DragonBossRig } from './DragonBoss';
import { createProceduralTextures } from './textures';
import { createRealisticUnicorn, UnicornRig } from './UnicornModel';

export interface GameplayHudSnapshot {
  score: number;
  distance: number;
  targetDistance: number;
  shardsCollected: number;
  health: number;
  maxHealth: number;
  combo: number;
  hornEnergy: number; // 0..100
  activePowerUps: Partial<Record<PowerUpId, number>>; // seconds left
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bannerText: string | null;
}

export interface GameplayInputBridge {
  moveLeft: () => void;
  moveRight: () => void;
  jump: () => void;
  triggerHornBlast: () => void;
}

interface GameplayCanvasProps {
  appearance: UnicornAppearance;
  stats: UnicornStats;
  world: WorldConfig;
  powerUpLevels: Record<PowerUpId, number>;
  graphicsQuality: GraphicsQuality;
  cameraShakeEnabled: boolean;
  reducedMotion: boolean;
  paused: boolean;
  runKey: number;
  onHudUpdate: (hud: GameplayHudSnapshot) => void;
  onRunEnd: (summary: RunSummary) => void;
  onPauseToggle: () => void;
  inputBridgeRef?: React.MutableRefObject<GameplayInputBridge | null>;
}

const LANE_X = [-2.4, 0, 2.4] as const;

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

type EntityKind =
  | 'rock'
  | 'barrier'
  | 'wisp'
  | 'shard'
  | 'heart'
  | 'powerup'
  | 'portal'
  | 'hornOrb'
  | 'dragonBlast'
  | 'victoryPortal';

interface SpawnedEntity {
  id: number;
  kind: EntityKind;
  lane: number; // 0, 1, 2
  x: number;
  y: number;
  z: number;
  powerUpType?: PowerUpId;
  wispPhase?: number;
  mesh: THREE.Object3D;
  collected: boolean;
}

export const GameplayCanvas: React.FC<GameplayCanvasProps> = ({
  appearance,
  stats,
  world,
  powerUpLevels,
  graphicsQuality,
  cameraShakeEnabled,
  reducedMotion,
  paused,
  runKey,
  onHudUpdate,
  onRunEnd,
  onPauseToggle,
  inputBridgeRef,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  const shakeEnabledRef = useRef(cameraShakeEnabled);
  const reducedMotionRef = useRef(reducedMotion);
  const onHudRef = useRef(onHudUpdate);
  const onRunEndRef = useRef(onRunEnd);
  const onPauseToggleRef = useRef(onPauseToggle);

  pausedRef.current = paused;
  shakeEnabledRef.current = cameraShakeEnabled;
  reducedMotionRef.current = reducedMotion;
  onHudRef.current = onHudUpdate;
  onRunEndRef.current = onRunEnd;
  onPauseToggleRef.current = onPauseToggle;

  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && graphicsQuality !== 'performance',
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    const maxPr = graphicsQuality === 'high' ? 2 : graphicsQuality === 'balanced' ? 1.5 : 1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxPr));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl && graphicsQuality !== 'performance';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(world.skyHorizonColor);
    scene.fog = new THREE.FogExp2(world.fogColor, world.fogDensity);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const baseFov = 58;
    const camera = new THREE.PerspectiveCamera(baseFov, width / height, 0.1, 180);
    camera.position.set(0, 3.6, 5.8);
    camera.lookAt(0, 1.3, -6);

    // 3-Point Realm Lighting
    const hemi = new THREE.HemisphereLight(
      new THREE.Color(world.hemiSkyColor),
      new THREE.Color(world.hemiGroundColor),
      0.92
    );
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(new THREE.Color(world.keyLightColor), 2.1);
    sunLight.position.set(8, 16, 6);
    sunLight.castShadow = renderer.shadowMap.enabled;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 48;
    const sd = 14;
    sunLight.shadow.camera.left = -sd;
    sunLight.shadow.camera.right = sd;
    sunLight.shadow.camera.top = sd;
    sunLight.shadow.camera.bottom = -sd;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(new THREE.Color(world.portalColor), 1.35);
    rimLight.position.set(-6, 5, -14);
    scene.add(rimLight);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Build Unicorn Rig
    const unicorn: UnicornRig = createRealisticUnicorn(appearance, textures);
    scene.add(unicorn.root);

    // Build Dragon Boss (hidden until Boss phase)
    const dragon: DragonBossRig = createDragonBoss(world.dragonColor, world.dragonEmissiveColor);
    dragon.root.position.set(0, 4.6, -24);
    dragon.root.rotation.y = 0; // faces +Z toward unicorn
    dragon.root.visible = false;
    scene.add(dragon.root);

    // Endless Ground & Causeway Track Segments
    const trackLen = 28;
    const numSegments = 6;
    const trackSegments: THREE.Group[] = [];

    textures.trackAlbedo.repeat.set(1, 3);
    textures.trackBump.repeat.set(1, 3);

    const roadGeo = new THREE.BoxGeometry(8.6, 0.4, trackLen);
    const roadMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(world.trackColor),
      map: textures.trackAlbedo,
      bumpMap: textures.trackBump,
      bumpScale: 0.025,
      roughness: 0.68,
      metalness: 0.18,
    });

    const curbGeo = new THREE.BoxGeometry(0.45, 0.55, trackLen);
    const curbMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(world.trackAccentColor),
      emissive: new THREE.Color(world.trackAccentColor),
      emissiveIntensity: 0.42,
      roughness: 0.3,
      metalness: 0.5,
    });

    const sidePlaneGeo = new THREE.PlaneGeometry(75, trackLen);
    sidePlaneGeo.rotateX(-Math.PI / 2);
    const sidePlaneMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(world.skyTopColor).lerp(new THREE.Color(world.trackColor), 0.35),
      roughness: 0.92,
      metalness: 0.05,
    });

    // Reusable Scenery Geometries
    const treeTrunkGeo = new THREE.CylinderGeometry(0.22, 0.4, 3.6, 7);
    const treeCrownGeo = new THREE.ConeGeometry(1.5, 4.2, 7);
    const treeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(world.hemiGroundColor),
      roughness: 0.8,
    });
    const spireDecoGeo = new THREE.ConeGeometry(0.65, 4.8, 6);
    const spireDecoMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(world.crystalColor),
      emissive: new THREE.Color(world.crystalColor),
      emissiveIntensity: 0.32,
      roughness: 0.25,
      metalness: 0.25,
    });

    for (let i = 0; i < numSegments; i++) {
      const seg = new THREE.Group();
      seg.position.z = -i * trackLen;

      const road = new THREE.Mesh(roadGeo, roadMat);
      road.position.y = -0.2;
      road.receiveShadow = true;
      seg.add(road);

      const leftCurb = new THREE.Mesh(curbGeo, curbMat);
      leftCurb.position.set(-4.45, -0.08, 0);
      seg.add(leftCurb);

      const rightCurb = new THREE.Mesh(curbGeo, curbMat);
      rightCurb.position.set(4.45, -0.08, 0);
      seg.add(rightCurb);

      const terrain = new THREE.Mesh(sidePlaneGeo, sidePlaneMat);
      terrain.position.y = -0.42;
      seg.add(terrain);

      // Natural outdoor perimeter barriers (trees & crystal spires)
      for (let side of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const zOff = -trackLen / 2 + k * 9 + Math.random() * 4;
          const xOff = side * (7.2 + Math.random() * 8.5);
          if ((i + k) % 2 === 0) {
            const spire = new THREE.Mesh(spireDecoGeo, spireDecoMat);
            spire.position.set(xOff, 1.8, zOff);
            const s = 0.7 + Math.random() * 0.9;
            spire.scale.set(s, s * 1.15, s);
            spire.rotation.y = Math.random() * Math.PI;
            seg.add(spire);
          } else {
            const trunk = new THREE.Mesh(treeTrunkGeo, treeMat);
            trunk.position.set(xOff, 1.4, zOff);
            const crown = new THREE.Mesh(treeCrownGeo, treeMat);
            crown.position.set(xOff, 4.1, zOff);
            seg.add(trunk, crown);
          }
        }
      }

      scene.add(seg);
      trackSegments.push(seg);
    }

    // Dragon Boss Lane Warning Telegraph Strips
    const telegraphMeshes: THREE.Mesh[] = [];
    const telegraphGeo = new THREE.PlaneGeometry(1.9, 36);
    telegraphGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(world.dragonEmissiveColor),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const m = new THREE.Mesh(telegraphGeo, mat);
      m.position.set(LANE_X[i], 0.03, -15);
      scene.add(m);
      telegraphMeshes.push(m);
    }

    // Shared Entity Geometries & Materials
    const rockGeo = new THREE.DodecahedronGeometry(0.75, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.78,
      metalness: 0.18,
    });

    const barrierGeo = new THREE.BoxGeometry(1.85, 1.15, 0.55);
    const barrierMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: new THREE.Color(world.dragonEmissiveColor),
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.4,
    });

    const wispGeo = new THREE.IcosahedronGeometry(0.58, 1);
    const wispMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0xec4899,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });

    const shardGeo = new THREE.OctahedronGeometry(0.36, 0);
    const shardMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
      roughness: 0.1,
      metalness: 0.2,
      clearcoat: 1,
    });

    const heartGeo = new THREE.OctahedronGeometry(0.42, 1);
    const heartMat = new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.95,
      roughness: 0.15,
      clearcoat: 1,
    });

    const hornOrbGeo = new THREE.SphereGeometry(0.42, 16, 14);
    const hornOrbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });

    const powerUpGeo = new THREE.TorusKnotGeometry(0.32, 0.1, 48, 8);
    const powerUpMats: Record<PowerUpId, THREE.MeshStandardMaterial> = {
      shield: new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.0,
      }),
      magnet: new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0xa855f7,
        emissiveIntensity: 1.0,
      }),
      surge: new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.1,
      }),
      chrono: new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 1.0,
      }),
    };

    const portalTorusGeo = new THREE.TorusGeometry(2.1, 0.24, 16, 48);
    const portalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(world.portalColor),
      emissive: new THREE.Color(world.portalColor),
      emissiveIntensity: 1.35,
      roughness: 0.15,
    });
    const portalInnerGeo = new THREE.CircleGeometry(1.9, 32);
    const portalInnerMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(world.portalColor),
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });

    const blastGeo = new THREE.SphereGeometry(0.56, 14, 12);
    const blastMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: new THREE.Color(world.dragonEmissiveColor),
      emissiveIntensity: 1.8,
    });

    // Pooled Burst Particle System (Zero GC)
    const burstCount = 160;
    const burstPositions = new Float32Array(burstCount * 3);
    const burstVel = new Float32Array(burstCount * 3);
    const burstLife = new Float32Array(burstCount);
    for (let i = 0; i < burstCount; i++) {
      burstPositions[i * 3 + 1] = -999;
      burstLife[i] = 0;
    }
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
    const burstMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      map: textures.sparkleSprite,
      size: 0.26,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const burstPoints = new THREE.Points(burstGeo, burstMat);
    burstPoints.frustumCulled = false;
    scene.add(burstPoints);

    let burstCursor = 0;
    const emitBurst = (x: number, y: number, z: number, colorHex: number, count = 16) => {
      burstMat.color.setHex(colorHex);
      for (let i = 0; i < count; i++) {
        const idx = burstCursor;
        burstCursor = (burstCursor + 1) % burstCount;
        burstPositions[idx * 3] = x;
        burstPositions[idx * 3 + 1] = y;
        burstPositions[idx * 3 + 2] = z;
        burstVel[idx * 3] = (Math.random() - 0.5) * 6.5;
        burstVel[idx * 3 + 1] = 2.0 + Math.random() * 5.0;
        burstVel[idx * 3 + 2] = (Math.random() - 0.5) * 5.0;
        burstLife[idx] = 0.45 + Math.random() * 0.3;
      }
    };

    // Horn Projectile Beam (for Dragon Boss combat)
    const beamGeo = new THREE.CylinderGeometry(0.14, 0.28, 3.2, 10);
    beamGeo.rotateX(Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(appearance.hornGlowColor),
      transparent: true,
      opacity: 0.92,
    });
    const activeBeams: Array<{ mesh: THREE.Mesh; z: number; x: number; y: number }> = [];

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // --- Game Simulation State ---
    const maxHealth = 3 + Math.floor((stats.vitality - 5) / 3);
    let health = maxHealth;
    let lane = 1; // 0, 1, 2
    let targetX: number = LANE_X[1];
    let currentX: number = LANE_X[1];
    let posY = 0;
    let velY = 0;
    let jumpsUsed = 0;
    let coyoteTimer = 0;
    let jumpBufferTimer = 0;
    let invulnTimer = 0;
    let hitstopTimer = 0;
    let shakeTimer = 0;
    let squashTimer = 0;

    let distance = 0;
    let score = 0;
    let shardsCollected = 0;
    let doubleJumps = 0;
    let portalsEntered = 0;
    let dragonsDefeated = 0;
    let combo = 1;
    let maxCombo = 1;
    let hornEnergy = 40;
    let elapsedRunTime = 0;

    const activePowerUps: Partial<Record<PowerUpId, number>> = {};

    // Milestone flags
    let midPortalSpawned = false;
    let bossSpawned = false;
    let bossActive = false;
    let bossDefeated = false;
    let bossHp = 3;
    const bossMaxHp = 3;
    let bossAttackCooldown = 2.6;
    let bossTelegraphLane = -1;
    let bossTelegraphTimer = 0;
    let bossHitFlash = 0;
    let victoryPortalSpawned = false;
    let runFinished = false;

    let bannerText: string | null = `${world.name} — Begin Your Stride`;
    let bannerTimer = 2.6;

    const entities: SpawnedEntity[] = [];
    let nextEntityId = 1;
    let spawnDistAccum = 0;

    const baseSpeed = (18.5 + stats.speed * 0.65) * world.difficultyMultiplier;
    const jumpImpulse = 13.6 + stats.jump * 0.32;
    const gravity = -34;

    const spawnEntity = (
      kind: EntityKind,
      entityLane: number,
      zPos: number,
      powerUpType?: PowerUpId
    ) => {
      let mesh: THREE.Object3D;
      let y = 0.6;
      if (kind === 'rock') {
        mesh = new THREE.Mesh(rockGeo, rockMat);
        mesh.castShadow = true;
        y = 0.68;
      } else if (kind === 'barrier') {
        mesh = new THREE.Mesh(barrierGeo, barrierMat);
        mesh.castShadow = true;
        y = 0.58;
      } else if (kind === 'wisp') {
        mesh = new THREE.Mesh(wispGeo, wispMat);
        mesh.castShadow = true;
        y = 1.25;
      } else if (kind === 'shard') {
        mesh = new THREE.Mesh(shardGeo, shardMat);
        y = 0.95;
      } else if (kind === 'heart') {
        mesh = new THREE.Mesh(heartGeo, heartMat);
        y = 1.05;
      } else if (kind === 'hornOrb') {
        mesh = new THREE.Mesh(hornOrbGeo, hornOrbMat);
        y = 1.15;
      } else if (kind === 'powerup') {
        const pType = powerUpType || 'shield';
        mesh = new THREE.Mesh(powerUpGeo, powerUpMats[pType]);
        y = 1.1;
      } else if (kind === 'dragonBlast') {
        mesh = new THREE.Mesh(blastGeo, blastMat);
        y = 0.95;
      } else {
        // portal or victoryPortal
        const grp = new THREE.Group();
        const ring = new THREE.Mesh(portalTorusGeo, portalMat);
        const inner = new THREE.Mesh(portalInnerGeo, portalInnerMat);
        grp.add(ring, inner);
        mesh = grp;
        y = 2.05;
      }

      const x = kind === 'portal' || kind === 'victoryPortal' ? 0 : LANE_X[entityLane];
      mesh.position.set(x, y, zPos);
      scene.add(mesh);
      entities.push({
        id: nextEntityId++,
        kind,
        lane: entityLane,
        x,
        y,
        z: zPos,
        powerUpType,
        wispPhase: Math.random() * Math.PI * 2,
        mesh,
        collected: false,
      });
    };

    const spawnPattern = () => {
      const z = -98;
      const roll = Math.random();

      if (bossActive && !bossDefeated) {
        // During Dragon Boss, spawn Horn Blast Orbs & light shards + occasional rock
        const orbLane = Math.floor(Math.random() * 3);
        spawnEntity('hornOrb', orbLane, z);
        const shardLane = (orbLane + 1) % 3;
        spawnEntity('shard', shardLane, z - 3.5);
        spawnEntity('shard', shardLane, z - 7);
        if (Math.random() < 0.45) {
          spawnEntity('rock', (orbLane + 2) % 3, z - 2);
        }
        return;
      }

      if (roll < 0.34) {
        // Obstacle + Shard line in safe lane
        const obsLane = Math.floor(Math.random() * 3);
        const safeLane = (obsLane + 1 + Math.floor(Math.random() * 2)) % 3;
        spawnEntity(Math.random() < 0.5 ? 'rock' : 'barrier', obsLane, z);
        spawnEntity('shard', safeLane, z);
        spawnEntity('shard', safeLane, z - 3.2);
        spawnEntity('shard', safeLane, z - 6.4);
      } else if (roll < 0.62) {
        // Two-lane challenge + jumpable barrier or collectible above
        const laneA = Math.floor(Math.random() * 3);
        const laneB = (laneA + 1) % 3;
        spawnEntity('rock', laneA, z);
        spawnEntity('barrier', laneB, z);
        const openLane = (laneA + 2) % 3;
        spawnEntity('shard', openLane, z - 1.5);
        spawnEntity('shard', openLane, z - 4.5);
      } else if (roll < 0.80) {
        // Moving Shadow Wisp + Power-Up chance
        const wLane = Math.floor(Math.random() * 3);
        spawnEntity('wisp', wLane, z);
        if (Math.random() < 0.32) {
          const types: PowerUpId[] = ['shield', 'magnet', 'surge', 'chrono'];
          const pick = types[Math.floor(Math.random() * types.length)];
          spawnEntity('powerup', (wLane + 1) % 3, z - 3, pick);
        } else {
          spawnEntity('shard', (wLane + 1) % 3, z - 2.5);
        }
      } else {
        // Clean Shard Arc + Heart/Powerup
        const sLane = Math.floor(Math.random() * 3);
        for (let k = 0; k < 4; k++) {
          spawnEntity('shard', sLane, z - k * 3);
        }
        if (health < maxHealth && Math.random() < 0.45) {
          spawnEntity('heart', (sLane + 1) % 3, z - 4);
        } else if (Math.random() < 0.45) {
          const types: PowerUpId[] = ['shield', 'magnet', 'surge', 'chrono'];
          spawnEntity('powerup', (sLane + 2) % 3, z - 4, types[Math.floor(Math.random() * types.length)]);
        }
      }
    };

    // --- Input Handling ---
    const moveLeft = () => {
      if (pausedRef.current || runFinished) return;
      if (lane > 0) {
        lane -= 1;
        targetX = LANE_X[lane];
      }
    };

    const moveRight = () => {
      if (pausedRef.current || runFinished) return;
      if (lane < 2) {
        lane += 1;
        targetX = LANE_X[lane];
      }
    };

    const requestJump = () => {
      if (pausedRef.current || runFinished) return;
      jumpBufferTimer = 0.13;
    };

    const triggerHornBlast = () => {
      if (pausedRef.current || runFinished) return;
      if (hornEnergy < 100) return;
      hornEnergy = 0;
      const dur = getPowerUpDuration('surge', powerUpLevels.surge);
      activePowerUps.surge = Math.max(activePowerUps.surge || 0, dur * 0.75);
      soundEngine.playSfx('powerup');
      emitBurst(currentX, posY + 1.2, -0.5, 0xfbbf24, 24);
      bannerText = 'Astral Horn Surge Unleashed!';
      bannerTimer = 1.6;
    };

    if (inputBridgeRef) {
      inputBridgeRef.current = {
        moveLeft,
        moveRight,
        jump: requestJump,
        triggerHornBlast,
      };
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        onPauseToggleRef.current();
        return;
      }
      if (pausedRef.current || runFinished) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        moveLeft();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        moveRight();
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        requestJump();
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
        e.preventDefault();
        triggerHornBlast();
      }
    };

    // Touch swipe controls on canvas
    let touchStartX = 0;
    let touchStartY = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.changedTouches.length === 0) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) moveLeft();
        else moveRight();
      } else if (dy < -28 || (Math.abs(dx) < 18 && Math.abs(dy) < 18)) {
        requestJump();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('touchstart', onTouchStart, { passive: true });
    canvasEl.addEventListener('touchend', onTouchEnd, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const finishRun = (victory: boolean) => {
      if (runFinished) return;
      runFinished = true;
      if (victory) {
        soundEngine.playSfx('victory');
      }
      onRunEndRef.current({
        worldId: world.id,
        victory,
        score: Math.round(score),
        distance: Math.round(distance),
        shardsCollected,
        doubleJumps,
        portalsEntered,
        dragonsDefeated,
        maxCombo,
        durationSeconds: Math.round(elapsedRunTime),
      });
    };

    const damageUnicorn = () => {
      if (invulnTimer > 0) return;
      if ((activePowerUps.surge || 0) > 0) return;

      if ((activePowerUps.shield || 0) > 0) {
        activePowerUps.shield = 0;
        invulnTimer = 1.0;
        shakeTimer = 0.22;
        soundEngine.playSfx('shieldBreak');
        emitBurst(currentX, posY + 1.1, 0, 0x38bdf8, 22);
        bannerText = 'Aegis Shield Absorbed Impact!';
        bannerTimer = 1.4;
        return;
      }

      health -= 1;
      combo = 1;
      invulnTimer = 1.35;
      hitstopTimer = 0.055;
      shakeTimer = 0.32;
      soundEngine.playSfx('hit');
      emitBurst(currentX, posY + 1.0, 0, 0xf43f5e, 22);

      if (health <= 0) {
        health = 0;
        finishRun(false);
      }
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let hudBroadcastTimer = 0;

    const pushHud = () => {
      onHudRef.current({
        score: Math.round(score),
        distance: Math.round(distance),
        targetDistance: world.targetDistance,
        shardsCollected,
        health,
        maxHealth,
        combo,
        hornEnergy: Math.round(hornEnergy),
        activePowerUps: { ...activePowerUps },
        bossActive,
        bossName: `${world.dragonName}, ${world.dragonTitle}`,
        bossHp,
        bossMaxHp,
        bannerText: bannerTimer > 0 ? bannerText : null,
      });
    };
    pushHud();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 0.05);

      if (!pausedRef.current && !runFinished) {
        if (hitstopTimer > 0) {
          hitstopTimer -= dt;
        } else {
          elapsedRunTime += dt;
          if (bannerTimer > 0) bannerTimer -= dt;
          if (invulnTimer > 0) invulnTimer -= dt;
          if (shakeTimer > 0) shakeTimer -= dt;
          if (squashTimer > 0) squashTimer -= dt;

          // Power-up countdowns
          for (const key of ['shield', 'magnet', 'surge', 'chrono'] as PowerUpId[]) {
            const rem = activePowerUps[key];
            if (rem && rem > 0) {
              activePowerUps[key] = Math.max(0, rem - dt);
            }
          }

          const isSurge = (activePowerUps.surge || 0) > 0;
          const isChrono = (activePowerUps.chrono || 0) > 0;
          const isMagnet = (activePowerUps.magnet || 0) > 0;

          const ramp = 1 + Math.min(0.42, distance / (world.targetDistance * 1.4));
          let speed = baseSpeed * ramp;
          if (isSurge) speed *= 1.45;
          if (isChrono) speed *= 0.62;

          distance += speed * dt * 0.85;
          score += speed * dt * 1.6 * combo;
          hornEnergy = Math.min(100, hornEnergy + dt * 4.5);

          // Lane lateral damping
          const prevX = currentX;
          currentX = THREE.MathUtils.damp(currentX, targetX, 15, dt);
          const laneTilt = THREE.MathUtils.clamp((prevX - currentX) * 2.2, -0.35, 0.35);

          // Jump & Double-Jump physics with coyote time + input buffering
          if (posY <= 0.001) {
            coyoteTimer = 0.1;
            jumpsUsed = 0;
          } else {
            coyoteTimer = Math.max(0, coyoteTimer - dt);
          }

          if (jumpBufferTimer > 0) {
            jumpBufferTimer -= dt;
            if (coyoteTimer > 0 && jumpsUsed === 0) {
              velY = jumpImpulse;
              posY = 0.02;
              jumpsUsed = 1;
              coyoteTimer = 0;
              jumpBufferTimer = 0;
              squashTimer = 0.18;
              soundEngine.playSfx('jump');
              emitBurst(currentX, 0.15, 0.2, 0x38bdf8, 10);
            } else if (jumpsUsed === 1) {
              velY = jumpImpulse * 0.92;
              jumpsUsed = 2;
              doubleJumps += 1;
              jumpBufferTimer = 0;
              squashTimer = 0.22;
              soundEngine.playSfx('doubleJump');
              emitBurst(currentX, posY + 0.3, 0, 0xc084fc, 16);
            }
          }

          if (isSurge && posY < 1.2) {
            velY = Math.max(velY, (1.2 - posY) * 8);
          } else {
            velY += gravity * dt;
          }
          posY += velY * dt;
          if (posY <= 0) {
            if (velY < -10) {
              squashTimer = 0.16;
              emitBurst(currentX, 0.08, 0.1, 0x94a3b8, 6);
            }
            posY = 0;
            velY = 0;
          }

          unicorn.root.position.set(currentX, posY, 0);
          const squashScaleY = squashTimer > 0 ? 1 - Math.sin(squashTimer * Math.PI * 5) * 0.08 : 1;
          unicorn.root.scale.set(1 + (1 - squashScaleY) * 0.5, squashScaleY, 1);

          // Flicker gently on invuln
          unicorn.root.visible = invulnTimer <= 0 || Math.floor(invulnTimer * 18) % 2 === 0;

          const animMode = isSurge
            ? 'surge'
            : posY > 0.15
            ? jumpsUsed >= 2
              ? 'double-jump'
              : 'jump'
            : 'gallop';

          unicorn.animate(elapsedRunTime, dt, {
            mode: animMode,
            speedFactor: ramp,
            jumpHeight: posY,
            shieldActive: (activePowerUps.shield || 0) > 0,
            laneTilt,
          });

          // Scroll Track Segments seamlessly
          for (const seg of trackSegments) {
            seg.position.z += speed * dt;
            if (seg.position.z > trackLen) {
              seg.position.z -= trackLen * numSegments;
            }
          }

          // Milestone: Mid-stage Astral Portal
          if (!midPortalSpawned && distance >= world.targetDistance * 0.32) {
            midPortalSpawned = true;
            spawnEntity('portal', 1, -105);
            bannerText = 'Astral Rift Portal Ahead!';
            bannerTimer = 2.2;
          }

          // Milestone: Dragon Boss Encounter
          if (!bossSpawned && distance >= world.targetDistance * 0.56) {
            bossSpawned = true;
            bossActive = true;
            dragon.root.visible = true;
            dragon.root.position.set(0, 5.5, -24);
            soundEngine.playSfx('dragonRoar');
            bannerText = `Boss Encounter: ${world.dragonName} Descends!`;
            bannerTimer = 3.0;
          }

          // Dragon Boss AI & Telegraph Attacks
          if (bossActive && !bossDefeated) {
            const hoverX = Math.sin(elapsedRunTime * 1.1) * 2.3;
            const hoverY = 4.2 + Math.sin(elapsedRunTime * 2.2) * 0.55;
            dragon.root.position.x = THREE.MathUtils.damp(dragon.root.position.x, hoverX, 3.5, dt);
            dragon.root.position.y = THREE.MathUtils.damp(dragon.root.position.y, hoverY, 3.5, dt);
            dragon.root.position.z = THREE.MathUtils.damp(dragon.root.position.z, -21, 3.0, dt);

            if (bossHitFlash > 0) bossHitFlash = Math.max(0, bossHitFlash - dt * 3.5);
            dragon.animate(elapsedRunTime, bossHitFlash);

            if (bossTelegraphTimer > 0) {
              bossTelegraphTimer -= dt;
              telegraphMeshes.forEach((tm, idx) => {
                (tm.material as THREE.MeshBasicMaterial).opacity =
                  idx === bossTelegraphLane ? 0.32 + Math.sin(elapsedRunTime * 24) * 0.14 : 0;
              });
              if (bossTelegraphTimer <= 0) {
                // Fire blast wave down telegraphed lane!
                spawnEntity('dragonBlast', bossTelegraphLane, -22);
                telegraphMeshes.forEach((tm) => {
                  (tm.material as THREE.MeshBasicMaterial).opacity = 0;
                });
                bossTelegraphLane = -1;
              }
            } else {
              bossAttackCooldown -= dt;
              if (bossAttackCooldown <= 0) {
                bossTelegraphLane = lane; // targets current lane with fair 1.3s windup
                bossTelegraphTimer = 1.3;
                bossAttackCooldown = Math.max(2.1, 3.2 - world.difficultyMultiplier * 0.45);
              }
            }
          } else if (bossDefeated && dragon.root.visible) {
            dragon.root.position.y += dt * 7;
            dragon.root.position.z -= dt * 14;
            dragon.animate(elapsedRunTime, 0);
            if (dragon.root.position.y > 22) {
              dragon.root.visible = false;
            }
          }

          // Milestone: Final Victory Portal
          if (!victoryPortalSpawned && distance >= world.targetDistance - 40) {
            victoryPortalSpawned = true;
            if (bossActive && !bossDefeated) {
              // Repel dragon upon reaching the Sanctum Gate
              bossDefeated = true;
              bossActive = false;
              telegraphMeshes.forEach((tm) => {
                (tm.material as THREE.MeshBasicMaterial).opacity = 0;
              });
            }
            spawnEntity('victoryPortal', 1, -100);
            bannerText = 'Sanctum Gate Opened — Gallop Through!';
            bannerTimer = 2.8;
          }

          // Spawning stream
          spawnDistAccum += speed * dt;
          const spawnInterval = bossActive ? 15 : 18;
          if (spawnDistAccum >= spawnInterval && !victoryPortalSpawned) {
            spawnDistAccum = 0;
            spawnPattern();
          }

          // Update Horn Projectiles flying toward Dragon Boss
          for (let i = activeBeams.length - 1; i >= 0; i--) {
            const b = activeBeams[i];
            b.z -= dt * 48;
            b.x = THREE.MathUtils.damp(b.x, dragon.root.position.x, 6, dt);
            b.y = THREE.MathUtils.damp(b.y, dragon.root.position.y, 6, dt);
            b.mesh.position.set(b.x, b.y, b.z);
            if (b.z <= dragon.root.position.z + 1.5) {
              scene.remove(b.mesh);
              activeBeams.splice(i, 1);

              bossHp -= 1;
              bossHitFlash = 1.0;
              hitstopTimer = 0.045;
              shakeTimer = 0.25;
              score += 250;
              soundEngine.playSfx('dragonRoar');
              emitBurst(dragon.root.position.x, dragon.root.position.y, dragon.root.position.z, 0xfbbf24, 28);

              if (bossHp <= 0 && !bossDefeated) {
                bossDefeated = true;
                bossActive = false;
                dragonsDefeated += 1;
                shardsCollected += 45;
                score += 800;
                telegraphMeshes.forEach((tm) => {
                  (tm.material as THREE.MeshBasicMaterial).opacity = 0;
                });
                bannerText = `${world.dragonName} Vanquished! (+45 Shards)`;
                bannerTimer = 2.8;
              }
            }
          }

          // Move & Collide Entities
          for (let i = entities.length - 1; i >= 0; i--) {
            const ent = entities[i];
            const entSpeed = ent.kind === 'dragonBlast' ? speed * 1.65 : speed;
            ent.z += entSpeed * dt;

            if (ent.kind === 'wisp' && !ent.collected) {
              ent.x = Math.sin(elapsedRunTime * 2.3 + (ent.wispPhase || 0)) * 2.4;
              ent.mesh.rotation.y += dt * 3;
            } else if (
              ent.kind === 'shard' ||
              ent.kind === 'heart' ||
              ent.kind === 'powerup' ||
              ent.kind === 'hornOrb'
            ) {
              ent.mesh.rotation.y += dt * 2.6;
              if (isMagnet && !ent.collected && ent.z > -22 && ent.z < 2) {
                ent.x = THREE.MathUtils.damp(ent.x, currentX, 9.5, dt);
                ent.y = THREE.MathUtils.damp(ent.y, posY + 0.9, 9.5, dt);
              }
            } else if (ent.kind === 'portal' || ent.kind === 'victoryPortal') {
              ent.mesh.rotation.z += dt * 1.2;
            }

            ent.mesh.position.set(ent.x, ent.y, ent.z);

            // Collision Check against Unicorn at z ≈ 0
            if (!ent.collected && Math.abs(ent.z) < 1.15) {
              const dx = Math.abs(ent.x - currentX);
              if (ent.kind === 'portal') {
                ent.collected = true;
                portalsEntered += 1;
                shardsCollected += 25;
                score += 350;
                health = Math.min(maxHealth, health + 1);
                soundEngine.playSfx('portal');
                emitBurst(currentX, posY + 1.2, 0, 0x22d3ee, 28);
                bannerText = 'Astral Portal Traversed! +1 Heart & +25 Shards';
                bannerTimer = 2.2;
              } else if (ent.kind === 'victoryPortal') {
                ent.collected = true;
                shardsCollected += 40;
                score += 1000;
                emitBurst(currentX, posY + 1.2, 0, 0xfbbf24, 34);
                finishRun(true);
              } else if (dx < 0.92) {
                if (ent.kind === 'shard') {
                  ent.collected = true;
                  ent.mesh.visible = false;
                  shardsCollected += 1;
                  combo = Math.min(8, combo + 1);
                  maxCombo = Math.max(maxCombo, combo);
                  score += 35 * combo;
                  hornEnergy = Math.min(100, hornEnergy + 7);
                  soundEngine.playSfx('shard');
                  emitBurst(ent.x, ent.y, ent.z, 0x38bdf8, 10);
                } else if (ent.kind === 'heart') {
                  ent.collected = true;
                  ent.mesh.visible = false;
                  health = Math.min(maxHealth, health + 1);
                  soundEngine.playSfx('powerup');
                  emitBurst(ent.x, ent.y, ent.z, 0xf43f5e, 14);
                } else if (ent.kind === 'hornOrb') {
                  ent.collected = true;
                  ent.mesh.visible = false;
                  soundEngine.playSfx('powerup');
                  emitBurst(ent.x, ent.y, ent.z, 0xfbbf24, 14);
                  if (bossActive && !bossDefeated) {
                    const bMesh = new THREE.Mesh(beamGeo, beamMat);
                    bMesh.position.set(currentX, posY + 1.4, -1.0);
                    scene.add(bMesh);
                    activeBeams.push({ mesh: bMesh, x: currentX, y: posY + 1.4, z: -1.0 });
                  } else {
                    hornEnergy = Math.min(100, hornEnergy + 35);
                  }
                } else if (ent.kind === 'powerup' && ent.powerUpType) {
                  ent.collected = true;
                  ent.mesh.visible = false;
                  const pId = ent.powerUpType;
                  activePowerUps[pId] = getPowerUpDuration(pId, powerUpLevels[pId] || 1);
                  soundEngine.playSfx('powerup');
                  emitBurst(ent.x, ent.y, ent.z, 0xc084fc, 18);
                  const names: Record<PowerUpId, string> = {
                    shield: 'Aegis Shield Active',
                    magnet: 'Starlight Magnet Active',
                    surge: 'Winged Surge Engaged',
                    chrono: 'Chrono Veil Active',
                  };
                  bannerText = names[pId];
                  bannerTimer = 1.6;
                } else if (
                  ent.kind === 'rock' ||
                  ent.kind === 'barrier' ||
                  ent.kind === 'wisp' ||
                  ent.kind === 'dragonBlast'
                ) {
                  // Check vertical clearance (jumping cleanly clears rocks & low barriers!)
                  const obstacleHeight = ent.kind === 'wisp' ? 1.55 : 1.02;
                  if (isSurge) {
                    ent.collected = true;
                    ent.mesh.visible = false;
                    score += 120;
                    emitBurst(ent.x, ent.y, ent.z, 0xfbbf24, 16);
                  } else if (posY < obstacleHeight) {
                    ent.collected = true;
                    damageUnicorn();
                  }
                }
              }
            }

            if (ent.z > 9) {
              scene.remove(ent.mesh);
              entities.splice(i, 1);
            }
          }

          // Update Burst Particles
          const bAttr = burstGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < burstCount; i++) {
            if (burstLife[i] > 0) {
              burstLife[i] -= dt;
              burstPositions[i * 3] += burstVel[i * 3] * dt;
              burstPositions[i * 3 + 1] += burstVel[i * 3 + 1] * dt;
              burstPositions[i * 3 + 2] += burstVel[i * 3 + 2] * dt;
              burstVel[i * 3 + 1] -= 12 * dt;
              if (burstLife[i] <= 0) {
                burstPositions[i * 3 + 1] = -999;
              }
            }
          }
          bAttr.needsUpdate = true;

          // Smooth Dynamic Camera Chase + FOV Surge + Decaying Shake
          const targetFov = isSurge ? 68 : baseFov;
          if (Math.abs(camera.fov - targetFov) > 0.05) {
            camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 6, dt);
            camera.updateProjectionMatrix();
          }

          let shakeX = 0;
          let shakeY = 0;
          if (shakeTimer > 0 && shakeEnabledRef.current && !reducedMotionRef.current) {
            const mag = shakeTimer * 0.55;
            shakeX = (Math.random() - 0.5) * mag;
            shakeY = (Math.random() - 0.5) * mag;
          }

          camera.position.x = THREE.MathUtils.damp(camera.position.x, currentX * 0.62, 8, dt) + shakeX;
          camera.position.y = THREE.MathUtils.damp(camera.position.y, 3.55 + posY * 0.45, 7, dt) + shakeY;
          camera.lookAt(currentX * 0.45, 1.35 + posY * 0.35, -8.5);
        }

        hudBroadcastTimer += dt;
        if (hudBroadcastTimer >= 0.08) {
          hudBroadcastTimer = 0;
          pushHud();
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      canvasEl.removeEventListener('touchstart', onTouchStart);
      canvasEl.removeEventListener('touchend', onTouchEnd);
      canvasEl.removeEventListener('webglcontextlost', onLost);
      canvasEl.removeEventListener('webglcontextrestored', onRestored);

      unicorn.dispose();
      dragon.dispose();
      textures.dispose();
      envTex.dispose();
      roadGeo.dispose();
      roadMat.dispose();
      curbGeo.dispose();
      curbMat.dispose();
      sidePlaneGeo.dispose();
      sidePlaneMat.dispose();
      treeTrunkGeo.dispose();
      treeCrownGeo.dispose();
      treeMat.dispose();
      spireDecoGeo.dispose();
      spireDecoMat.dispose();
      telegraphGeo.dispose();
      telegraphMeshes.forEach((t) => (t.material as THREE.Material).dispose());
      rockGeo.dispose();
      rockMat.dispose();
      barrierGeo.dispose();
      barrierMat.dispose();
      wispGeo.dispose();
      wispMat.dispose();
      shardGeo.dispose();
      shardMat.dispose();
      heartGeo.dispose();
      heartMat.dispose();
      hornOrbGeo.dispose();
      hornOrbMat.dispose();
      powerUpGeo.dispose();
      Object.values(powerUpMats).forEach((m) => m.dispose());
      portalTorusGeo.dispose();
      portalMat.dispose();
      portalInnerGeo.dispose();
      portalInnerMat.dispose();
      blastGeo.dispose();
      blastMat.dispose();
      burstGeo.dispose();
      burstMat.dispose();
      beamGeo.dispose();
      beamMat.dispose();

      renderer.dispose();
      if (canvasEl.parentElement === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [runKey, world, appearance, stats, powerUpLevels, graphicsQuality]);

  if (contextLost) {
    return (
      <div
        className="w-full h-full flex items-center justify-center bg-[#070913] text-slate-200"
        style={{
          backgroundImage: `linear-gradient(to top, rgba(7,9,19,0.9), rgba(7,9,19,0.5)), url(${world.imagePath})`,
          backgroundSize: 'cover',
        }}
      >
        <p className="text-sm font-medium bg-slate-950/90 px-4 py-2 rounded-lg border border-white/10">
          3D Graphics context paused — restoring viewport...
        </p>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full overflow-hidden select-none" />;
};
