/* V1 / V2 / V3 / V4 switch: a small fixed pill, bottom right, on every version.
   Switching keeps your place on the page (same share of the scroll). */
(() => {
  const m = location.pathname.match(/\/v([234])\//);
  const here = m ? +m[1] : 1;
  const up = m ? "../" : "./";
  const url = { 1: up, 2: up + "v2/", 3: up + "v3/", 4: up + "v4/" };

  const css = document.createElement("style");
  css.textContent = `
  .vsw{position:fixed;right:16px;bottom:16px;z-index:2147483000;display:flex;padding:3px;gap:2px;
    border-radius:999px;background:rgba(20,22,30,.55);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
    box-shadow:0 4px 14px rgba(0,0,0,.18),inset 0 0 0 1px rgba(255,255,255,.14);font:600 11px/1 system-ui,-apple-system,sans-serif}
  .vsw button{all:unset;cursor:pointer;padding:5px 9px;border-radius:999px;color:rgba(255,255,255,.7);letter-spacing:.02em;transition:background .2s,color .2s}
  .vsw button:hover{color:#fff}
  .vsw button[aria-pressed="true"]{background:#fff;color:#14161e;cursor:default}
  .vsw button:focus-visible{outline:2px solid #6c7bff;outline-offset:1px}`;
  document.head.appendChild(css);

  const box = document.createElement("div");
  box.className = "vsw";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Page version");
  for (const v of [1, 2, 3, 4]) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "V" + v;
    b.setAttribute("aria-pressed", String(v === here));
    b.addEventListener("click", () => {
      if (v === here) return;
      const max = document.documentElement.scrollHeight - innerHeight;
      sessionStorage.setItem("vsw-at", String(max > 0 ? scrollY / max : 0));
      location.href = url[v];
    });
    box.appendChild(b);
  }
  document.body.appendChild(box);

  const at = sessionStorage.getItem("vsw-at");
  if (at !== null) {
    sessionStorage.removeItem("vsw-at");
    addEventListener("load", () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      scrollTo(0, Math.round(+at * max));
    }, { once: true });
  }
})();
