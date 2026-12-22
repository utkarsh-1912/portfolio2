import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function chooseAppearance(page: Page, name: 'Light' | 'Dark' | 'Exchange') {
  const toggle = page.locator('.appearance-cycle:visible');
  // Light → Dark → Exchange → Light; retry clicks until the page has hydrated
  await expect(async () => {
    if (await toggle.getAttribute('data-mode') !== name.toLowerCase()) await toggle.click();
    await expect(toggle).toHaveAttribute('data-mode', name.toLowerCase(), { timeout: 1000 });
  }).toPass({ timeout: 30_000 });
}

test('exchange is a palette on the shared layout, with the order book in the hero', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.market-panel')).toHaveCount(0);
  await chooseAppearance(page, 'Exchange');
  await expect(page.locator('#hero h1')).toBeVisible();
  await expect(page.locator('#projects h2')).toBeVisible();
  await page.getByRole('button', { name: 'Reset market replay' }).click();
  await page.getByRole('button', { name: 'Step market replay' }).click();
  await expect(page.locator('.tick-sequence')).toContainText('480121');
  await page.getByRole('button', { name: 'Event tape', exact: true }).click();
  await expect(page.locator('.tick-events')).toContainText('ADD');
  await page.reload();
  await expect(page.locator('.market-panel')).toBeVisible();
  await chooseAppearance(page, 'Light');
  await expect(page.locator('.market-panel')).toHaveCount(0);
  await expect(page.locator('html')).toHaveClass(/\blight\b/);
});

test('exchange follows public pages, fits the viewport and stays out of the admin', async ({ page }) => {
  await page.goto('/');
  await chooseAppearance(page, 'Exchange');
  for (const route of ['/', '/about', '/projects', '/blog']) {
    await page.goto(route);
    await expect(page.locator('html')).toHaveAttribute('data-experience', 'exchange');
    await expect(page.locator('main h1')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('data-experience', 'daylight');
});

test('no serious accessibility violations in exchange', async ({ page }) => {
  await page.goto('/');
  await chooseAppearance(page, 'Exchange');
  await expect(page.locator('.market-panel')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('.grain').analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
});
