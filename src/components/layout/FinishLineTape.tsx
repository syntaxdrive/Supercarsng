import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface RibbonTextureSet {
  colorMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  underColorMap: THREE.CanvasTexture;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createSilkRibbonTextures(maxAnisotropy: number): RibbonTextureSet {
  const width = 1024;
  const height = 128;

  // 1. Firebase Red-Orange Satin Finish-Line Albedo Map
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#961A09');
  grad.addColorStop(0.18, '#D83B14');
  grad.addColorStop(0.5, '#FF5722');
  grad.addColorStop(0.82, '#DC3E15');
  grad.addColorStop(1, '#8A1608');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle satin diagonal twill micro-weave
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  for (let x = -height; x < width + height; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height, height);
    ctx.stroke();
  }

  // Checkered Finish-Line Trim Top & Bottom
  const trimHeight = 14;
  const sq = 7;
  for (let x = 0; x < width; x += sq) {
    const col = Math.floor(x / sq);
    ctx.fillStyle = col % 2 === 0 ? '#FFFFFF' : '#141619';
    ctx.fillRect(x, 0, sq, sq);
    ctx.fillStyle = col % 2 === 1 ? '#FFFFFF' : '#141619';
    ctx.fillRect(x, sq, sq, sq);

    const by = height - trimHeight;
    ctx.fillStyle = col % 2 === 0 ? '#FFFFFF' : '#141619';
    ctx.fillRect(x, by, sq, sq);
    ctx.fillStyle = col % 2 === 1 ? '#FFFFFF' : '#141619';
    ctx.fillRect(x, by + sq, sq, sq);
  }

  // Crisp white selvedge stripes framing the text lane
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fillRect(0, trimHeight + 3, width, 1.5);
  ctx.fillRect(0, height - trimHeight - 4.5, width, 1.5);

  // Crisp woven motorsport typography
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const centerY = height / 2 + 1;

  const segments = [
    'SUPERCARS.NG',
    'FINISH LINE SHOWROOM',
    'NATIONWIDE NIGERIA',
    'VERIFIED EXOTICS',
  ];
  const slotWidth = width / segments.length;

  segments.forEach((label, idx) => {
    const cx = idx * slotWidth + slotWidth / 2;
    ctx.font = '700 22px "Archivo", Arial, sans-serif';
    ctx.fillText(label, cx, centerY);

    const dx = (idx + 1) * slotWidth;
    ctx.save();
    ctx.translate(dx, centerY);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = '#D83B14';
    ctx.fillRect(-2.5, -2.5, 5, 5);
    ctx.restore();
  });

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;
  colorMap.repeat.set(2.5, 1);
  colorMap.anisotropy = Math.min(maxAnisotropy, 4);
  colorMap.needsUpdate = true;

  // 2. Compact Woven Fabric Normal Map (Linear Space)
  const normCanvas = document.createElement('canvas');
  normCanvas.width = 256;
  normCanvas.height = 64;
  const nCtx = normCanvas.getContext('2d')!;
  const imgData = nCtx.createImageData(256, 64);
  const data = imgData.data;

  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4;
      const twill = Math.sin((x + y * 0.7) * 1.2);
      const weft = Math.cos(y * 2.0);
      const borderRidge = Math.abs(y - 7) < 2 || Math.abs(y - 57) < 2 ? 0.6 : 0;

      const nx = Math.max(-1, Math.min(1, twill * 0.15));
      const ny = Math.max(-1, Math.min(1, weft * 0.11 + borderRidge));

      data[i] = Math.round((nx * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[i + 2] = 248;
      data[i + 3] = 255;
    }
  }
  nCtx.putImageData(imgData, 0, 0);

  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;
  normalMap.repeat.set(14, 1);
  normalMap.anisotropy = Math.min(maxAnisotropy, 4);
  normalMap.needsUpdate = true;

  // 3. Secondary Charcoal Companion Ribbon Texture with Ember Pin-Stripes
  const underCanvas = document.createElement('canvas');
  underCanvas.width = 256;
  underCanvas.height = 32;
  const uCtx = underCanvas.getContext('2d')!;
  uCtx.fillStyle = '#15171A';
  uCtx.fillRect(0, 0, 256, 32);
  uCtx.fillStyle = '#F4511E';
  uCtx.fillRect(0, 3, 256, 2);
  uCtx.fillRect(0, 27, 256, 2);
  const underColorMap = new THREE.CanvasTexture(underCanvas);
  underColorMap.colorSpace = THREE.SRGBColorSpace;
  underColorMap.wrapS = THREE.RepeatWrapping;
  underColorMap.wrapT = THREE.ClampToEdgeWrapping;
  underColorMap.repeat.set(6, 1);
  underColorMap.anisotropy = Math.min(maxAnisotropy, 4);
  underColorMap.needsUpdate = true;

  return { colorMap, normalMap, underColorMap };
}

