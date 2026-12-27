import { Link } from '@inertiajs/react';
import {
    ArrowRight,
    Calendar,
    Check,
    Clock,
    ExternalLink,
    Eye,
    MessageCircle,
    Quote,
    Share2,
    Sparkles,
    Star,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';

export type PositionModule = {
    id: number;
    title: string;
    show_title: boolean;
    type: string;
    position: string;
    custom_classes?: string | null;
    data?: any;
};

export type ThemePositionProps = {
    position: string;
    modules?: PositionModule[];
    className?: string;
    moduleClassName?: string;
    forcePreview?: boolean;
};

/** Presenta los módulos asignados a una posición del tema. */
export default function ThemePosition({
    position,
    modules = [],
    className = '',
    moduleClassName = '',
    forcePreview = false,
}: ThemePositionProps) {
    const [isPreview, setIsPreview] = useState(forcePreview);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('tp') === '1' || params.get('preview_positions') === '1') {
                setIsPreview(true);
            }
        }
    }, [forcePreview]);

    if (!modules || modules.length === 0) {
        if (isPreview) {
            return (
                <div
                    className={`atlas-theme-position-empty my-3 rounded-2xl border-2 border-dashed border-sky-400 bg-sky-50/70 p-4 text-center font-mono text-xs text-sky-800 shadow-xs ${className}`}
                >
                    <span className="font-bold">📐 Posición: {position}</span>
                    <span className="ml-2 text-sky-800">(Sin módulos asignados)</span>
                </div>
            );
        }
        return null;
    }

    return (
        <div className={`atlas-theme-position atlas-position-${position} ${className}`}>
            {isPreview && (
                <div className="mb-3 flex items-center justify-between rounded-xl border border-dashed border-sky-400 bg-sky-50/90 px-3.5 py-1.5 font-mono text-xs text-sky-900 shadow-xs">
                    <span className="flex items-center gap-2 font-bold">
                        <span className="size-2 rounded-full bg-sky-500 animate-pulse" />
                        📐 Posición: {position}
                    </span>
                    <span className="text-[11px] font-semibold text-sky-700">
                        {modules.length} {modules.length === 1 ? 'módulo activo' : 'módulos activos'}
                    </span>
                </div>
            )}

            {modules.map((module) => (
                <div
                    key={module.id}
                    className={`atlas-module atlas-module-${module.type} ${module.custom_classes ?? ''} ${moduleClassName}`}
                >
                    {module.show_title && (
                        <h4 className="atlas-module-title mb-4 text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                            <span>{module.title}</span>
                        </h4>
                    )}

                    <div className="atlas-module-body">{renderModuleContent(module)}</div>
                </div>
            ))}
        </div>
    );
}

