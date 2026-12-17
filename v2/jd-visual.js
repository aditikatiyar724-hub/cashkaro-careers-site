// A small realistic 3D object in the top-right of each job description, chosen by the
// role's team (renders in assets/jdv). It floats slowly and leans a touch towards the
// cursor while the cursor is over the header.
(() => {
  const host = document.querySelector(".jd-card, .sub-hero");
  if (!host || !document.getElementById("jdHead")) return;
  const known = ["server", "laptop", "pen", "compass", "chart", "megaphone", "handshake"];
  const kind = known.includes(document.body.dataset.visual) ? document.body.dataset.visual : "server";

  const wrap = document.createElement("div");
  wrap.className = "jd-visual";
  wrap.setAttribute("aria-hidden", "true");
  wrap.innerHTML = `<div class="jdv-float"><div class="jdv-tilt"><img class="jdv-${kind}" src="assets/jdv/${kind}.webp" alt=""></div></div>`;
  host.appendChild(wrap);
  const img = wrap.querySelector("img");
  const show = () => requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add("in")));
  img.complete ? show() : img.addEventListener("load", show, { once: true });

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const tilt = wrap.querySelector(".jdv-tilt");
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const step = () => {
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    tilt.style.setProperty("--lx", cx.toFixed(3)); tilt.style.setProperty("--ly", cy.toFixed(3));
    raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(step) : 0;
  };
  const aim = (x, y) => { tx = x; ty = y; if (!raf) raf = requestAnimationFrame(step); };
  host.addEventListener("pointermove", (e) => { const r = host.getBoundingClientRect(); aim((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); });
  host.addEventListener("pointerleave", () => aim(0, 0));
})();
