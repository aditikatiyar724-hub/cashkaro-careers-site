// Application form, under the job description on job.html. Runs after jobs.js.
// No backend yet: a valid form shows the sent state; the collected FormData is logged.
(() => {
  const form = document.getElementById("apForm");
  if (!form) return;
  const $ = (n) => form.elements[n];
  const MAX = 5 * 1024 * 1024;
  const OK_EXT = /\.(pdf|docx?)$/i;

  // Inputs: digits only for the phone, a decimal for salaries.
  $("phone").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10); });
  ["current", "expected"].forEach((n) => $(n).addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");
  }));

  // Rules: one message per field, shown only once the field has been left or the form sent.
  const rules = {
    name: (v) => v.trim().split(/\s+/).length < 2 ? "Enter your first and last name" : "",
    phone: (v) => !/^[6-9]\d{9}$/.test(v) ? "Enter a 10 digit mobile number" : "",
    email: (v) => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "Enter a valid email address" : "",
    address: (v) => v.trim().length < 8 ? "Enter your full address" : "",
    company: (v) => !v.trim() ? "Enter your current company, or Fresher" : "",
    current: (v) => v === "" || isNaN(+v) ? "Enter your current salary in lakhs a year" : "",
    expected: (v) => v === "" || isNaN(+v) ? "Enter your expected salary in lakhs a year" : "",
  };
  const fail = (box, msg, shake) => {
    box.classList.toggle("bad", !!msg);
    const em = box.querySelector(":scope > em");
    if (em && msg) em.textContent = msg;
    if (msg && shake) { box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake"); }
    return !msg;
  };
  const check = (n, shake) => fail($(n).closest(".fld"), rules[n]($(n).value), shake);
  Object.keys(rules).forEach((n) => {
    const el = $(n);
    el.addEventListener("blur", () => { if (el.value) check(n); });
    el.addEventListener("input", () => { if (el.closest(".fld").classList.contains("bad")) check(n); });
  });

  // Address grows with what is typed.
  const grow = (t) => { t.style.height = "auto"; t.style.height = `${t.scrollHeight + 3}px`; };
  $("address").addEventListener("input", (e) => grow(e.target));

  // Years of experience.
  const q = form.querySelector("[data-req=exp]");
  const checkExp = (shake) => fail(q, form.querySelector("input[name=exp]:checked") ? "" : "Pick your years of experience", shake);
  q.addEventListener("change", () => checkExp());

  // Resume: drop or browse, one file, shown as a chip with a remove button.
  const drop = document.getElementById("drop"), file = document.getElementById("file"), input = $("resume");
  const err = document.getElementById("dropErr");
  let resume = null;
  const size = (b) => b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;
  const dropFail = (msg) => { err.textContent = msg; err.classList.toggle("on", !!msg); drop.classList.toggle("bad", !!msg); return !msg; };
  const take = (f) => {
    if (!f) return;
    if (!OK_EXT.test(f.name)) return dropFail("Upload a PDF or Word file");
    if (f.size > MAX) return dropFail("That file is over 5 MB");
    resume = f; dropFail("");
    document.getElementById("fileName").textContent = f.name;
    document.getElementById("fileSize").textContent = size(f.size);
    drop.hidden = true; file.hidden = false;
  };
  input.addEventListener("change", () => take(input.files[0]));
  ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => take(e.dataTransfer.files[0]));
  document.getElementById("fileX").addEventListener("click", () => {
    resume = null; input.value = ""; file.hidden = true; drop.hidden = false; input.focus();
  });

  // Send.
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const okFields = Object.keys(rules).map((n) => check(n, true));
    const okExp = checkExp(true);
    const okFile = resume ? true : dropFail("Attach your resume");
    if (!okFields.every(Boolean) || !okExp || !okFile) {
      const first = form.querySelector(".bad");
      first.scrollIntoView({ behavior: "smooth", block: "center" });
      const f = first.querySelector("input:not([type=radio]),textarea") || first.querySelector("input");
      if (f) setTimeout(() => f.focus({ preventScroll: true }), 300);
      return;
    }
    const data = new FormData(form);
    data.set("resume", resume);
    data.set("role", new URLSearchParams(location.search).get("role") || "");
    console.info("Application (not sent: no endpoint yet)", Object.fromEntries(data));

    const btn = form.querySelector(".ap-submit");
    btn.disabled = true; btn.querySelector("span").textContent = "Sending…";
    setTimeout(() => {
      document.getElementById("doneName").textContent = $("name").value.trim().split(/\s+/)[0];
      document.getElementById("doneEmail").textContent = $("email").value.trim();
      form.hidden = true;
      document.getElementById("apDone").hidden = false;
      document.getElementById("apply").scrollIntoView({ behavior: "smooth", block: "center" });
      window.apSuccess && window.apSuccess($("name").value.trim().split(/\s+/)[0], $("email").value.trim());
    }, 700);
  });

  // Appear: each group rises in as it scrolls into view (the classes jobs.css already styles).
  if (!document.documentElement.classList.contains("anim")) return;
  const parts = [...form.querySelectorAll(".ap-group"), form.querySelector(".ap-submit")];
  const io = new IntersectionObserver((list) => list.forEach((en) => {
    if (!en.isIntersecting) return;
    io.unobserve(en.target);
    requestAnimationFrame(() => en.target.classList.add("in"));
    en.target.addEventListener("transitionend", function end(ev) {
      if (ev.target !== en.target || ev.propertyName !== "transform") return;
      en.target.removeEventListener("transitionend", end);
      en.target.removeAttribute("data-rv"); en.target.classList.remove("in"); en.target.style.removeProperty("--d");
    });
  }), { rootMargin: "0px 0px -6% 0px", threshold: 0.1 });
  parts.forEach((p, i) => { p.setAttribute("data-rv", ""); p.style.setProperty("--d", `${0.9 + i * 0.08}s`); io.observe(p); });
  setTimeout(() => parts.forEach((p) => p.style.setProperty("--d", "0s")), 1600);
})();

