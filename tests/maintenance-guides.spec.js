const { test, expect } = require('@playwright/test');

test('maintenance guides show real screenshots, scope, and product links', async ({ page, request }) => {
  const guides = [
    { slug: 'find-broken-images', product: 'kreativ-broken-image-finder', scope: /does not schedule scans automatically/i },
    { slug: 'find-orphaned-content', product: 'kreativ-internal-links-audit', scope: /navigation menus, theme templates, rendered shortcodes, or page-builder metadata/i }
  ];
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const guide of guides) {
    await page.goto(`/guides/${guide.slug}/`);
    await expect(page.locator('.guide-screenshot img')).toHaveCount(2);
    await expect(page.locator('article')).toContainText(guide.scope);
    await expect(page.locator('.guide-related a').first()).toHaveAttribute('href', `/plugins/${guide.product}/`);
    expect(sitemap).toContain(`https://kreativwp.com/guides/${guide.slug}/</loc>`);
    await page.goto(`/plugins/${guide.product}/`);
    await expect(page.locator(`a[href="/guides/${guide.slug}/"]`)).toBeVisible();
  }
});

test('legacy plugin URLs take visitors to the current pages', async ({ page }) => {
  for (const slug of ['kreativ-report-broken-link', 'kreativ-internal-links-audit']) {
    await page.goto(`/plugins/${slug}.html`);
    await expect(page).toHaveURL(new RegExp(`/plugins/${slug}/$`));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
});
