import { test, expect, type Page } from '@playwright/test';

// Read-only smoke tests: nothing here submits the contact form or changes data.

/** Fails the test on uncaught page errors (hydration problems, runtime exceptions). */
function trackErrors(page: Page) {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    return errors;
}

// Netlify adds a comment and line breaks to every page's <head>. React must still match the page it
// was sent: if it can't, it throws #418 and rebuilds everything, which is slow and shifts the layout.
for (const path of ['/', '/about', '/projects', '/blog']) {
    test(`${path} hydrates with Netlify's text in the head`, async ({ page }) => {
        const errors = trackErrors(page);
        await page.route((url) => url.pathname === path, async (route) => {
            if (route.request().resourceType() !== 'document') return route.fallback();
            const response = await route.fetch();
            const html = await response.text();
            const body = html.replace(/<meta charSet="utf-8"\/>/i, '$&\n<!-- hosting note -->\n');
            expect(body).not.toBe(html);
            await route.fulfill({ response, body });
        });
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        expect(errors).toEqual([]);
    });
}

test.describe('home page', () => {
    test('renders every section without runtime errors', async ({ page }) => {
        const errors = trackErrors(page);
        await page.goto('/');
        await expect(page).toHaveTitle(/Utkarsh Gupta/);
        await expect(page.locator('#hero h1')).toContainText('Building products.');
        for (const id of ['projects', 'education', 'about', 'contact']) {
            await expect(page.locator(`#${id}`)).toBeAttached();
        }
        expect(errors).toEqual([]);
    });

    test('timeline filters by work and education', async ({ page }) => {
        await page.goto('/');
        const timeline = page.locator('#education');
        const all = await timeline.locator('ol > li').count();
        await timeline.getByRole('tab', { name: /work/i }).click();
        const work = await timeline.locator('ol > li').count();
        await expect(timeline.locator('ol > li .eyebrow').filter({ hasText: 'Education' })).toHaveCount(0);
        await timeline.getByRole('tab', { name: /education/i }).click();
        const edu = await timeline.locator('ol > li').count();
        expect(work + edu).toBe(all);
    });

    test('contact form validates before sending', async ({ page }) => {
        await page.goto('/#contact');
        await page.locator('#contact').getByRole('button', { name: /send message/i }).click();
        await expect(page.locator('#contact')).toContainText('at least 2 characters');
    });
});

test.describe('projects', () => {
    test('home page projects open in the popup, large cards and list rows alike', async ({ page }) => {
        await page.goto('/');
        const work = page.locator('#projects');
        const dialog = page.getByRole('dialog');
        await work.getByRole('button', { name: /^Open details for/ }).first().click();
        await expect(dialog).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        const rows = work.locator('li > button');
        test.skip((await rows.count()) === 0, 'three or fewer projects, so no compact list');
        await rows.first().click();
        await expect(dialog).toBeVisible();
    });

    test('filters, opens the popup and navigates between projects', async ({ page }) => {
        await page.goto('/projects');
        const cards = page.getByRole('button', { name: /^Open details for/ });
        const total = await cards.count();
        expect(total).toBeGreaterThan(1);

        await cards.first().click();
        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();
        const first = await dialog.locator('h2').textContent();
        await dialog.getByRole('button', { name: 'Next project' }).click();
        await expect(dialog.locator('h2')).not.toHaveText(first ?? '');
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
    });

    test('phone popup fills the screen, scrolls as one page and closes with Back', async ({ page, isMobile }) => {
        test.skip(!isMobile, 'larger screens show a window');
        await page.goto('/projects');
        const dialog = page.getByRole('dialog');
        const open = page.getByRole('button', { name: /^Open details for/ }).first();
        await open.click();
        await expect(dialog).toBeVisible();
        const viewport = page.viewportSize()!;
        await expect(async () => {
            const box = (await dialog.boundingBox())!;
            expect(Math.round(box.y)).toBe(0);
            expect(Math.round(box.height)).toBe(viewport.height);
        }).toPass();
        await dialog.evaluate((el) => el.scrollTo(0, el.scrollHeight));
        await expect(dialog.getByRole('button', { name: 'Close' })).toBeInViewport();
        await page.goBack();
        await expect(dialog).toBeHidden();
        await expect(page).toHaveURL(/\/projects$/);
        // The Close button leaves no extra history entry behind
        const entries = await page.evaluate(() => history.length);
        await open.click();
        await dialog.getByRole('button', { name: 'Close' }).click();
        await expect(dialog).toBeHidden();
        await open.click();
        await expect(dialog).toBeVisible();
        expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(entries);
    });

    test('case study link appears only for projects that have one', async ({ page }) => {
        await page.goto('/projects');
        const caseLinks = page.getByRole('link', { name: /^case study$/i });
        test.skip((await caseLinks.count()) === 0, 'no project has a written case study yet');
        await caseLinks.first().click();
        await expect(page).toHaveURL(/\/projects\/[a-z0-9-]+$/);
        await expect(page.locator('h1')).toBeVisible();
        // A wide diagram scrolls in its own box and doesn't push the text off a phone screen
        const width = page.viewportSize()!.width;
        const edges = await page.locator('article section :is(p, li, pre, figure)').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
        expect(edges.length).toBeGreaterThan(0);
        expect(Math.max(...edges)).toBeLessThanOrEqual(width);
    });

    test('projects without a case study have no page', async ({ page }) => {
        // GeoCore exists but has no case-study sections yet; the popup covers it instead
        const res = await page.goto('/projects/geocore');
        test.skip(res?.status() === 200, 'GeoCore now has a case study');
        expect(res?.status()).toBe(404);
    });

    test('unknown project slug is a 404', async ({ page }) => {
        const res = await page.goto('/projects/this-does-not-exist');
        expect(res?.status()).toBe(404);
    });
});

