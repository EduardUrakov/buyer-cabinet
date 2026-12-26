import { useEffect, useRef, useState } from 'react';
import styles from './GlassBackground.module.scss';

// Ленивый three.js фон: грузится отдельным чанком и рендерится только на десктопе
// (>=768px) и без prefers-reduced-motion.

function computeEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return window.innerWidth >= 768;
}

export default function GlassBackground() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState<boolean>(computeEnabled);

  // Следим за шириной окна и prefers-reduced-motion.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setEnabled(computeEnabled());
    window.addEventListener('resize', update);
    mq.addEventListener('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mq.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    void import('three').then((THREE) => {
      if (disposed || !host.isConnected) return;
      cleanup = initScene(host, THREE);
    });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [enabled]);

  if (!enabled) return null;
  return <div ref={hostRef} className={styles.host} aria-hidden="true" />;
}

interface DriftItem {
  mesh: import('three').Mesh;
  speed: number;
  phase: number;
}

function initScene(host: HTMLElement, THREE: typeof import('three')): () => void {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.inset = '0';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.pointerEvents = 'none';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 9);

  // Тусклое освещение: рассеянный + два цветных точечных источника.
  scene.add(new THREE.AmbientLight(0x8899cc, 1.2));
  const keyLight = new THREE.PointLight(0x8b5cf6, 110, 0, 2);
  keyLight.position.set(-6, 5, 6);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x38bdf8, 90, 0, 2);
  rimLight.position.set(6, -3, 5);
  scene.add(rimLight);

  // 5-7 стеклянных призм/сфер.
  const geometryDefs: Array<{ geo: import('three').BufferGeometry; pos: [number, number, number]; tint: number }> = [
    { geo: new THREE.SphereGeometry(1.4, 48, 48), pos: [-5.6, 2.4, -2], tint: 0x38bdf8 },
    { geo: new THREE.IcosahedronGeometry(1.35, 1), pos: [4.9, -2.3, -1], tint: 0x8b5cf6 },
    { geo: new THREE.DodecahedronGeometry(1.25, 0), pos: [-2.4, -3.0, 0.5], tint: 0x22d3ee },
    { geo: new THREE.TetrahedronGeometry(1.5, 0), pos: [3.4, 2.7, -3], tint: 0x38bdf8 },
    { geo: new THREE.SphereGeometry(0.95, 48, 48), pos: [-6.4, -1.0, -4], tint: 0x8b5cf6 },
    { geo: new THREE.OctahedronGeometry(1.3, 0), pos: [6.1, 1.4, -2.5], tint: 0x22d3ee },
    { geo: new THREE.IcosahedronGeometry(1.05, 0), pos: [0.4, 1.0, -1.5], tint: 0x6d8bff },
  ];

  const items: DriftItem[] = geometryDefs.map((def) => {
    const material = new THREE.MeshPhysicalMaterial({
      color: def.tint,
      roughness: 0.15,
      metalness: 0,
      transmission: 0.5,
      thickness: 1.0,
      ior: 1.4,
      transparent: true,
      opacity: 0.6,
      clearcoat: 1,
      clearcoatRoughness: 0.3,
    });
    const mesh = new THREE.Mesh(def.geo, material);
    mesh.position.set(def.pos[0], def.pos[1], def.pos[2]);
    scene.add(mesh);
    return { mesh, speed: 0.1 + Math.random() * 0.15, phase: Math.random() * Math.PI * 2 };
  });

  // Лёгкий параллакс за курсором.
  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  const onPointerMove = (e: PointerEvent) => {
    targetX = (e.clientX / window.innerWidth - 0.5) * 2;
    targetY = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', onResize);

  let raf = 0;
  let running = true;
  const clock = new THREE.Clock();

  const animate = () => {
    if (!running) return;
    raf = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    curX += (targetX - curX) * 0.04;
    curY += (targetY - curY) * 0.04;

    for (const item of items) {
      item.mesh.rotation.x += item.speed * 0.01;
      item.mesh.rotation.y += item.speed * 0.008;
      item.mesh.position.y += Math.sin(t * 0.4 + item.phase) * 0.0015;
    }

    camera.position.x = curX * 0.9;
    camera.position.y = -curY * 0.6;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };
  animate();

  // Пауза, когда вкладка скрыта.
  const onVisibility = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
    } else if (!running) {
      running = true;
      clock.getDelta();
      animate();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    for (const item of items) {
      item.mesh.geometry.dispose();
      (item.mesh.material as import('three').Material).dispose();
    }
    renderer.dispose();
    renderer.domElement.remove();
  };
}
