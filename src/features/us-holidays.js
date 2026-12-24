/* 美国联邦假期日历：2026/2027 数据硬编码（已按 OPM 核实），直接操作 DOM */
(function initUsHolidays() {
  const $ = (id) => document.getElementById(id);

  // 数据来源：OPM Federal Holidays（见 NOTES.md）。obs = 逢周末时的顺延放假日。
  const DATA = {
    2026: [
      { cn: "元旦", en: "New Year's Day", date: "2026-01-01" },
      {
        cn: "马丁·路德·金纪念日",
        en: "Birthday of Martin Luther King, Jr.",
        date: "2026-01-19",
      },
      {
        cn: "总统日（华盛顿诞辰）",
        en: "Washington's Birthday (Presidents' Day)",
        date: "2026-02-16",
      },
      { cn: "阵亡将士纪念日", en: "Memorial Day", date: "2026-05-25" },
      {
        cn: "六月节（黑奴解放日）",
        en: "Juneteenth National Independence Day",
        date: "2026-06-19",
      },
      {
        cn: "独立日（国庆日）",
        en: "Independence Day",
        date: "2026-07-04",
        obs: "2026-07-03",
      },
      { cn: "劳动节", en: "Labor Day", date: "2026-09-07" },
      { cn: "哥伦布日", en: "Columbus Day", date: "2026-10-12" },
      { cn: "退伍军人节", en: "Veterans Day", date: "2026-11-11" },
      { cn: "感恩节", en: "Thanksgiving Day", date: "2026-11-26" },
      { cn: "圣诞节", en: "Christmas Day", date: "2026-12-25" },
    ],
    2027: [
      { cn: "元旦", en: "New Year's Day", date: "2027-01-01" },
      {
        cn: "马丁·路德·金纪念日",
        en: "Birthday of Martin Luther King, Jr.",
        date: "2027-01-18",
      },
      {
        cn: "总统日（华盛顿诞辰）",
        en: "Washington's Birthday (Presidents' Day)",
        date: "2027-02-15",
      },
      { cn: "阵亡将士纪念日", en: "Memorial Day", date: "2027-05-31" },
      {
        cn: "六月节（黑奴解放日）",
        en: "Juneteenth National Independence Day",
        date: "2027-06-19",
        obs: "2027-06-18",
      },
      {
        cn: "独立日（国庆日）",
        en: "Independence Day",
        date: "2027-07-04",
        obs: "2027-07-05",
      },
      { cn: "劳动节", en: "Labor Day", date: "2027-09-06" },
      { cn: "哥伦布日", en: "Columbus Day", date: "2027-10-11" },
      { cn: "退伍军人节", en: "Veterans Day", date: "2027-11-11" },
      { cn: "感恩节", en: "Thanksgiving Day", date: "2027-11-25" },
      {
        cn: "圣诞节",
        en: "Christmas Day",
        date: "2027-12-25",
        obs: "2027-12-24",
      },
    ],
  };

  const WEEKS = ["日", "一", "二", "三", "四", "五", "六"];

  function parseLocal(ymd) {
    const [y, m, d] = ymd.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function fmtMD(ymd) {
    const [, m, d] = ymd.split("-").map(Number);
    return `${m}月${d}日`;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function todayLocal() {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }

  const listEl = $("hol-list");
  const nextEl = $("result");
  const years = Object.keys(DATA).map(Number);
  const currentYear = todayLocal().getFullYear();
  let year = Math.max(years[0], Math.min(currentYear, years.at(-1)));
  const tabs = document.querySelectorAll("[data-hol-year]");
  const plans = document.querySelectorAll("[data-hol-plan-year]");
  // 2028 年元旦的联邦补休日落在本表最后一个日历年内（OPM 2028 假日表）。
  const nextYearBoundary = { cn: "2028年元旦", date: "2028-01-01", obs: "2027-12-31" };
  const upcoming = [...Object.values(DATA).flat(), nextYearBoundary].sort(
    (a, b) => (a.obs || a.date).localeCompare(b.obs || b.date),
  );

  function render() {
    const today = todayLocal();
    const items = DATA[year];
    const next = upcoming.find((h) => parseLocal(h.obs || h.date) >= today);

    tabs.forEach((tab) => {
      const active = Number(tab.dataset.holYear) === year;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    plans.forEach((plan) => {
      plan.hidden = Number(plan.dataset.holPlanYear) !== year;
    });

    listEl.innerHTML = items
      .map((h) => {
        const offDate = parseLocal(h.obs || h.date);
        const past = offDate < today;
        const week = WEEKS[parseLocal(h.date).getDay()];
        const obsHtml = h.obs
          ? `<span class="hol-obs">逢周${week}，${h.obs < h.date ? "提前至" : "顺延至"} ${fmtMD(
              h.obs,
            )}（周${WEEKS[parseLocal(h.obs).getDay()]}）放假</span>`
          : "";
        return (
          `<li class="hol-item${past ? " hol-past" : ""}">` +
          `<span class="hol-date">${fmtMD(h.date)}</span>` +
          `<span class="hol-name"><span class="cn">${escapeHtml(
            h.cn,
          )}</span><span class="en">${escapeHtml(h.en)}</span>${obsHtml}</span>` +
          `<span class="hol-week">周${week}</span>` +
          `</li>`
        );
      })
      .join("");

    const diffDays = next
      ? Math.round((parseLocal(next.obs || next.date) - today) / 86400000)
      : null;
    const message = next
      ? `下一个联邦假日：${next.cn}（${fmtMD(next.obs || next.date)}），${diffDays === 0 ? "就是今天 🎉" : `还有 ${diffDays} 天`}`
      : "本页已收录的联邦假日已过完，请查看 OPM 最新假日表。";
    // 切换浏览年份不改变实际倒计时，也不重复保存相同结果到最近记录。
    if (nextEl.textContent !== message) nextEl.textContent = message;
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      year = Number(tab.dataset.holYear);
      render();
    });
  });

  render();
})();