test.describe('FIX session', () => {
    test('logs the visit as well-formed FIX messages', async ({ page, isMobile }) => {
        // Phones have no floating button; the home page footer opens the log
        await page.goto(isMobile ? '/' : '/projects');
        await page.getByRole('button', { name: /^Open details for/ }).first().click();
        await page.keyboard.press('Escape');
        if (isMobile) {
            await page.getByRole('button', { name: 'Read your session log' }).click();
        } else {
            await page.getByRole('button', { name: /open the session log/i }).click();
        }
        const log = page.getByRole('region', { name: 'Session log' });
        await expect(log).toContainText('You opened');
        const messages = await log.locator('code').allTextContents();
        expect(messages.length).toBeGreaterThanOrEqual(4);
        for (const shown of messages) {
            // Recomputed here from the bytes, independently of lib/fix.ts
            const raw = shown.replaceAll('|', '\x01');
            const trailer = raw.lastIndexOf('\x0110=') + 1;
            const sum = Buffer.from(raw.slice(0, trailer)).reduce((a, b) => a + b, 0) % 256;
            expect(raw.slice(trailer)).toBe(`10=${String(sum).padStart(3, '0')}\x01`);
            expect(Number(raw.match(/\x019=(\d+)/)![1])).toBe(Buffer.from(raw.slice(raw.indexOf('35='), trailer)).length);
        }
        await page.keyboard.press('Escape');
        await expect(log).toBeHidden();
    });

    test('contact form previews the message as FIX', async ({ page }) => {
        await page.goto('/#contact');
        const preview = page.getByRole('group', { name: 'FIX message preview' });
        await expect(async () => {
            await page.locator('#contact textarea').fill('First line\nSecond line');
            await expect(preview).toContainText('33=2|58=First line|58=Second line|', { timeout: 1000 });
        }).toPass({ timeout: 30_000 });
    });
});

test.describe('terminal', () => {
    test('opens with Ctrl+` and runs commands', async ({ page, isMobile }) => {
        test.skip(isMobile, 'keyboard shortcut is desktop-only');
        await page.goto('/');
        await page.keyboard.press('Control+`');
        const term = page.getByRole('dialog', { name: 'Terminal' });
        await expect(term).toBeVisible();
        const input = term.getByLabel('Terminal command');
        await input.fill('help');
        await input.press('Enter');
        await expect(term).toContainText('List available commands');
        await input.fill('projetcs');
        await input.press('Enter');
        await expect(term).toContainText('did you mean');
        await page.keyboard.press('Escape');
        await expect(term).toBeHidden();
    });
});

