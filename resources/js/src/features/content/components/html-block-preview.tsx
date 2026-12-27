import { usePage } from '@inertiajs/react';
import { useMemo } from 'react';

type PreviewStyles = {
    font_family?: string;
    custom_css?: string;
};

function previewDocument(html: string, styles?: PreviewStyles | null): string {
    if (typeof document === 'undefined') {
        return '';
    }

    const appCss = document.querySelector<HTMLMetaElement>('meta[name="atlas-preview-css"]')?.content;
    const sharedLinks = document.querySelectorAll<HTMLLinkElement>('link[data-atlas-preview-css]');
    const urls = [...(appCss ? [appCss] : []), ...Array.from(sharedLinks, (link) => link.href)];
    const stylesheets = urls.map((url) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = url;
        return link.outerHTML;
    }).join('');

    const font = CSS.escape(styles?.font_family || 'Plus Jakarta Sans');
    const customCss = (styles?.custom_css ?? '').replace(/<\/style/gi, '<\\/style');
    const head = `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${stylesheets}
        <style>body, .font-sans { font-family: ${font}, system-ui, sans-serif; } ${customCss}</style>`;
    const doctype = /^\s*<!doctype[^>]*>/i;
    const fullDocument = doctype.test(html) || /^\s*(?:<!--[\s\S]*?-->\s*)*<(?:html|head|body)(?=[\s>])/i.test(html);

    if (fullDocument) {
        return `<!doctype html>${head}${html.replace(doctype, '')}`;
    }

    const lang = document.documentElement.lang.replace(/[^\w-]/g, '') || 'es';
    return `<!doctype html><html lang="${lang}"><head>${head}</head><body class="atlas-public">
        <div class="atlas-editorial-content prose prose-slate max-w-none">${html}</div></body></html>`;
}

export default function HtmlBlockPreview({ html, title, onEscape }: { html: string; title: string; onEscape?: () => void }) {
    const { blockPreviewStyles } = usePage<{ blockPreviewStyles?: PreviewStyles | null }>().props;
    const srcDoc = useMemo(() => previewDocument(html, blockPreviewStyles), [html, blockPreviewStyles]);

    return (
        <iframe
            title={title}
            sandbox={onEscape ? 'allow-same-origin' : ''}
            srcDoc={srcDoc}
            onLoad={(event) => {
                if (!onEscape) {
                    return;
                }

                // Permite cerrar el diálogo con el foco dentro del marco aislado.
                event.currentTarget.contentDocument?.addEventListener('keydown', (keyEvent) => {
                    if (keyEvent.key === 'Escape') {
                        keyEvent.preventDefault();
                        onEscape();
                    }
                });
            }}
            className="block h-[var(--atlas-preview-frame-height,min(60vh,36rem))] w-full border-0 bg-white"
        />
    );
}
