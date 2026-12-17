/* Scroll up: the hero's spinning "SCROLL DOWN" badge, in dark and pointing up.
   Fixed bottom right (above the V1/V2 pill); shows once the hero is left behind. */
(() => {
  const css = document.createElement("style");
  css.textContent = `
  .su{all:unset;position:fixed;right:22px;bottom:60px;z-index:2147482990;width:88px;height:88px;border-radius:50%;cursor:pointer;
    background:rgba(16,18,28,.88);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#fff;
    box-shadow:0 10px 26px rgba(10,12,24,.28),inset 0 0 0 1px rgba(255,255,255,.08);
    opacity:0;scale:.6;pointer-events:none;transition:opacity .45s ease,scale .55s cubic-bezier(.34,1.56,.64,1)}
  .su.on{opacity:1;scale:1;pointer-events:auto}
  .su:hover{scale:1.06}.su:active{scale:.92}
  .su:focus-visible{outline:2px solid #6c7bff;outline-offset:3px}
  .su svg{position:absolute}
  .su .su-ring{inset:0;width:100%;height:100%;animation:scSpin 12s linear infinite}
  .su .su-ring text{font-family:"DM Mono",monospace;font-weight:500;font-size:13.5px;letter-spacing:1px;fill:#fff}
  .su .su-arrow{left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;animation:suBob 1.6s ease-in-out infinite}
  @keyframes scSpin{to{rotate:360deg}}
  @keyframes suBob{0%,100%{translate:0 0}50%{translate:0 -4px}}
  @media (prefers-reduced-motion:reduce){.su .su-ring,.su .su-arrow{animation:none}}`;
  document.head.appendChild(css);

  const b = document.createElement("button");
  b.type = "button"; b.className = "su"; b.setAttribute("aria-label", "Scroll to top");
  b.innerHTML = `<svg class="su-ring" viewBox="0 0 120 120"><defs><path id="suPath" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0"/></defs>
    <text><textPath href="#suPath" textLength="274" lengthAdjust="spacing">SCROLL UP • SCROLL UP • </textPath></text></svg>
    <svg class="su-arrow" viewBox="0 0 24 24"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  b.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
  document.body.appendChild(b);

  const hero = document.querySelector(".hero-bg");
  const check = () => {
    const past = hero ? hero.getBoundingClientRect().bottom <= 0 : scrollY > innerHeight;
    b.classList.toggle("on", past);
  };
  addEventListener("scroll", check, { passive: true });
  addEventListener("resize", check);
  check();
})();
