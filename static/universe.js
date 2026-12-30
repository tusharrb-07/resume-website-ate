import * as THREE from "./vendor/three.module.js";

const canvas = document.getElementById("space");
const fade = document.getElementById("fade");
const links = [...document.querySelectorAll("#menu a")];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const enter = () => document.body.classList.add("entered");
document.getElementById("enter").onclick = enter;
if (location.hash === "#in") enter();   // coming back from a planet

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color("#060818");
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
scene.add(new THREE.AmbientLight("#8890c0", 1.1));
scene.add(new THREE.PointLight("#fff2cc", 400, 0, 1.3));

// Stars
const points = [];
for (let i = 0; i < 1800; i++) {
  const v = new THREE.Vector3().randomDirection().multiplyScalar(120 + Math.random() * 200);
  points.push(v.x, v.y, v.z);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#ffffff", size: 0.6 })));

// Draws a picture on a hidden canvas and turns it into a texture
function paint(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// The Sun: a glow with your photo in the middle
const glow = paint(256, 256, g => {
  const grad = g.createRadialGradient(128, 128, 40, 128, 128, 128);
  grad.addColorStop(0, "#ffd166ff"); grad.addColorStop(0.45, "#fb850066"); grad.addColorStop(1, "#fb850000");
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
});
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, depthWrite: false }));
halo.scale.set(9, 9, 1);
scene.add(halo);
if (canvas.dataset.photo) {
  const img = new Image();
  img.onload = () => {
    const face = paint(512, 512, g => {
      g.beginPath(); g.arc(256, 256, 244, 0, Math.PI * 2); g.save(); g.clip();
      g.drawImage(img, 0, 0, 512, 512); g.restore();
      g.lineWidth = 20; g.strokeStyle = "#ffb703"; g.stroke();
    });
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: face }));
    sun.scale.set(4.2, 4.2, 1);
    scene.add(sun);
  };
  img.src = canvas.dataset.photo;
}

// Planets
const ball = (radius, material) => new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 28), material);
const planets = links.map((link, i) => {
  const color = link.dataset.color;
  const orbit = 4.6 + i * 2.1;
  const size = 0.65 + (i % 3) * 0.18;
  const surface = paint(256, 128, g => {
    g.fillStyle = color; g.fillRect(0, 0, 256, 128);
    for (let k = 0; k < 26; k++) {
      g.fillStyle = k % 2 ? "#ffffff2a" : "#00000030";
      g.fillRect(0, Math.random() * 128, 256, 2 + Math.random() * 7);
    }
  });
  const mesh = ball(size, new THREE.MeshStandardMaterial({ map: surface, emissive: color, emissiveIntensity: 0.18 }));
  scene.add(mesh);

  if (i % 2 === 1) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(size * 1.4, size * 2, 48),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }));
    ring.rotation.x = -1.25;
    mesh.add(ring);
  }
  const moons = [];
  for (let m = 0; m < Number(link.dataset.moons || 0); m++) {
    const moon = ball(0.13, new THREE.MeshStandardMaterial({ color: "#dddddd" }));
    scene.add(moon); moons.push(moon);
  }
  const path = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, k) => {
    const a = (k / 128) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * orbit, 0, Math.sin(a) * orbit);
  }));
  scene.add(new THREE.LineLoop(path, new THREE.LineBasicMaterial({ color: "#3a4270" })));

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
  a.onpointerenter = () => (hover = true);
  a.onpointerleave = () => (hover = false);
}));
addEventListener("pageshow", () => { target = null; flight = 0; fade.style.opacity = 0; });

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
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
  const fit = outer * 2.55 * Math.max(1, 1.05 / camera.aspect);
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
  renderer.render(scene, camera);
});