test.describe('search and menu', () => {
    test('search finds a project and opens it', async ({ page }) => {
        await page.goto('/');
        const search = page.getByRole('dialog', { name: 'Search' });
        await expect(async () => {
            await page.evaluate(() => window.dispatchEvent(new Event('palette:open')));
            await expect(search).toBeVisible({ timeout: 1000 });
        }).toPass({ timeout: 30_000 });
        await search.getByRole('button', { name: 'Projects' }).click();
        const first = search.getByRole('option').first();
        const title = (await first.textContent())!.trim();
        await first.click();
        await expect(search).toBeHidden();
        await expect(page.getByRole('dialog').locator('h2')).toHaveText(title, { timeout: 30_000 });
    });

    test('phone menu opens and scrolls to a section', async ({ page, isMobile }) => {
        test.skip(!isMobile, 'the menu button is phone-only');
        await page.goto('/');
        const menu = page.getByRole('dialog', { name: 'Menu' });
        await expect(async () => {
            if (!(await menu.isVisible())) await page.getByRole('button', { name: 'Open menu' }).click();
            await expect(menu).toBeVisible({ timeout: 1000 });
        }).toPass({ timeout: 30_000 });
        await expect(menu.getByRole('link', { name: 'Resume' })).toHaveAttribute('href', /^https:/);
        await menu.getByRole('link', { name: 'About' }).click();
        await expect(menu).toBeHidden();
        await expect(page.locator('#about')).toBeInViewport();
    });

    test('phone bar reaches every section, hides with the header and while typing', async ({ page, isMobile }) => {
        test.skip(!isMobile, 'the bar is phone-only');
        await page.goto('/');
        const bar = page.getByRole('navigation', { name: 'Sections' });
        // The main button is on the first screen, above the bar
        const cta = (await page.locator('#hero').getByRole('link', { name: 'View my work' }).boundingBox())!;
        // On phones the </> mark closes the hero, below the text and buttons
        const mark = (await page.locator('#hero canvas').boundingBox())!;
        expect(mark.y).toBeGreaterThan(cta.y + cta.height);
        expect(cta.y + cta.height).toBeLessThanOrEqual((await bar.boundingBox())!.y);
        for (const link of await bar.getByRole('link').all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        await bar.getByRole('link', { name: 'Experience' }).click();
        await expect(page.locator('#education')).toBeInViewport();
        // Scrolling down puts it away; any scroll up brings it back
        const scrollBy = (y: number) => page.evaluate((top) => window.scrollBy({ top, behavior: 'instant' }), y);
        await expect(async () => {
            await scrollBy(60);
            await expect(bar).toBeHidden({ timeout: 1000 });
            await scrollBy(-40);
            await expect(bar).toBeVisible({ timeout: 1000 });
        }).toPass({ timeout: 30_000 });
        // While typing it stays away, even on a scroll up
        await page.locator('#contact textarea').focus();
        await scrollBy(-40);
        await expect(bar).toBeHidden();
    });

    test('phone terminal opens from the menu', async ({ page, isMobile }) => {
        test.skip(!isMobile, 'larger screens have a floating button');
        await page.goto('/');
        const menu = page.getByRole('dialog', { name: 'Menu' });
        await expect(async () => {
            if (!(await menu.isVisible())) await page.getByRole('button', { name: 'Open menu' }).click();
            await expect(menu).toBeVisible({ timeout: 1000 });
        }).toPass({ timeout: 30_000 });
        await menu.getByRole('button', { name: 'Terminal' }).click();
        await expect(page.getByRole('dialog', { name: 'Terminal' })).toBeVisible();
    });
});

test.describe('security and SEO', () => {
    test('admin requires a login', async ({ page }) => {
        await page.goto('/admin');
        await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fadmin/);
    });

    test('a forged session cookie is rejected', async ({ page, context, baseURL }) => {
        await context.addCookies([{ name: 'admin_session', value: 'authenticated', url: baseURL! }]);
        await page.goto('/admin');
        await expect(page).toHaveURL(/\/login/);
    });

    test('protected APIs return 401', async ({ request }) => {
        expect((await request.post('/api/seed')).status()).toBe(401);
        expect((await request.post('/api/upload')).status()).toBe(401);
    });

    test('sitemap and robots are served', async ({ request }) => {
        const sitemap = await request.get('/sitemap.xml');
        expect(sitemap.ok()).toBeTruthy();
        expect(await sitemap.text()).toContain('/projects</loc>');
        const robots = await request.get('/robots.txt');
        expect(await robots.text()).toContain('Disallow: /admin');
    });

    test('missing pages show the 404 screen', async ({ page }) => {
        const res = await page.goto('/definitely-not-a-page');
        expect(res?.status()).toBe(404);
        await expect(page.getByRole('heading', { name: /lost/i })).toBeVisible();
    });
});