// Apply Now at the top of the description glides down to the form and puts the cursor in the first field.
document.querySelectorAll('a[href="#apply"]').forEach((a) => a.addEventListener("click", (e) => {
  const target = document.getElementById("apply");
  if (!target) return;
  e.preventDefault();
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", "#apply");
  const first = document.querySelector('#apForm [name="name"]');
  if (first) setTimeout(() => first.focus({ preventScroll: true }), calm ? 0 : 700);
}));

// ---------- Success pop-up ----------
// A frosted card: a blue sky with a rocket over the clouds, the rocket lifts off and leaves
// the card, confetti bursts from both sides, then "Application Sent" and OK.
window.apSuccess = (name, email) => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const back = document.activeElement;
  const wrap = document.createElement("div");
  wrap.className = "sx";
  wrap.innerHTML = `
    <div class="sx-scrim"></div>
    <div class="sx-frame" role="dialog" aria-modal="true" aria-labelledby="sxTitle" aria-describedby="sxText">
      <div class="sx-card">
        <div class="sx-sky" aria-hidden="true">
          <svg class="sx-scene" viewBox="0 0 664 360" preserveAspectRatio="xMidYMax slice">
            <defs><linearGradient id="sxTrail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
            <circle cx="28" cy="10" r="52" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="30"/>
            <circle cx="636" cy="10" r="52" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="30"/>
            <g class="sx-stars" fill="#fff"><circle cx="150" cy="92" r="5"/><circle cx="446" cy="40" r="3.5"/><circle cx="530" cy="110" r="5.5"/><circle cx="205" cy="188" r="3.5"/><circle cx="96" cy="200" r="2.5"/><circle cx="590" cy="190" r="2.5"/></g>
            <path class="sx-hill" d="M0 250 C120 230 210 280 330 268 S540 200 664 232 V360 H0Z" fill="#fff" fill-opacity=".12"/>
            <rect class="sx-trail" x="319" y="200" width="26" height="160" rx="6" fill="url(#sxTrail)"/>
            <g class="sx-cloud sx-c1" fill="#9dbdff"><circle cx="70" cy="280" r="104"/><circle cx="600" cy="276" r="104"/></g>
            <g class="sx-cloud sx-c2" fill="#cadbff"><circle cx="0" cy="250" r="110"/><circle cx="664" cy="250" r="110"/><circle cx="210" cy="320" r="50"/><circle cx="455" cy="320" r="50"/></g>
            <g class="sx-cloud sx-c3" fill="#fff"><circle cx="60" cy="350" r="82"/><circle cx="170" cy="345" r="44"/><circle cx="235" cy="362" r="42"/><circle cx="292" cy="368" r="30"/><circle cx="332" cy="360" r="30"/><circle cx="372" cy="368" r="30"/><circle cx="430" cy="362" r="42"/><circle cx="494" cy="345" r="44"/><circle cx="604" cy="350" r="82"/><rect x="0" y="350" width="664" height="10"/></g>
          </svg>
        </div>
        <div class="sx-rocket" aria-hidden="true">
          <svg viewBox="0 0 120 170">
            <path d="M60 4c-16 8-28 30-30 56v62h60V60C88 34 76 12 60 4z" fill="#fff"/>
            <path d="M30 86 8 112c-6 7-2 18 8 18h14zM90 86l22 26c6 7 2 18-8 18H90z" fill="#fff"/>
            <path d="M44 122h32v14a6 6 0 0 1-6 6H50a6 6 0 0 1-6-6z" fill="#eef3ff"/>
            <path d="M60 30c-12 5-19 18-19 30v6h38v-6c0-12-7-25-19-30z" fill="#8fb1ff"/>
            <path d="M60 4c-9 4-17 13-22 24h44C77 17 69 8 60 4z" fill="#fff"/>
            <path class="sx-flame" d="M50 142h20l-4 20c-1 6-11 6-12 0z" fill="#ffd36b"/>
          </svg>
        </div>
        <div class="sx-body">
          <h2 id="sxTitle">Application Sent!</h2>
          <p id="sxText">Thanks, ${esc(name)}. We will get back to you at <b>${esc(email)}</b>.</p>
          <button type="button" class="sx-ok">OK</button>
        </div>
      </div>
    </div>`;
  document.body.append(wrap);
  document.documentElement.classList.add("sx-lock");
  const ok = wrap.querySelector(".sx-ok");
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add("on")));
  setTimeout(() => ok.focus({ preventScroll: true }), calm ? 0 : 900);

  // Lift-off, then confetti from both sides of the card.
  const t1 = setTimeout(() => { wrap.classList.add("launch"); if (!calm) confetti(wrap.querySelector(".sx-card")); }, calm ? 0 : 1500);

  const close = () => {
    clearTimeout(t1);
    wrap.classList.remove("on"); wrap.classList.add("out");
    document.removeEventListener("keydown", key);
    setTimeout(() => { wrap.remove(); document.documentElement.classList.remove("sx-lock"); if (back && back.focus) back.focus({ preventScroll: true }); }, calm ? 0 : 380);
  };
  const key = (e) => { if (e.key === "Escape") close(); if (e.key === "Tab") { e.preventDefault(); ok.focus(); } };
  document.addEventListener("keydown", key);
  ok.addEventListener("click", close);
  wrap.querySelector(".sx-scrim").addEventListener("click", close);
};

