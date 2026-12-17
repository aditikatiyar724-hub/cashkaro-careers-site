// V3 Our Story: one pinned picture window on the left, the milestones passing on the right.
// The step nearest the middle of the screen is lit; the window shows its photo, and the big
// orange year in the window's corner rolls to it. Layout after the reference (localhost:3000 ?v=18).
(() => {
  const host = document.getElementById("storyPin");
  if (!host || typeof milestones === "undefined") return;
  const pad = (n) => String(n).padStart(2, "0");
  const total = pad(milestones.length);
  host.innerHTML = `
    <div class="sp-pin" aria-hidden="true">
      <div class="sp-frame">
        <div class="sp-win">${milestones.map((m, i) =>
          `<div class="sp-pic${i ? "" : " on"}"><img src="assets/tl/${m.img}.jpg" alt="" ${i ? 'loading="lazy"' : ""}></div>`).join("")}</div>
        <div class="sp-foot">
          <div class="sp-year"><span class="sp-roll">${milestones.map((m, i) => `<b${i ? "" : ' class="on"'}>${m.year}</b>`).join("")}</span></div>
          <div class="sp-meter"><div class="sp-bar"><i></i></div><span class="sp-n"><b>01</b> / ${total}</span></div>
        </div>
      </div>
    </div>
    <ol class="sp-steps">${milestones.map((m, i) => `
      <li class="sp-step${i ? "" : " on"}"><div class="sp-in">
        <p class="sp-y">${m.year}</p>
        <h3 class="sp-h">${m.label}</h3>
        <p class="sp-cap">${m.caption}</p>
      </div></li>`).join("")}
    </ol>`;

  const steps = [...host.querySelectorAll(".sp-step")], pics = [...host.querySelectorAll(".sp-pic")];
  const years = [...host.querySelectorAll(".sp-roll b")], roll = host.querySelector(".sp-roll");
  const count = host.querySelector(".sp-n b"), meter = host.querySelector(".sp-bar i");
  let lit = -1;
  const fit = () => { const w = years[Math.max(0, lit)].offsetWidth; if (w) roll.style.width = `${w}px`; };
  const light = (i) => {
    if (i === lit) return;
    pics.forEach((p, k) => { p.classList.toggle("under", k === lit); p.classList.toggle("on", k === i); });
    years.forEach((y, k) => { y.classList.toggle("on", k === i); y.classList.toggle("was", k < i); });
    steps.forEach((s, k) => s.classList.toggle("on", k === i));
    count.textContent = pad(i + 1);
    meter.style.transform = `scaleX(${((i + 1) / steps.length).toFixed(4)})`;
    lit = i;
    fit();
  };
  // The window sits in the middle of the screen while it is pinned.
  const place = () => {
    const s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--s")) ||
              parseFloat(getComputedStyle(document.querySelector(".page")).zoom) || 1;
    const vh = innerHeight / s;
    host.style.setProperty("--pin-top", `${Math.max(24, (vh - 700) / 2)}px`);
  };
  let raf = 0;
  const run = () => {
    raf = 0;
    const focus = innerHeight / 2;
    let best = 0, gap = Infinity;
    steps.forEach((s, k) => {
      const b = s.firstElementChild.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - focus);
      if (d < gap) { gap = d; best = k; }
    });
    light(best);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(run); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", () => { place(); ask(); });
  place();
  light(0);
  document.fonts?.ready.then(fit);
  run();
})();
