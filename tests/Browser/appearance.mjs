import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.ATLAS_PLAYWRIGHT_MODULE || 'playwright-core');
const base = new URL(process.env.ATLAS_THEME_BASE_URL ?? 'http://127.0.0.1:18431').origin;
const evidence = process.env.ATLAS_THEME_EVIDENCE || './evidencia';
const { ATLAS_THEME_TEST_EMAIL: email, ATLAS_THEME_TEST_PASSWORD: password } = process.env;
assert.ok(email && password, 'Usa las credenciales de una cuenta sintética del entorno de prueba.');
const browserOptions = { channel: process.env.ATLAS_BROWSER_CHANNEL, headless: true };
const browser = await chromium.launch(browserOptions);
const errors = [];
const switcher = page => page.getByRole('button', { name: /Cambiar tema|Change theme/ });
const option = (page, name) => page.getByRole('menuitemradio', { name, exact: true });
const mode = (page, value) => page.waitForFunction(
    value => document.documentElement.getAttribute('data-atlas-theme') === value, value,
);
const active = async (page, label) => {
    await switcher(page).click();
    assert.equal(await option(page, label).getAttribute('aria-checked'), 'true');
    assert.equal(await option(page, label).locator('svg.lucide-check').count(), 1);
    await page.keyboard.press('Escape');
};
const select = async (page, label) => {
    const timeOrigin = await page.evaluate(() => performance.timeOrigin);
    await switcher(page).click();
    await option(page, label).click();
    assert.equal(await page.evaluate(() => performance.timeOrigin), timeOrigin);
};
const login = async page => {
    await page.getByLabel(/^(Correo|Email)$/).fill(email);
    await page.getByLabel(/^(Contraseña|Password)$/).fill(password);
    await page.getByRole('button', { name: /Ingresar|Sign in/ }).click();
    await page.waitForURL('**/dashboard');
    await page.locator('header').getByRole('button', { name: /Cambiar tema|Change theme/ }).waitFor();
};
const openPage = (context) => context.newPage().then(page => {
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
        if (message.type() === 'error') {
errors.push(message.text());
}
    });

    return page;
});
const blockExternal = context => context.route('**/*', route => {
    const url = new URL(route.request().url());

    return url.origin === base ? route.continue() : route.fulfill({ status: 204 });
});

