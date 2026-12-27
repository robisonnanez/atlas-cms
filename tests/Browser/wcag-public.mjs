import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import process from 'node:process';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.ATLAS_PLAYWRIGHT_MODULE || 'playwright-core');
const axe = process.env.ATLAS_AXE_PATH || require.resolve('axe-core/axe.min.js');
const base = new URL(process.env.ATLAS_PUBLIC_URL || 'http://127.0.0.1:18435').origin;
const pathList = (process.env.ATLAS_PUBLIC_PATHS || '/,/blog,/search?q=atlas,/tags,/portfolio').split(',');
const colorScheme = process.env.ATLAS_PUBLIC_SCHEME || 'light';
const output = resolve(process.argv[2] || 'public-audit');
await mkdir(output, { recursive: true });

const browser = await chromium.launch({ channel: process.env.ATLAS_BROWSER_CHANNEL });
const results = [];

try {
    for (const width of [1440, 320]) {
        const context = await browser.newContext({ colorScheme, viewport: { width, height: 900 }, reducedMotion: 'reduce' });
        await context.route('**/*', route => {
            const request = route.request();
            const url = new URL(request.url());
            const approvedStyles = url.hostname === 'cdn.tailwindcss.com' && request.resourceType() === 'script';

            return (url.origin === base || approvedStyles) && request.resourceType() !== 'media'
                ? route.continue() : route.fulfill({ status: 204 });
        });
        const page = await context.newPage();

        for (const path of pathList) {
            const response = await page.goto(base + path, { waitUntil: 'networkidle' });
            const effective = new URL(page.url()).pathname;
            const status = response?.status();

            if (status !== 200) {
                results.push({ path, width, status, effective });
                continue;
            }

            await page.addScriptTag({ path: axe });
            const audit = await page.evaluate(async () => {
                const result = await window.axe.run({
                    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
                    resultTypes: ['violations', 'incomplete'],
                });
                const map = ({ id, nodes }) => ({ id, nodes: nodes.map(item => ({
                    target: item.target, html: item.html.slice(0, 200), summary: item.failureSummary,
                })) });

                return {
                    title: document.title, language: document.documentElement.lang, scrollWidth: document.documentElement.scrollWidth,
                    violations: result.violations.map(map), review: result.incomplete.map(map),
                    media: [...document.querySelectorAll('main img, main iframe, main video, main audio')].map(item => ({
                        kind: item.nodeName, alt: item.getAttribute('alt'), label: item.getAttribute('title'),
                        captionTrack: Boolean(item.querySelector('track[kind=captions]')),
                    })),
                };
            });
            results.push({ path, width, status, effective, ...audit });

            if (['/', '/blog', '/contacto', '/proyectos', '/portafolio', '/publicacion-a11y'].includes(path)) {
                const name = (path === '/' ? 'inicio' : path.replace(/^\//, '')).replace(/[^a-z0-9-]/gi, '-');
                await page.screenshot({ path: resolve(output, name + '-' + width + '.png') });
            }
        }

        await context.close();
    }
} finally {
    await writeFile(resolve(output, 'publico.json'), JSON.stringify(results, null, 2));

    for (const row of results) {
        console.log(row.width, row.path, row.status, row.violations?.map(v => v.id + ':' + v.nodes.length).join(',') ?? '—');
    }

    await browser.close();
}
