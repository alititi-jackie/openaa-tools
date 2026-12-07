import { test, expect } from "./fixtures.mjs";

test("account links stay on tool home screens and omit personal data", async ({ page }) => {
  await page.goto("/usa/life-ledger/");
  const entry = page.locator(".ledger-account a");
  for (const kind of ["开支", "收入", "汇款"]) {
    await page.locator("#ledger .book button").filter({ hasText: kind }).click();
    await expect(entry).toHaveAttribute("href", "https://openaa.com/profile/ledger");
  }
  await page.locator('.home-card[data-page="form"]').click();
  await expect(entry).toHaveCount(0);

  await page.goto("/usa/nyc-attractions/");
  const links = page.locator(".nyc-related a");
  await expect(links).toHaveCount(3);
  await expect(links.first()).toHaveAttribute("href", "https://openaa.com/profile/directory");
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const boxes = await links.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()));
    expect(boxes.every(box => Math.abs(box.top - boxes[0].top) < 2 && box.right <= width)).toBe(true);
  }
});
