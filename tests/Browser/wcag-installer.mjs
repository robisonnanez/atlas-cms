import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import process from 'node:process';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.ATLAS_PLAYWRIGHT_MODULE || 'playwright-core');
const origin = new URL(process.env.ATLAS_INSTALLER_AUDIT_URL ?? 'http://127.0.0.1:18433').origin;
const output = resolve(process.argv[2] || 'reauditoria');
const axePath = process.env.ATLAS_AXE_PATH || require.resolve('axe-core/axe.min.js');
const browser = await chromium.launch({ channel: process.env.ATLAS_BROWSER_CHANNEL });
const results = [];
await mkdir(output, { recursive: true });

try {
    for (const theme of ['light', 'dark']) {
        const context = await browser.newContext({ colorScheme: theme, reducedMotion: 'reduce', viewport: { width: 1440, height: 960 } });
        await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.fulfill({ status: 204 }));
        const page = await context.newPage();

        for (const step of ['', '/requirements', '/database', '/admin', '/site']) {
            const path = '/install' + step;
            const response = await page.goto(origin + path, { waitUntil: 'networkidle' });
            const actual = new URL(page.url()).pathname;
            const status = response?.status();

            if (status !== 200 || actual !== path) {
                results.push({ theme, path, actual, status });
                continue;
            }

            await page.addScriptTag({ path: axePath });
            const violations = await page.evaluate(async () => {
                const report = await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'], resultTypes: ['violations'] });

                return report.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) }));
            });
            results.push({ theme, path, actual, status, violations });

            if (step === '/site') {
                await page.screenshot({ path: resolve(output, theme + '-instalacion.png') });
            }
        }

        await context.close();
    }
} finally {
    await writeFile(resolve(output, 'instalacion.json'), JSON.stringify(results, null, 2));
    console.log(results.map(r => [r.theme, r.path, r.status, r.violations?.length ?? 'N/A']));
    await browser.close();
}
