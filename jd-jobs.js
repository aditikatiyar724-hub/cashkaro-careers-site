// Job list (jobs.html) and job description (job.html) pages.

// Scale the 1440px design to the window width, as on the home page.
const fit = () => document.documentElement.style.setProperty("--s", String(innerWidth / 1440));
fit();
addEventListener("resize", fit);

// Back: to the previous page when it was a page of this version (so a filter or scroll is kept),
// otherwise up one level: the job description to the list, the list to the careers home.
document.querySelectorAll("[data-back]").forEach((b) => b.addEventListener("click", (e) => {
  e.preventDefault();
  const dir = location.pathname.replace(/[^/]*$/, "");
  let ours = false;
  try { const r = new URL(document.referrer); ours = r.origin === location.origin && r.pathname.startsWith(dir) && r.href !== location.href; } catch {}
  if (ours && history.length > 1) history.back();
  else location.href = b.getAttribute("href");
}));

// Placeholder roles until the real openings feed is connected.
const ICON = {
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"/>',
  pen: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z"/>',
  chart: '<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-8"/>',
  megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13"/>',
  handshake: '<path d="M11 17l2 2a1.4 1.4 0 0 0 2-2"/><path d="M14 14l2.5 2.5a1.4 1.4 0 0 0 2-2l-3.9-3.9a2.8 2.8 0 0 0-4 0l-.9.9a1.4 1.4 0 0 1-2-2l2.8-2.8a3.9 3.9 0 0 1 4.6-.6l.5.3a2 2 0 0 0 1.4.2L21 6"/><path d="M21 5l1 9h-2"/><path d="M3 5l-1 9 6.5 6.5a1.4 1.4 0 0 0 2-2"/><path d="M3 6h8"/>',
};
const JOBS = [
  { icon: "server", visual: "laptop", team: "Engineering", dept: "Engineering", role: "Senior Backend Engineer", exp: "4-5 Years" },
  { icon: "pen", team: "Design", dept: "Design", role: "Senior Product Designer", exp: "4-6 Years" },
  { icon: "compass", team: "Product and growth", dept: "Product", role: "Product Manager", exp: "3-5 Years" },
  { icon: "chart", team: "Product and growth", dept: "Analytics", role: "Senior Data Analyst", exp: "2-4 Years" },
  { icon: "megaphone", team: "Marketing", dept: "Marketing", role: "Performance Marketer", exp: "3-5 Years" },
  { icon: "handshake", team: "Partnerships", dept: "Partnerships", role: "Brand Partnerships Lead", exp: "5-7 Years" },
  { icon: "server", visual: "laptop", team: "Engineering", dept: "Engineering", role: "Senior Software Developer", exp: "3-5 Years" },
  { icon: "server", team: "Engineering", dept: "Engineering", role: "Frontend Engineer", exp: "2-4 Years" },
  { icon: "compass", team: "Product and growth", dept: "Growth", role: "Growth Manager", exp: "3-5 Years" },
  { icon: "pen", team: "Design", dept: "Design", role: "Visual Designer", exp: "2-3 Years" },
  { icon: "megaphone", team: "Marketing", dept: "Marketing", role: "Content Lead", exp: "4-6 Years" },
  { icon: "server", team: "Engineering", dept: "Engineering", role: "QA Automation Engineer", exp: "2-4 Years" },
];
// What each role is and does, written for CashKaro (placeholder copy until HR sends the real descriptions).
const COPY = {
  "Senior Backend Engineer": ["CashKaro is India's #1 Cashback app, and every rupee of Cashback our members earn runs through the backend. As a Senior Backend Engineer, you will design and scale the services that track clicks, confirm orders with our partner stores and pay members on time, even on the busiest sale days.", [
    "Build and scale the APIs behind Cashback tracking, payouts and the CashKaro app",
    "Design data models and pipelines that confirm millions of orders accurately",
    "Integrate with affiliate networks and partner stores",
    "Keep the platform fast, secure and reliable through peak sale seasons",
    "Mentor engineers and lead design reviews"]],
  "Senior Software Developer": ["CashKaro is India's #1 Cashback app, and every rupee of Cashback our members earn runs through systems our engineers build. As a Senior Software Developer, you will own services that track clicks, confirm orders with our partner stores and pay Cashback out on time, at a scale that grows every sale season.", [
    "Design, build and run the services behind Cashback tracking, payouts and the CashKaro app",
    "Integrate with affiliate networks and partner stores so every order is tracked and confirmed",
    "Keep the platform fast and reliable through peak sale days",
    "Review code, mentor engineers and raise the bar on quality",
    "Work with product and design to ship features members love"]],
  "Frontend Engineer": ["Millions of shoppers open CashKaro to find the best deal before they buy. As a Frontend Engineer, you will build the web experience they use to discover stores, activate Cashback and track every rupee they earn.", [
    "Build fast, accessible pages for the CashKaro website",
    "Turn designs into polished, responsive interfaces",
    "Improve load times and Core Web Vitals across the site",
    "Work closely with designers, product managers and backend engineers",
    "Write clean, tested code and help shape our frontend standards"]],
  "QA Automation Engineer": ["When a member shops through CashKaro, their Cashback has to track every single time. As a QA Automation Engineer, you will make sure every release of our app and website works exactly as members expect.", [
    "Build and maintain automated test suites for web, Android and iOS",
    "Test Cashback tracking, payouts and partner integrations end to end",
    "Add quality checks to our release pipeline",
    "Find, report and follow bugs through to the fix",
    "Work with engineers to prevent issues before they ship"]],
  "Senior Product Designer": ["At CashKaro, good design is what turns a shopper into a saver. As a Senior Product Designer, you will shape how millions of members discover deals, activate Cashback and withdraw their earnings, across our app and website.", [
    "Own end to end design for key journeys in the CashKaro app and website",
    "Run research with members and turn insights into clear solutions",
    "Prototype, test and iterate quickly with product and engineering",
    "Grow and maintain our design system",
    "Mentor designers and raise the craft across the team"]],
  "Visual Designer": ["CashKaro's brand shows up everywhere our members shop, from app banners to sale campaigns. As a Visual Designer, you will create the visuals that make every offer and every campaign impossible to miss.", [
    "Design campaign creatives, banners and social content",
    "Bring big sale events to life across the app, website and marketing",
    "Keep the CashKaro brand consistent across every touchpoint",
    "Work with marketing and partnerships on brand collaborations",
    "Explore motion and illustration to make our visuals stand out"]],
  "Product Manager": ["CashKaro helps millions of Indians earn Cashback on what they already buy. As a Product Manager, you will decide what we build next and why, turning member needs and business goals into features that ship.", [
    "Own the roadmap for a core area of the CashKaro app",
    "Talk to members and use data to find the biggest opportunities",
    "Write clear specs and work with design and engineering to ship",
    "Define success metrics and track the impact of every launch",
    "Work with marketing and partnerships to bring features to market"]],
  "Senior Data Analyst": ["Every click, order and payout at CashKaro tells us something about how India shops. As a Senior Data Analyst, you will turn that data into insights that shape our product, marketing and partner decisions.", [
    "Build dashboards and reports that the whole company relies on",
    "Analyse member behaviour, retention and Cashback trends",
    "Measure the impact of campaigns and product launches",
    "Write efficient SQL and build reliable data models",
    "Share clear, actionable recommendations with leadership"]],
  "Growth Manager": ["CashKaro grows when more shoppers discover that they can earn Cashback on every purchase. As a Growth Manager, you will find new ways to bring members in, get them shopping and keep them coming back.", [
    "Own growth metrics across acquisition, activation and retention",
    "Design and run experiments across the app, website and CRM",
    "Build referral, loyalty and engagement programmes",
    "Work with product, marketing and data to scale what works",
    "Track results closely and report on what we learn"]],
  "Performance Marketer": ["CashKaro brings millions of shoppers to India's biggest brands every month. As a Performance Marketer, you will run the paid campaigns that grow our member base, making every rupee of spend work as hard as our members' Cashback does.", [
    "Plan and run paid campaigns across Google, Meta and app install networks",
    "Own acquisition targets, budgets and return on ad spend",
    "Test creatives, audiences and landing pages to improve results",
    "Track campaigns end to end with our analytics team",
    "Plan big pushes around major sale events"]],
  "Content Lead": ["CashKaro helps shoppers save, and great content helps them find out how. As Content Lead, you will own the voice of CashKaro across the app, website, blog, social media and campaigns.", [
    "Own the content strategy across every CashKaro channel",
    "Write and edit copy for the app, website, emails and campaigns",
    "Build SEO content that helps shoppers find the best deals",
    "Lead and grow a team of writers",
    "Keep our voice clear, friendly and consistent"]],
  "Brand Partnerships Lead": ["CashKaro works with India's leading brands and stores to bring members the best Cashback and offers. As Brand Partnerships Lead, you will build and grow those relationships, bringing new partners on board and helping existing ones grow with us.", [
    "Sign new brand and store partners across key categories",
    "Negotiate Cashback rates, exclusive offers and campaign deals",
    "Grow revenue from existing partners",
    "Plan joint campaigns around big sale events",
    "Work with marketing and product to launch partner offers"]],
};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const params = new URLSearchParams(location.search);

