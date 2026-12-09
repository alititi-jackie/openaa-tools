const input = document.getElementById("tool-search");
const cards = [...document.querySelectorAll("#tool-groups .tool-card")];
// The DMV promo card (data-external) is a grid member and keeps its
// filter/search behaviour, but it is not one of this site's tools, so it
// stays out of every "个工具" count (same basis as tools.json).
const toolTotal = cards.filter((card) => !card.dataset.external).length;
const groups = [...document.querySelectorAll("[data-group]")];
const filters = [...document.querySelectorAll("[data-filter]")];
let category = "all";
function restore() {
  const p = new URLSearchParams(location.search);
  input.value = p.get("q") || "";
  const value = p.get("category") || "all";
  category = filters.some((a) => a.dataset.filter === value) ? value : "all";
  render(false);
}
function render(update = true) {
  const q = input.value.trim().toLowerCase();
  let count = 0;
  let visible = 0;
  cards.forEach((card) => {
    card.hidden = !(
      (category === "all" || category === card.dataset.category) &&
      (!q || card.dataset.search.includes(q))
    );
    if (!card.hidden) {
      visible++;
      if (!card.dataset.external) count++;
    }
  });
  groups.forEach((group) => {
    const groupCards = [...group.querySelectorAll(".tool-card")];
    const visibleCards = groupCards.filter((card) => !card.hidden).length;
    const visibleTools = groupCards.filter(
      (card) => !card.hidden && !card.dataset.external,
    ).length;
    group.hidden = visibleCards === 0;
    group.querySelector("[data-group-count]").textContent =
      visibleTools + " 个工具";
  });
  document.getElementById("tool-count").textContent =
    `显示 ${count} / ${toolTotal} 个工具`;
  document.getElementById("empty-state").hidden = visible !== 0;
  filters.forEach((a) => {
    const active = a.dataset.filter === category;
    a.classList.toggle("on", active);
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (update) {
    const p = new URLSearchParams();
    if (q) p.set("q", input.value.trim());
    if (category !== "all") p.set("category", category);
    history.replaceState(null, "", "/" + (p.size ? "?" + p : ""));
  }
}
filters.forEach((a) =>
  a.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    category = a.dataset.filter;
    render();
  }),
);
input.addEventListener("input", () => render());
document.getElementById("clear-search").addEventListener("click", () => {
  input.value = "";
  category = "all";
  render();
  input.focus();
});
window.addEventListener("popstate", restore);
window.addEventListener("pageshow", restore);
restore();
