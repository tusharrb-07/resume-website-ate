import * as THREE from "three";
import { glowRenderer } from "./bloom.js";
import { makePlanet, makeRing, makeSun } from "./planets.js";

const canvas = document.getElementById("space");
const fade = document.getElementById("fade");
const links = [...document.querySelectorAll("#menu a")];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const peek = document.getElementById("peek");
const time = { value: 0 };

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color("#060818");
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
scene.add(new THREE.AmbientLight("#8890c0", 1.1));
scene.add(new THREE.PointLight("#fff2cc", 500, 0, 1.3));

// Stars
const points = [];
for (let i = 0; i < 1800; i++) {
  const v = new THREE.Vector3().randomDirection().multiplyScalar(120 + Math.random() * 200);
  points.push(v.x, v.y, v.z);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#cfe4ff", size: 0.55 })));

// Draws a picture on a hidden canvas and turns it into a texture
function paint(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Nebula clouds far away
const cloudTex = color => paint(256, 256, g => {
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, color + "55"); grad.addColorStop(1, color + "00");
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
});
[["#5b2bd6", -90, 20, -150], ["#0a8fb8", 110, -30, -120], ["#b0246f", 40, 60, -170], ["#1c4fd0", -60, -50, 130]]
  .forEach(([c, x, y, z]) => {
    const n = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex(c), depthWrite: false, blending: THREE.AdditiveBlending }));
    n.position.set(x, y, z); n.scale.set(190, 150, 1); scene.add(n);
  });

// The Sun: a boiling star with a corona, and your photo floating above it
scene.add(makeSun(time));
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex("#ff9a1f"), depthWrite: false, blending: THREE.AdditiveBlending }));
halo.scale.set(14, 14, 1);
scene.add(halo);
if (canvas.dataset.photo) {
  const img = new Image();
  img.onload = () => {
    const face = paint(512, 512, g => {
      g.beginPath(); g.arc(256, 256, 236, 0, Math.PI * 2); g.save(); g.clip();
      g.fillStyle = "#0b1530"; g.fillRect(0, 0, 512, 512);
      g.drawImage(img, 0, 0, 512, 512); g.restore();
      g.lineWidth = 16; g.strokeStyle = "#5ee6ff"; g.stroke();
    });
    const me = new THREE.Sprite(new THREE.SpriteMaterial({ map: face, depthTest: false, color: "#a8a8a8" }));
    me.scale.set(4, 4, 1);
    me.renderOrder = 5;
    scene.add(me);
  };
  img.src = canvas.dataset.photo;
}

// Asteroid belt
const belt = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshStandardMaterial({ color: "#8a8378", roughness: 1 }), 500);
const dummy = new THREE.Object3D();
for (let i = 0; i < 500; i++) {
  const a = Math.random() * Math.PI * 2, d = 12.2 + Math.random() * 1.2;
  dummy.position.set(Math.cos(a) * d, (Math.random() - 0.5) * 0.7, Math.sin(a) * d);
  dummy.rotation.set(Math.random() * 3, Math.random() * 3, 0);
  dummy.scale.setScalar(0.3 + Math.random());
  dummy.updateMatrix(); belt.setMatrixAt(i, dummy.matrix);
}
scene.add(belt);

// Planets
const ball = (radius, material) => new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 28), material);
const planets = links.map((link, i) => {
  const color = link.dataset.color;
  const orbit = 4.6 + i * 2.1;
  const size = 1.05 + (i % 3) * 0.25;
  const mesh = makePlanet(link.dataset.type, color, size, time);
  scene.add(mesh);
  if (i % 3 === 1 || link.dataset.slug === "projects") mesh.add(makeRing(color, size));
  const moons = [];
  for (let m = 0; m < Number(link.dataset.moons || 0); m++) {
    const moon = ball(0.13, new THREE.MeshStandardMaterial({ color: "#dddddd" }));
    scene.add(moon); moons.push(moon);
  }
  const path = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, k) => {
    const a = (k / 128) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * orbit, 0, Math.sin(a) * orbit);
  }));
  scene.add(new THREE.LineLoop(path, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.45 })));

  const label = document.createElement("a");
  label.className = "label";
  label.href = link.href;
  label.textContent = link.textContent;
  document.body.appendChild(label);
  return { link, label, mesh, moons, orbit, size, angle: i * 2.4 + 0.5, speed: 0.16 / (1 + i * 0.35) };
});

