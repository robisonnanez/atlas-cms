import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useId, useRef, useState } from 'react';
import { readableAccent, readableDarkAccent } from '@/features/site/lib/accessible-colors';
import { ThemePosition, PositionModule } from '@/features/themes';
import { SeoHead, type SeoPayload } from '@/features/site';

type SiteMenuItem = { id: number; label: string; url: string; target?: string | null; children?: SiteMenuItem[] };
type ChromeHeader = { advanced_html?: string };
type ChromeFooter = { advanced_html?: string };

type SiteThemePayload = {
    id?: number;
    name?: string;
    slug?: string;
    version?: string;
    author?: string;
    settings?: {
        accent?: string;
        surface?: string;
        [key: string]: unknown;
    };
    zones?: string[];
    templates?: string[];
};

type SiteStyles = {
    accent_color?: string;
    surface_color?: string;
    font_family?: string;
    border_radius?: string;
    header_style?: string;
    custom_css?: string;
};

type SiteLayoutProps = {
    title?: string;
    seo?: SeoPayload;
    site: {
        identity?: { name?: string; tagline?: string };
        chrome?: { header?: ChromeHeader; footer?: ChromeFooter; header_html?: string; footer_html?: string };
        theme?: SiteThemePayload;
        styles?: SiteStyles;
        positions?: Record<string, PositionModule[]>;
        locale?: string;
    };
    menu?: SiteMenuItem[];
    children: React.ReactNode;
};

/** Comprueba si un nodo del menú público tiene un destino navegable. */
function hasLink(url?: string | null): boolean {
    return !!url && url !== '#';
}

