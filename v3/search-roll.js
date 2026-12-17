// ---------- Search bar hint: "Search" stays, the role rolls in beneath it ----------
(() => {
  const ROLES = ["product designer", "developer", "engineer", "marketing analyst", "data scientist", "content writer"];
  const HOLD = 2200;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fields = [...document.querySelectorAll(".search-field")];
  if (!fields.length) return;

  const rolls = fields.map((field) => {
    const input = field.querySelector("input");
    input.placeholder = " "; // keeps :placeholder-shown working, draws nothing
    input.setAttribute("aria-label", "Search by role, for example product designer");
    const hint = document.createElement("span");
    hint.className = "search-hint";
    hint.setAttribute("aria-hidden", "true");
    hint.innerHTML = 'Search <span class="search-roll"><span class="is-on"></span></span>';
    hint.querySelector(".is-on").textContent = ROLES[0];
    field.appendChild(hint);
    return hint.querySelector(".search-roll");
  });

  let i = 0;
  setInterval(() => {
    if (document.hidden) return;
    i = (i + 1) % ROLES.length;
    rolls.forEach((roll) => {
      const old = roll.querySelector(".is-on");
      const next = document.createElement("span");
      next.textContent = ROLES[i];
      roll.appendChild(next);
      next.getBoundingClientRect(); // commit the start position before it rolls in
      next.className = "is-on";
      old.className = "is-off";
      setTimeout(() => old.remove(), still ? 300 : 700);
    });
  }, HOLD);
})();
