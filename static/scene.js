// A small cartoon-style 3D world for each planet. Drag to look around.
import * as THREE from "./vendor/three.module.js";

const canvas = document.getElementById("scene");
const kind = canvas.dataset.kind;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
scene.add(new THREE.HemisphereLight("#ffffff", "#7a8fb0", 1.6));
const sun = new THREE.DirectionalLight("#fff1d0", 1.8);
sun.position.set(8, 14, 10);
scene.add(sun);

// Three flat shades give the anime (cel shaded) look
const steps = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
steps.needsUpdate = true;
const toon = color => new THREE.MeshToonMaterial({ color, gradientMap: steps });
const ink = new THREE.LineBasicMaterial({ color: "#23243a" });

function add(geometry, color, x, y, z, outline = true) {
  const mesh = new THREE.Mesh(geometry, toon(color));
  mesh.position.set(x, y, z);
  if (outline) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 25), ink));
  scene.add(mesh);
  return mesh;
}
const box = (w, h, d, color, x, y, z) => add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z);

add(new THREE.CylinderGeometry(17, 15, 1.5, 48), "#7ccf6b", 0, -0.75, 0);   // ground
box(2.4, 0.05, 9, "#e8d3a8", 0, 0, 6);                                       // path

function windows(width, floors, z) {
  for (let f = 0; f < floors; f++)
    for (let x = -width / 2 + 1.1; x <= width / 2 - 1; x += 1.7)
      if (f > 0 || Math.abs(x) > 1.3) box(0.9, 1, 0.1, "#8fd3ff", x, 0.6 + f * 1.9, z);
}

if (kind === "school") {
  box(13, 2.6, 4, "#ffd9a0", 0, 0, -1);
  const roof = add(new THREE.CylinderGeometry(2.6, 2.6, 13.8, 3), "#e0604c", 0, 3.45, -1);
  roof.rotation.set(0, 0, Math.PI / 2);
  roof.scale.x = 0.65;
  windows(13, 1, 1.05);
  box(1.4, 1.9, 0.15, "#8a5a3b", 0, 0, 1.05);
} else if (kind === "college") {
  box(13, 4.2, 4, "#fff0d2", 0, 0, -1);
  box(13.6, 0.4, 4.6, "#c8553d", 0, 4.2, -1);
  box(4, 5.4, 4.4, "#ffe2b0", 0, 0, -1);
  add(new THREE.ConeGeometry(3.2, 1.6, 4), "#c8553d", 0, 6.2, -1).rotation.y = Math.PI / 4;
  windows(13, 2, 1.25);
  for (const x of [-1.6, -0.8, 0.8, 1.6]) add(new THREE.CylinderGeometry(0.16, 0.16, 2.6, 12), "#ffffff", x, 1.3, 1.7);
  box(1.2, 1.9, 0.15, "#8a5a3b", 0, 0, 1.25);
} else if (kind === "institute") {
  box(6, 6.4, 4, "#e9f0ff", 0, 0, -1.4);
  box(4.4, 4.4, 4, "#ffb86b", -5.2, 0, -1);
  box(4.4, 4.4, 4, "#ffb86b", 5.2, 0, -1);
  box(6.4, 0.4, 4.4, "#4f7cff", 0, 6.4, -1.4);
  windows(6, 3, 0.65);
  for (const side of [-5.2, 5.2])
    for (let f = 0; f < 2; f++) for (const x of [-1.2, 0, 1.2]) box(0.8, 1, 0.1, "#8fd3ff", side + x, 0.8 + f * 1.9, 1.05);
  box(1.8, 2, 0.15, "#2c3e70", 0, 0, 0.65);
} else if (kind === "lab") {
  box(9, 3.4, 4, "#e7d6ff", 0, 0, -1);
  box(9.6, 0.4, 4.6, "#6b4fa3", 0, 3.4, -1);
  windows(9, 1, 1.05);
  box(1.6, 2, 0.15, "#3b2d5c", 0, 0, 1.05);
  add(new THREE.SphereGeometry(1.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), "#8fd3ff", -2.6, 3.8, -1);
} else {
  for (let f = 0; f < 3; f++) box(7 - f * 1.6, 1.6, 3.4, f % 2 ? "#c9ccd8" : "#aeb2c2", 0, f * 1.6, -1);
  box(0.4, 9, 0.4, "#ffc233", -5.5, 0, -1);
  box(7, 0.4, 0.4, "#ffc233", -2.4, 9, -1);
  box(0.08, 2, 0.08, "#23243a", 0.4, 7, -1);
}

// Trees, clouds and a signboard
for (const [x, z] of [[-9, 3], [-11, -3], [9, 3], [11, -3], [-6, 7], [7, 7]]) {
  add(new THREE.CylinderGeometry(0.22, 0.3, 1.4, 8), "#8a5a3b", x, 0.7, z);
  add(new THREE.IcosahedronGeometry(1.2, 1), "#3fae5a", x, 2.2, z, false);
}
const clouds = [[-11, 9, -7], [4, 11, -10], [12, 8, -5]].map(([x, y, z]) => {
  const group = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.9 - Math.abs(i - 1.5) * 0.18, 16, 12), toon("#ffffff"));
    puff.position.x = i * 0.9;
    group.add(puff);
  }
  group.position.set(x, y, z);
  scene.add(group);
  return group;
});
const board = document.createElement("canvas");
board.width = 512; board.height = 160;
const g = board.getContext("2d");
g.fillStyle = "#23243a"; g.fillRect(0, 0, 512, 160);
g.fillStyle = "#ffffff"; g.font = "bold 76px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
g.fillText(canvas.dataset.sign, 256, 84, 480);
const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.12), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(board) }));
sign.position.set(-3.8, 1.7, 5);
scene.add(sign);
box(0.2, 1.2, 0.2, "#8a5a3b", -3.8, 0, 4.95);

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
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  camera.aspect = canvas.clientWidth / canvas.clientHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

const start = performance.now();
renderer.setAnimationLoop(now => {
  const t = (now - start) / 1000;
  const angle = turn + (touched || calm ? 0 : Math.sin(t * 0.3) * 0.25);
  const dist = 27 * Math.max(1, 1.15 / camera.aspect);
  const zoomIn = calm ? 1 : 1 + Math.max(0, 1.2 - t) * 0.5;
  camera.position.set(Math.sin(angle) * dist * zoomIn, dist * 0.34 * zoomIn, Math.cos(angle) * dist * zoomIn);
  camera.lookAt(0, 2.5, 0);
  if (!calm) clouds.forEach((c, i) => { c.position.x += 0.004 * (i + 1); if (c.position.x > 18) c.position.x = -20; });
  renderer.render(scene, camera);
});
