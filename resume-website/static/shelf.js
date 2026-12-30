// Arranges the anime cards in a spinning 3D ring.
const stage = document.getElementById("stage");
const ring = document.getElementById("ring");
const cards = [...ring.children];
let angle = 0, step = 0, radius = 0, dragX = null, touched = false;

function arrange(group) {
  const shown = cards.filter(c => group === "all" || c.dataset.group === group);
  step = 360 / Math.max(shown.length, 6);
  radius = Math.round(95 / Math.tan((step * Math.PI) / 360));
  cards.forEach(c => (c.style.display = "none"));
  shown.forEach((c, i) => {
    c.style.display = "";
    c.style.transform = `rotateY(${i * step}deg) translateZ(${radius}px)`;
  });
  angle = 0;
}
function draw() { ring.style.transform = `translateZ(${-radius}px) rotateY(${angle}deg)`; }

document.querySelectorAll("#filters button").forEach(b => {
  b.onclick = () => {
    document.querySelector("#filters .on").classList.remove("on");
    b.classList.add("on");
    arrange(b.dataset.group);
  };
});
stage.onpointerdown = e => { dragX = e.clientX; touched = true; stage.setPointerCapture(e.pointerId); };
stage.onpointerup = stage.onpointercancel = () => (dragX = null);
stage.onpointermove = e => {
  if (dragX === null) return;
  angle += (e.clientX - dragX) * 0.25;
  dragX = e.clientX;
};
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
arrange("all");
(function spin() {
  if (!touched && !calm) angle -= 0.12;
  draw();
  requestAnimationFrame(spin);
})();
