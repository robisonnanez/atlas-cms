import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import process from 'node:process';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.ATLAS_PLAYWRIGHT_MODULE || 'playwright-core');
const origin = new URL(process.env.ATLAS_AUDIT_URL ?? 'http://127.0.0.1:18432').origin;
const output = resolve(process.argv[2] || 'evidencia');
const axePath = process.env.ATLAS_AXE_PATH || require.resolve('axe-core/axe.min.js');
const { ATLAS_THEME_TEST_EMAIL: email, ATLAS_THEME_TEST_PASSWORD: password } = process.env;
assert.ok(email && password, 'Introduce las credenciales de una cuenta sintética del entorno aislado.');
const modules = [
    '/dashboard', '/admin/pages', '/admin/pages/create', '/admin/pages/1/edit', '/admin/posts', '/admin/posts/create', '/admin/posts/1/edit',
    '/admin/categories', '/admin/media', '/admin/menus', '/admin/custom-fields', '/admin/redirects', '/admin/scheduled-tasks', '/admin/activity-logs',
    '/admin/activity-logs/1', '/admin/themes', '/admin/content-modules', '/admin/plugins', '/admin/plugins/atlas-forge-editor',
    '/admin/plugins/atlas-oauth-connect', '/admin/settings', '/admin/roles-permissions', '/admin/users-permissions',
    '/admin/navigation-management', '/admin/users', '/admin/contact-messages', '/settings/profile', '/settings/security', '/settings/appearance',
];
const visitor = ['/login', '/forgot-password', '/register', '/auth/error', '/auth/access'];
const screenshotRoutes = new Set(['/login', '/admin/pages', '/admin/posts/create', '/admin/media', '/settings/security', '/dashboard']);
const browser = await chromium.launch({ channel: process.env.ATLAS_BROWSER_CHANNEL });
await mkdir(output, { recursive: true });

