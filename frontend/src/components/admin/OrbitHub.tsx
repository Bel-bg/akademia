import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type HubNode = { id: string; label: string; color: string };
export type HubMode = 'ok' | 'maintenance' | 'readonly' | 'lock';

// Les couleurs viennent de la charte Akademia (variables CSS du thème actif, clair ou sombre).
const MODE_VAR: Record<HubMode, string> = { ok: '--brand', maintenance: '--accent', readonly: '--brand-light', lock: '--bad' };
function themeColor(name: string, fallback: number): THREE.Color {
  const parts = getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/).map(Number);
  return parts.length === 3 && parts.every(Number.isFinite) ? new THREE.Color(parts[0] / 255, parts[1] / 255, parts[2] / 255) : new THREE.Color(fallback);
}
const RADIUS = 3.6;

type Props = { nodes: HubNode[]; active: string | null; mode: HubMode; onSelect: (id: string | null) => void };

// Noyau 3D + modules en orbite. Le noyau change de couleur selon l'état réel de la plateforme ;
// les étiquettes sont de vrais boutons HTML (clavier et lecteurs d'écran) repositionnés à chaque image.
export default function OrbitHub({ nodes, active, mode, onSelect }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tagRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const live = useRef({ active, mode });
  live.current = { active, mode };
  const flips = useRef<number[]>([]);
  const pulse = useRef(0);

  useEffect(() => {
    const idx = nodes.findIndex((n) => n.id === active);
    if (idx >= 0) flips.current[idx] = (flips.current[idx] || 0) + Math.PI * 2;
    pulse.current = 1;
  }, [active, nodes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return; // WebGL indisponible : le reste du Centre de contrôle fonctionne sans la scène.
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 1.8, 9.5);
    const group = new THREE.Group();
    const orbit = new THREE.Group();
    group.add(orbit);
    scene.add(group);

    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), new THREE.MeshBasicMaterial({ color: 0x1d6fff, wireframe: true }));
    const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 2), new THREE.MeshBasicMaterial({ color: 0x1d6fff, transparent: true, opacity: 0.3 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(RADIUS, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: 0x7eb6ff, transparent: true, opacity: 0.6 }));
    ring.rotation.x = Math.PI / 2;
    group.add(core, inner, ring);

    const positions = new Float32Array(1500);
    for (let i = 0; i < positions.length; i++) positions[i] = (Math.random() - 0.5) * 26;
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0x7eb6ff, size: 0.04, transparent: true, opacity: 0.8 }));
    scene.add(dust);

    const shapes = [
      () => new THREE.BoxGeometry(0.5, 0.5, 0.5), () => new THREE.OctahedronGeometry(0.4), () => new THREE.DodecahedronGeometry(0.38),
      () => new THREE.IcosahedronGeometry(0.4), () => new THREE.TetrahedronGeometry(0.45), () => new THREE.TorusKnotGeometry(0.26, 0.08, 48, 8),
    ];
    const items = nodes.map((n, i) => {
      const color = new THREE.Color(n.color);
      const geo = shapes[i % shapes.length]();
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, wireframe: true }));
      mesh.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25 })));
      const holder = new THREE.Group();
      const angle = (i / nodes.length) * Math.PI * 2;
      holder.add(mesh);
      holder.position.set(Math.cos(angle) * RADIUS, 0, Math.sin(angle) * RADIUS);
      orbit.add(holder);
      return { angle, holder, mesh };
    });

    let width = 1;
    let height = 1;
    const resize = () => {
      width = host.clientWidth || 1;
      height = host.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      group.scale.setScalar(width < 700 ? 0.62 : 1);
      group.position.y = width < 700 ? 1.4 : 0.9;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    let px = 0;
    let py = 0;
    const onMove = (e: PointerEvent) => {
      px = (e.clientX / window.innerWidth) * 2 - 1;
      py = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove);

    const color = themeColor('--brand', 0x1d6fff);
    const target = new THREE.Color();
    const light = themeColor('--brand-light', 0x7eb6ff);
    const refreshLight = () => light.copy(themeColor('--brand-light', 0x7eb6ff));
    const palette = { ok: new THREE.Color(), maintenance: new THREE.Color(), readonly: new THREE.Color(), lock: new THREE.Color() } as Record<HubMode, THREE.Color>;
    const refreshPalette = () => {
      refreshLight();
      (Object.keys(palette) as HubMode[]).forEach((m) => palette[m].copy(themeColor(MODE_VAR[m], 0x1d6fff)));
    };
    refreshPalette();
    const themeObserver = new MutationObserver(refreshPalette);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-mode'] });
    const world = new THREE.Vector3();
    let theta = 0;
    let raf = 0;
    const loop = (ms: number) => {
      const t = ms * 0.001;
      const { active: current, mode: currentMode } = live.current;
      const activeIdx = nodes.findIndex((n) => n.id === current);
      if (activeIdx >= 0) {
        const goal = items[activeIdx].angle - Math.PI / 2;
        theta += ((((goal - theta) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) * 0.06;
      } else if (!reduced) {
        theta += 0.0025;
      }
      orbit.rotation.y = theta;
      target.copy(palette[currentMode]);
      color.lerp(target, 0.05);
      (ring.material as THREE.MeshBasicMaterial).color.lerp(light, 0.05);
      (dust.material as THREE.PointsMaterial).color.lerp(light, 0.05);
      (core.material as THREE.MeshBasicMaterial).color.copy(color);
      (inner.material as THREE.MeshBasicMaterial).color.copy(color);
      const beat = reduced ? 1 : 1 + Math.sin(t * 2) * 0.03 + pulse.current * 0.12;
      core.scale.setScalar(beat);
      inner.scale.setScalar(beat);
      pulse.current *= 0.94;
      if (!reduced) {
        core.rotation.y = t * 0.2;
        core.rotation.x = t * 0.1;
        inner.rotation.y = -t * 0.3;
        dust.rotation.y = t * 0.02;
      }
      items.forEach((item, i) => {
        const s = item.holder.scale.x + ((i === activeIdx ? 1.7 : 1) - item.holder.scale.x) * 0.08;
        item.holder.scale.setScalar(s);
        if (!reduced) item.mesh.rotation.x += 0.008;
        item.mesh.rotation.y += ((flips.current[i] || 0) - item.mesh.rotation.y) * 0.06;
        item.holder.getWorldPosition(world);
        const depth = world.z;
        world.project(camera);
        const tag = tagRefs.current[i];
        if (tag) {
          tag.style.transform = `translate(${(world.x * 0.5 + 0.5) * width}px, ${(-world.y * 0.5 + 0.5) * height + 30}px) translate(-50%, 0)`;
          tag.style.opacity = String(Math.max(0.3, Math.min(1, (depth + 3) / 6)));
        }
      });
      camera.position.x += (px * 1.2 - camera.position.x) * 0.04;
      camera.position.y += (1.8 - py * 0.8 - camera.position.y) * 0.04;
      camera.position.z += ((activeIdx >= 0 ? 7.8 : 9.5) - camera.position.z) * 0.04;
      camera.lookAt(0, 0.5, 0);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      themeObserver.disconnect();
      window.removeEventListener('pointermove', onMove);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) (m.material as THREE.Material).dispose();
      });
      renderer.dispose();
    };
  }, [nodes]);

  return (
    <div className="ac-hub">
      <canvas ref={canvasRef} aria-hidden="true" />
      {nodes.map((n, i) => (
        <button
          key={n.id}
          ref={(el) => { tagRefs.current[i] = el; }}
          type="button"
          className={`ac-tag${active === n.id ? ' on' : ''}`}
          style={{ ['--a' as string]: n.color }}
          aria-pressed={active === n.id}
          onClick={() => onSelect(active === n.id ? null : n.id)}
        >
          {n.label}
        </button>
      ))}
    </div>
  );
}
