import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Box, Grid, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface Viewer3DProps {
  object: THREE.Object3D | null;
  color?: string;
  bedSizeMm?: { x: number; y: number; z: number };
  fitsPrinter?: boolean;
}

export const Viewer3D: React.FC<Viewer3DProps> = ({
  object,
  color = '#00D4FF',
  bedSizeMm = { x: 220, y: 220, z: 250 },
  fitsPrinter = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const [wireframe, setWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const { lang, theme } = useApp();

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.5,
      5000
    );
    camera.position.set(140, 120, 160);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 1200;
    controls.minDistance = 20;
    controlsRef.current = controls;

    // Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0x1e293b, 1.0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(150, 220, 180);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa855f7, 0.85);
    rimLight.position.set(-180, 90, -140);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x00d4ff, 0.5);
    fillLight.position.set(0, -120, 120);
    scene.add(fillLight);

    const grid = new THREE.GridHelper(Math.max(bedSizeMm.x, bedSizeMm.y), 22, 0x00d4ff, 0x334155);
    grid.position.y = 0;
    scene.add(grid);
    gridRef.current = grid;

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [bedSizeMm.x, bedSizeMm.y]);

  // Update grid visibility & theme color
  useEffect(() => {
    if (gridRef.current) {
      gridRef.current.visible = showGrid;
    }
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(theme === 'dark' ? '#070D20' : '#F1F5F9');
    }
  }, [showGrid, theme]);

  // Update loaded 3D model
  useEffect(() => {
    const group = modelGroupRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!group || !camera || !controls) return;

    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    if (!object) return;

    const clone = object.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(color),
          metalness: 0.25,
          roughness: 0.35,
          wireframe,
        });
      }
    });

    // Place bottom center cleanly on the build plate (y = 0)
    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= box.min.y;

    group.add(clone);

    const maxDim = Math.max(size.x, size.y, size.z, 25);
    const dist = maxDim * 2.05;
    camera.position.set(dist * 0.9, dist * 0.72, dist * 0.95);
    controls.target.set(0, size.y / 2, 0);
    controls.update();
  }, [object, color, wireframe]);

  const handleResetCamera = () => {
    const group = modelGroupRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!group || !camera || !controls) return;
    const box = new THREE.Box3().setFromObject(group);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 40);
    camera.position.set(maxDim * 1.85, maxDim * 1.45, maxDim * 1.9);
    controls.target.set(0, size.y / 2, 0);
    controls.update();
  };

  return (
    <div className="relative w-full h-[380px] sm:h-[430px] rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#070D20]">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {!object && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none">
          <div className="w-16 h-16 rounded-2xl bg-botrix-gradient/15 border border-botrix-cyan/30 flex items-center justify-center mb-3">
            <Box className="w-8 h-8 text-botrix-cyan" />
          </div>
          <p className="font-bold text-slate-700 dark:text-slate-200">
            {lang === 'ar'
              ? 'ارفع ملف 3D أو جرّب نموذج جاهز'
              : 'Upload a 3D file or load a sample part'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            STL · OBJ · 3MF · GLB · GLTF
          </p>
        </div>
      )}

      {/* Top Overlay Toolbar */}
      <div className="absolute top-3 start-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setWireframe((v) => !v)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border backdrop-blur-md transition ${
            wireframe
              ? 'bg-botrix-cyan text-slate-950 border-botrix-cyan'
              : 'bg-white/80 dark:bg-slate-900/75 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-white/15 hover:border-botrix-cyan/50'
          }`}
        >
          {lang === 'ar' ? 'شبكة' : 'Wireframe'}
        </button>
        <button
          type="button"
          onClick={() => setShowGrid((v) => !v)}
          className={`p-1.5 rounded-lg border backdrop-blur-md transition ${
            showGrid
              ? 'bg-botrix-blue/20 text-botrix-cyan border-botrix-cyan/40'
              : 'bg-white/80 dark:bg-slate-900/75 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/15'
          }`}
          title="Toggle grid"
        >
          <Grid className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleResetCamera}
          className="p-1.5 rounded-lg border backdrop-blur-md bg-white/80 dark:bg-slate-900/75 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/15 hover:border-botrix-cyan/50 transition"
          title="Reset camera"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Fit Indicator */}
      {object && (
        <div
          className={`absolute bottom-3 start-3 px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-md ${
            fitsPrinter
              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
              : 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/35'
          }`}
        >
          {fitsPrinter
            ? lang === 'ar'
              ? `✓ مناسب لحجم الطابعة (${bedSizeMm.x}×${bedSizeMm.y}×${bedSizeMm.z} مم)`
              : `✓ Fits build volume (${bedSizeMm.x}×${bedSizeMm.y}×${bedSizeMm.z} mm)`
            : lang === 'ar'
              ? `⚠ أكبر من حجم الطابعة — يمكن تقسيمه`
              : `⚠ Exceeds bed size — splitting available`}
        </div>
      )}

      <div className="absolute bottom-3 end-3 px-2.5 py-1 rounded-lg bg-slate-900/70 text-[11px] text-slate-200 backdrop-blur-md hidden sm:block">
        {lang === 'ar' ? 'اسحب للتدوير • سكرول للتكبير' : 'Drag to rotate • Scroll to zoom'}
      </div>
    </div>
  );
};
