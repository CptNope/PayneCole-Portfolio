/* Orbit viewer for the nine generated props. Source for assets/props3d.js.
   Build:  npx esbuild src/props3d.js --bundle --minify --format=esm --outfile=assets/props3d.js
   (needs `npm install three@0.186 esbuild`). */
import {
  ACESFilmicToneMapping, Box3, Color, DirectionalLight, PerspectiveCamera, PMREMGenerator,
  Scene, SRGBColorSpace, Vector3, WebGLRenderer
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const stage = document.getElementById('mesh-stage');
const canvas = document.getElementById('mesh-canvas');
const note = document.getElementById('mesh-note');
const facts = document.getElementById('mesh-facts');
const picks = Array.from(document.querySelectorAll('.mesh-pick button'));
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function start() {
  let renderer;
  try { renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (e) { note.textContent = 'Your browser cannot show 3D here. The picture shows three of the meshes instead.'; return; }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new DirectionalLight(0xffffff, 1.6); key.position.set(2.5, 3.5, 2.5); scene.add(key);

  const camera = new PerspectiveCamera(32, 1, 0.05, 50);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false; controls.enableZoom = false;       // the page keeps its scroll wheel
  controls.minPolarAngle = 0.15; controls.maxPolarAngle = Math.PI - 0.15;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = 1.1;
  canvas.style.touchAction = 'pan-y';                             // a vertical swipe still scrolls the page

  const loader = new GLTFLoader();
  const cache = new Map();
  let current = null, name = '', wire = false, visible = false, dist = 3, zoom = 1, raf = 0;

  function size() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function place() {
    const dir = camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(controls.target).addScaledVector(dir, dist * zoom);
  }
  function setWire(on) {
    wire = on;
    if (current) current.traverse((o) => { if (o.isMesh) o.material.wireframe = on; });
  }
  function show(id, label, tris) {
    name = id;
    picks.forEach((b) => { const on = b.dataset.prop === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    note.textContent = 'Loading the mesh…';
    const ready = (obj) => {
      if (name !== id) return;
      if (current) scene.remove(current);
      current = obj; scene.add(obj); setWire(wire);
      const box = new Box3().setFromObject(obj), c = box.getCenter(new Vector3()), s = box.getSize(new Vector3());
      controls.target.copy(c);
      dist = (Math.max(s.x, s.y, s.z) * 0.62) / Math.tan((camera.fov * Math.PI) / 360) + s.z * 0.5;
      zoom = 1; camera.position.set(c.x + dist * 0.55, c.y + dist * 0.22, c.z + dist * 0.8); place();
      stage.classList.add('ready'); note.textContent = '';
      facts.textContent = label + ': ' + Number(tris).toLocaleString('en-US') + ' triangles here, reduced from 60,000.';
      loop();
    };
    if (cache.has(id)) { ready(cache.get(id)); return; }
    loader.load((window.PROP_MODELS && window.PROP_MODELS[id]) || 'assets/models/' + id + '.glb', (g) => { cache.set(id, g.scene); ready(g.scene); },
      undefined, () => { if (name === id) note.textContent = 'This mesh could not be loaded.'; });
  }
  function loop() {
    cancelAnimationFrame(raf);
    if (!visible || !current) return;
    const tick = () => { if (!visible) return; controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }

  canvas.addEventListener('pointerdown', () => { controls.autoRotate = false; });
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
    if (!step) return;
    e.preventDefault(); controls.autoRotate = false;
    const off = camera.position.clone().sub(controls.target), r = off.length();
    let th = Math.atan2(off.x, off.z) + step[0], ph = Math.acos(off.y / r) + step[1];
    ph = Math.max(0.15, Math.min(Math.PI - 0.15, ph));
    camera.position.set(controls.target.x + r * Math.sin(ph) * Math.sin(th), controls.target.y + r * Math.cos(ph), controls.target.z + r * Math.sin(ph) * Math.cos(th));
  });
  document.getElementById('mesh-in').addEventListener('click', () => { zoom = Math.max(0.45, zoom * 0.85); place(); });
  document.getElementById('mesh-out').addEventListener('click', () => { zoom = Math.min(1.8, zoom / 0.85); place(); });
  const wb = document.getElementById('mesh-wire');
  wb.addEventListener('click', () => { setWire(!wire); wb.setAttribute('aria-pressed', wire); wb.classList.toggle('on', wire); });
  picks.forEach((b) => b.addEventListener('click', () => show(b.dataset.prop, b.textContent, b.dataset.tris)));
  document.querySelectorAll('a.turn').forEach((a) => a.addEventListener('click', () => {
    const b = picks.find((p) => p.dataset.prop === a.dataset.prop); if (b) show(b.dataset.prop, b.textContent, b.dataset.tris);
  }));
  window.addEventListener('resize', size);

  new IntersectionObserver((en) => {
    visible = en[0].isIntersecting;
    if (visible) { size(); if (!name) { const b = picks[0]; show(b.dataset.prop, b.textContent, b.dataset.tris); } loop(); }
    else cancelAnimationFrame(raf);
  }, { rootMargin: '200px 0px' }).observe(stage);
}

if (stage && canvas) start();
