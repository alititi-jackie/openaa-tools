import { test, expect } from "./fixtures.mjs";

const route = "/tools/us-holidays/";

async function openOn(page, date) {
  await page.clock.setFixedTime(new Date(date + "T12:00:00"));
  await page.goto(route);
  await expect(page.locator("#hol-list .hol-item")).toHaveCount(11);
}

async function expectYear(page, year) {
  await expect(page.getByRole("tab", { name: String(year) })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tab", { name: String(year) })).toHaveClass(/is-active/);
  await expect(page.locator(`[data-hol-plan-year="${year}"]`)).toBeVisible();
  const otherYear = year === 2026 ? 2027 : 2026;
  await expect(page.getByRole("tab", { name: String(otherYear) })).toHaveAttribute("aria-selected", "false");
  await expect(page.locator(`[data-hol-plan-year="${otherYear}"]`)).toBeHidden();
}

test("December rollover keeps the actual next holiday independent of the browsing tab", async ({ page }) => {
  await openOn(page, "2026-12-26");
  await expectYear(page, 2026);
  const banner = page.locator("#result");
  await expect(banner).toBeVisible();
  await expect(banner).toHaveText("下一个联邦假日：元旦（1月1日），还有 6 天");
  await expect(banner).toHaveAttribute("data-collapse-history", "");
  await page.getByRole("tab", { name: "2027" }).click();
  await expectYear(page, 2027);
  await expect(page.locator('[data-hol-plan-year="2027"]')).toContainText("7 月 2–5 日");
  await expect(page.locator('[data-hol-plan-year="2027"]')).toContainText("11 月 25–28 日");
  await expect(banner).toHaveText("下一个联邦假日：元旦（1月1日），还有 6 天");
  await page.getByRole("tab", { name: "2026" }).click();
  await expectYear(page, 2026);
  await expect(banner).toHaveText("下一个联邦假日：元旦（1月1日），还有 6 天");
});

test("New Year's Day defaults to the current supported year", async ({ page }) => {
  await openOn(page, "2027-01-01");
  await expectYear(page, 2027);
  await expect(page.locator("#result")).toHaveText(/元旦（1月1日），就是今天/);
  await expect(page.locator("#hol-list .hol-obs")).toHaveCount(3);
  await expect(page.locator("#hol-list .hol-obs").first()).toContainText("提前至 6月18日");
  await page.getByRole("tab", { name: "2026" }).click();
  await expectYear(page, 2026);
  await expect(page.locator("#hol-list .hol-past")).toHaveCount(11);
  await expect(page.locator("#result")).toHaveText(/元旦（1月1日），就是今天/);
});

test("uses the observed holiday date and supports the final cross-year boundary", async ({ page }) => {
  await openOn(page, "2027-07-04");
  await expect(page.locator("#result")).toHaveText("下一个联邦假日：独立日（国庆日）（7月5日），还有 1 天");
  await openOn(page, "2027-12-26");
  await expect(page.locator("#result")).toHaveText("下一个联邦假日：2028年元旦（12月31日），还有 5 天");
  await openOn(page, "2027-12-31");
  await expect(page.locator("#result")).toHaveText(/2028年元旦（12月31日），就是今天/);
  await openOn(page, "2028-01-01");
  await expectYear(page, 2027);
  await expect(page.locator("#result")).toContainText("本页已收录的联邦假日已过完");
});
