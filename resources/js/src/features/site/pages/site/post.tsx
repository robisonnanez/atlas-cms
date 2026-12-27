import { badgeColors } from '@/features/site/lib/accessible-colors';
import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { 
    Calendar, 
    Clock, 
    Eye, 
    ArrowLeft, 
    Share2, 
    Check, 
    Copy, 
    Sparkles, 
    BookOpen,
    Folder,
    ArrowRight,
    Tag as TagIcon
} from 'lucide-react';
import { ContentBlockRenderer } from '@/features/content';
import { CustomFieldsDisplay, type CustomFieldPayloadItem } from '@/features/content';
import SiteLayout from '@/layouts/site-layout';
import { ThemePosition, PositionModule } from '@/features/themes';
import type { AtlasBlock, AtlasLatestPostPreview, AtlasMediaAsset, AtlasMediaDirectory } from '@/features/content';

type PostCategory = {
    id: number;
    name: string;
    slug: string;
    color?: string | null;
};

type PostDetail = {
    id: number;
    title: string;
    slug: string;
    excerpt?: string | null;
    content_html?: string | null;
    rendered_html: string;
    content_json?: AtlasBlock[];
    intro_image_url?: string | null;
    views_count?: number;
    is_featured?: boolean;
    published_at?: string | null;
    created_at?: string;
    author_name?: string;
    reading_time?: number;
    primary_category?: PostCategory | null;
    categories?: PostCategory[];
    tags?: Array<{ id: number; name: string; slug: string; color?: string | null }>;
    custom_fields?: Record<string, CustomFieldPayloadItem>;
};

type RelatedPostItem = {
    id: number;
    title: string;
    slug: string;
    excerpt?: string | null;
    intro_image_url?: string | null;
    views_count?: number;
    published_at?: string | null;
    primary_category?: PostCategory | null;
    categories?: PostCategory[];
    author?: { id: number; name: string } | null;
};

