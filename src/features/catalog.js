const input = document.getElementById("tool-search");
const cards = [...document.querySelectorAll("#tool-groups .tool-card")];
// The DMV promo card (data-external) is a grid member and keeps its
// filter/search behaviour, but it is not one of this site's tools, so it
// stays out of every "个工具" count (same basis as tools.json).
const toolTotal = cards.filter((card) => !card.dataset.external).length;
const groupsEl = document.getElementById("tool-groups");
const groups = [...document.querySelectorAll("[data-group]")];
const groupsById = Object.fromEntries(groups.map((g) => [g.dataset.group, g]));
const originalOrder = groups.map((g) => g.dataset.group);
const divider = document.getElementById("search-divider");
const filters = [...document.querySelectorAll("[data-filter]")];
let category = "all";

// Fuzzy search: fold traditional/variant characters to the simplified
// forms used in the catalog (plus full-width to half-width), so 帐本,
// 記帳 and 账本 all find 生活收支账本. Applied to both the query and
// each card's search text.
const FOLD = {
  帳: "账", 帐: "账", 記: "记", 匯: "汇", 滙: "汇", 換: "换", 證: "证",
  識: "识", 譯: "译", 試: "试", 話: "话", 詢: "询", 請: "请", 課: "课",
  調: "调", 謂: "谓", 質: "质", 購: "购", 貸: "贷", 費: "费", 資: "资",
  車: "车", 轉: "转", 輪: "轮", 載: "载", 較: "较", 輛: "辆", 輸: "输",
  邊: "边", 還: "还", 進: "进", 選: "选", 郵: "邮", 裡: "里", 裏: "里",
  鐘: "钟", 鍾: "钟", 鈕: "钮", 錢: "钱", 鐵: "铁", 鏈: "链", 鍊: "链",
  銷: "销", 鍵: "键", 長: "长", 門: "门", 間: "间", 際: "际", 險: "险",
  隨: "随", 預: "预", 頻: "频", 額: "额", 駕: "驾", 驗: "验", 齊: "齐",
  齡: "龄", 區: "区", 華: "华", 單: "单", 賣: "卖", 號: "号", 國: "国",
  圖: "图", 場: "场", 聲: "声", 處: "处", 復: "复", 複: "复", 對: "对",
  導: "导", 屬: "属", 幣: "币", 帶: "带", 幫: "帮", 乾: "干", 幹: "干",
  應: "应", 開: "开", 張: "张", 強: "强", 當: "当", 錄: "录", 總: "总",
  戶: "户", 掃: "扫", 撥: "拨", 擇: "择", 據: "据", 攝: "摄", 數: "数",
  顯: "显", 權: "权", 檢: "检", 歐: "欧", 氣: "气", 漢: "汉", 瀏: "浏",
  溫: "温", 點: "点", 熱: "热", 電: "电", 蓋: "盖", 碼: "码", 離: "离",
  種: "种", 稱: "称", 稅: "税", 筆: "笔", 簡: "简", 類: "类", 約: "约",
  級: "级", 紀: "纪", 純: "纯", 紐: "纽", 線: "线", 綫: "线", 組: "组",
  終: "终", 結: "结", 給: "给", 統: "统", 績: "绩", 維: "维", 縮: "缩",
  繳: "缴", 網: "网", 聯: "联", 節: "节", 範: "范", 慮: "虑", 補: "补",
  裝: "装", 褲: "裤", 見: "见", 覽: "览", 計: "计", 認: "认", 設: "设",
  詞: "词", 該: "该", 歷: "历", 曆: "历", 壓: "压", 參: "参", 買: "买",
  產: "产", 畝: "亩", 親: "亲", 僅: "仅", 崙: "仑", 傳: "传", 體: "体",
  餘: "余", 儲: "储", 關: "关", 養: "养", 冊: "册", 農: "农", 準: "准",
  減: "减", 擊: "击", 別: "别", 製: "制", 辦: "办", 動: "动", 廳: "厅",
  雙: "双", 圍: "围", 獎: "奖", 奬: "奖", 媽: "妈", 學: "学", 實: "实",
  報: "报", 無: "无", 時: "时", 機: "机", 條: "条", 來: "来", 標: "标",
  測: "测", 積: "积", 繫: "系", 蘋: "苹", 錶: "表", 兩: "两", 個: "个",
};
function normalize(text) {
  let out = "";
  for (const ch of text.toLowerCase()) {
    const code = ch.codePointAt(0);
    if (code >= 0xff01 && code <= 0xff5e)
      out += String.fromCharCode(code - 0xfee0);
    else out += FOLD[ch] || ch;
  }
  return out;
}
cards.forEach((card) => {
  card._ns = normalize(card.dataset.search);
});

