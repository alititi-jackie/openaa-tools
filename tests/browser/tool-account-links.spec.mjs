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

});
