// Anime-style 3D world: flat cel shading, ink outlines and sakura petals.
import * as THREE from "three";

const canvas = document.getElementById("scene");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 500);
scene.add(new THREE.HemisphereLight("#fff0f8", "#6a5acd", 1.5));
const sun = new THREE.DirectionalLight("#ffd6a0", 1.7);
sun.position.set(-7, 9, 8);
scene.add(sun);

const steps = new THREE.DataTexture(new Uint8Array([110, 180, 255]), 3, 1, THREE.RedFormat);
steps.needsUpdate = true;
const ink = new THREE.MeshBasicMaterial({ color: "#1c1438", side: THREE.BackSide });

// Adds a shape with a cartoon outline (a slightly bigger dark copy behind it)
function add(geometry, color, x, y, z, parent = scene, line = 0.06) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshToonMaterial({ color, gradientMap: steps }));
  mesh.position.set(x, y, z);
  if (line) {
    geometry.computeBoundingBox();
    const size = geometry.boundingBox.getSize(new THREE.Vector3());
    const shell = new THREE.Mesh(geometry, ink);
    shell.scale.set(1 + (2 * line) / (size.x || 1), 1 + (2 * line) / (size.y || 1), 1 + (2 * line) / (size.z || 1));
    mesh.add(shell);
  }
  parent.add(mesh);
  return mesh;
}
const ball = (r, color, x, y, z, parent, line) => add(new THREE.SphereGeometry(r, 24, 18), color, x, y, z, parent, line);
const box = (w, h, d, color, x, y, z, parent) => add(new THREE.BoxGeometry(w, h, d), color, x, y, z, parent);
const rod = (top, bottom, h, color, x, y, z, parent) => add(new THREE.CylinderGeometry(top, bottom, h, 20), color, x, y, z, parent);

// Floating island
rod(8, 8, 0.6, "#8fe08a", 0, -0.3, 0);
rod(7.6, 1.5, 5, "#8a5f86", 0, -3.1, 0);

// Your cartoon self (an original chibi): curly hair, black T-shirt
const hero = new THREE.Group();
scene.add(hero);
for (const s of [-1, 1]) {
  rod(0.28, 0.25, 1.1, "#2c2c3c", s * 0.35, 0.55, 0, hero);
  box(0.55, 0.28, 0.8, "#ffffff", s * 0.35, 0.14, 0.15, hero);
  const arm = rod(0.2, 0.17, 1.2, "#c98a63", s * 0.95, 1.85, 0, hero);
  arm.rotation.z = s * 0.35;
  ball(0.28, "#17171f", s * 0.78, 2.3, 0, hero);
}
rod(0.62, 0.72, 1.4, "#17171f", 0, 1.8, 0, hero);
ball(1.15, "#d99a70", 0, 3.45, 0, hero);
for (let i = 0; i < 70; i++) {          // curls
  const v = new THREE.Vector3().randomDirection();
  if (v.y < 0.15 || (v.z > 0.55 && v.y < 0.6)) continue;
  ball(0.34, "#1d1826", v.x * 1.1, 3.55 + v.y * 1.1, v.z * 1.05, hero, 0.035);
}
for (const s of [-1, 1]) {
  const eye = ball(0.2, "#3a2418", s * 0.42, 3.4, 1.06, hero, 0.03);
  eye.scale.set(1, 1.35, 0.5);
  ball(0.06, "#ffffff", s * 0.42 + 0.07, 3.52, 1.18, hero, 0);
  box(0.45, 0.09, 0.08, "#1d1826", s * 0.43, 3.78, 1.07, hero).rotation.z = s * 0.12;
}
box(0.34, 0.07, 0.08, "#8a3a3a", 0, 2.92, 1.02, hero);

// Chess knight and king
const chess = new THREE.Group();
chess.position.set(-4.6, 0, 0.5);
scene.add(chess);
rod(0.9, 1.1, 0.4, "#fff4e0", 0, 0.2, 0, chess);
rod(0.4, 0.8, 1.8, "#fff4e0", 0, 1.3, 0, chess);
ball(0.6, "#fff4e0", 0, 2.55, 0, chess);
box(0.18, 0.8, 0.18, "#ffcf4a", 0, 3.45, 0, chess);
box(0.55, 0.18, 0.18, "#ffcf4a", 0, 3.5, 0, chess);

