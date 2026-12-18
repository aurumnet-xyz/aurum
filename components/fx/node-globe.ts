// Hero art: a slowly turning globe of gold nodes, one node per agent, with pulses
// travelling along the links (agents being run). Three.js is loaded on demand.
import { inView } from './canvas-utils';

type Opts = {
  getCenter?: (W: number, H: number) => [number, number];
  getZoom: () => number;
  getHole: () => number; // grows during the dive; used to fade the globe into the page
  reduce: () => boolean;
  getFade?: () => number; // 0..1, overrides the hole-based fade
  transparent?: boolean;  // draw over whatever is behind the canvas
};

const BG = 0xf4eedf;   // warm ivory panel
const PAGE = 0xfbf8f1; // page ivory, faded to during the dive
const GOLD = 0xc9a227;
const LINK = 0xb8912f;

export function nodeGlobe(canvas: HTMLCanvasElement, opts: Opts): () => void {
  let dead = false;
  let stop = () => {};
  const host = canvas.parentElement!;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';

  import('three').then((THREE) => {
    if (dead) return;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !!opts.transparent, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    const bg = new THREE.Color(BG), page = new THREE.Color(PAGE), clear = new THREE.Color();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100);
    camera.position.set(0, 0, 9);
    scene.add(new THREE.HemisphereLight(0xfff6e0, 0x8a6a2a, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 5, 6); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffe2a0, 0.8); rim.position.set(-5, -3, 2); scene.add(rim);

    // nodes on a Fibonacci sphere
    const R = 2, N = 150;
    const pts: InstanceType<typeof THREE.Vector3>[] = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(R));
    }
    const globe = new THREE.Group();
    scene.add(globe);

    const nodeMat = new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0x6b4f12, emissiveIntensity: 0.35, metalness: 0.35, roughness: 0.38, transparent: true });
    const nodes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 14), nodeMat, N);
    const m = new THREE.Matrix4();
    pts.forEach((p, i) => {
      const s = i % 11 === 0 ? 0.085 : 0.045; // a few larger "popular" agents
      m.makeScale(s, s, s).setPosition(p);
      nodes.setMatrixAt(i, m);
    });
    globe.add(nodes);

    // links between near neighbours
    const edges: [number, number][] = [];
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (pts[i].distanceTo(pts[j]) < 0.78) edges.push([i, j]);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(edges.flatMap(([a, b]) => [pts[a], pts[b]]));
    const lineMat = new THREE.LineBasicMaterial({ color: LINK, transparent: true, opacity: 0.42 });
    globe.add(new THREE.LineSegments(lineGeo, lineMat));

    // pulses: bright dots running along random links
    const P = 18;
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfff1c2, transparent: true });
    const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 10, 10), pulseMat, P);
    globe.add(pulses);
    const state = Array.from({ length: P }, () => ({ e: (Math.random() * edges.length) | 0, t: Math.random(), v: 0.4 + Math.random() * 0.6 }));
    const tmp = new THREE.Vector3();

    // faint outer halo ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.32, 0.008, 8, 200), new THREE.MeshBasicMaterial({ color: LINK, transparent: true, opacity: 0.35 }));
    ring.rotation.x = Math.PI / 2.3;
    scene.add(ring);

    // interaction: hold to speed up, pointer tilts the globe a little
    let target = 1, speed = 1, tiltX = 0, tiltY = 0, tx = 0, ty = 0;
    const tip = host.querySelector<HTMLElement>('.translate-x-20');
    const down = () => (target = 5), up = () => (target = 1);
    const move = (e: PointerEvent) => {
      const b = host.getBoundingClientRect();
      tx = ((e.clientY - b.top) / b.height - 0.5) * 0.5;
      ty = ((e.clientX - b.left) / b.width - 0.5) * 0.5;
      if (tip) { tip.style.transform = `translate(${e.clientX - b.left + 20}px, ${e.clientY - b.top + 20}px)`; tip.style.opacity = '1'; }
    };
    const leave = () => { tx = ty = 0; if (tip) tip.style.opacity = '0'; };
    host.addEventListener('pointerdown', down); window.addEventListener('pointerup', up);
    host.addEventListener('pointermove', move); host.addEventListener('pointerleave', leave);

    let id = 0, prev = 0, spin = 0, W = 0, H = 0;
    const frame = (t: number) => {
      id = requestAnimationFrame(frame);
      const dt = Math.min(64, t - (prev || t)) / 1000; prev = t;
      if (!inView(host, 0)) return;
      const w = host.clientWidth, h = host.clientHeight;
      if (w !== W || h !== H) { W = w; H = h; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); }
      const still = opts.reduce();
      speed += (target - speed) * 0.06;
      if (!still) spin += dt * 0.12 * speed;
      tiltX += (tx - tiltX) * 0.05; tiltY += (ty - tiltY) * 0.05;
      globe.rotation.set(0.25 + tiltX, spin + tiltY, 0);
      ring.rotation.z = -spin * 0.5;

      // dive: follow the stage centre, grow, then fade into the page colour
      const zoom = opts.getZoom();
      const [cx, cy] = opts.getCenter ? opts.getCenter(W, H) : [W / 2, H / 2];
      const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      const off = new THREE.Vector3(((cx - W / 2) / (H / 2)) * halfH, -((cy - H / 2) / (H / 2)) * halfH, 0);
      const fit = 0.78 * (W < H * 0.9 ? (W / H) / 0.9 : 1); // keep the globe inside narrow panels
      globe.position.copy(off); ring.position.copy(off);
      globe.scale.setScalar(zoom * fit); ring.scale.setScalar(zoom * fit);
      const fade = Math.min(1, Math.max(0, opts.getFade ? opts.getFade() : opts.getHole() / (Math.hypot(W, H) * 0.35)));
      nodeMat.opacity = pulseMat.opacity = 1 - fade;
      lineMat.opacity = 0.42 * (1 - fade);
      (ring.material as InstanceType<typeof THREE.MeshBasicMaterial>).opacity = 0.35 * (1 - fade);
      if (opts.transparent) renderer.setClearColor(0x000000, 0);
      else renderer.setClearColor(clear.copy(bg).lerp(page, fade));

      if (!still) for (let i = 0; i < P; i++) {
        const s = state[i];
        s.t += dt * s.v * speed;
        if (s.t >= 1) { s.t = 0; s.e = (Math.random() * edges.length) | 0; s.v = 0.4 + Math.random() * 0.6; }
      }
      for (let i = 0; i < P; i++) {
        const [a, b] = edges[state[i].e];
        tmp.lerpVectors(pts[a], pts[b], state[i].t);
        m.makeTranslation(tmp.x, tmp.y, tmp.z); pulses.setMatrixAt(i, m);
      }
      pulses.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
    };
    id = requestAnimationFrame(frame);

    stop = () => {
      cancelAnimationFrame(id);
      host.removeEventListener('pointerdown', down); window.removeEventListener('pointerup', up);
      host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave);
      scene.traverse((o) => {
        const mesh = o as { geometry?: { dispose(): void }; material?: { dispose(): void } };
        mesh.geometry?.dispose(); mesh.material?.dispose();
      });
      renderer.dispose();
    };
  });

  return () => { dead = true; stop(); };
}
