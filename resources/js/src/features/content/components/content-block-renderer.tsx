import { Carousel as PrimeCarousel } from 'primereact/carousel';
import { Galleria } from 'primereact/galleria';
import { useState } from 'react';
import HtmlBlockPreview from '@/features/content/components/html-block-preview';
import { PublishedHtml } from '@/features/site/components/published-html';
import type { AtlasBlock, AtlasLatestPostPreview, AtlasMediaAsset } from '@/features/content/types/atlas-content';

/** Extrae el fragmento de HTML que puede mostrarse dentro de la vista del bloque. */
function normalizePreviewHtml(html: string): string {
    return html
        .replace(/<!doctype[^>]*>/gi, '')
        .replace(/<html[^>]*>/gi, '')
        .replace(/<\/html>/gi, '')
        .replace(/<body[^>]*>/gi, '')
        .replace(/<\/body>/gi, '')
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gis, '')
        .trim();
}

/** Selecciona recursos por sus identificadores manuales o el directorio indicado. */
function resolveMedia(block: AtlasBlock, mediaAssets: AtlasMediaAsset[]): AtlasMediaAsset[] {
    const sourceMode = String(block.data.source_mode ?? 'directory');

    if (sourceMode === 'manual') {
        const ids = Array.isArray(block.data.media_ids) ? block.data.media_ids.map((value) => Number(value)).filter(Boolean) : [];
        return ids.map((id) => mediaAssets.find((asset) => asset.id === id)).filter((asset): asset is AtlasMediaAsset => Boolean(asset));
    }

    const directoryId = Number(block.data.directory_id ?? 0);
    if (directoryId > 0) {
        return mediaAssets.filter((asset) => Number(asset.directory_id ?? 0) === directoryId);
    }

    return mediaAssets.filter((asset) => ['carousel', 'carrusel', 'galeria', 'gallery'].includes(String(asset.directory_name ?? '').toLowerCase()));
}

/** Prepara contenido HTML o usa el texto del bloque si no hay HTML guardado. */
function renderRichHtml(block: AtlasBlock) {
    const html = String(block.data.html ?? block.data.text ?? '');
    const normalized = normalizePreviewHtml(html);

    if (!normalized) {
        return <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Agrega contenido enriquecido para ver la previsualización.</div>;
    }

    return <PublishedHtml html={normalized} />;
}

function PublicationCarousel({ items, interval, showCaptions }: { items: AtlasMediaAsset[]; interval: number; showCaptions: boolean }) {
    const [auto, setAuto] = useState(false);

    return (
        <>
            {interval > 0 && items.length > 1 && (
                <button type="button" aria-pressed={auto} onClick={() => setAuto((value) => !value)} className="mb-3 rounded-lg border border-slate-400 px-4 py-2 text-sm font-semibold">
                    Reproducción automática del carrusel
                </button>
            )}
            <PrimeCarousel
                key={auto ? 'playing' : 'paused'}
                value={items}
                numVisible={1}
                numScroll={1}
                circular={items.length > 1}
                autoplayInterval={auto ? interval : undefined}
                itemTemplate={(item: AtlasMediaAsset) => (
                    <figure className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
                        <img src={item.url} alt={item.alt ?? ''} className="h-[24rem] w-full object-cover" />
                        {showCaptions ? <figcaption className="px-6 py-4 text-sm text-slate-600">{item.title}</figcaption> : null}
                    </figure>
                )}
            />
        </>
    );
}

