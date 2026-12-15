import { test, expect } from "./fixtures.mjs";
import fs from "node:fs";

const catalog = JSON.parse(fs.readFileSync("src/data/tools.json", "utf8"));
const order = ["usa", "life", "image", "dmv", "auto", "convert", "finance"];
// 首页 DMV 分组首张为外链推荐卡（dmv.openaa.com 中文题库）：它照常展示、
// 可筛选，但不计入任何「个工具」数字（分组计数与总计数都只数本站工具）。
const extraCards = { dmv: 1 };
const extraTotal = Object.values(extraCards).reduce((a, b) => a + b, 0);
test("homepage groups all tools in the requested order", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(page.locator("[data-group]")).toHaveCount(7);
  expect(
    await page
      .locator("[data-group]")
      .evaluateAll((groups) => groups.map((g) => g.dataset.group)),
  ).toEqual(order);
  const counts = order.map(
    (category) =>
      catalog.filter((tool) => tool.category === category).length +
      (extraCards[category] || 0),
  );
  const textCounts = order.map(
    (category) => catalog.filter((tool) => tool.category === category && !["nyc-attractions","brand-stores"].includes(tool.id)).length,
  );
  for (let i = 0; i < order.length; i++) {
    await expect(
      page.locator(`[data-group=${order[i]}] .tool-card`),
    ).toHaveCount(counts[i]);
    await expect(
      page.locator(`[data-group=${order[i]}] [data-group-count]`),
    ).toHaveText(textCounts[i] + " 个工具" + (counts[i] > textCounts[i] ? ` · ${counts[i]-textCounts[i]} 个入口` : ""));
  }
  await expect(page.locator("#tool-groups .tool-card")).toHaveCount(
    catalog.length + extraTotal,
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("grouped-home.png") });
  await page.locator("[data-filter=usa]").click();
  await expect(page.locator("[data-group]:visible")).toHaveCount(1);
  await expect(page).toHaveURL(/\/\?category=usa$/);
  await page.reload();
  await expect(page.locator("[data-group]:visible")).toHaveAttribute(
    "data-group",
    "usa",
  );
  await page.locator("[data-filter=all]").click();
  await expect(page.locator("[data-group]:visible")).toHaveCount(7);
});
test("dmv group shows external quiz card first", async ({ page }) => {
  await page.goto("/");
  const card = page.locator(
    '[data-group=dmv] .tool-card[data-external="true"]',
  );
  await expect(card).toHaveCount(1);
  await expect(card).toHaveAttribute("href", /https:\/\/dmv\.openaa\.com\//);
  expect(await card.getAttribute("target")).toBeNull();
  await expect(card.locator("h3")).toHaveText("DMV 题库练习");
  const first = page.locator("[data-group=dmv] .tool-card").first();
  await expect(first).toHaveAttribute("data-external", "true");
});
test("search keeps matching groups and returns from a tool with state intact", async ({
  page,
}) => {
  await page.goto("/?category=convert&q=%E6%B8%A9%E5%BA%A6");
  await expect(page.locator("#tool-search")).toHaveValue("温度");
  await expect(page.locator("[data-group]:visible")).toHaveCount(1);
  await expect(
    page.locator("[data-group=convert] [data-group-count]"),
  ).toHaveText("1 个工具");
  await page.locator('a[href="/tools/temperature/"]').click();
  await page.locator("[data-oa-go-back]").click();
  await expect(page).toHaveURL(/\/\?category=convert&q=/);
  await expect(page.locator("#tool-search")).toHaveValue("温度");
  await expect(page.locator("#tool-groups .tool-card:visible")).toHaveCount(1);
  await page.locator("#tool-search").fill("no-such-tool");
  await expect(page.locator("[data-group]:visible")).toHaveCount(0);
  await expect(page.locator("#empty-state")).toBeVisible();
  await page.locator("#clear-search").click();
  await expect(page.locator("[data-group]:visible")).toHaveCount(7);
  await expect(page.locator("#tool-groups .tool-card:visible")).toHaveCount(
    catalog.length + extraTotal,
  );
});
test("search folds variant characters and sections results by category", async ({
  page,
}) => {
  const ledger = page.locator('#tool-groups a[href="/usa/life-ledger/"]');
  // Traditional 帳本 finds 生活收支账本 under 全部, with no divider.
  await page.goto("/?q=%E5%B8%B3%E6%9C%AC");
  await expect(ledger).toBeVisible();
  await expect(page.locator("#search-divider")).toBeHidden();
  // With 理财 selected, its matches come first and the usa match still
  // shows below the divider. (Query is the single character 账: the
  // three finance tools contain 账 but not the full word 账本.)
  await page.goto("/?category=finance&q=%E8%B4%A6");
  await expect(page.locator("#tool-groups .tool-card:visible")).toHaveCount(4);
  await expect(page.locator("[data-group]").first()).toHaveAttribute(
    "data-group",
    "finance",
  );
  await expect(page.locator("#search-divider")).toBeVisible();
  await expect(ledger).toBeVisible();
  // A category with no match of its own still surfaces other results
  // instead of the empty state, and the variant query highlights the
  // standard characters on the card.
  await page.goto("/?category=image&q=%E5%B8%90%E6%9C%AC");
  await expect(ledger).toBeVisible();
  await expect(page.locator("#empty-state")).toBeHidden();
  await expect(ledger.locator("mark.search-hit")).toHaveCount(2);
  await expect(ledger.locator("mark.search-hit").first()).toHaveText("账本");
  // Clearing restores the original group order and removes highlights.
  await page.locator("#clear-search").click();
  await expect(page.locator("mark.search-hit")).toHaveCount(0);
  expect(
    await page
      .locator("[data-group]")
      .evaluateAll((gs) => gs.map((g) => g.dataset.group)),
  ).toEqual(order);
});