/** Renderiza un enlace público y sus submenús. */
function PublicMenuNode({ item, depth = 1, isDarkHeader = false, mobile = false, english = false }: { item: SiteMenuItem; depth?: number; isDarkHeader?: boolean; mobile?: boolean; english?: boolean }) {
    const [open, setOpen] = useState(false);
    const hasChildren = (item.children?.length ?? 0) > 0 && depth <= 4;
    const rootRef = useRef<HTMLDivElement | null>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const panelId = useId();
    const panelClass = mobile ? 'ms-3 border-s ps-2' : depth === 1 ? 'absolute left-0 top-full min-w-64 pt-2' : 'absolute left-full top-0 min-w-60 pl-2';

    const { url } = usePage();
    const currentPath = (url || '').split('?')[0];
    const isRoot = item.url === '/';
    const isActive = isRoot ? currentPath === '/' : (item.url && item.url !== '#' && (currentPath === item.url || currentPath.startsWith(`${item.url}/`)));

    useEffect(() => {
        if (!open) return;

        /** Cierra el menú desplegado cuando se pulsa fuera de su contenedor. */
        const handleClickOutside = (event: MouseEvent) => {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [open]);

    const activeTextColor = isDarkHeader ? 'text-sky-300 font-semibold' : 'text-sky-800 font-semibold';
    const defaultTextColor = isActive ? activeTextColor : (isDarkHeader ? 'text-slate-200 hover:text-white' : 'text-slate-600 hover:text-slate-950');

    if (!hasChildren) {
        if (!hasLink(item.url)) return <span className={isDarkHeader ? 'text-slate-400' : 'text-slate-500'}>{item.label}</span>;
        return (
            <Link
                href={item.url}
                target={item.target ?? '_self'}
                aria-current={currentPath === item.url ? 'page' : undefined}
                className={depth === 1 ? `${defaultTextColor} font-medium transition ${mobile ? 'block rounded-xl px-3 py-2.5' : ''}` : 'block rounded-xl px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50 hover:text-slate-950'}
            >
                {item.label}
            </Link>
        );
    }

    const labelClass = depth === 1 ? `${defaultTextColor} font-medium transition` : 'block flex-1 rounded-xl px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50 hover:text-slate-950';
    const toggleClass = depth === 1 ? `inline-flex size-7 items-center justify-center rounded-full ${isDarkHeader ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'} transition` : 'inline-flex size-8 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-950';

    return (
        <div ref={rootRef} className={`relative ${depth === 1 ? '' : 'w-full'}`} onKeyDown={(event) => {
            if (open && event.key === 'Escape') {
                event.stopPropagation();
                setOpen(false);
                toggleRef.current?.focus();
            }
        }}>
            <div className={depth === 1 ? 'inline-flex items-center gap-1' : 'flex w-full items-center justify-between gap-2'}>
                {hasLink(item.url) ? (
                    <Link href={item.url} target={item.target ?? '_self'} aria-current={currentPath === item.url ? 'page' : undefined} className={labelClass}>
                        {item.label}
                    </Link>
                ) : (
                    <span className={depth === 1 ? (isDarkHeader ? 'text-slate-200' : 'text-slate-700') : 'flex-1 rounded-xl px-3 py-2 text-sm text-slate-700'}>{item.label}</span>
                )}
                <button ref={toggleRef} type="button" className={toggleClass} onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls={panelId} aria-label={english ? `Submenu for ${item.label}` : `Submenú de ${item.label}`}>
                    <i className={`pi ${open ? 'pi-angle-down' : 'pi-angle-right'} text-xs`} aria-hidden="true" />
                </button>
            </div>
            <div id={panelId} hidden={!open} className={`z-40 ${panelClass}`}>
                {open ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-200/70">
                        <div className="space-y-1">
                            {item.children!.map((child) => (
                                <div key={child.id} className="relative">
                                    <PublicMenuNode item={child} depth={depth + 1} mobile={mobile} english={english} />
                                </div>
                            ))}
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}

/** Organiza la cabecera, navegación, contenido y pie del sitio público. */
export default function SiteLayout({ title, seo, site, menu = [], children }: SiteLayoutProps) {
    const brand = site.identity?.name ?? 'Atlas CMS';
    const english = site.locale?.startsWith('en') ?? false;
    const chrome = site.chrome ?? {};
    const header = chrome.header;
    const footer = chrome.footer;
    const styles = site.styles ?? {};
    const themeAccent = styles.accent_color || (site.theme?.settings?.accent as string | undefined) || '#0284c7';
    const surfaceColor = styles.surface_color || '#ffffff';
    const fontFamily = styles.font_family || 'Plus Jakarta Sans';
    const headerStyle = styles.header_style || 'glass';
    const customCss = styles.custom_css || '';
    const positions = site.positions ?? {};

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const mobileMenuToggle = useRef<HTMLButtonElement>(null);
    const [isPreviewPositions, setIsPreviewPositions] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('tp') === '1' || params.get('preview_positions') === '1') {
                setIsPreviewPositions(true);
            }
        }
    }, []);

    let headerClass = 'border-b border-slate-200/80 bg-white/80 backdrop-blur';
    const isDarkHeader = headerStyle === 'dark';
    if (headerStyle === 'solid') {
        headerClass = 'border-b border-slate-200 bg-white shadow-sm';
    } else if (headerStyle === 'dark') {
        headerClass = 'border-b border-slate-800 bg-slate-950 text-white shadow-md';
    }

    return (
        <>
            <SeoHead seo={seo} site={site} />
            <Head title={!seo ? (title ?? brand) : undefined}>
                <style id="atlas-dynamic-styles">{`
                    :root {
                        --atlas-accent: ${themeAccent};
                        --atlas-surface: ${surfaceColor};
                    }
                    body, .font-sans {
                        font-family: "${fontFamily}", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
                    }
                    .atlas-accent-bg {
                        background-color: var(--atlas-accent) !important;
                    }
                    .atlas-accent-text {
                        color: var(--atlas-accent) !important;
                    }
                    .atlas-accent-border {
                        border-color: var(--atlas-accent) !important;
                    }
                    /* Dynamic custom CSS from Atlas Admin */
                    ${customCss}
                `}</style>
            </Head>
            <div
                className="atlas-public min-h-screen"
                style={{
                    '--atlas-accent': themeAccent,
                    '--site-accent': readableAccent(themeAccent),
                    '--site-accent-dark': readableDarkAccent(themeAccent),
                    fontFamily: `"${fontFamily}", sans-serif`,
                } as React.CSSProperties}
            >
                <a href="#atlas-public-main" className="atlas-public-skip">{english ? 'Skip to content' : 'Saltar al contenido'}</a>
                {isPreviewPositions && (
                    <div className="sticky top-0 z-50 flex items-center justify-between bg-sky-600 px-6 py-2 text-xs font-medium text-white shadow-md">
                        <span className="flex items-center gap-2 font-bold">
                            <span className="size-2 rounded-full bg-white animate-pulse" />
                            📐 Modo Previsualización de Posiciones Estilo Joomla (?tp=1)
                        </span>
                        <a
                            href={typeof window !== 'undefined' ? window.location.pathname : '/'}
                            className="rounded-full bg-sky-700 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-sky-800"
                        >
                            Cerrar Previsualización
                        </a>
                    </div>
                )}

                {(positions.top_bar?.length || isPreviewPositions) ? (
                    <div className="bg-slate-900 text-slate-200 border-b border-slate-800 text-xs py-2 px-6">
                        <div className="mx-auto max-w-6xl">
                            <ThemePosition position="top_bar" modules={positions.top_bar} />
                        </div>
                    </div>
                ) : null}

                {header?.advanced_html ? (
                    <div dangerouslySetInnerHTML={{ __html: header.advanced_html }} />
                ) : chrome.header_html ? (
                    <div dangerouslySetInnerHTML={{ __html: chrome.header_html }} />
                ) : (
                    <header className={headerClass} onKeyDown={(event) => {
                        if (mobileMenuOpen && event.key === 'Escape') {
                            setMobileMenuOpen(false);
                            mobileMenuToggle.current?.focus();
                        }
                    }}>
                        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
                            <Link href="/" className="flex items-center gap-3">
                                <img src="/atlas-cms-logo.png" alt="" className="h-12 w-auto rounded-2xl object-contain shadow-sm" />
                                <div>
                                    <div className={`text-sm font-semibold ${isDarkHeader ? 'text-white' : 'text-slate-900'}`}>{brand}</div>
                                    <div className={`text-xs ${isDarkHeader ? 'text-slate-400' : 'text-slate-700'}`}>{site.identity?.tagline ?? 'Operaciones de contenido modernas'}</div>
                                </div>
                            </Link>

                            {/* Desktop Menu */}
                            <nav aria-label={english ? 'Main navigation' : 'Navegación principal'} className="hidden items-center gap-6 text-sm md:flex">
                                {menu.map((item) => <PublicMenuNode key={item.id} item={item} isDarkHeader={isDarkHeader} english={english} />)}
                                <Link
                                    href="/login"
                                    className={`rounded-full border px-4 py-2 font-medium transition ${
                                        isDarkHeader
                                            ? 'border-slate-700 text-white hover:bg-white hover:text-slate-950'
                                            : 'border-slate-300 text-slate-700 hover:bg-slate-950 hover:text-white'
                                    }`}
                                >
                                    Admin
                                </Link>
                            </nav>

                            {/* Mobile Menu Button */}
                            <div className="flex items-center gap-2 md:hidden">
                                <button
                                    ref={mobileMenuToggle}
                                    type="button"
                                    onClick={() => setMobileMenuOpen((prev) => !prev)}
                                    className={`inline-flex items-center justify-center rounded-xl p-2 transition ${
                                        isDarkHeader
                                            ? 'text-slate-200 hover:bg-slate-800'
                                            : 'text-slate-700 hover:bg-slate-100'
                                    }`}
                                    aria-label={english ? 'Main menu' : 'Menú principal'}
                                    aria-expanded={mobileMenuOpen}
                                    aria-controls="atlas-public-mobile-navigation"
                                >
                                    <svg className="size-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                        {mobileMenuOpen ? (
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        ) : (
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                        )}
                                    </svg>
                                </button>
                            </div>
                        </div>

                        {/* Mobile Drawer */}
                        <div id="atlas-public-mobile-navigation" hidden={!mobileMenuOpen} className={`border-t md:hidden ${isDarkHeader ? 'border-slate-800 bg-slate-950 text-white' : 'border-slate-200 bg-white/95 text-slate-800 backdrop-blur'}`}>
                                <nav aria-label={english ? 'Main navigation' : 'Navegación principal'} className="flex flex-col space-y-1 px-6 py-4" onClick={(event) => {
                                    if ((event.target as Element).closest('a[href]')) {
                                        setMobileMenuOpen(false);
                                    }
                                }}>
                                    {menu.map((item) => <PublicMenuNode key={item.id} item={item} isDarkHeader={isDarkHeader} mobile english={english} />)}
                                    <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800">
                                        <Link
                                            href="/login"
                                            onClick={() => setMobileMenuOpen(false)}
                                            className="block text-center rounded-xl bg-slate-950 px-4 py-2.5 font-medium text-white shadow-sm transition hover:bg-slate-800 dark:bg-white dark:text-slate-950"
                                        >
                                            Acceso Admin
                                        </Link>
                                    </div>
                                </nav>
                            </div>
                        {(positions.header?.length || isPreviewPositions) ? (
                            <div className={`border-t ${isDarkHeader ? 'border-slate-800' : 'border-slate-100'} px-6 py-3`}>
                                <div className="mx-auto max-w-6xl">
                                    <ThemePosition position="header" modules={positions.header} />
                                </div>
                            </div>
                        ) : null}
                    </header>
                )}

                {(positions.banner?.length || isPreviewPositions) ? (
                    <div className="atlas-banner-zone border-b border-slate-200 bg-slate-50/70 py-6 px-6">
                        <div className="mx-auto max-w-6xl">
                            <ThemePosition position="banner" modules={positions.banner} />
                        </div>
                    </div>
                ) : null}

                {(positions.content_top?.length || isPreviewPositions) ? (
                    <div className="atlas-content-top-zone mx-auto max-w-6xl px-6 pt-6">
                        <ThemePosition position="content_top" modules={positions.content_top} />
                    </div>
                ) : null}

                <main id="atlas-public-main" tabIndex={-1}>{children}</main>

                {(positions.content_bottom?.length || isPreviewPositions) ? (
                    <div className="atlas-content-bottom-zone mx-auto max-w-6xl px-6 pb-6">
                        <ThemePosition position="content_bottom" modules={positions.content_bottom} />
                    </div>
                ) : null}

                {(positions.floating?.length || isPreviewPositions) ? (
                    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 pointer-events-auto">
                        <ThemePosition position="floating" modules={positions.floating} />
                    </div>
                ) : null}

                {footer?.advanced_html ? (
                    <div dangerouslySetInnerHTML={{ __html: footer.advanced_html }} />
                ) : chrome.footer_html ? (
                    <div dangerouslySetInnerHTML={{ __html: chrome.footer_html }} />
                ) : (
                    <footer className="border-t border-slate-200 bg-slate-950 text-slate-200">
                        <div className="mx-auto max-w-6xl px-6 py-12">
                            {(positions.footer?.length || isPreviewPositions) ? (
                                <div className="mb-10 pb-8 border-b border-slate-800">
                                    <ThemePosition
                                        position="footer"
                                        modules={positions.footer}
                                        className="grid grid-cols-1 md:grid-cols-3 gap-8 text-slate-300"
                                    />
                                </div>
                            ) : null}
                            <div className="flex flex-col gap-2 text-sm text-slate-400 md:flex-row md:items-center md:justify-between">
                                <p>{brand}</p>
                                <p>Contenido, menús, media y publicaciones gestionadas desde Atlas CMS.</p>
                            </div>
                        </div>
                    </footer>
                )}
            </div>
        </>
    );
}
