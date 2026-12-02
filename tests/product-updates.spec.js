const { test, expect } = require("@playwright/test");

test("published Kreativ products have working screenshots, correct availability and download links", async ({ page }) => {
  for (const [slug, version, screenshots] of [["kreativ-smart-related-posts", "1.3.0", 3], ["kreativ-report-broken-link", "1.5.2", 3], ["kreativ-broken-image-finder", "1.3.1", 3], ["kreativ-internal-links-audit", "1.0.5", 3]]) {
    await page.goto(`/plugins/${slug}/`);
    await expect(page.locator(".product-facts")).toContainText(version);
    await expect(page.getByRole("link", { name: "Get the free plugin ZIP" }).first()).toHaveAttribute("href", `https://downloads.wordpress.org/plugin/${slug === "kreativ-internal-links-audit" ? "kreativ-link-audit-suggestions" : slug}.latest-stable.zip`);
    const images = page.locator(".product-gallery img");
    await expect(images).toHaveCount(screenshots);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    }
  }
  await page.goto("/products/kreativ-core/");
  await expect(page.locator(".core-quick-facts")).toContainText("1.0.23");
  await page.goto("/themes/kreativ-core/");
  await expect(page.locator("#core-source-title + p")).toContainText("1.0.23");
});

test("Link Audit is published under its existing page with the official directory slug", async ({ page }) => {
  await page.goto('/plugins/kreativ-internal-links-audit/');
  await expect(page.getByRole('link', {name:'View on WordPress.org ↗'})).toHaveAttribute('href', 'https://wordpress.org/plugins/kreativ-link-audit-suggestions/');
  await expect(page.locator('.product-facts')).toContainText('1.0.5');
  await expect(page.locator('body')).not.toContainText('awaiting review');
  await page.goto('/news/');
  await expect(page.locator('[aria-labelledby="release-notes-title"]')).toContainText('Kreativ Link Audit Is Now on WordPress.org');
});
