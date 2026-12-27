import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { DishLayer, RigKind } from '../data/dishes';
import { buildDishRig } from '../three/buildDishRigs';
import { DishImage } from './DishImage';

interface Dish3DViewportProps {
  dishTitle: string;
  rigKind: RigKind;
  layers: DishLayer[];
  fallbackImageUrl: string;
  fallbackImageAlt: string;
  exploreActionLabel?: string;
  scrollControlled?: boolean;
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

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function Dish3DViewport({
  dishTitle,
  rigKind,
  layers,
  fallbackImageUrl,
  fallbackImageAlt,
  exploreActionLabel = 'Explore Pizza',
  scrollControlled = false,
}: Dish3DViewportProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [explodePct, setExplodePct] = useState(0);
  const [autoSpin, setAutoSpin] = useState(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [selectedLayerIdx, setSelectedLayerIdx] = useState<number>(-1);
  const [readoutText, setReadoutText] = useState(
    `Click “${exploreActionLabel}” to disassemble • Drag to orbit`
  );
  const [telemetryText, setTelemetryText] = useState('AZIMUTH 024° • ELEV 28°');

  // Mutable simulation refs shared with the animation loop without tearing down WebGL
  const stateRef = useRef({
    rotY: 0.48,
    rotX: 0.56,
    targetRotY: 0.48,
    targetRotX: 0.56,
    baseZoom: 8.9,
    targetZoom: 8.9,
    currentZoom: 8.9,
    autoSpin,
    explosionTarget: 0,
    explosionCurrent: 0,
    selectedIdx: -1,
    dragging: false,
    dragDistance: 0,
    startX: 0,
    startY: 0,
  });

  useEffect(() => {
    stateRef.current.autoSpin = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    stateRef.current.explosionTarget = explodePct / 100;
    if (stateRef.current.selectedIdx === -1) {
      if (explodePct > 15) {
        setReadoutText(scrollControlled ? 'Scroll-controlled layer separation • Select a layer to inspect' : 'Procedural layer separation • Select a layer to inspect');
      } else {
        setReadoutText(scrollControlled ? 'Scroll to separate layers • Scroll upward to reassemble' : `Click “${exploreActionLabel}” to disassemble • Drag to orbit`);
      }
    }
  }, [explodePct, exploreActionLabel, scrollControlled]);

  useEffect(() => {
    if (!scrollControlled) return;
    let frame = 0;
    const updateFromScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const element = viewportRef.current;
        if (!element) return;
        const section = element.closest('[data-explode-scroll]') as HTMLElement | null;
        if (!section) return;
        const rect = section.getBoundingClientRect();
        const sectionStart = window.scrollY + rect.top;
        const scrollDistance = Math.max(1, section.offsetHeight - window.innerHeight);
        const progress = Math.max(0, Math.min(1, (window.scrollY - sectionStart) / scrollDistance));
        setExplodePct(Math.round(progress * 100));
      });
    };
    window.addEventListener('scroll', updateFromScroll, { passive: true });
    window.addEventListener('resize', updateFromScroll);
    updateFromScroll();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', updateFromScroll);
      window.removeEventListener('resize', updateFromScroll);
    };
  }, [scrollControlled]);

  // Reset selected layer and disassembly smoothly when switching 3D dish models
  useEffect(() => {
    stateRef.current.selectedIdx = -1;
    setSelectedLayerIdx(-1);
    setExplodePct(0);
    setReadoutText(scrollControlled ? 'Scroll to separate layers • Scroll upward to reassemble' : `Click “${exploreActionLabel}” to disassemble • Drag to orbit`);
  }, [rigKind, exploreActionLabel, scrollControlled]);

  const selectLayerRef = useRef<(idx: number) => void>(() => {});

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    const viewportEl = viewportRef.current;
    if (!mountEl || !viewportEl) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareWebGL();

    const canvas = document.createElement('canvas');
    canvas.className = 'block w-full h-full';
    canvas.setAttribute('aria-label', `Interactive 3D rotating ${dishTitle}`);
    mountEl.innerHTML = '';
    mountEl.appendChild(canvas);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    setWebglUnavailable(false);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.14, stateRef.current.currentZoom);

    const resize = () => {
      const w = viewportEl.clientWidth || 640;
      const h = viewportEl.clientHeight || 480;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    // Procedural Studio Softbox Environment Map (PMREM)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0c0c0e);

    const softboxMat1 = new THREE.MeshBasicMaterial({ color: 0xfff3e0 });
    const softbox1 = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), softboxMat1);
    softbox1.position.set(4, 9, 4);
    softbox1.lookAt(0, 0, 0);
    envScene.add(softbox1);

    const softboxMat2 = new THREE.MeshBasicMaterial({ color: 0xff8a3d });
    const softbox2 = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), softboxMat2);
    softbox2.position.set(-7, 5, -5);
    softbox2.lookAt(0, 0, 0);
    envScene.add(softbox2);

    const softboxMat3 = new THREE.MeshBasicMaterial({ color: 0x9ad8c8 });
    const softbox3 = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), softboxMat3);
    softbox3.position.set(-6, 2, 6);
    softbox3.lookAt(0, 0, 0);
    envScene.add(softbox3);

    const envRT = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();
    softbox1.geometry.dispose();
    softboxMat1.dispose();
    softbox2.geometry.dispose();
    softboxMat2.dispose();
    softbox3.geometry.dispose();
    softboxMat3.dispose();

    // Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0xfff1dc, 0x161210, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe6c7, 2.75);
    keyLight.position.set(4.8, 7.6, 5.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -3.5;
    keyLight.shadow.camera.right = 3.5;
    keyLight.shadow.camera.top = 3.5;
    keyLight.shadow.camera.bottom = -3.5;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.SpotLight(0xff6b1a, 4.8, 22, Math.PI / 3.2, 0.6, 1.2);
    rimLight.position.set(-4.6, 4.8, -4.6);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x88cbb8, 0.72);
    fillLight.position.set(-5.2, 1.2, 3.8);
    scene.add(fillLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const builtRig = buildDishRig(rigKind, maxAnisotropy);
    scene.add(builtRig.rigGroup);

    // Subtle Rising Wood-Oven Ember Micro-Particles
    const particleCount = 34;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(particleCount * 3);
    const pSpeeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rad = 0.75 + Math.random() * 1.5;
      pPos[i * 3] = Math.cos(angle) * rad;
      pPos[i * 3 + 1] = -0.3 + Math.random() * 2.8;
      pPos[i * 3 + 2] = Math.sin(angle) * rad;
      pSpeeds[i] = 0.0035 + Math.random() * 0.006;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xff8a3d,
      size: 0.036,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    selectLayerRef.current = (idx: number) => {
      stateRef.current.selectedIdx = idx;
      setSelectedLayerIdx(idx);
      const meta = builtRig.layerMeta[idx];
      if (meta) {
        setReadoutText(`${meta.name} — ${meta.score}`);
      }
      builtRig.layerGroups.forEach((grp, i) => {
        if (!grp) return;
        const active = i === idx;
        grp.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mat = (obj as THREE.Mesh).material;
            if (mat && !Array.isArray(mat) && 'emissive' in mat) {
              (mat as THREE.MeshStandardMaterial).emissive.setHex(active ? 0x3b1806 : 0x000000);
            }
          }
        });
      });
    };

    // Raycasting & Orbit
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      stateRef.current.dragging = true;
      stateRef.current.dragDistance = 0;
      stateRef.current.startX = e.clientX;
      stateRef.current.startY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!stateRef.current.dragging) return;
      const dx = e.clientX - stateRef.current.startX;
      const dy = e.clientY - stateRef.current.startY;
      stateRef.current.dragDistance += Math.abs(dx) + Math.abs(dy);
      stateRef.current.startX = e.clientX;
      stateRef.current.startY = e.clientY;
      stateRef.current.targetRotY += dx * 0.0085;
      stateRef.current.targetRotX = Math.max(-0.1, Math.min(1.12, stateRef.current.targetRotX + dy * 0.0065));
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = stateRef.current.dragging && stateRef.current.dragDistance < 6;
      stateRef.current.dragging = false;
      if (wasClick) {
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(builtRig.pickableMeshes, false);
        if (hits.length > 0 && typeof hits[0].object.userData.layerIndex === 'number') {
          selectLayerRef.current(hits[0].object.userData.layerIndex);
        }
      }
    };

    const onPointerCancel = () => {
      stateRef.current.dragging = false;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => {
      setWebglUnavailable(false);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const _targetScaleVec = new THREE.Vector3(1, 1, 1);
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastTelemetryStamp = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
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
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const t = clock.getElapsedTime();
      const st = stateRef.current;

      if (st.autoSpin && !st.dragging) {
        st.targetRotY += delta * 0.28;
      }

      const dampAlpha = 1 - Math.exp(-7.5 * delta);
      st.rotY += (st.targetRotY - st.rotY) * dampAlpha;
      st.rotX += (st.targetRotX - st.rotX) * dampAlpha;
      st.explosionCurrent += (st.explosionTarget - st.explosionCurrent) * dampAlpha;

      st.targetZoom = st.baseZoom + st.explosionCurrent * 1.9;
      st.currentZoom += (st.targetZoom - st.currentZoom) * dampAlpha;

      builtRig.rigGroup.rotation.y = st.rotY;
      builtRig.rigGroup.rotation.x = st.rotX - st.explosionCurrent * 0.14;
      builtRig.rigGroup.position.y = prefersReduced ? 0 : Math.sin(t * 1.3) * 0.025;
      camera.position.z = st.currentZoom;

      builtRig.layerGroups.forEach((grp, idx) => {
        if (!grp) return;
        const m = builtRig.layerMeta[idx];
        const progress = smoothstep(m.startT, m.endT, st.explosionCurrent);
        const baseY = m.assembledY + (m.explodedY - m.assembledY) * progress;
        const hoverBoost = st.selectedIdx === idx ? Math.sin(t * 4) * 0.03 : 0;
        grp.position.y = baseY + hoverBoost;
        const sc = st.selectedIdx === idx ? 1.035 : 1.0;
        _targetScaleVec.set(sc, sc, sc);
        grp.scale.lerp(_targetScaleVec, 0.14);
      });

      const wedgeSlide = smoothstep(0.05, 0.52, st.explosionCurrent) * 0.86;
      const wedgeDirX = Math.sin(builtRig.wedgeCenter);
      const wedgeDirZ = Math.cos(builtRig.wedgeCenter);
      builtRig.wedgeMeshes.forEach((mesh) => {
        if (mesh.userData.basePos) {
          mesh.position.x = mesh.userData.basePos.x + wedgeDirX * wedgeSlide;
          mesh.position.z = mesh.userData.basePos.z + wedgeDirZ * wedgeSlide;
        }
      });

      const strandStretch = Math.sin(Math.min(1, st.explosionCurrent / 0.85) * Math.PI);
      builtRig.cheeseStrands.forEach((strand, idx) => {
        if (st.explosionCurrent > 0.04 && st.explosionCurrent < 0.85) {
          strand.visible = true;
          const h = 0.06 + strandStretch * 0.48;
          strand.scale.set(1 - strandStretch * 0.35, h, 1 - strandStretch * 0.35);
          strand.position.y = -h * 0.5;
          strand.position.x = strand.userData.baseX + wedgeDirX * wedgeSlide * (idx < 5 ? 0.5 : 0);
          strand.position.z = strand.userData.baseZ + wedgeDirZ * wedgeSlide * (idx < 5 ? 0.5 : 0);
        } else {
          strand.visible = false;
        }
      });

      builtRig.platterGroup.position.y = -st.explosionCurrent * 1.48;
      builtRig.floorShadow.scale.setScalar(0.95 + 0.16 * st.explosionCurrent);
      builtRig.shadowMat.opacity = 0.65 - 0.22 * st.explosionCurrent;

      if (!prefersReduced) {
        const arr = pGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          arr[i * 3 + 1] += pSpeeds[i];
          if (arr[i * 3 + 1] > 2.6) arr[i * 3 + 1] = -0.4;
        }
        pGeo.attributes.position.needsUpdate = true;
      }

      if (t - lastTelemetryStamp > 0.1) {
        lastTelemetryStamp = t;
        const azDeg = (((Math.round((st.rotY * 180) / Math.PI) % 360) + 360) % 360)
          .toString()
          .padStart(3, '0');
        const elDeg = Math.round(((st.rotX - st.explosionCurrent * 0.14) * 180) / Math.PI);
        setTelemetryText(`AZIMUTH ${azDeg}° • ELEV ${elDeg}°`);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      builtRig.dispose();
      pGeo.dispose();
      pMat.dispose();
      envRT.dispose();
      renderer.dispose();
      mountEl.innerHTML = '';
    };
  }, [rigKind, dishTitle]);

  const handleToggleExplode = () => {
    const next = explodePct > 50 ? 0 : 100;
    setExplodePct(next);
  };

  const handleResetAngle = () => {
    stateRef.current.targetRotX = 0.56;
    stateRef.current.targetRotY = 0.48;
    stateRef.current.baseZoom = 8.9;
    stateRef.current.targetZoom = 8.9;
  };

  const handleZoomIn = () => {
    stateRef.current.baseZoom = Math.max(6.2, stateRef.current.baseZoom - 0.8);
  };

  const handleZoomOut = () => {
    stateRef.current.baseZoom = Math.min(11.8, stateRef.current.baseZoom + 0.8);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-outline-variant">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-mono-sm text-primary uppercase">
              Procedural 3D Preview • Demo Model
            </span>
            <span className="px-2 py-0.5 rounded bg-surface-container-high border border-outline-variant font-mono text-mono-sm text-tertiary">
              360° LIVE
            </span>
          </div>
          <h2 className="font-headline text-headline-md text-on-surface">{dishTitle}</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={autoSpin}
            onClick={() => setAutoSpin((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-high border text-on-surface font-label text-label-sm transition-colors duration-state-change hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap shrink-0 ${
              autoSpin ? 'border-primary/50' : 'border-outline-variant'
            }`}
          >
            <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
              360
            </span>
            <span>{autoSpin ? '360° Spin' : 'Spin Paused'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleExplode}
            className="px-5 py-2 rounded-full bg-primary text-on-primary font-label text-label-sm transition-colors duration-state-change hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap shrink-0"
          >
            {explodePct > 50 ? 'Reassemble' : exploreActionLabel}
          </button>

          <button
            type="button"
            aria-label="Reset 3D camera angle"
            onClick={handleResetAngle}
            className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-surface-container-high border border-outline-variant text-on-surface hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              restart_alt
            </span>
          </button>
        </div>
      </div>

      {/* Studio-Lit HD 3D Viewport */}
      <div
        ref={viewportRef}
        className="relative stage-3d h-[440px] lg:h-[500px] flex items-center justify-center overflow-hidden rounded-xl border border-outline-variant/70 bg-surface-container-lowest"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(255, 107, 26, 0.12) 0%, rgba(229, 169, 60, 0.04) 36%, rgba(13, 13, 15, 0.98) 78%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 65% 24% at 50% 88%, rgba(255, 107, 26, 0.12) 0%, rgba(13, 13, 15, 0) 72%)',
          }}
        />

        {/* Floating Architectural Callout */}
        <div className="absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container/90 border border-outline-variant max-w-[calc(100%-108px)]">
          <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" aria-hidden="true" />
          <span className="font-mono text-mono-sm text-on-surface truncate">{readoutText}</span>
        </div>

        {/* Zoom Controls */}
        <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Zoom in 3D dish"
            onClick={handleZoomIn}
            className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-surface-container/90 border border-outline-variant text-on-surface hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
          </button>
          <button
            type="button"
            aria-label="Zoom out 3D dish"
            onClick={handleZoomOut}
            className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-surface-container/90 border border-outline-variant text-on-surface hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              remove
            </span>
          </button>
        </div>

        {/* Dedicated Isolated WebGL Canvas Mount */}
        <div ref={canvasMountRef} className="w-full h-full" />

        {/* Live Camera & Studio Telemetry HUD */}
        <div className="absolute bottom-3.5 left-3.5 right-3.5 z-10 flex items-center justify-between pointer-events-none">
          <span className="px-2.5 py-1 rounded bg-surface-container/85 border border-outline-variant/80 font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {telemetryText}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container/85 border border-outline-variant/80 font-mono text-mono-sm text-on-surface-variant">
            <span className="w-1.5 h-1.5 rounded-full bg-tertiary" aria-hidden="true" />
            REAL MODEL ASSET PENDING
          </span>
        </div>

        {/* WebGL Fallback */}
        {webglUnavailable && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center gap-3 bg-surface-container-lowest">
            <DishImage
              src={fallbackImageUrl}
              alt={fallbackImageAlt}
              title={dishTitle}
              className="w-64 h-44 object-cover rounded-xl border border-outline-variant"
            />
            <p className="font-body text-body-md text-on-surface-variant">
              Interactive 3D view requires WebGL. Inspect the full dish breakdown below.
            </p>
          </div>
        )}
      </div>

      {/* Disassembly Slider & Layer Index */}
      <div className="flex flex-col gap-5 pt-2">
        <div className="flex items-center gap-4">
          <label
            htmlFor="explode-slider"
            className="font-label text-label-sm text-on-surface-variant whitespace-nowrap"
          >
            Disassembly
          </label>
          <input
            id="explode-slider"
            type="range"
            min={0}
            max={100}
            value={explodePct}
            onChange={(e) => setExplodePct(Number(e.target.value))}
            className="w-full accent-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
          />
          <span className="font-mono text-mono-sm text-primary tabular-nums w-12 text-right">
            {explodePct}%
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-outline-variant">
          {layers.map((layer, idx) => {
            const isSelected = selectedLayerIdx === idx;
            const isLastWide = layers.length === 7 && idx === 6;
            const metricColorClass =
              idx === 0 || idx === 3
                ? 'text-tertiary'
                : idx === 1 || idx === 5
                  ? 'text-primary'
                  : idx === 2 || idx === 4
                    ? 'text-secondary'
                    : 'text-on-surface-variant';
            return (
              <button
                key={layer.shortLabel}
                type="button"
                onClick={() => selectLayerRef.current(idx)}
                className={`py-3 px-3 border-b text-left group transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isLastWide ? 'sm:col-span-2' : ''
                } ${isSelected ? 'border-primary' : 'border-outline-variant'}`}
              >
                <span
                  className={`block font-label text-label-sm transition-colors ${
                    isSelected ? 'text-primary' : 'text-on-surface group-hover:text-primary'
                  }`}
                >
                  {layer.shortLabel}
                </span>
                <span className={`block font-mono text-mono-sm tabular-nums ${metricColorClass}`}>
                  {layer.metricSummary}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
