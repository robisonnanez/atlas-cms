import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import process from 'node:process';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.ATLAS_PLAYWRIGHT_MODULE || 'playwright-core');
const base = new URL(process.env.ATLAS_AUDIT_URL || 'http://127.0.0.1:18434').origin;
const output = resolve(process.argv[2] || 'evidencia-flujos');
const browser = await chromium.launch({ channel: process.env.ATLAS_BROWSER_CHANNEL });
await mkdir(output, { recursive: true });

try {
    for (const theme of ['light', 'dark']) {
        const context = await browser.newContext({ colorScheme: theme, reducedMotion: 'reduce', viewport: { width: 390, height: 960 } });
        await context.route('**/*', async (route) => {
            const url = new URL(route.request().url());

            if (url.origin !== base || route.request().resourceType() === 'media') {
                return route.fulfill({ status: 204 });
            }

            return route.continue();
        });
        const page = await context.newPage();
        await page.goto(base + '/login');
        const external = page.getByRole('link', { name: /^Continuar con Google\b/ });
        await external.focus();
        assert.equal(await external.evaluate((link) => document.activeElement === link), true);
        const redirect = await context.request.get(base + '/auth/oauth/google/redirect', { maxRedirects: 0 });
        assert.equal(redirect.status(), 302);
        const providerRedirect = new URL(redirect.headers().location);
        assert.equal(providerRedirect.hostname, 'accounts.google.com');
        assert.equal(providerRedirect.searchParams.get('client_id'), 'fixture.apps.googleusercontent.com');
        assert.ok(providerRedirect.searchParams.get('state'));
        assert.equal(new URL(providerRedirect.searchParams.get('redirect_uri')).pathname, '/auth/oauth/google/callback');
        await page.goto(base + '/auth/oauth/google/callback?error=access_denied');
        const alert = page.getByRole('alert').filter({ hasText: 'Cancelaste el acceso' });
        await alert.waitFor();
        await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'alert');
        await page.screenshot({ path: resolve(output, theme + '-oauth-cancelado.png') });
        await page.goto(base + '/auth/oauth/google/callback');
        await page.getByRole('alert').filter({ hasText: 'venció o se interrumpió' }).waitFor();
        await page.goto(base + '/auth/oauth/google/callback?error=temporarily_unavailable');
        await page.getByRole('alert').filter({ hasText: 'No pudimos completar' }).waitFor();
        console.log(theme, 'OAuth simulado: redirección, cancelación y foco, retorno incompleto y proveedor no disponible');

        await page.goto(base + '/proyectos');
        const search = page.getByLabel('Búsqueda', { exact: false });
        const field = await search.count() ? search.first() : page.locator('#pSearch');
        await field.fill('proyecto inexistente de prueba');
        await page.getByText('No se encontraron proyectos con ese filtro').waitFor();
        await page.getByRole('button', { name: /Restablecer filtros/i }).click();
        await page.waitForFunction(() => document.activeElement?.id === 'pSearch');
        const summary = page.locator('summary').filter({ hasText: 'Detalles de Atlas CMS' });
        await summary.focus();
        await page.keyboard.press('Enter');
        assert.equal(await summary.locator('..').getAttribute('open'), '');
        await page.screenshot({ path: resolve(output, theme + '-proyecto-detalles.png') });
        console.log(theme, 'Proyectos: resultados actualizados, reinicio con foco y divulgación mediante teclado');

        await page.goto(base + '/contacto');
        await page.getByLabel('Nombre Completo', { exact: false }).fill('Cuenta sintética de auditoría');
        await page.getByLabel('Correo Electrónico', { exact: false }).fill('reader-qa@example.test');
        await page.getByLabel('Detalle del Requerimiento', { exact: false }).fill('Mensaje sintético de auditoría. Solo SQLite.');
        const [response] = await Promise.all([
            page.waitForResponse((item) => item.url() === base + '/contact/send' && item.request().method() === 'POST'),
            page.getByRole('button', { name: /Enviar Mensaje/i }).click(),
        ]);
        assert.equal(response.status(), 200);
        const sent = page.locator('[data-atlas-contact-status]');
        await page.waitForFunction(() => document.activeElement?.hasAttribute('data-atlas-contact-status'));
        assert.match(await sent.textContent(), /recibido|gracias|correctamente/i);
        await page.screenshot({ path: resolve(output, theme + '-contacto-confirmacion.png') });
        console.log(theme, 'Contacto: campos etiquetados y confirmación real enfocada, solo con datos sintéticos');
        await context.close();
    }
} finally {
    await browser.close();
}
