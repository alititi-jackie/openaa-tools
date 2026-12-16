import { test, expect } from "./fixtures.mjs";

test("Tools home keeps Nav entries and their saved IDs", async ({page}) => {
  await page.goto("/");
  const cards = page.locator("#tool-groups a.tool-card");
  for (const [id, brand] of [["nyc-attractions",false],["brand-stores",true]]) {
    const card = page.locator("#tool-groups a.tool-card[data-tool-id='"+id+"']");
    const target = new URL(await card.getAttribute("href"));
    expect(target.origin).toBe("https://nav.openaa.com");
    expect(target.pathname).toBe("/category/nyc-address/");
    expect(target.searchParams.get("region")).toBe("纽约州");
    expect(target.searchParams.get("place")).toBe(brand ? "品牌店" : null);
    const index = await page.locator("#openaa-tool-index").textContent();
    expect(JSON.parse(index).find(t=>t.id===id).path).toBe(target.href);
  }
});
