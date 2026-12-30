// A futuristic night-time 3D world for each planet. Drag to look around.
import * as THREE from "three";
import { glowRenderer } from "./bloom.js";

const canvas = document.getElementById("scene");
const kind = canvas.dataset.kind;
const accent = getComputedStyle(document.body).getPropertyValue("--c").trim();
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color("#060818");
scene.fog = new THREE.Fog("#060818", 45, 100);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
scene.add(new THREE.HemisphereLight("#8fb4ff", "#1a0f33", 1.3));
const key = new THREE.DirectionalLight("#cfe0ff", 1.6);
key.position.set(8, 14, 12);
scene.add(key);
for (const [color, x] of [[accent, -10], ["#ff3fd0", 10]]) {
  const lamp = new THREE.PointLight(color, 120, 30);
  lamp.position.set(x, 4, 7);
  scene.add(lamp);
}

const metal = color => new THREE.MeshStandardMaterial({ color, metalness: 0.65, roughness: 0.3 });
const neon = color => new THREE.MeshBasicMaterial({ color });
function add(geometry, material, x, y, z, edge = accent) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  if (edge) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 25), new THREE.LineBasicMaterial({ color: edge })));
  scene.add(mesh);
  return mesh;
}
const box = (w, h, d, material, x, y, z, edge = accent) => add(new THREE.BoxGeometry(w, h, d), material, x, y + h / 2, z, edge);

// Floating platform with a glowing grid
add(new THREE.CylinderGeometry(14, 11, 1.2, 8), metal("#141a36"), 0, -0.6, 0);
const grid = new THREE.GridHelper(20, 24, accent, "#25305c");
grid.position.y = 0.02;
scene.add(grid);
const rings = [14.8, 16.2].map((r, i) => {
  const ring = add(new THREE.TorusGeometry(r, 0.06, 8, 160, Math.PI * 1.7), neon(i ? "#ff3fd0" : accent), 0, -0.6 - i * 0.6, 0, null);
  ring.rotation.x = Math.PI / 2;
  return ring;
});

const windowColors = ["#4fb8d8", "#e0b062", "#1c2850"].map(neon);
function tower(w, floors, d, x, z, color) {
  const h = floors * 1.4 + 0.6;
  box(w, h, d, metal(color), x, 0, z);
  const n = Math.floor(w / 0.85);
  for (let f = 0; f < floors; f++)
    for (let i = 0; i < n; i++) {
      if (f === 0 && Math.abs(x + (i - (n - 1) / 2) * 0.85) < 1) continue;   // leave room for the door
      box(0.55, 0.8, 0.06, windowColors[(i * 7 + f * 3) % 5 === 0 ? 2 : (i + f) % 4 === 0 ? 1 : 0],
          x + (i - (n - 1) / 2) * 0.85, 0.5 + f * 1.4, z + d / 2 + 0.02, null);
    }
  box(w + 0.3, 0.18, d + 0.3, metal("#2b3562"), x, h, z);
  return h;
}
const door = z => box(1.4, 1.5, 0.1, neon(accent), 0, 0, z, "#ffffff");

const spinners = [];
function halo(y, radius, tilt) {
  const t = add(new THREE.TorusGeometry(radius, 0.07, 8, 100), neon(accent), 0, y, -1, null);
  t.rotation.x = Math.PI / 2 + tilt;
  spinners.push(t);
}

if (kind === "school") {
  tower(12, 2, 3.6, 0, -1, "#3a2c4a"); door(0.85);
  tower(3.4, 3, 3.8, 0, -1.2, "#4a3858");
  halo(8.6, 2.6, 0.12);
} else if (kind === "college") {
  tower(13, 3, 3.6, 0, -2, "#1f3a55"); tower(4.6, 4, 4, 0, -1.6, "#26486a"); door(0.45);
  add(new THREE.SphereGeometry(1.8, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), metal("#2b6f86"), 0, 6.4, -1.6);
  for (const x of [-2.6, 2.6]) add(new THREE.CylinderGeometry(0.14, 0.14, 5.6, 12), neon(accent), x, 2.8, 1, null);
} else if (kind === "institute") {
  tower(5.2, 6, 3.6, 0, -2, "#1b2554"); door(-0.15);
  tower(4.2, 3, 3.6, -5, -1, "#2a2f66"); tower(4.2, 3, 3.6, 5, -1, "#2a2f66");
  box(5.6, 0.3, 0.8, metal("#3b4a90"), -2.8, 2.6, -1); box(5.6, 0.3, 0.8, metal("#3b4a90"), 2.8, 2.6, -1);
  box(0.12, 3, 0.12, metal("#8fa4ff"), 0, 9.1, -2);
  add(new THREE.SphereGeometry(0.28, 16, 12), neon("#ff3fd0"), 0, 12.3, -2, null);

} else if (kind === "lab") {
  tower(9, 2, 4, 0, -1.2, "#33245c"); door(0.85);
  add(new THREE.SphereGeometry(2.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: "#7fdcff", transparent: true, opacity: 0.25, metalness: 0.8, roughness: 0.1 }), 0, 3.6, -1.2);
  const core = add(new THREE.IcosahedronGeometry(0.8, 0), neon(accent), 0, 4.6, -1.2, "#ffffff");
  spinners.push(core);
} else {
  for (let f = 0; f < 4; f++)
    add(new THREE.BoxGeometry(7 - f * 1.3, 1.5, 3.6 - f * 0.5), new THREE.MeshBasicMaterial({ color: "#1a2350", wireframe: f > 1 }), 0, 0.75 + f * 1.5, -1);
  halo(7.4, 2, 0.3);
}