// Confetti: two cannons at the card's lower corners, paper that tumbles and falls. Stops on its own.
function confetti(card) {
  const cv = document.createElement("canvas");
  cv.className = "sx-confetti";
  document.body.append(cv);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext("2d"); g.scale(dpr, dpr);
  const r = card.getBoundingClientRect();
  const colors = ["#1731f7", "#4d7bff", "#9dbdff", "#ffd36b", "#ff7aa8", "#43d9a3", "#ffffff"];
  const bits = [];
  const fire = (x, y, dir) => {
    for (let i = 0; i < 90; i++) {
      const a = (-90 + dir * (18 + Math.random() * 42)) * Math.PI / 180, v = 9 + Math.random() * 11;
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
        rot: Math.random() * 6.3, vr: (Math.random() - .5) * .35, tilt: Math.random() * 6.3, vt: .08 + Math.random() * .12,
        c: colors[(Math.random() * colors.length) | 0], round: Math.random() < .25 });
    }
  };
  fire(r.left + 10, r.bottom - 40, -1);
  fire(r.right - 10, r.bottom - 40, 1);
  const born = performance.now();
  const tick = (now) => {
    const age = now - born;
    g.clearRect(0, 0, W, H);
    bits.forEach((b) => {
      b.vx *= .985; b.vy = b.vy * .985 + .32; b.x += b.vx; b.y += b.vy; b.rot += b.vr; b.tilt += b.vt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.rot); g.globalAlpha = Math.max(0, Math.min(1, (4200 - age) / 700));
      g.fillStyle = b.c;
      if (b.round) { g.beginPath(); g.arc(0, 0, b.w / 2, 0, 6.3); g.fill(); }
      else g.fillRect(-b.w / 2, -b.h / 2 * Math.abs(Math.cos(b.tilt)), b.w, b.h * Math.abs(Math.cos(b.tilt)));
      g.restore();
    });
    if (age < 4200) requestAnimationFrame(tick); else cv.remove();
  };
  requestAnimationFrame(tick);
}