function slug(path) {
    return path.replace(/^\//, '').replaceAll(/[^a-z0-9-]/gi, '-');
}

async function scan(page, path, scheme, state, viewport) {
    await page.addScriptTag({ path: axePath });
    const result = await page.evaluate(async () => {
        const audit = await window.axe.run({
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'] },
            resultTypes: ['violations', 'incomplete'],
        });

        return {
            violations: audit.violations.map(({ id, nodes }) => ({
                id, nodes: nodes.map(({ target, html, failureSummary }) => ({ target, html: html.slice(0, 450), failureSummary })),
            })),
            review: audit.incomplete.map(({ id, nodes }) => ({ id, count: nodes.length })),
            viewport: innerWidth,
            width: document.documentElement.scrollWidth,
            title: document.title,
            overflow: [...(document.querySelector('main')?.querySelectorAll('*') ?? [])]
                .filter(element => {
                    const bounds = element.getBoundingClientRect();

                    return bounds.right > innerWidth + 2 && !element.closest('.p-datatable-wrapper, .p-treetable-wrapper, .overflow-x-auto');
                })
                .slice(0, 9)
                .map(element => element.outerHTML.split('>')[0]),
        };
    });

    return { path, scheme, state, viewport, ...result };
}

async function run(scheme, width) {
    const result = [];
    const errors = [];
    const context = await browser.newContext({ colorScheme: scheme, reducedMotion: 'reduce', viewport: { width, height: 960 } });
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.fulfill({ status: 204 }));
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/login');
    await page.locator('input[name=email]').waitFor();
    await page.evaluate(theme => localStorage.setItem('atlascms.theme', theme), scheme);

    async function visit(path) {
        let response = await page.goto(origin + path, { waitUntil: 'networkidle' });

        if (path === '/settings/security' && /confirm-password/.test(page.url())) {
            const field = page.locator('input[name=password]');
            await field.fill(password);
            await field.press('Enter');
            await page.waitForURL('**/settings/security');
            response = await page.reload({ waitUntil: 'networkidle' });
        }

        const status = response?.status();
        const actual = new URL(page.url()).pathname;

        if (status !== 200 || actual !== path) {
            result.push({ path, actual, scheme, viewport: width, status, state: 'unavailable' });

            return;
        }

        await page.locator('#app > *').first().waitFor({ timeout: 5000 }).catch(() => {});
        result.push(await scan(page, path, scheme, 'default', width));

        if (screenshotRoutes.has(path) && (width === 1440 || path === '/admin/pages')) {
            await page.screenshot({ path: resolve(output, `${scheme}-${width}-${slug(path)}.png`), animations: 'disabled' });
        }

        if (path === '/dashboard' && width === 320 && process.env.ATLAS_VERIFY_KEYBOARD === '1') {
            const toggle = page.getByRole('button', { name: 'Alternar navegación' });
            await toggle.focus();
            await page.keyboard.press('Enter');
            await page.waitForFunction(() => document.querySelector('#atlas-navigation')?.contains(document.activeElement));
            assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => document.activeElement?.id === 'atlas-mobile-navigation-toggle');
            assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
            await page.getByRole('link', { name: 'Saltar al contenido' }).focus();
            await page.keyboard.press('Enter');
            await page.waitForFunction(() => document.activeElement?.id === 'atlas-main');
        }

        if (width !== 1440) {
return;
}

        const opener = page.locator('button[aria-haspopup="dialog"]').filter({ visible: true }).first();
        const candidate = page.getByRole('button', { name: /^(crear|agregar|añadir|nuevo|nueva) (rol|usuario|regla|tarea|campo|módulo|categoría|etiqueta|redirección)|^new (rule|task|user)/i }).first();
        const trigger = await opener.count() ? opener : candidate;

        if (await trigger.count()) {
            await trigger.click({ timeout: 3000 }).catch(() => {});
            const dialog = page.getByRole('dialog').first();

            if (await dialog.isVisible()) {
                result.push(await scan(page, path, scheme, 'dialog', width));
                await page.screenshot({ path: resolve(output, `${scheme}-${width}-${slug(path)}-dialog.png`), animations: 'disabled' });
                await page.keyboard.press('Escape');
            }
        }

        if (['/admin/posts/create', '/admin/activity-logs', '/admin/media'].includes(path)) {
            const field = page.locator('.p-dropdown:visible').first();

            if (await field.count()) {
                await field.locator('[data-pc-section="trigger"]').click();
                await page.getByRole('listbox').first().waitFor();
                result.push(await scan(page, path, scheme, 'expanded-dropdown', width));
                await page.keyboard.press('Escape');
            }
        }

        if (path === '/admin/pages/create' && process.env.ATLAS_VERIFY_KEYBOARD === '1') {
            const button = page.getByRole('button', { name: 'Crear página', exact: true }).first();
            await button.click();
            const notice = page.getByRole('alert').filter({ hasText: 'Revisa los datos del formulario' });
            await notice.waitFor();
            assert.equal(await notice.evaluate(node => node === document.activeElement), true);
            result.push(await scan(page, path, scheme, 'validation-error', width));
            await page.screenshot({ path: resolve(output, `${scheme}-${width}-${slug(path)}-validation.png`), animations: 'disabled' });
        }
    }

    for (const path of visitor) {
await visit(path);
}

    await page.goto(origin + '/login');
    await page.locator('input[name=email]').fill(email);
    await page.locator('input[name=password]').fill(password);
    await page.locator('button[type=submit]').first().click();
    await page.waitForURL('**/dashboard');

    for (const path of modules) {
        try {
            await visit(path);
        } catch (error) {
            result.push({ path, scheme, viewport: width, state: 'automation-error', error: error.message });
        }
    }

    await writeFile(resolve(output, `${scheme}-${width}.json`), JSON.stringify({ result, errors }, null, 2));
    console.log(scheme, width, result.length, 'estados', result.filter(row => row.violations?.length).length, 'con hallazgos', errors.length, 'errores');
    await context.close();
}

try {
    const widths = (process.env.ATLAS_AUDIT_WIDTHS || '1440,320').split(',').map(Number);
    await Promise.all(['light', 'dark'].map(async scheme => {
        for (const width of widths) {
            await run(scheme, width);
        }
    }));
} finally {
    await browser.close();
}