// Camera: drag to rotate, scroll to zoom
let turn = 0, tilt = 0.75, zoom = 1, drag = null, moved = 0, target = null, flight = 0, hover = false;
let entry = location.hash === "#in" ? 1 : 0;
canvas.onpointerdown = e => { drag = [e.clientX, e.clientY]; moved = 0; canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = e => {
  if (!drag) return;
  const dx = e.clientX - drag[0], dy = e.clientY - drag[1];
  moved += Math.abs(dx) + Math.abs(dy);
  turn -= dx * 0.006;
  tilt = Math.min(1.4, Math.max(0.2, tilt + dy * 0.004));
  drag = [e.clientX, e.clientY];
};
canvas.onpointercancel = () => (drag = null);
canvas.onpointerup = e => {
  drag = null;
  if (moved > 8) return;
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
  const hit = planets.find(p => ray.intersectObject(p.mesh, false).length);
  if (hit) fly(hit);
};
canvas.addEventListener("wheel", e => { zoom = Math.min(1.6, Math.max(0.5, zoom + e.deltaY * 0.001)); }, { passive: true });

function fly(p) { if (!target) { target = p; flight = 0; } }
planets.forEach(p => [p.link, p.label].forEach(a => {
  a.onclick = e => { e.preventDefault(); fly(p); };
  a.onpointerenter = () => {
    hover = true;
    peek.querySelector(".tag").textContent = "\u25CF PLANET " + p.link.textContent.toUpperCase();
    peek.querySelector("h3").textContent = p.link.dataset.title;
    peek.querySelector("p").textContent = p.link.dataset.info;
    peek.style.setProperty("--c", p.link.dataset.color);
    peek.classList.add("on");
  };
  a.onpointerleave = () => { hover = false; peek.classList.remove("on"); };
}));
addEventListener("pageshow", () => { target = null; flight = 0; fade.style.opacity = 0; });

const composer = glowRenderer(renderer, scene, camera, 0.45, 0.75);
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

const v = new THREE.Vector3();
let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (document.body.classList.contains("entered")) entry = Math.min(1, entry + dt * (calm ? 10 : 0.6));

  if (!calm) { time.value += dt; belt.rotation.y += dt * 0.03; }
  planets.forEach(p => {
    if (!calm && !hover && !target) p.angle += p.speed * dt;
    p.mesh.position.set(Math.cos(p.angle) * p.orbit, 0, Math.sin(p.angle) * p.orbit);
    if (!calm) p.mesh.rotation.y += dt * 0.6;
    p.moons.forEach((m, k) => {
      const a = now * (calm ? 0 : 0.001) + (k / p.moons.length) * Math.PI * 2;
      m.position.copy(p.mesh.position).add(v.set(Math.cos(a) * (p.size + 0.6), Math.sin(a) * 0.3, Math.sin(a) * (p.size + 0.6)));
    });
  });

  // Far enough to fit the biggest orbit on this screen; starts further and zooms in
  const outer = 4.6 + (planets.length - 1) * 2.1;
  const fit = outer * 2.3 * Math.max(1, 1.05 / camera.aspect);
  const ease = 1 - Math.pow(1 - entry, 3);
  const dist = fit * zoom * (1 + (1 - ease) * 1.2);
  camera.position.set(Math.sin(turn) * Math.cos(tilt) * dist, Math.sin(tilt) * dist, Math.cos(turn) * Math.cos(tilt) * dist);
  const look = new THREE.Vector3();

  if (target) {                       // fly into the chosen planet, then open its page
    flight = Math.min(1, flight + dt * (calm ? 10 : 0.9));
    const k = flight * flight;
    camera.position.lerp(target.mesh.position.clone().add(v.set(0, 1, target.size * 3)), k);
    look.copy(target.mesh.position).multiplyScalar(Math.min(1, flight * 2));
    fade.style.opacity = Math.max(0, (flight - 0.6) / 0.4);
    if (flight === 1 && !target.gone) { target.gone = true; const t = target; location.href = t.link.href; setTimeout(() => (t.gone = false), 1000); }
  }
  camera.lookAt(look);
  camera.updateMatrixWorld();

  planets.forEach(p => {
    v.copy(p.mesh.position); v.y -= p.size + 0.5; v.project(camera);
    p.label.style.left = (v.x + 1) * innerWidth / 2 + "px";
    p.label.style.top = (1 - v.y) * innerHeight / 2 + "px";
    p.label.style.display = v.z < 1 && !target ? "" : "none";
  });
  composer.render();
});