// Name board on top of the building (text comes from "board" in resume.json)
const [name, town] = JSON.parse(canvas.dataset.board);
if (name) {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 220;
  const x = c.getContext("2d");
  x.fillStyle = "#070b1f"; x.fillRect(0, 0, 1024, 220);
  x.strokeStyle = accent; x.lineWidth = 10; x.strokeRect(5, 5, 1014, 210);
  x.textAlign = "center"; x.textBaseline = "middle";
  x.fillStyle = "#d4d8e4"; x.font = "bold 62px Arial"; x.fillText(name.toUpperCase(), 512, 82, 970);
  x.fillStyle = accent; x.font = "bold 44px Arial"; x.fillText((town || "").toUpperCase(), 512, 165, 970);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const [y, z] = { school: [6.2, 0.85], college: [7.6, 0.6], institute: [10.5, -0.05], lab: [4.9, 1.0] }[kind] || [7, 1];
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.47), new THREE.MeshBasicMaterial({ map, fog: false }));
  plate.position.set(0, y, z);
  scene.add(plate);
}

// Neon trees and data beams
for (const [x, z] of [[-9, 3], [-9.5, -3], [9, 3], [9.5, -3], [-5.5, 6.5], [5.5, 6.5]]) {
  box(0.14, 1.3, 0.14, metal("#6b7ab5"), x, 0, z);
  spinners.push(add(new THREE.OctahedronGeometry(0.75, 0), neon("#0c3f55"), x, 2.1, z, "#4dffd2"));
}

// Holographic sign with the planet name
const board = document.createElement("canvas");
board.width = 512; board.height = 160;
const g = board.getContext("2d");
g.strokeStyle = accent; g.lineWidth = 8; g.strokeRect(6, 6, 500, 148);
g.fillStyle = "#ffffff"; g.font = "bold 72px Consolas, monospace"; g.textAlign = "center"; g.textBaseline = "middle";
g.fillText(canvas.dataset.sign.toUpperCase(), 256, 84, 470);
const texture = new THREE.CanvasTexture(board);
texture.colorSpace = THREE.SRGBColorSpace;
const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.4), new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide }));
sign.position.set(-4.6, 2, 5.4);
scene.add(sign);

// Flying drones, stars and rising data particles
const drones = [0, 1, 2].map(i => {
  const d = add(new THREE.OctahedronGeometry(0.28, 0), neon(i % 2 ? "#ff3fd0" : accent), 0, 0, 0, "#ffffff");
  d.scale.x = 2.2;
  return d;
});
function cloud(count, size, color, place) {
  const pts = [];
  for (let i = 0; i < count; i++) pts.push(...place());
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, fog: false }));
  scene.add(p);
  return p;
}
cloud(700, 0.25, "#cfe4ff", () => [(Math.random() - 0.5) * 160, Math.random() * 60 - 10, -40 - Math.random() * 40]);
const dust = cloud(160, 0.09, accent, () => [(Math.random() - 0.5) * 22, Math.random() * 10, (Math.random() - 0.5) * 16]);

const composer = glowRenderer(renderer, scene, camera, 0.28, 0.8);
let turn = 0.35, dragX = null, touched = false;
canvas.style.touchAction = "pan-y";
canvas.onpointerdown = e => { dragX = e.clientX; touched = true; canvas.setPointerCapture(e.pointerId); };
canvas.onpointerup = canvas.onpointercancel = () => (dragX = null);
canvas.onpointermove = e => {
  if (dragX === null) return;
  turn -= (e.clientX - dragX) * 0.008;
  dragX = e.clientX;
};

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  composer.setPixelRatio(ratio); composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

const start = performance.now();
renderer.setAnimationLoop(now => {
  const t = (now - start) / 1000, m = calm ? 0 : t;
  const angle = turn + (touched || calm ? 0 : Math.sin(t * 0.3) * 0.3);
  const dist = 27 * Math.max(1, 1.15 / camera.aspect);
  const zoomIn = calm ? 1 : 1 + Math.max(0, 1.5 - t) * 0.6;
  camera.position.set(Math.sin(angle) * dist * zoomIn, dist * 0.32 * zoomIn, Math.cos(angle) * dist * zoomIn);
  camera.lookAt(0, 3.6, 0);
  spinners.forEach((s, i) => { s.rotation.z = m * (i % 2 ? -0.6 : 0.6); s.rotation.y = m * 0.4; });
  rings.forEach((r, i) => (r.rotation.z = m * (i ? -0.3 : 0.2)));
  drones.forEach((d, i) => {
    const a = m * 0.5 + i * 2.1;
    d.position.set(Math.cos(a) * (8 + i), 6 + i + Math.sin(a * 3) * 0.4, Math.sin(a) * (8 + i));
    d.rotation.y = -a;
  });
  dust.position.y = (m * 0.5) % 3;
  composer.render();
});