// Dumbbell
const bell = new THREE.Group();
bell.position.set(4.4, 0.95, 1.6);
bell.rotation.y = -0.5;
scene.add(bell);
rod(0.18, 0.18, 2.6, "#c8ccdd", 0, 0, 0, bell).rotation.z = Math.PI / 2;
for (const s of [-1, 1]) {
  rod(0.9, 0.9, 0.4, "#4a4f70", s * 1.2, 0, 0, bell).rotation.z = Math.PI / 2;
  rod(0.65, 0.65, 0.3, "#ff4fa8", s * 1.58, 0, 0, bell).rotation.z = Math.PI / 2;
}

// Floating game controller
const pad = new THREE.Group();
scene.add(pad);
box(2.2, 1, 0.5, "#6c5ce7", 0, 0, 0, pad);
for (const s of [-1, 1]) ball(0.6, "#6c5ce7", s * 1.15, -0.2, 0, pad).scale.z = 0.5;
box(0.6, 0.18, 0.1, "#ffffff", -0.7, 0, 0.32, pad);
box(0.18, 0.6, 0.1, "#ffffff", -0.7, 0, 0.32, pad);
ball(0.16, "#ff4fa8", 0.6, 0.15, 0.3, pad);
ball(0.16, "#5ee6ff", 0.95, -0.15, 0.3, pad);

// Gate and cherry blossom trees
for (const s of [-1, 1]) rod(0.25, 0.3, 5.4, "#e8455a", s * 2.8, 2.7, -4, scene);
box(8, 0.45, 0.7, "#e8455a", 0, 5.6, -4);
box(6.4, 0.3, 0.45, "#e8455a", 0, 4.6, -4);
for (const [x, z] of [[-6, -2.5], [6, -2.5]]) {
  rod(0.3, 0.45, 2.6, "#6b4034", x, 1.3, z, scene);
  for (const [dx, dy, r] of [[0, 3.4, 1.5], [-1.1, 2.8, 1], [1.1, 2.9, 1.1]]) ball(r, "#ffa8cf", x + dx, dy, z);
}

// Falling petals
const petals = Array.from({ length: 90 }, () => {
  const p = new THREE.Mesh(new THREE.CircleGeometry(0.13, 5), new THREE.MeshBasicMaterial({ color: "#ffc4de", side: THREE.DoubleSide }));
  p.position.set((Math.random() - 0.5) * 22, Math.random() * 12 - 2, (Math.random() - 0.5) * 14);
  p.userData.speed = 0.4 + Math.random() * 0.8;
  scene.add(p);
  return p;
});

let turn = 0, dragX = null, touched = false;
canvas.style.touchAction = "pan-y";
canvas.onpointerdown = e => { dragX = e.clientX; touched = true; canvas.setPointerCapture(e.pointerId); };
canvas.onpointerup = canvas.onpointercancel = () => (dragX = null);
canvas.onpointermove = e => {
  if (dragX === null) return;
  turn -= (e.clientX - dragX) * 0.008;
  dragX = e.clientX;
};
function resize() {
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  camera.aspect = canvas.clientWidth / canvas.clientHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  const t = calm ? 0 : now / 1000;
  const angle = turn + (touched ? 0 : Math.sin(t * 0.35) * 0.35);
  const dist = 19 * Math.max(1, 1.25 / camera.aspect);
  camera.position.set(Math.sin(angle) * dist, dist * 0.24, Math.cos(angle) * dist);
  camera.lookAt(0, 1.6, 0);
  hero.position.y = Math.abs(Math.sin(t * 2)) * 0.12;
  pad.position.set(3.4, 4.2 + Math.sin(t * 1.5) * 0.35, -0.5);
  pad.rotation.set(0.1, Math.sin(t) * 0.5, Math.sin(t * 1.3) * 0.15);
  if (!calm) petals.forEach(p => {
    p.position.y -= p.userData.speed * dt;
    p.position.x += Math.sin(t + p.userData.speed * 9) * dt * 0.6;
    p.rotation.x += dt * p.userData.speed * 2;
    p.rotation.y += dt;
    if (p.position.y < -2) p.position.y = 10;
  });
  renderer.render(scene, camera);
});