/** Presenta los bloques editoriales en la vista previa y las páginas públicas. */
export default function ContentBlockRenderer({
    blocks,
    mediaAssets = [],
    latestPosts = [],
    preview = false,
    onPreviewEscape,
}: {
    blocks: AtlasBlock[];
    mediaAssets?: AtlasMediaAsset[];
    latestPosts?: AtlasLatestPostPreview[];
    preview?: boolean;
    onPreviewEscape?: () => void;
}) {
    return (
        <div className={preview ? 'space-y-8 [&>*:not(iframe)]:mx-3 [&>*:not(iframe)]:my-3' : 'space-y-8'}>
            {blocks.map((block, index) => {
                const key = `${block.type}-${index}`;
                const text = String(block.data.text ?? '');
                const url = String(block.data.url ?? '');
                const alt = String(block.data.alt ?? '');
                const label = String(block.data.label ?? 'Acción');
                const title = String(block.data.title ?? '');

                switch (block.type) {
                    case 'heading':
                        return <h2 key={key} className="text-3xl font-semibold tracking-tight text-slate-950">{text || 'Título del bloque'}</h2>;
                    case 'image':
                        return (
                            <figure key={key} className="space-y-3">
                                {url ? (
                                    <img src={url} alt={Boolean(block.data.decorative) ? '' : alt} className="w-full rounded-3xl object-cover shadow-sm" />
                                ) : (
                                    <div className="flex h-56 items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
                                        Selecciona o escribe una imagen para este bloque.
                                    </div>
                                )}
                                {block.data.caption ? <figcaption className="text-sm text-slate-600">{String(block.data.caption)}</figcaption> : null}
                            </figure>
                        );
                    case 'video':
                        return (
                            <figure key={key} className="space-y-2">
                                {url ? (
                                    <iframe src={url} className="aspect-video w-full rounded-3xl bg-slate-950" allowFullScreen loading="lazy" title={title || 'Video de la publicación'} />
                                ) : (
                                    <div className="flex aspect-video items-center justify-center rounded-3xl bg-slate-950 text-sm text-slate-300">Ingresa la URL del video o embed.</div>
                                )}
                                {/^https?:\/\/|^\/(?!\/)/i.test(String(block.data.transcript_url ?? '')) && (
                                    <figcaption><a className="font-medium text-sky-800 underline" href={String(block.data.transcript_url)}>Transcripción{title ? ` de ${title}` : ' del video'}</a></figcaption>
                                )}
                            </figure>
                        );
                    case 'button':
                        return (
                            <div key={key}>
                                <a href={url || '#'} className="inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
                                    {label}
                                </a>
                            </div>
                        );
                    case 'html':
                    case 'embed': {
                        const html = String(block.data.html ?? block.data.text ?? '');
                        if (preview && html.trim()) {
                            return (
                                <HtmlBlockPreview
                                    key={key}
                                    html={html}
                                    title={`Previsualización de ${block.type === 'html' ? 'HTML libre' : 'código embebido'} (${index + 1})`}
                                    onEscape={onPreviewEscape}
                                />
                            );
                        }

                        return <section key={key}>{renderRichHtml(block)}</section>;
                    }
                    case 'rich_text':
                    case 'paragraph':
                        return <section key={key}>{renderRichHtml(block)}</section>;
                    case 'carousel': {
                        const items = resolveMedia(block, mediaAssets);
                        const autoPlayInterval = Math.max(0, Number(block.data.autoplay_interval ?? 0));
                        const showCaptions = Boolean(block.data.show_captions ?? true);

                        if (!items.length) {
                            return <div key={key} className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">Selecciona un directorio o imágenes específicas para el carrusel.</div>;
                        }

                        return (
                            <section key={key} className="space-y-4">
                                {title ? (
                                    <div>
                                        <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Carrusel</p>
                                        <h3 className="mt-2 text-3xl font-semibold text-slate-950">{title}</h3>
                                    </div>
                                ) : null}
                                <PublicationCarousel items={items} interval={autoPlayInterval} showCaptions={showCaptions} />
                            </section>
                        );
                    }
                    case 'gallery': {
                        const items = resolveMedia(block, mediaAssets);
                        if (!items.length) {
                            return <div key={key} className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">Selecciona un directorio o imágenes específicas para la galería.</div>;
                        }

                        return (
                            <section key={key} className="space-y-4">
                                {title ? (
                                    <div>
                                        <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Galería</p>
                                        <h3 className="mt-2 text-3xl font-semibold text-slate-950">{title}</h3>
                                    </div>
                                ) : null}
                                <Galleria
                                    value={items}
                                    numVisible={Math.min(items.length, 5)}
                                    circular={items.length > 1}
                                    showThumbnails={Boolean(block.data.thumbnails ?? true)}
                                    showIndicators={Boolean(block.data.show_indicators ?? true)}
                                    item={(item: AtlasMediaAsset) => <img src={item.url} alt={item.alt ?? ''} className="h-[28rem] w-full rounded-[2rem] object-cover" />}
                                    thumbnail={(item: AtlasMediaAsset) => <img src={item.url} alt="" className="h-20 w-full rounded-2xl object-cover" />}
                                />
                            </section>
                        );
                    }
                    case 'latest_posts': {
                        const limit = Math.max(1, Number(block.data.limit ?? 3));
                        const items = latestPosts.slice(0, limit);

                        if (!items.length) {
                            return <div key={key} className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">Todavía no hay publicaciones para mostrar.</div>;
                        }

                        return (
                            <section key={key} className="space-y-8">
                                <div>
                                    <p className="text-sm uppercase tracking-[0.35em] text-slate-400">Blog</p>
                                    <h3 className="mt-2 text-3xl font-semibold text-slate-950">{title || 'Novedades recientes'}</h3>
                                </div>
                                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                                    {items.map((item) => (
                                        <article key={item.id} className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
                                            <h4 className="text-xl font-semibold text-slate-950">{item.title}</h4>
                                            {item.excerpt ? <p className="mt-3 text-sm text-slate-600">{item.excerpt}</p> : null}
                                            {!preview && item.url ? <a href={item.url} className="mt-5 inline-flex text-sm font-semibold text-blue-600">Leer artículo</a> : null}
                                        </article>
                                    ))}
                                </div>
                            </section>
                        );
                    }
                    default:
                        return <p key={key} className="text-base leading-7 text-slate-700">{text}</p>;
                }
            })}
        </div>
    );
}