/** Presenta una entrada publicada con su contenido, su taxonomía y los módulos del tema. */
export default function SitePost({
    site,
    menu,
    post,
    relatedPosts = [],
    mediaLibrary,
    latestPosts,
    seo,
}: {
    site: { 
        identity?: { name?: string; tagline?: string }; 
        locale?: string; 
        positions?: Record<string, PositionModule[]>;
        styles?: { accent_color?: string; surface_color?: string; font_family?: string; border_radius?: string };
    };
    menu: Array<{ id: number; label: string; url: string }>;
    post: PostDetail;
    relatedPosts?: RelatedPostItem[];
    mediaLibrary: { directories: AtlasMediaDirectory[]; assets: AtlasMediaAsset[] };
    latestPosts: AtlasLatestPostPreview[];
    seo?: any;
}) {
    const [copied, setCopied] = useState(false);
    const sidebar = site.positions?.sidebar;
    const hasSidebar = Boolean(sidebar?.length);
    const category = post.primary_category ?? post.categories?.[0];

    /** Convierte las fechas de publicación al formato que muestra el sitio. */
    const formatDate = (dateStr?: string | null) => {
        if (!dateStr) return '';
        try {
            const date = new Date(dateStr);
            return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
        } catch {
            return dateStr;
        }
    };

    /** Copia la URL de la entrada y muestra el estado de confirmación. */
    const handleCopyLink = () => {
        if (typeof window !== 'undefined') {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(window.location.href).catch(() => {});
            } else {
                try {
                    const textArea = document.createElement('textarea');
                    textArea.value = window.location.href;
                    document.body.appendChild(textArea);
                    textArea.select();
                    document.execCommand('copy');
                    document.body.removeChild(textArea);
                } catch {
                    // ignore
                }
            }
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
    };

    return (
        <SiteLayout site={site} menu={menu} title={post.title} seo={seo}>
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
                {/* Top Modules Position */}
                {site.positions?.content_top?.length ? (
                    <div className="mb-10">
                        <ThemePosition position="content_top" modules={site.positions.content_top} />
                    </div>
                ) : null}

                {/* Back to Blog Navigation */}
                <div className="mb-8 flex items-center justify-between">
                    <Link
                        href="/blog"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-[var(--site-accent-ink,#0369a1)] transition group"
                    >
                        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                        <span>Volver a todas las publicaciones</span>
                    </Link>

                    {category && (
                        <Link
                            href={`/blog?category=${category.slug}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                        >
                            <span
                                className="w-2 h-2 rounded-full"
                                style={badgeColors(category.color || '#0284c7')}
                            />
                            <span>{category.name}</span>
                        </Link>
                    )}
                </div>

                <div className={hasSidebar ? 'grid grid-cols-1 lg:grid-cols-12 gap-12' : ''}>
                    <main className={hasSidebar ? 'lg:col-span-8' : 'w-full'}>
                        {/* Article Header */}
                        <header className="mb-8">
                            <div className="flex flex-wrap items-center gap-2 mb-4">
                                {post.is_featured && (
                                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-400 text-xs font-bold border border-amber-500/20">
                                        <Sparkles className="w-3.5 h-3.5" /> Post Destacado ⭐
                                    </span>
                                )}
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-50 dark:bg-sky-950/40 text-[var(--site-accent-ink,#0369a1)] text-xs font-semibold border border-sky-200/50 dark:border-sky-800/50">
                                    <BookOpen className="w-3.5 h-3.5" /> Post
                                </span>
                            </div>

                            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-950 dark:text-white leading-[1.15]">
                                {post.title}
                            </h1>

                            {post.excerpt && (
                                <p className="mt-5 text-lg md:text-xl text-slate-600 dark:text-slate-300 font-normal leading-relaxed">
                                    {post.excerpt}
                                </p>
                            )}

                            {/* Meta & Share bar */}
                            <div className="mt-8 pt-6 border-t border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 pb-6">
                                <div className="flex items-center gap-4">
                                    <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-sky-800 to-indigo-700 text-white flex items-center justify-center font-bold text-sm shadow">
                                        {post.author_name ? post.author_name[0] : 'A'}
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                                            {post.author_name ?? 'Admin'}
                                        </p>
                                        <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                            {post.published_at && (
                                                <span className="inline-flex items-center gap-1">
                                                    <Calendar className="w-3.5 h-3.5" />
                                                    {formatDate(post.published_at)}
                                                </span>
                                            )}
                                            {post.reading_time && (
                                                <span className="inline-flex items-center gap-1">
                                                    <Clock className="w-3.5 h-3.5" />
                                                    {post.reading_time} min de lectura
                                                </span>
                                            )}
                                            {post.views_count !== undefined && (
                                                <span className="inline-flex items-center gap-1">
                                                    <Eye className="w-3.5 h-3.5" />
                                                    {post.views_count} lecturas
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleCopyLink}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                                        title="Copiar enlace"
                                    >
                                        {copied ? (
                                            <>
                                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                                <span className="text-emerald-600 dark:text-emerald-400">¡Copiado!</span>
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="w-3.5 h-3.5" />
                                                <span>Copiar link</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </header>

                        {/* Cover Image Banner */}
                        {post.intro_image_url && (
                            <div className="mb-10 rounded-3xl overflow-hidden shadow-lg border border-slate-200/80 dark:border-slate-800 aspect-[21/9] sm:aspect-[16/8] bg-slate-100 dark:bg-slate-800">
                                <img
                                    src={post.intro_image_url}
                                    alt=""
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        )}

                        {/* Article Content */}
                        <article className="mt-8">
                            {post.content_json?.length ? (
                                <ContentBlockRenderer
                                    blocks={post.content_json}
                                    mediaAssets={mediaLibrary.assets}
                                    latestPosts={latestPosts}
                                />
                            ) : (
                                <PublishedHtml
                                    className="prose prose-lg prose-slate dark:prose-invert max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-a:text-[var(--site-accent-ink,#0369a1)] prose-img:rounded-2xl leading-relaxed"
                                    html={post.rendered_html}
                                />
                            )}
                        </article>

                        {/* Custom Fields (Joomla Style) */}
                        {post.custom_fields && Object.keys(post.custom_fields).length > 0 && (
                            <div className="mt-12">
                                <CustomFieldsDisplay
                                    fields={post.custom_fields}
                                    title="Especificaciones & Atributos del Post"
                                />
                            </div>
                        )}

                        {/* Post Tags (Joomla com_tags style) */}
                        {post.tags && post.tags.length > 0 && (
                            <div className="mt-8 pt-6 border-t border-slate-200/80 dark:border-slate-800">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 mr-2 flex items-center gap-1.5 dark:text-slate-400">
                                        <TagIcon className="size-3.5" /> Etiquetas:
                                    </span>
                                    {post.tags.map((t) => (
                                        <Link
                                            key={t.id}
                                            href={`/tag/${t.slug}`}
                                            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm transition-transform hover:scale-105"
                                            style={badgeColors(t.color || '#0284c7')}
                                        >
                                            #{t.name}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Author Bio Box */}
                        <section className="mt-14 rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-8 flex items-center gap-6">
                            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-sky-800 to-indigo-700 text-white flex-shrink-0 flex items-center justify-center font-bold text-2xl shadow-md">
                                {post.author_name ? post.author_name[0] : 'A'}
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                                    Escrito por {post.author_name ?? 'Administrador'}
                                </h3>
                                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                                    Creador de contenido y desarrollador en {site.identity?.name ?? 'Atlas CMS'}. Apasionado por la tecnología, arquitectura web y soluciones de alto rendimiento.
                                </p>
                            </div>
                        </section>

                        {/* Related Posts Section */}
                        {relatedPosts.length > 0 && (
                            <section className="mt-16 pt-10 border-t border-slate-200 dark:border-slate-800">
                                <div className="flex items-center justify-between mb-8">
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-950 dark:text-white">
                                            Publicaciones Recomendadas
                                        </h2>
                                        <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">
                                            Continúa descubriendo más contenido sobre este tema
                                        </p>
                                    </div>
                                    <Link
                                        href="/blog"
                                        className="text-xs font-bold text-[var(--site-accent-ink,#0369a1)] hover:underline inline-flex items-center gap-1"
                                    >
                                        <span>Ver todo el blog</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </Link>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    {relatedPosts.map((rel) => {
                                        const relCat = rel.primary_category ?? rel.categories?.[0];
                                        return (
                                            <article
                                                key={rel.id}
                                                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between"
                                            >
                                                <Link href={`/blog/${rel.slug}`} className="block relative aspect-[16/10] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                    {rel.intro_image_url ? (
                                                        <img
                                                            src={rel.intro_image_url}
                                                            alt=""
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                                            <BookOpen className="w-8 h-8" />
                                                        </div>
                                                    )}
                                                    {relCat && (
                                                        <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-white text-[10px] font-semibold backdrop-blur-sm">
                                                            {relCat.name}
                                                        </span>
                                                    )}
                                                </Link>

                                                <div className="p-5 flex flex-col flex-1 justify-between">
                                                    <div>
                                                        <Link href={`/blog/${rel.slug}`}>
                                                            <h3 className="text-sm font-bold text-slate-950 dark:text-white group-hover:text-[var(--site-accent-ink,#0369a1)] transition-colors line-clamp-2 leading-snug">
                                                                {rel.title}
                                                            </h3>
                                                        </Link>
                                                        {rel.excerpt && (
                                                            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                                                                {rel.excerpt}
                                                            </p>
                                                        )}
                                                    </div>

                                                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                                                        <span>{formatDate(rel.published_at)}</span>
                                                        <span className="font-bold text-[var(--site-accent-ink,#0369a1)] group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-0.5">
                                                            Leer <ArrowRight className="w-3 h-3" />
                                                        </span>
                                                    </div>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            </section>
                        )}
                    </main>

                    {/* Sidebar Position */}
                    {hasSidebar && (
                        <aside className="lg:col-span-4 space-y-8">
                            <ThemePosition
                                position="sidebar"
                                modules={sidebar}
                                moduleClassName="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm"
                            />
                        </aside>
                    )}
                </div>

                {/* Bottom Position */}
                {site.positions?.content_bottom?.length ? (
                    <div className="mt-14">
                        <ThemePosition position="content_bottom" modules={site.positions.content_bottom} />
                    </div>
                ) : null}
            </div>
        </SiteLayout>
    );
}
import { PublishedHtml } from '@/features/site/components/published-html';
