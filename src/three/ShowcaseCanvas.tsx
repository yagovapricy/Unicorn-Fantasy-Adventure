import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { UnicornAppearance, WorldConfig } from '../types/game';
import { createProceduralTextures } from './textures';
import { createRealisticUnicorn, UnicornRig } from './UnicornModel';

interface ShowcaseCanvasProps {
  appearance: UnicornAppearance;
  world: WorldConfig;
  mode: 'menu' | 'inspect';
  reducedMotion?: boolean;
  className?: string;
}

const _vec3 = new THREE.Vector3();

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

export const ShowcaseCanvas: React.FC<ShowcaseCanvasProps> = ({
  appearance,
  world,
  mode,
  reducedMotion = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<UnicornRig | null>(null);
  const appearanceRef = useRef(appearance);
  const worldRef = useRef(world);
  const modeRef = useRef(mode);
  const reducedMotionRef = useRef(reducedMotion);
  const [contextLost, setContextLost] = useState(false);

  appearanceRef.current = appearance;
  worldRef.current = world;
  modeRef.current = mode;
  reducedMotionRef.current = reducedMotion;

  // Live update unicorn appearance without rebuilding scene
  useEffect(() => {
    if (rigRef.current) {
      rigRef.current.updateAppearance(appearance);
    }
  }, [appearance]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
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
    scene.background = new THREE.Color(worldRef.current.skyHorizonColor);
    scene.fog = new THREE.FogExp2(worldRef.current.fogColor, 0.042);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(-2.35, 1.55, -2.55);
    camera.lookAt(0, 1.08, -0.1);

    // Three-point warm/cool studio & outdoor sanctuary rig
    const hemi = new THREE.HemisphereLight(
      new THREE.Color(worldRef.current.hemiSkyColor),
      new THREE.Color(worldRef.current.hemiGroundColor),
      0.85
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(-4.5, 7.5, -5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    const d = 4.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      new THREE.Color(worldRef.current.crystalColor),
      1.6
    );
    rimLight.position.set(4.5, 3.8, 4.2);
    scene.add(rimLight);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const unicorn = createRealisticUnicorn(appearanceRef.current, textures);
    scene.add(unicorn.root);
    rigRef.current = unicorn;

    // Grounded Sanctuary Dais + Extended Horizon Terrain (No floating void box)
    const terrainGeo = new THREE.CircleGeometry(45, 48);
    terrainGeo.rotateX(-Math.PI / 2);
    const terrainMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(worldRef.current.trackColor),
      roughness: 0.85,
      metalness: 0.1,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    const daisGeo = new THREE.CylinderGeometry(1.95, 2.25, 0.14, 36);
    daisGeo.translate(0, -0.07, 0);
    const daisMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.35,
    });
    const dais = new THREE.Mesh(daisGeo, daisMat);
    dais.receiveShadow = true;
    scene.add(dais);

    const runeRingGeo = new THREE.RingGeometry(1.72, 1.84, 48);
    runeRingGeo.rotateX(-Math.PI / 2);
    const runeRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(worldRef.current.trackAccentColor),
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const runeRing = new THREE.Mesh(runeRingGeo, runeRingMat);
    runeRing.position.y = 0.01;
    scene.add(runeRing);

    // Instanced Perimeter Crystal Spires
    const spireCount = 24;
    const spireGeo = new THREE.ConeGeometry(0.32, 2.4, 6);
    spireGeo.translate(0, 1.2, 0);
    const spireMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(worldRef.current.crystalColor),
      emissive: new THREE.Color(worldRef.current.crystalColor),
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.25,
      clearcoat: 0.8,
    });
    const spires = new THREE.InstancedMesh(spireGeo, spireMat, spireCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < spireCount; i++) {
      const ang = (i / spireCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
      const rad = 7.5 + (i % 3) * 3.8 + Math.random() * 2.5;
      dummy.position.set(Math.cos(ang) * rad, -0.05, Math.sin(ang) * rad);
      const s = 0.65 + Math.random() * 1.35;
      dummy.scale.set(s, s * (0.9 + Math.random() * 0.6), s);
      dummy.rotation.set((Math.random() - 0.5) * 0.18, Math.random() * Math.PI, (Math.random() - 0.5) * 0.18);
      dummy.updateMatrix();
      spires.setMatrixAt(i, dummy.matrix);
    }
    spires.instanceMatrix.needsUpdate = true;
    spires.computeBoundingSphere();
    scene.add(spires);

    // Ambient Starlight Motes
    const moteCount = 120;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.8 + Math.random() * 12;
      motePos[i * 3] = Math.cos(a) * r;
      motePos[i * 3 + 1] = 0.4 + Math.random() * 4.5;
      motePos[i * 3 + 2] = Math.sin(a) * r;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xffffff,
      map: textures.sparkleSprite,
      size: 0.12,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Drag-to-orbit inspection state
    let orbitYaw = -2.35; // 3/4 front-left presentation
    let targetYaw = -2.35;
    let isDragging = false;
    let lastX = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (modeRef.current !== 'inspect') return;
      isDragging = true;
      lastX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      targetYaw -= dx * 0.01;
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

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
      const elapsed = clock.getElapsedTime();

      // Sync world palette dynamically
      const w = worldRef.current;
      (scene.background as THREE.Color).set(w.skyHorizonColor);
      (scene.fog as THREE.FogExp2).color.set(w.fogColor);
      runeRingMat.color.set(w.trackAccentColor);
      spireMat.color.set(w.crystalColor);
      spireMat.emissive.set(w.crystalColor);
      rimLight.color.set(w.crystalColor);

      if (!isDragging && !reducedMotionRef.current) {
        if (modeRef.current === 'menu') {
          targetYaw = -2.42 + Math.sin(elapsed * 0.22) * 0.45;
        } else {
          targetYaw += dt * 0.28;
        }
      }

      orbitYaw = THREE.MathUtils.damp(orbitYaw, targetYaw, 5.5, dt);
      const radius = modeRef.current === 'menu' ? 3.85 : 3.25;
      const camX = Math.sin(orbitYaw) * radius;
      const camZ = Math.cos(orbitYaw) * radius;
      // Offset look target slightly left in menu mode so right-side overlay sits over calm space
      const lookOffsetX = modeRef.current === 'menu' ? 0.55 : 0;

      camera.position.set(camX, modeRef.current === 'menu' ? 1.65 : 1.52, camZ);
      _vec3.set(lookOffsetX, 1.05, -0.05);
      camera.lookAt(_vec3);

      unicorn.animate(elapsed, dt, { mode: 'idle' });
      motes.rotation.y = elapsed * 0.06;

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
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('webglcontextlost', onLost);
      canvasEl.removeEventListener('webglcontextrestored', onRestored);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);

      unicorn.dispose();
      textures.dispose();
      envTex.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      daisGeo.dispose();
      daisMat.dispose();
      runeRingGeo.dispose();
      runeRingMat.dispose();
      spireGeo.dispose();
      spireMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      renderer.dispose();
      if (canvasEl.parentElement === container) {
        container.removeChild(canvasEl);
      }
    };
  }, []);

  if (contextLost) {
    return (
      <div
        className={`relative overflow-hidden bg-[#070913] ${className}`}
        style={{
          backgroundImage: `linear-gradient(to top, rgba(7,9,19,0.92), rgba(7,9,19,0.4)), url(${world.imagePath})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full overflow-hidden select-none ${
        mode === 'inspect' ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
    />
  );
};