// Highlight the matched terms in each visible card's title and
// description. Folding maps one char to one char, so ranges found in
// the normalized text line up with the original characters: typing
// 帐本 highlights 账本.
function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
cards.forEach((card) => {
  card.querySelectorAll("h3, p").forEach((el) => {
    el._orig = el.textContent;
    el._norm = normalize(el._orig);
  });
});
function paintCard(card, terms) {
  card.querySelectorAll("h3, p").forEach((el) => {
    const ranges = [];
    terms.forEach((term) => {
      let i = el._norm.indexOf(term);
      while (i !== -1) {
        ranges.push([i, i + term.length]);
        i = el._norm.indexOf(term, i + 1);
      }
    });
    if (!ranges.length) {
      if (el._marked) {
        el.textContent = el._orig;
        el._marked = false;
      }
      return;
    }
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [ranges[0]];
    ranges.slice(1).forEach(([s, e]) => {
      const last = merged[merged.length - 1];
      if (s <= last[1]) last[1] = Math.max(last[1], e);
      else merged.push([s, e]);
    });
    let html = "";
    let pos = 0;
    merged.forEach(([s, e]) => {
      html += escapeHtml(el._orig.slice(pos, s));
      html += `<mark class="search-hit">${escapeHtml(el._orig.slice(s, e))}</mark>`;
      pos = e;
    });
    html += escapeHtml(el._orig.slice(pos));
    el.innerHTML = html;
    el._marked = true;
  });
}
function clearCard(card) {
  card.querySelectorAll("h3, p").forEach((el) => {
    if (el._marked) {
      el.textContent = el._orig;
      el._marked = false;
    }
  });
}

function restore() {
  const p = new URLSearchParams(location.search);
  input.value = p.get("q") || "";
  const value = p.get("category") || "all";
  category = filters.some((a) => a.dataset.filter === value) ? value : "all";
  render(false);
}
function render(update = true) {
  const terms = normalize(input.value).split(/\s+/).filter(Boolean);
  const searching = terms.length > 0;
  // With a query and a specific category, matches in the chosen category
  // come first and matches elsewhere still show below a divider, so a
  // wrong category tap never hides the tool the user wants.
  const sectioned = searching && category !== "all";
  let count = 0;
  let visible = 0;
  let navEntries = 0;
  cards.forEach((card) => {
    const match =
      !searching || terms.every((term) => card._ns.includes(term));
    const inCategory =
      category === "all" || category === card.dataset.category;
    card.hidden = searching ? !match : !inCategory;
    if (!card.hidden) {
      visible++;
      if (!card.dataset.external) count++;
      else if (card.dataset.toolId) navEntries++;
    }
  });
  cards.forEach((card) => {
    if (searching && !card.hidden) paintCard(card, terms);
    else clearCard(card);
  });
  groups.forEach((group) => {
    const groupCards = [...group.querySelectorAll(".tool-card")];
    const visibleCards = groupCards.filter((card) => !card.hidden).length;
    const visibleTools = groupCards.filter(
      (card) => !card.hidden && !card.dataset.external,
    ).length;
    group.hidden = visibleCards === 0;
    group.querySelector("[data-group-count]").textContent =
      visibleTools + " 个工具" + (visibleCards > visibleTools ? ` · ${visibleCards-visibleTools} 个入口` : "");
  });
  // Order: selected category first while sectioned, otherwise the
  // original category order.
  const want = sectioned
    ? [category, ...originalOrder.filter((id) => id !== category)]
    : originalOrder;
  want.forEach((id) => {
    if (groupsById[id]) groupsEl.appendChild(groupsById[id]);
  });
  // Divider sits before the first visible out-of-category group.
  let dividerShown = false;
  if (sectioned) {
    for (const id of want.slice(1)) {
      const group = groupsById[id];
      if (group && !group.hidden) {
        groupsEl.insertBefore(divider, group);
        divider.hidden = false;
        dividerShown = true;
        break;
      }
    }
  }
  if (!dividerShown) divider.hidden = true;
  const promotions = visible - count - navEntries;
  document.getElementById("tool-count").textContent =
    `显示 ${count} / ${toolTotal} 个本站工具` +
    (navEntries ? ` · ${navEntries} 个纽约导航入口` : "") +
    (promotions ? ` · ${promotions} 个推荐入口` : "");
  document.getElementById("empty-state").hidden = visible !== 0;
  filters.forEach((a) => {
    const active = a.dataset.filter === category;
    a.classList.toggle("on", active);
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (update) {
    const p = new URLSearchParams();
    if (searching) p.set("q", input.value.trim());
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