// ---------- job list ----------
const grid = document.getElementById("jobGrid");
if (grid) {
  const card = (j) => `
  <div class="job-wrap" data-href="job.html?role=${slug(j.role)}">
  <span class="job-plate p2"></span><span class="job-plate p1"></span>
  <article class="job">
    <div class="job-top">
      <div class="avatar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[j.icon]}</svg></div>
      <div class="job-meta">
        <div class="job-names">
          <p class="job-dept">${j.dept}</p>
          <p class="job-role">${j.role}</p>
        </div>
        <div class="tags">
          <span class="tag" style="background:#dedede8c">FULL TIME</span>
          <span class="tag" style="background:#e6f7fc">GURUGRAM</span>
        </div>
      </div>
    </div>
    <div class="job-foot">
      <div class="dash"><div class="dash-in"><img src="assets/jobs-card-rule.svg" alt=""></div></div>
      <div class="job-row">
        <p class="job-exp">${j.exp}</p>
        <a class="apply" href="job.html?role=${slug(j.role)}"><span class="apply-label">Apply Now</span><svg class="apply-arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
      </div>
    </div>
  </article>
  </div>`;

  const teams = ["All", ...new Set(JOBS.map((j) => j.team))];
  let team = teams.includes(params.get("team")) ? params.get("team") : "All";
  const input = document.querySelector(".sub-head input");
  input.value = params.get("q") || "";
  const pills = document.getElementById("teamPills");
  pills.innerHTML = teams.map((t) => `<button type="button" class="pill${t === team ? " on" : ""}" data-team="${esc(t)}">${esc(t)}</button>`).join("");

  const render = () => {
    const q = input.value.trim().toLowerCase();
    const shown = JOBS.filter((j) => (team === "All" || j.team === team) &&
      (!q || `${j.role} ${j.dept} ${j.team}`.toLowerCase().includes(q)));
    grid.innerHTML = shown.length ? shown.map(card).join("")
      : `<p class="jl-empty">No open roles match “${esc(input.value.trim())}” yet.</p>`;
  };
  pills.addEventListener("click", (e) => {
    const b = e.target.closest(".pill");
    if (!b) return;
    team = b.dataset.team;
    pills.querySelectorAll(".pill").forEach((p) => p.classList.toggle("on", p === b));
    // Keep the team in the address, so Back from a role lands on the same filter.
    const u = new URL(location.href);
    team === "All" ? u.searchParams.delete("team") : u.searchParams.set("team", team);
    history.replaceState(null, "", u);
    render();
  });
  document.querySelector(".sub-head .search").addEventListener("submit", (e) => { e.preventDefault(); render(); });
  input.addEventListener("input", render);
  grid.addEventListener("click", (e) => {
    const w = e.target.closest(".job-wrap");
    if (w && !e.target.closest("a")) location.href = w.dataset.href;
  });
  render();
}