/** Elige cómo mostrar el contenido según el tipo de módulo. */
function renderModuleContent(module: PositionModule) {
    const data = module.data ?? {};

    switch (module.type) {
        case 'custom_html':
            return (
                <div
                    className="prose prose-sm prose-slate max-w-none dark:prose-invert"
                    dangerouslySetInnerHTML={{ __html: data.html ?? '' }}
                />
            );

        case 'social_links': {
            const hasWhatsapp = Boolean(data.whatsapp);
            const waNumber = (data.whatsapp ?? '').replace(/[^\d+]/g, '');
            const waText = encodeURIComponent(data.whatsapp_message || '¡Hola! Me gustaría obtener más información.');
            const waUrl = `https://wa.me/${waNumber}?text=${waText}`;

            const socials = [
                { key: 'facebook', label: 'Facebook', url: data.facebook, color: 'hover:bg-blue-600' },
                { key: 'instagram', label: 'Instagram', url: data.instagram, color: 'hover:bg-pink-600' },
                { key: 'linkedin', label: 'LinkedIn', url: data.linkedin, color: 'hover:bg-sky-700' },
                { key: 'github', label: 'GitHub', url: data.github, color: 'hover:bg-slate-900' },
                { key: 'twitter', label: 'Twitter / X', url: data.twitter, color: 'hover:bg-black' },
                { key: 'youtube', label: 'YouTube', url: data.youtube, color: 'hover:bg-red-600' },
            ].filter((s) => Boolean(s.url));

            // If floating position or style is floating_button
            if (module.position === 'floating' || data.is_floating) {
                return (
                    <div className="flex flex-col items-end gap-2.5">
                        {hasWhatsapp && (
                            <a
                                href={waUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="group flex items-center gap-2.5 rounded-full bg-emerald-700 px-4 py-3 text-white shadow-xl transition-all duration-300 hover:scale-105 hover:bg-emerald-800 hover:shadow-2xl"
                                aria-label="Contactar por WhatsApp"
                            >
                                <svg className="size-6 fill-current" viewBox="0 0 24 24">
                                    <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.694.062-2.124-.531-1.801-.75-2.955-2.576-3.045-2.695-.089-.12-1.077-1.434-1.077-2.735 0-1.301.684-1.942.926-2.206.242-.264.53-.33.707-.33.177 0 .354.002.508.01.163.008.381-.062.597.457.221.533.754 1.838.82 1.972.067.133.111.289.022.466-.089.177-.133.288-.266.443-.133.155-.28.347-.399.466-.133.133-.271.278-.117.543.155.266.689 1.134 1.482 1.839 1.02.906 1.88 1.187 2.146 1.32.266.133.421.111.576-.067.155-.178.665-.776.842-1.042.177-.266.354-.222.597-.133.244.089 1.547.731 1.813.864.266.133.443.199.509.31.066.111.066.643-.078 1.048z" />
                                </svg>
                                <span className="text-xs font-bold tracking-wide">¿Necesitas ayuda?</span>
                            </a>
                        )}
                        {socials.length > 0 && (
                            <div className="flex items-center gap-1.5 rounded-full bg-slate-900/90 p-1.5 backdrop-blur-md shadow-lg border border-slate-800">
                                {socials.map((s) => (
                                    <a
                                        key={s.key}
                                        href={s.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        title={s.label}
                                        className="flex size-7 items-center justify-center rounded-full text-slate-300 transition hover:bg-white hover:text-slate-950"
                                    >
                                        <Share2 className="size-3.5" />
                                    </a>
                                ))}
                            </div>
                        )}
                    </div>
                );
            }

            return (
                <div className="flex flex-wrap items-center gap-2">
                    {hasWhatsapp && (
                        <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800"
                        >
                            <MessageCircle className="size-3.5" />
                            <span>WhatsApp</span>
                        </a>
                    )}
                    {socials.map((s) => (
                        <a
                            key={s.key}
                            href={s.url}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-xs transition hover:text-white dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 ${s.color}`}
                        >
                            <Share2 className="size-3" />
                            <span>{s.label}</span>
                        </a>
                    ))}
                </div>
            );
        }

        case 'featured_posts': {
            const posts = data.posts ?? [];
            if (!posts.length) {
                return <p className="text-xs text-slate-600">No hay publicaciones destacadas.</p>;
            }

            return (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {posts.map((post: any) => (
                        <article
                            key={post.id}
                            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
                        >
                            {post.intro_image_url ? (
                                <div className="relative h-36 w-full overflow-hidden bg-slate-100">
                                    <img
                                        src={post.intro_image_url}
                                        alt={post.title}
                                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                    />
                                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-2 py-0.5 text-[10px] font-bold text-amber-950 shadow-sm backdrop-blur">
                                        <Star className="size-3 fill-current" />
                                        Destacado
                                    </span>
                                </div>
                            ) : null}

                            <div className="flex flex-1 flex-col justify-between p-4">
                                <div className="space-y-1.5">
                                    <Link
                                        href={post.url}
                                        className="line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-sky-800 transition dark:text-slate-100"
                                    >
                                        {post.title}
                                    </Link>
                                    {data.show_excerpt && post.excerpt ? (
                                        <p className="line-clamp-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                            {post.excerpt}
                                        </p>
                                    ) : null}
                                </div>

                                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-600 dark:text-slate-400 dark:border-slate-800">
                                    {data.show_date && post.published_at ? (
                                        <span className="flex items-center gap-1">
                                            <Calendar className="size-3" />
                                            {new Date(post.published_at).toLocaleDateString()}
                                        </span>
                                    ) : <span />}
                                    <Link
                                        href={post.url}
                                        className="flex items-center gap-1 font-semibold text-sky-800 hover:text-sky-700 dark:text-sky-300 dark:hover:text-sky-200"
                                    >
                                        Leer <ArrowRight className="size-3" />
                                    </Link>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            );
        }

        case 'cta_banner': {
            const bg = data.background_color || '#0f172a';
            const color = data.text_color || '#ffffff';

            return (
                <div
                    className="relative overflow-hidden rounded-3xl p-8 sm:p-10 shadow-lg"
                    style={{ backgroundColor: bg, color }}
                >
                    <div className="relative z-10 max-w-2xl space-y-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur">
                            <Sparkles className="size-3.5 text-amber-300" />
                            Llamada a la Acción
                        </span>
                        <h3 className="text-2xl font-black sm:text-3xl tracking-tight">{data.heading}</h3>
                        {data.subheading && (
                            <p className="text-sm sm:text-base opacity-90 leading-relaxed max-w-xl">
                                {data.subheading}
                            </p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                            {data.button_label && (
                                <Link
                                    href={data.button_url || '#'}
                                    className="rounded-full bg-white px-6 py-2.5 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-slate-100 hover:scale-105"
                                >
                                    {data.button_label}
                                </Link>
                            )}
                            {data.secondary_button_label && (
                                <Link
                                    href={data.secondary_button_url || '#'}
                                    className="rounded-full border border-white/30 bg-transparent px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10"
                                >
                                    {data.secondary_button_label}
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        case 'testimonials': {
            const items = data.items ?? [];
            if (!items.length) {
                return <p className="text-xs text-slate-600">Sin testimonios configurados.</p>;
            }

            return (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((item: any, idx: number) => (
                        <div
                            key={idx}
                            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                        >
                            <div className="space-y-3">
                                <div className="flex items-center gap-1 text-amber-400">
                                    {Array.from({ length: item.rating ?? 5 }).map((_, i) => (
                                        <Star key={i} className="size-3.5 fill-current" />
                                    ))}
                                </div>
                                <p className="text-xs sm:text-sm text-slate-700 italic dark:text-slate-300 leading-relaxed">
                                    &ldquo;{item.quote}&rdquo;
                                </p>
                            </div>
                            <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                                <div className="flex size-8 items-center justify-center rounded-full bg-sky-100 font-bold text-xs text-sky-700">
                                    {item.name ? item.name.charAt(0) : 'U'}
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{item.name}</p>
                                    <p className="text-[11px] text-slate-500">{item.role}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            );
        }

        case 'menu': {
            const items = data.items ?? [];
            const isHorizontal = data.layout === 'horizontal';

            if (!items.length) {
                return <p className="text-xs text-slate-600">Sin enlaces en el menú.</p>;
            }

            return (
                <ul className={isHorizontal ? 'flex flex-wrap gap-4 items-center' : 'space-y-1'}>
                    {items.map((item: any) => (
                        <li key={item.id}>
                            <Link
                                href={item.url}
                                target={item.target ?? '_self'}
                                className="text-sm text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition"
                            >
                                {item.label}
                            </Link>
                        </li>
                    ))}
                </ul>
            );
        }

        case 'recent_posts': {
            const posts = data.posts ?? [];
            if (!posts.length) {
                return <p className="text-xs text-slate-600">No hay publicaciones recientes.</p>;
            }

            return (
                <div className="space-y-3">
                    {posts.map((post: any) => (
                        <article key={post.id} className="text-sm">
                            <Link
                                href={post.url}
                                className="font-medium text-slate-800 dark:text-slate-200 hover:text-sky-800 dark:hover:text-sky-400 line-clamp-2 transition"
                            >
                                {post.title}
                            </Link>
                            {data.show_date && post.published_at && (
                                <time className="block text-xs text-slate-600 mt-0.5">
                                    {new Date(post.published_at).toLocaleDateString()}
                                </time>
                            )}
                            {data.show_excerpt && post.excerpt && (
                                <p className="text-xs text-slate-500 line-clamp-2 mt-1">{post.excerpt}</p>
                            )}
                        </article>
                    ))}
                </div>
            );
        }

        case 'categories': {
            const categories = data.categories ?? [];
            if (!categories.length) {
                return <p className="text-xs text-slate-600">No hay categorías disponibles.</p>;
            }

            return (
                <ul className="space-y-1.5 text-sm">
                    {categories.map((cat: any) => (
                        <li key={cat.id} className="flex items-center justify-between">
                            <Link
                                href={cat.url}
                                className="text-slate-600 dark:text-slate-400 hover:text-sky-800 dark:hover:text-sky-400 transition"
                            >
                                {cat.name}
                            </Link>
                            {data.show_count && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                                    {cat.posts_count}
                                </span>
                            )}
                        </li>
                    ))}
                </ul>
            );
        }

        case 'search_bar':
            return (
                <form action={data.action ?? '/search'} method="GET" className="relative">
                    <input
                        type="search"
                        name="q"
                        placeholder={data.placeholder ?? 'Buscar...'}
                        className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 pr-9 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <button
                        type="submit"
                        aria-label="Buscar"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                        <i className="pi pi-search text-xs" />
                    </button>
                </form>
            );

        case 'contact_info':
            return (
                <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                    {data.phone && (
                        <div className="flex items-center gap-2">
                            <i className="pi pi-phone text-xs text-sky-800" />
                            <span>{data.phone}</span>
                        </div>
                    )}
                    {data.email && (
                        <div className="flex items-center gap-2">
                            <i className="pi pi-envelope text-xs text-sky-800" />
                            <a href={`mailto:${data.email}`} className="hover:underline">
                                {data.email}
                            </a>
                        </div>
                    )}
                    {data.address && (
                        <div className="flex items-start gap-2">
                            <i className="pi pi-map-marker text-xs text-sky-800 mt-1" />
                            <span>{data.address}</span>
                        </div>
                    )}
                    {data.hours && (
                        <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                            <i className="pi pi-clock text-xs" />
                            <span>{data.hours}</span>
                        </div>
                    )}
                </div>
            );

        default:
            return null;
    }
}
