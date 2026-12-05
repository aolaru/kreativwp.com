const { test, expect } = require('@playwright/test');

test('the Core demo renders the published theme and lets visitors browse sample content', async ({ page }) => {
  const errors = []; page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/products/kreativ-core/');
  await page.getByRole('link', {name:'Explore the live demo →'}).click();
  await expect(page).toHaveURL(/\/demo\/kreativ-core\/$/);
  await expect(page.locator('.demo-banner')).toContainText('read-only sample site using version 1.0.23');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,follow');
  await expect(page.getByRole('heading', {name:'Latest posts'})).toBeVisible();
  await page.getByRole('link', {name:'A slower way to begin'}).click();
  await expect(page).toHaveURL(/\/journal\/morning\/$/);
  await expect(page.getByRole('heading', {level:1})).toContainText('A slower way to begin');
  await page.getByRole('link', {name:'About',exact:true}).first().click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page.locator('main')).toContainText('fictional journal');
  await expect(page.getByRole('link', {name:'Back to Kreativ WP →'})).toHaveAttribute('href','/products/kreativ-core/');
  expect(errors).toEqual([]);
});

test('the Core demo works on mobile with menu and dark mode', async ({ page }) => {
  await page.setViewportSize({width:375,height:812});
  await page.goto('/demo/kreativ-core/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const menu = page.getByRole('button', {name:'Toggle menu'});
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded','true');
  await expect(page.locator('#site-navigation').getByRole('link',{name:'About'})).toBeVisible();
  await page.getByRole('button',{name:'Toggle dark mode'}).click();
  await expect(page.locator('html')).toHaveClass(/kreativ-dark-mode/);
});

test('each live Kreativ plugin page offers an example, install guidance, screenshots, and FAQs', async ({ page }) => {
  for (const slug of ['kreativ-report-broken-link','kreativ-broken-image-finder','kreativ-internal-links-audit','kreativ-smart-related-posts']) {
    await page.goto(`/plugins/${slug}/`);
    await expect(page.locator('.product-example h2')).toBeVisible();
    await expect(page.locator('.product-gallery img')).toHaveCount(3);
    await expect(page.locator('#quick-start')).toBeVisible();
    const faq = page.locator('.product-faq details');
    await expect(faq).toHaveCount(3);
    await faq.first().locator('summary').click();
    await expect(faq.first().locator('p')).toBeVisible();
    await expect(page.getByRole('link',{name:'Get the free plugin ZIP'}).first()).toHaveAttribute('href',/downloads\.wordpress\.org/);
  }
});