// ---------- job description ----------
// The top bar gathers its blur once the page has moved.
const bar = document.querySelector(".jd-bar");
if (bar) {
  const stuck = () => bar.classList.toggle("stuck", scrollY > 4);
  addEventListener("scroll", stuck, { passive: true });
  stuck();
}
const jd = document.getElementById("jdHead");
if (jd) {
  const j = JOBS.find((x) => slug(x.role) === params.get("role"));
  document.body.dataset.visual = j ? (j.visual || j.icon) : "server";
  // The role's icon, in the same circle as its card on the list.
  const av = jd.querySelector(".jd-avatar svg");
  if (av) av.innerHTML = ICON[j ? j.icon : "server"];
  if (j) {
    jd.querySelector(".jd-cat").textContent = j.team;
    jd.querySelector(".jd-title").textContent = j.role;
    const exp = document.querySelector(".jd-exp");
    if (exp) exp.textContent = `${j.exp} experience`;
    document.title = `${j.role} | Careers at CashKaro`;
    const c = COPY[j.role], about = document.getElementById("jdAbout"), list = document.getElementById("jdDo");
    if (c && about) about.textContent = c[0];
    if (c && list) list.innerHTML = c[1].map((x) => `<li>${esc(x)}</li>`).join("");
  }
}

// ---------- Appear ----------
// The hero arrives in sequence (logo, Back, the title word by word, then the rest);
// everything below rises in softly as it scrolls into view. Cards re-rendered by a
// filter come in again with a short stagger.
window.__appear = 1;
(() => {
  const root = document.documentElement;
  if (!root.classList.contains("anim")) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const done = (el) => el.addEventListener("transitionend", function end(e) {
    if (e.target !== el || e.propertyName !== "transform") return;
    el.removeEventListener("transitionend", end);
    el.removeAttribute("data-in"); el.removeAttribute("data-rv");
    el.style.removeProperty("--d"); el.classList.remove("in");
  });
  const show = (el) => { el.classList.add("in"); done(el); };
  const tagIn = (el, d) => { if (!el) return; el.setAttribute("data-in", ""); el.style.setProperty("--d", `${d}s`); };

  // Split a heading into words that rise one after another.
  const words = (el, start, step = 0.07) => {
    if (!el) return start;
    const parts = el.textContent.trim().split(/\s+/);
    el.innerHTML = parts.map((w) => `<span class="w">${w.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])}</span>`).join(" ");
    el.querySelectorAll(".w").forEach((w, i) => tagIn(w, start + i * step));
    return start + parts.length * step;
  };

  // Wrap each word of an element's own text (not a nested list's) in a span.
  const splitText = (el, cls) => {
    const walk = (n) => [...n.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        if (!c.textContent.trim()) return;
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { f.append(part); return; }
          const sp = document.createElement("span"); sp.className = cls; sp.textContent = part; f.append(sp);
        });
        c.replaceWith(f);
      } else if (c.nodeType === 1 && c.tagName !== "UL" && c.tagName !== "LI") walk(c);
    });
    walk(el);
  };
  // Split into letters, kept whole per word so a line never breaks mid-word.
  const letters = (el, start, step) => {
    if (!el) return start;
    const parts = el.textContent.trim().split(/\s+/);
    let i = 0;
    el.innerHTML = parts.map((w) => `<span class="lw">${[...w].map((c) => `<span class="ch">${c.replace(/[&<>]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[x])}</span>`).join("")}</span>`).join(" ");
    el.querySelectorAll(".ch").forEach((c) => tagIn(c, start + (i++) * step));
    return start + i * step;
  };

  tagIn(document.querySelector(".sub-logo"), 0.1);
  tagIn(document.querySelector(".back"), 0.2);
  let t;
  if (document.querySelector(".sub-title")) {               // job list
    t = words(document.querySelector(".sub-title"), 0.3);
    tagIn(document.querySelector(".sub-head .search"), t + 0.1);
    document.querySelectorAll(".pill").forEach((p, i) => tagIn(p, t + 0.3 + i * 0.05));
  } else {                                                  // job description
    // The card rises in first and its words letter in over it, all on arrival.
    tagIn(document.querySelector(".jd-card"), 0);
    t = letters(document.querySelector(".jd-cat"), 0.2, 0.02);
    t = letters(document.querySelector(".jd-title"), Math.max(t, 0.3), 0.018);
    document.querySelectorAll(".jd-meta p").forEach((p) => { t = letters(p, t + 0.03, 0.016); });
    tagIn(document.querySelector(".jd-apply-top"), 0.3);
    tagIn(document.querySelector(".jd-meta img"), t - 0.1);
    tagIn(document.querySelector(".jd-exp"), t);
  }
  const loadEnd = t + 0.5;

  // Below the hero: reveal on scroll.
  const born = performance.now();
  const io = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const el = e.target;
    if (performance.now() - born < 400) el.style.setProperty("--d", `${loadEnd + parseFloat(el.dataset.stagger || 0)}s`);
    else el.style.setProperty("--d", `${el.dataset.stagger || 0}s`);
    requestAnimationFrame(() => show(el));
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  const watch = (el, stagger = 0) => { el.setAttribute("data-rv", ""); el.dataset.stagger = stagger; io.observe(el); };

  const cards = () => document.querySelectorAll("#jobGrid > *").forEach((c, i) => watch(c, (i % 3) * 0.09));
  cards();
  // Body copy: every heading, paragraph and bullet rises in word by word. On the job description
  // it all arrives with the card when the page opens (2026-12-17: not on scroll), block after block.
  const blocks = [...document.querySelectorAll(".jd-sec h2, .jd-sec p, .jd-sec li")];
  blocks.forEach((b) => splitText(b, "tw"));
  const own = (b) => [...b.querySelectorAll(".tw")].filter((w) => w.closest("h2, p, li") === b);
  if (blocks.length) {
    let end = 0.25;
    blocks.forEach((b, i) => {
      const ws = own(b), base = 0.25 + Math.min(i * 0.04, 0.6), step = Math.min(0.012, 0.35 / Math.max(ws.length, 1));
      ws.forEach((w, k) => w.style.setProperty("--d", `${base + k * step}s`));
      b.dataset.lit = base;
      end = Math.max(end, base + ws.length * step);
    });
  }
  document.querySelectorAll(".footer .foot-top, .footer .foot-links, .footer .social, .footer .copyright").forEach((f, i) => watch(f, i * 0.08));

  const grid = document.getElementById("jobGrid");
  if (grid) new MutationObserver(() => {
    grid.querySelectorAll(":scope > *").forEach((c, i) => {
      if (calm) return;
      c.setAttribute("data-rv", ""); c.style.setProperty("--d", `${i * 0.05}s`);
      requestAnimationFrame(() => requestAnimationFrame(() => show(c)));
    });
  }).observe(grid, { childList: true });

  // Start once the fonts are in, so nothing jumps mid-entrance.
  let go = false;
  const start = () => {
    if (go) return; go = true;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.querySelectorAll("[data-in]").forEach(show);
      document.querySelectorAll(".sub-pattern").forEach((p) => p.classList.add("in"));
      document.querySelectorAll(".tw").forEach((w) => w.classList.add("in"));
      blocks.forEach((b) => setTimeout(() => b.classList.add("lit"), (+b.dataset.lit + 0.1) * 1000));
    }));
  };
  document.fonts.ready.then(start);
  setTimeout(start, 1200);
})();