function createWindRibbonMaterial(options: {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughness: number;
  metalness: number;
  emissive: number;
  emissiveIntensity: number;
  phase: number;
  windMultiplier: number;
  halfWidth: number;
}): {
  material: THREE.MeshStandardMaterial;
  uniforms: {
    uTime: { value: number };
    uWind: { value: number };
    uPhase: { value: number };
    uMouse: { value: THREE.Vector2 };
    uGust: { value: number };
    uHalfWidth: { value: number };
  };
} {
  const uniforms = {
    uTime: { value: 0 },
    uWind: { value: options.windMultiplier },
    uPhase: { value: options.phase },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uGust: { value: 0 },
    uHalfWidth: { value: options.halfWidth },
  };

  const material = new THREE.MeshStandardMaterial({
    map: options.map,
    normalMap: options.normalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: options.roughness,
    metalness: options.metalness,
    emissive: new THREE.Color(options.emissive),
    emissiveIntensity: options.emissiveIntensity,
    envMapIntensity: 0.85,
    side: THREE.DoubleSide,
  });

  material.customProgramCacheKey = () => `supercars-ember-ribbon-${options.phase}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWind = uniforms.uWind;
    shader.uniforms.uPhase = uniforms.uPhase;
    shader.uniforms.uMouse = uniforms.uMouse;
    shader.uniforms.uGust = uniforms.uGust;
    shader.uniforms.uHalfWidth = uniforms.uHalfWidth;

    const windGlsl = `
      uniform float uTime;
      uniform float uWind;
      uniform float uPhase;
      uniform vec2 uMouse;
      uniform float uGust;
      uniform float uHalfWidth;

      void calcRibbonAndDerivatives(vec3 p, out vec3 outPos, out vec3 outNormal) {
        float nx = clamp(p.x / max(uHalfWidth, 0.001), -1.0, 1.0);
        float env = 0.24 + 0.76 * sin((nx * 0.5 + 0.5) * 3.14159265);
        float t = uTime;

        float a1 = p.x * 0.58 - t * 2.15 + uPhase;
        float a2 = p.x * 1.35 - t * 3.45 + p.y * 1.5 + uPhase * 1.3;
        float a3 = p.x * 2.8 - t * 5.6 + p.y * 2.6 + uPhase;

        float s1 = sin(a1);
        float c1 = cos(a1);
        float s2 = sin(a2);
        float c2 = cos(a2);
        float s3 = sin(a3);
        float c3 = cos(a3);

        float edgeFactor = 0.5 + 0.5 * abs(p.y);
        float wZ = (s1 * 0.44 + s2 * 0.18 + s3 * 0.045 * edgeFactor) * uWind * env;
        float dwZdx = (c1 * 0.58 * 0.44 + c2 * 1.35 * 0.18 + c3 * 2.8 * 0.045 * edgeFactor) * uWind * env;

        float sagY = -0.15 * (1.0 - nx * nx) + sin(p.x * 0.45 - t * 1.5 + uPhase) * 0.15 * env;
        float twistAngle = sin(p.x * 0.44 - t * 1.8 + uPhase) * 0.22 * env;

        float dx = nx * 1.8 - uMouse.x * 1.8;
        float dy = p.y * 0.4 - uMouse.y * 0.4;
        float distSq = dx * dx + dy * dy;
        float pointerRipple = 0.0;
        if (uGust > 0.005) {
          float dist = sqrt(distSq);
          pointerRipple = exp(-distSq * 3.2) * uGust * sin(dist * 8.5 - t * 7.2 + 1.0) * 0.34;
        }

        float yDisp = sagY + sin(twistAngle) * p.y * 0.38 + pointerRipple * 0.22;
        float zDisp = wZ + sin(twistAngle) * p.y * 0.48 + pointerRipple;

        outPos = vec3(p.x, p.y + yDisp, p.z + zDisp);

        // Fast analytical surface normal from dominant wave & twist slope
        vec3 tx = vec3(1.0, 0.0, dwZdx);
        vec3 ty = vec3(0.0, 1.0, sin(twistAngle) * 0.48);
        outNormal = normalize(cross(tx, ty));
      }
    `;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${windGlsl}`)
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
         vec3 _ribbonPos;
         vec3 _ribbonNorm;
         calcRibbonAndDerivatives(position, _ribbonPos, _ribbonNorm);
         objectNormal = _ribbonNorm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         transformed = _ribbonPos;`
      );
  };

  return { material, uniforms };
}

export function FinishLineTape() {
  const sectionRef = useRef<HTMLElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0, gust: 0 });
  const boundsRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const container = mountRef.current;
    const sectionEl = sectionRef.current;
    if (!container || !sectionEl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    let scene: THREE.Scene;
    let camera: THREE.PerspectiveCamera;
    let envRT: THREE.WebGLRenderTarget;
    let textures: RibbonTextureSet;
    let mainGeo: THREE.PlaneGeometry;
    let underGeo: THREE.PlaneGeometry;
    let clampGeo: THREE.CylinderGeometry;
    let clampCapGeo: THREE.SphereGeometry;
    let clampMat: THREE.MeshStandardMaterial;
    let mainMatBundle: ReturnType<typeof createWindRibbonMaterial>;
    let underMatBundle: ReturnType<typeof createWindRibbonMaterial>;

    try {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.setClearColor(0x000000, 0);
      // Keep pixel ratio lean for buttery 60fps page scrolling across Retina & desktop GPUs
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.25));

      const initialW = Math.max(container.clientWidth, 320);
      const initialH = Math.max(container.clientHeight, 150);
      renderer.setSize(initialW, initialH);

      const canvas = renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(canvas);

      scene = new THREE.Scene();

      camera = new THREE.PerspectiveCamera(32, initialW / initialH, 0.1, 100);
      camera.position.set(0, 0.12, 7.6);
      camera.lookAt(0, 0, 0);

      // Lightweight one-time procedural IBL studio reflection (no per-frame overhead)
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      // Fast 3-Point Warm/Cool + Firebase Ember Rim Lighting
      const hemiLight = new THREE.HemisphereLight(0xfff4ed, 0x240b05, 0.9);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff6ed, 2.3);
      keyLight.position.set(4.2, 5.0, 6.2);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xff7a4d, 1.55);
      rimLight.position.set(-4.8, -2.2, 3.4);
      scene.add(rimLight);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      textures = createSilkRibbonTextures(maxAniso);

      const ribbonGroup = new THREE.Group();
      scene.add(ribbonGroup);

      const ribbonWidth = 22;
      const halfWidth = ribbonWidth / 2;

      mainGeo = new THREE.PlaneGeometry(ribbonWidth, 1.15, 64, 8);
      mainMatBundle = createWindRibbonMaterial({
        map: textures.colorMap,
        normalMap: textures.normalMap,
        roughness: 0.34,
        metalness: 0.14,
        emissive: 0x3b0c02,
        emissiveIntensity: 0.22,
        phase: 0.0,
        windMultiplier: 1.0,
        halfWidth,
      });
      const mainRibbon = new THREE.Mesh(mainGeo, mainMatBundle.material);
      mainRibbon.rotation.z = THREE.MathUtils.degToRad(-2.5);
      ribbonGroup.add(mainRibbon);

      underGeo = new THREE.PlaneGeometry(ribbonWidth, 0.36, 42, 4);
      underMatBundle = createWindRibbonMaterial({
        map: textures.underColorMap,
        normalMap: textures.normalMap,
        roughness: 0.46,
        metalness: 0.26,
        emissive: 0x160602,
        emissiveIntensity: 0.12,
        phase: 2.35,
        windMultiplier: 0.72,
        halfWidth,
      });
      const underRibbon = new THREE.Mesh(underGeo, underMatBundle.material);
      underRibbon.position.set(0, -0.06, -0.55);
      underRibbon.rotation.z = THREE.MathUtils.degToRad(1.8);
      ribbonGroup.add(underRibbon);

      clampGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.5, 16);
      clampCapGeo = new THREE.SphereGeometry(0.135, 14, 10);
      clampMat = new THREE.MeshStandardMaterial({
        color: 0xd0d4da,
        metalness: 0.9,
        roughness: 0.22,
      });
      const anchorX = 10.6;
      const leftClamp = new THREE.Group();
      const leftBar = new THREE.Mesh(clampGeo, clampMat);
      const leftCapTop = new THREE.Mesh(clampCapGeo, clampMat);
      leftCapTop.position.y = 0.78;
      const leftCapBot = new THREE.Mesh(clampCapGeo, clampMat);
      leftCapBot.position.y = -0.78;
      leftClamp.add(leftBar, leftCapTop, leftCapBot);
      leftClamp.position.set(-anchorX, 0.45, 0);

      const rightClamp = leftClamp.clone();
      rightClamp.position.set(anchorX, -0.45, 0);
      ribbonGroup.add(leftClamp, rightClamp);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
    } catch {
      try {
        renderer.dispose();
      } catch {
        // Ignore cleanup errors
      }
      setWebglReady(false);
      return;
    }

    const canvas = renderer.domElement;

    const updateSize = () => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 150);
      camera.aspect = w / h;
      camera.position.z = w < 640 ? 9.4 : 7.6;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      boundsRef.current = sectionEl.getBoundingClientRect();
    };

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    let contextLost = false;
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const handleContextRestored = () => {
      contextLost = false;
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    let frameId = 0;
    let disposed = false;
    let isVisible = true;
    let isPageActive = !document.hidden;
    let lastTime = performance.now();
    let elapsed = 0;
    const dampedMouse = new THREE.Vector2(0, 0);
    let dampedGust = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const scheduleNext = () => {
      if (disposed || contextLost || prefersReducedMotion || !isVisible || !isPageActive) {
        return;
      }
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed || contextLost) return;
      if (!isVisible || !isPageActive) return;

      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!prefersReducedMotion) {
        elapsed += delta;
        textures.colorMap.offset.x = (elapsed * 0.045) % 1;
        textures.underColorMap.offset.x = (-elapsed * 0.028) % 1;
      }

      const target = pointerTargetRef.current;
      dampedMouse.x = THREE.MathUtils.damp(dampedMouse.x, target.x, 5.5, delta);
      dampedMouse.y = THREE.MathUtils.damp(dampedMouse.y, target.y, 5.5, delta);
      dampedGust = THREE.MathUtils.damp(dampedGust, target.gust, 4.5, delta);
      target.gust = THREE.MathUtils.damp(target.gust, 0, 2.2, delta);

      mainMatBundle.uniforms.uTime.value = elapsed;
      mainMatBundle.uniforms.uMouse.value.copy(dampedMouse);
      mainMatBundle.uniforms.uGust.value = dampedGust;

      underMatBundle.uniforms.uTime.value = elapsed;
      underMatBundle.uniforms.uMouse.value.copy(dampedMouse);
      underMatBundle.uniforms.uGust.value = dampedGust * 0.6;

      try {
        renderer.render(scene, camera);
      } catch {
        setWebglReady(false);
        return;
      }
      scheduleNext();
    };

    const startLoop = () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      lastTime = performance.now();
      if (prefersReducedMotion) {
        try {
          renderer.render(scene, camera);
        } catch {
          setWebglReady(false);
        }
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    // Pause WebGL loop completely when scrolled past the ribbon so scrolling stays zero-lag
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const wasVisible = isVisible;
        isVisible = entry.isIntersecting;
        if (isVisible && !wasVisible && isPageActive) {
          startLoop();
        }
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(sectionEl);

    const handleVisibilityChange = () => {
      isPageActive = !document.hidden;
      if (isPageActive && isVisible) {
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    startLoop();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      mainGeo.dispose();
      underGeo.dispose();
      clampGeo.dispose();
      clampCapGeo.dispose();
      mainMatBundle.material.dispose();
      underMatBundle.material.dispose();
      clampMat.dispose();
      textures.colorMap.dispose();
      textures.normalMap.dispose();
      textures.underColorMap.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, []);

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    boundsRef.current = e.currentTarget.getBoundingClientRect();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = boundsRef.current || e.currentTarget.getBoundingClientRect();
    boundsRef.current = rect;
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
    pointerTargetRef.current = { x: nx, y: ny, gust: 1.0 };
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Ceremonial finish line showcase ribbon"
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      className="relative z-20 w-full overflow-hidden bg-canvas py-2"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-24 -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(244,81,30,0.16)_0%,transparent_72%)]"
      />

      <div className="relative h-[155px] w-full sm:h-[185px] lg:h-[210px]">
        {webglReady ? (
          <div ref={mountRef} className="absolute inset-0 h-full w-full" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <div className="w-[108%] -rotate-[1.5deg] border-y-2 border-white/75 bg-ember py-3 text-center font-mono text-xs font-medium tracking-wide text-white">
              SUPERCARS.NG · FINISH LINE SHOWROOM · NATIONWIDE NIGERIA
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute bottom-1.5 left-0 right-0 z-10 flex w-full items-center justify-between px-4 text-[11px] text-muted sm:px-8 lg:px-12 xl:px-16">
          <span>Move cursor across ribbon to create an aerodynamic gust</span>
          <Link
            to="/cars"
            className="pointer-events-auto font-semibold text-ink underline decoration-ember underline-offset-4 transition-colors hover:text-ember"
          >
            Enter Live Showroom →
          </Link>
        </div>
      </div>
    </section>
  );
}
