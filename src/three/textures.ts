import * as THREE from 'three';

export interface ProceduralTexturePack {
  furAlbedo: THREE.CanvasTexture;
  furBump: THREE.CanvasTexture;
  hornBump: THREE.CanvasTexture;
  trackAlbedo: THREE.CanvasTexture;
  trackBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  sparkleSprite: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy = 4): ProceduralTexturePack {
  // 1. Detailed Equine Fur Albedo & Bump Maps (512x512)
  const furCanvas = document.createElement('canvas');
  furCanvas.width = 512;
  furCanvas.height = 512;
  const fCtx = furCanvas.getContext('2d')!;

  const furBumpCanvas = document.createElement('canvas');
  furBumpCanvas.width = 512;
  furBumpCanvas.height = 512;
  const fbCtx = furBumpCanvas.getContext('2d')!;

  fCtx.fillStyle = '#e8ecf2';
  fCtx.fillRect(0, 0, 512, 512);
  fbCtx.fillStyle = '#808080';
  fbCtx.fillRect(0, 0, 512, 512);

  // Soft anatomical dapple mottling
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 18 + Math.random() * 44;
    const grad = fCtx.createRadialGradient(x, y, 2, x, y, r);
    const tone = Math.random() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(180,190,208,0.11)';
    grad.addColorStop(0, tone);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    fCtx.fillStyle = grad;
    fCtx.beginPath();
    fCtx.arc(x, y, r, 0, Math.PI * 2);
    fCtx.fill();
  }

  // Thousands of fine directional fur micro-strands
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 7 + Math.random() * 14;
    const angle = (Math.random() - 0.5) * 0.22;
    const bright = Math.random() > 0.45;
    fCtx.strokeStyle = bright ? 'rgba(255,255,255,0.16)' : 'rgba(145,155,175,0.14)';
    fCtx.lineWidth = 0.8 + Math.random() * 0.9;
    fCtx.beginPath();
    fCtx.moveTo(x, y);
    fCtx.lineTo(x + Math.sin(angle) * len, y + Math.cos(angle) * len);
    fCtx.stroke();

    fbCtx.strokeStyle = bright ? 'rgba(220,220,220,0.28)' : 'rgba(55,55,55,0.25)';
    fbCtx.lineWidth = 1.0;
    fbCtx.beginPath();
    fbCtx.moveTo(x, y);
    fbCtx.lineTo(x + Math.sin(angle) * len, y + Math.cos(angle) * len);
    fbCtx.stroke();
  }

  const furAlbedo = new THREE.CanvasTexture(furCanvas);
  furAlbedo.colorSpace = THREE.SRGBColorSpace;
  furAlbedo.wrapS = THREE.RepeatWrapping;
  furAlbedo.wrapT = THREE.RepeatWrapping;
  furAlbedo.repeat.set(2, 2);
  furAlbedo.anisotropy = maxAnisotropy;

  const furBump = new THREE.CanvasTexture(furBumpCanvas);
  furBump.wrapS = THREE.RepeatWrapping;
  furBump.wrapT = THREE.RepeatWrapping;
  furBump.repeat.set(2, 2);
  furBump.anisotropy = maxAnisotropy;

  // 2. Horn Spiral Fluting Bump Map
  const hornCanvas = document.createElement('canvas');
  hornCanvas.width = 256;
  hornCanvas.height = 256;
  const hCtx = hornCanvas.getContext('2d')!;
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x += 2) {
      const wave = Math.sin((x / 256) * Math.PI * 12 + (y / 256) * Math.PI * 8);
      const v = Math.floor(128 + wave * 95);
      hCtx.fillStyle = `rgb(${v},${v},${v})`;
      hCtx.fillRect(x, y, 2, 1);
    }
  }
  const hornBump = new THREE.CanvasTexture(hornCanvas);
  hornBump.wrapS = THREE.RepeatWrapping;
  hornBump.wrapT = THREE.RepeatWrapping;

  // 3. Rune-Carved Fantasy Stone Track Texture (512x512)
  const trackCanvas = document.createElement('canvas');
  trackCanvas.width = 512;
  trackCanvas.height = 512;
  const tCtx = trackCanvas.getContext('2d')!;

  const trackBumpCanvas = document.createElement('canvas');
  trackBumpCanvas.width = 512;
  trackBumpCanvas.height = 512;
  const tbCtx = trackBumpCanvas.getContext('2d')!;

  tCtx.fillStyle = '#cbd5e1';
  tCtx.fillRect(0, 0, 512, 512);
  tbCtx.fillStyle = '#888888';
  tbCtx.fillRect(0, 0, 512, 512);

  // Stone slab seams & grain
  for (let row = 0; row < 4; row++) {
    const y = row * 128;
    tCtx.strokeStyle = 'rgba(30,41,59,0.45)';
    tCtx.lineWidth = 4;
    tCtx.beginPath();
    tCtx.moveTo(0, y);
    tCtx.lineTo(512, y);
    tCtx.stroke();

    tbCtx.strokeStyle = '#222222';
    tbCtx.lineWidth = 5;
    tbCtx.beginPath();
    tbCtx.moveTo(0, y);
    tbCtx.lineTo(512, y);
    tbCtx.stroke();

    const offset = row % 2 === 0 ? 0 : 85;
    for (let x = offset; x < 512; x += 170) {
      tCtx.beginPath();
      tCtx.moveTo(x, y);
      tCtx.lineTo(x, y + 128);
      tCtx.stroke();
      tbCtx.beginPath();
      tbCtx.moveTo(x, y);
      tbCtx.lineTo(x, y + 128);
      tbCtx.stroke();
    }
  }

  // Subtle lane divider inlaid runes
  const laneXs = [170, 342];
  for (const lx of laneXs) {
    tCtx.strokeStyle = 'rgba(255,255,255,0.45)';
    tCtx.lineWidth = 3;
    tCtx.setLineDash([18, 14]);
    tCtx.beginPath();
    tCtx.moveTo(lx, 0);
    tCtx.lineTo(lx, 512);
    tCtx.stroke();
    tCtx.setLineDash([]);
  }

  // Micro stone speckle
  for (let i = 0; i < 1800; i++) {
    const sx = Math.random() * 512;
    const sy = Math.random() * 512;
    const s = 1 + Math.random() * 2.5;
    tCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.09)';
    tCtx.fillRect(sx, sy, s, s);
  }

  const trackAlbedo = new THREE.CanvasTexture(trackCanvas);
  trackAlbedo.colorSpace = THREE.SRGBColorSpace;
  trackAlbedo.wrapS = THREE.RepeatWrapping;
  trackAlbedo.wrapT = THREE.RepeatWrapping;
  trackAlbedo.anisotropy = maxAnisotropy;

  const trackBump = new THREE.CanvasTexture(trackBumpCanvas);
  trackBump.wrapS = THREE.RepeatWrapping;
  trackBump.wrapT = THREE.RepeatWrapping;
  trackBump.anisotropy = maxAnisotropy;

  // 4. Soft Radial Contact Shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.75)');
  sGrad.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  // 5. Starlight Sparkle Particle Sprite
  const sparkCanvas = document.createElement('canvas');
  sparkCanvas.width = 64;
  sparkCanvas.height = 64;
  const spCtx = sparkCanvas.getContext('2d')!;
  const spGrad = spCtx.createRadialGradient(32, 32, 1, 32, 32, 30);
  spGrad.addColorStop(0, 'rgba(255,255,255,1)');
  spGrad.addColorStop(0.3, 'rgba(255,255,255,0.8)');
  spGrad.addColorStop(1, 'rgba(255,255,255,0)');
  spCtx.fillStyle = spGrad;
  spCtx.fillRect(0, 0, 64, 64);
  const sparkleSprite = new THREE.CanvasTexture(sparkCanvas);

  return {
    furAlbedo,
    furBump,
    hornBump,
    trackAlbedo,
    trackBump,
    contactShadow,
    sparkleSprite,
    dispose: () => {
      furAlbedo.dispose();
      furBump.dispose();
      hornBump.dispose();
      trackAlbedo.dispose();
      trackBump.dispose();
      contactShadow.dispose();
      sparkleSprite.dispose();
    },
  };
}