try {
    await mkdir(evidence, { recursive: true });

    for (const scheme of ['light', 'dark']) {
        const context = await browser.newContext({ colorScheme: scheme, reducedMotion: 'reduce' });
        await blockExternal(context);
        const page = await openPage(context);
        await page.goto(base + '/login');
        await mode(page, scheme);
        await active(page, /Sistema|System/);
        await context.close();
    }

    console.log('PASS primera visita con sistema claro y oscuro');

    const early = await browser.newContext({ colorScheme: 'dark' });
    await blockExternal(early);
    await early.route(base + '/build/assets/*.js', route => route.fulfill({ contentType: 'text/javascript', body: '' }));
    const earlyPage = await early.newPage();
    await earlyPage.goto(base + '/login');
    await mode(earlyPage, 'dark');
    assert.equal(await earlyPage.locator('html').evaluate(node => getComputedStyle(node).colorScheme), 'dark');
    assert.equal(await earlyPage.locator('html').evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(15, 21, 53)');
    await early.close();
    console.log('PASS fondo inicial y esquema oscuro antes de ejecutar React');

    const context = await browser.newContext({ colorScheme: 'light', reducedMotion: 'reduce', viewport: { width: 1440, height: 920 } });
    await blockExternal(context);
    const page = await openPage(context);
    await page.goto(base + '/login');
    await switcher(page).focus();
    await page.getByRole('tooltip').waitFor();
    await page.keyboard.press('Enter');
    await option(page, /Claro|Light/).waitFor();
    await page.waitForFunction(() => document.activeElement?.closest('[role="menu"]'));
    await page.keyboard.press('Home');
    await page.waitForFunction(() => /Claro|Light/.test(document.activeElement?.textContent ?? ''));
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(() => /Oscuro|Dark/.test(document.activeElement?.textContent ?? ''));
    await page.keyboard.press('Enter');
    await mode(page, 'dark');
    assert.equal(await switcher(page).evaluate(node => node === document.activeElement && getComputedStyle(node).outlineStyle === 'solid'), true);
    await page.emulateMedia({ colorScheme: 'light' });
    await mode(page, 'dark');
    const tab = await openPage(context);
    await tab.goto(base + '/login');
    await mode(tab, 'dark');
    await select(page, /Claro|Light/);
    await mode(page, 'light');
    await mode(tab, 'light');
    await page.reload();
    await mode(page, 'light');
    await active(page, /Claro|Light/);
    await select(page, /Sistema|System/);
    await page.emulateMedia({ colorScheme: 'dark' });
    await mode(page, 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await mode(page, 'light');
    await tab.evaluate(() => localStorage.setItem('atlascms.theme', 'invalid'));
    await page.emulateMedia({ colorScheme: 'dark' });
    await mode(page, 'dark');
    await active(page, /Sistema|System/);
    await tab.close();
    console.log('PASS teclado, foco, tooltip, selección manual, sistema en vivo, sincronización, recarga y valor inválido');

    await login(page);

    for (const [label, file, scheme] of [
        [/Claro|Light/, '01-claro.png', 'light'],
        [/Oscuro|Dark/, '02-oscuro.png', 'dark'],
        [/Sistema|System/, '03-sistema.png', 'dark'],
    ]) {
        await select(page, label);
        await mode(page, scheme);
        assert.equal(await switcher(page).evaluate(node => getComputedStyle(node).color), scheme === 'dark' ? 'rgb(242, 245, 255)' : 'rgb(24, 36, 64)');
        await switcher(page).click();
        assert.equal(await option(page, label).getAttribute('aria-checked'), 'true');
        await page.screenshot({ path: evidence + '/' + file, animations: 'disabled' });
        await page.keyboard.press('Escape');
    }

    for (const width of [360, 768, 1440]) {
        await page.setViewportSize({ width, height: 920 });
        await switcher(page).click();
        const bounds = await page.getByRole('menu', { name: /Cambiar tema|Change theme/ }).boundingBox();
        assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width + 1);
        await page.keyboard.press('Escape');
    }

    console.log('PASS menú responsive a 360, 768 y 1440 px');

    for (const scheme of ['dark', 'light']) {
        await select(page, scheme === 'dark' ? /Oscuro|Dark/ : /Claro|Light/);

        for (const path of ['/admin/pages', '/admin/pages/create', '/admin/media', '/settings/appearance', '/admin/settings']) {
            const response = await page.goto(base + path);
            assert.ok(response && response.ok(), path + ' HTTP ' + response?.status());
            await switcher(page).waitFor();
            await mode(page, scheme);
            assert.equal(await page.locator('link[data-atlas-prime][media="all"]').getAttribute('data-atlas-prime'), scheme);
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
            assert.equal(overflow, false, path);
        }
    }

    console.log('PASS páginas, editor, medios y configuraciones en ambos modos');

    await select(page, /Oscuro|Dark/);
    const profile = await mkdtemp(join(tmpdir(), 'atlas-theme-browser-'));
    let persistent;

    try {
        persistent = await chromium.launchPersistentContext(profile, { ...browserOptions, colorScheme: 'light' });
        await blockExternal(persistent);
        const firstPage = await openPage(persistent);
        await firstPage.goto(base + '/login');
        await select(firstPage, /Oscuro|Dark/);
        await persistent.close();

        persistent = await chromium.launchPersistentContext(profile, { ...browserOptions, colorScheme: 'light' });
        await blockExternal(persistent);
        const reopenedPage = await openPage(persistent);
        await reopenedPage.goto(base + '/login');
        await mode(reopenedPage, 'dark');
        await active(reopenedPage, /Oscuro|Dark/);
    } finally {
        await persistent?.close();
        await rm(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    }

    await page.getByRole('button', { name: /Menú de usuario|User menu/ }).click();
    await Promise.all([
        page.waitForResponse(response => response.url() === base + '/logout' && response.request().method() === 'POST'),
        page.getByText(/Cerrar sesión|Sign out/i, { exact: true }).click(),
    ]);
    await page.goto(base + '/login');
    await mode(page, 'dark');
    await login(page);
    await mode(page, 'dark');
    const publicPage = await openPage(context);
    const publicResponse = await publicPage.goto(base + '/');
    assert.ok(publicResponse?.ok());
    await mode(publicPage, null);
    assert.equal(await publicPage.locator('link[data-atlas-prime][media="all"]').getAttribute('data-atlas-prime'), 'light');
    assert.equal(await switcher(publicPage).count(), 0);
    console.log('PASS persistencia tras cerrar/reabrir el navegador y la sesión, y aislamiento del sitio público');
    assert.deepEqual(errors, []);
    console.log('PASS sin errores de consola ni excepciones JavaScript en las rutas verificadas');
} finally {
    await browser.close();
}
