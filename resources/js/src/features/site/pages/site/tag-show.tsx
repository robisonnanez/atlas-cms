import { badgeColors } from '@/features/site/lib/accessible-colors';
import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { 
    Tag as TagIcon, 
    ArrowLeft, 
    BookOpen, 
    FileText, 
    Calendar, 
    Clock, 
    ArrowRight, 
    Layers,
    Sparkles 
} from 'lucide-react';
import SiteLayout from '@/layouts/site-layout';
import { ThemePosition, PositionModule } from '@/features/themes';

type TagItem = {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    color?: string | null;
    posts_count?: number;
    pages_count?: number;
};

type PostItem = {
    id: number;
    title: string;
    slug: string;
    excerpt?: string | null;
    intro_image_url?: string | null;
    published_at?: string | null;
    reading_time?: number;
    author?: { id: number; name: string } | null;
    primary_category?: { id: number; name: string; slug: string } | null;
    categories?: Array<{ id: number; name: string; slug: string }>;
    tags?: Array<{ id: number; name: string; slug: string; color?: string | null }>;
};

type PageItem = {
    id: number;
    title: string;
    slug: string;
    excerpt?: string | null;
    template?: string;
    tags?: Array<{ id: number; name: string; slug: string; color?: string | null }>;
};

interface TagShowProps {
    site: {
        identity?: { name?: string; tagline?: string };
        locale?: string;
        positions?: Record<string, PositionModule[]>;
        styles?: { accent_color?: string; surface_color?: string; font_family?: string; border_radius?: string };
    };
    menu: Array<{ id: number; label: string; url: string }>;
    tag: TagItem;
    posts: PostItem[];
    pages: PageItem[];
    allTags: TagItem[];
    title?: string;
    seo?: any;
}

/** Muestra el contenido publicado vinculado con la etiqueta solicitada. */
export default function TagShow({
    site,
    menu,
    tag,
    posts = [],
    pages = [],
    allTags = [],
    title,
    seo,
}: TagShowProps) {
    const [activeTab, setActiveTab] = useState<'all' | 'posts' | 'pages'>('all');
    const totalCount = posts.length + pages.length;
    const tagColor = tag.color || '#0284c7';

    /** Da formato a la fecha de publicación para mostrarla en el listado. */
    const formatDate = (dateStr?: string | null) => {
        if (!dateStr) return '';
        try {
            return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(dateStr));
        } catch {
            return dateStr;
        }
    };

    return (
        <SiteLayout title={title ?? `#${tag.name} - Atlas CMS`} site={site} menu={menu} seo={seo}>
            <div className="mx-auto max-w-6xl px-6 py-12">
                {/* Back Link */}
                <div className="mb-8 flex items-center justify-between">
                    <Link
                        href="/blog"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Volver al blog</span>
                    </Link>

                    <Link
                        href="/tags"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--site-accent-ink,#0369a1)] hover:underline"
                    >
                        <TagIcon className="w-3.5 h-3.5" />
                        <span>Ver todas las etiquetas</span>
                    </Link>
                </div>

                {/* Hero Header */}
                <header className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 md:p-10 shadow-sm mb-12">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold text-white mb-4 shadow-sm" style={badgeColors(tagColor)}>
                                <TagIcon className="w-3.5 h-3.5" />
                                <span>Etiqueta Transversal</span>
                            </div>
                            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-950 dark:text-white flex items-center gap-3">
                                <span>#{tag.name}</span>
                            </h1>
                            {tag.description && (
                                <p className="mt-3 text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl">
                                    {tag.description}
                                </p>
                            )}
                        </div>

                        {/* Counts Pill */}
                        <div className="flex flex-row md:flex-col items-center md:items-end justify-between border-t md:border-t-0 md:border-l border-slate-100 dark:border-slate-800 pt-4 md:pt-0 md:pl-8 gap-4">
                            <div className="text-left md:text-right">
                                <span className="text-2xl font-black text-slate-900 dark:text-white">{totalCount}</span>
                                <span className="text-xs text-slate-500 block dark:text-slate-400">elementos indexados</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-semibold text-slate-700 dark:text-slate-300">
                                    {posts.length} {posts.length === 1 ? 'post' : 'posts'}
                                </span>
                                {pages.length > 0 && (
                                    <span className="rounded-full bg-sky-50 dark:bg-sky-950/40 px-2.5 py-1 font-semibold text-sky-700 dark:text-sky-400 border border-sky-200/50">
                                        {pages.length} {pages.length === 1 ? 'página' : 'páginas'}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Filter Tabs */}
                    <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setActiveTab('all')}
                            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                                activeTab === 'all'
                                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-sm'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                        >
                            Todo ({totalCount})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('posts')}
                            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                                activeTab === 'posts'
                                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-sm'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                        >
                            Posts & Publicaciones ({posts.length})
                        </button>
                        {pages.length > 0 && (
                            <button
                                type="button"
                                onClick={() => setActiveTab('pages')}
                                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                                    activeTab === 'pages'
                                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-sm'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                                }`}
                            >
                                Páginas & Proyectos ({pages.length})
                            </button>
                        )}
                    </div>
                </header>

                {/* Content Grid */}
                <div className="space-y-12">
                    {/* Pages Section */}
                    {(activeTab === 'all' || activeTab === 'pages') && pages.length > 0 && (
                        <section className="space-y-4">
                            <div className="flex items-center gap-2">
                                <FileText className="size-4 text-sky-600" />
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                    Páginas y Soluciones de Portafolio
                                </h2>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {pages.map((p) => (
                                    <div
                                        key={p.id}
                                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                                    >
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                                                    Página /{p.slug}
                                                </span>
                                                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400">
                                                    {p.template || 'default'}
                                                </span>
                                            </div>
                                            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                                                {p.title}
                                            </h3>
                                            {p.excerpt && (
                                                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                                                    {p.excerpt}
                                                </p>
                                            )}
                                        </div>
                                        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                            <div className="flex flex-wrap gap-1">
                                                {p.tags?.map((t) => (
                                                    <span
                                                        key={t.id}
                                                        className="px-2 py-0.5 rounded-full text-[10px] font-semibold text-white"
                                                        style={badgeColors(t.color || '#0284c7')}
                                                    >
                                                        #{t.name}
                                                    </span>
                                                ))}
                                            </div>
                                            <Link
                                                href={`/${p.slug}`}
                                                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--site-accent-ink,#0369a1)] hover:underline"
                                            >
                                                <span>Explorar página</span>
                                                <ArrowRight className="size-3.5" />
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Posts Section */}
                    {(activeTab === 'all' || activeTab === 'posts') && (
                        <section className="space-y-4">
                            <div className="flex items-center gap-2">
                                <BookOpen className="size-4 text-sky-600" />
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                    Posts & Artículos Técnicos
                                </h2>
                            </div>

                            {posts.length === 0 ? (
                                <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center">
                                    <TagIcon className="mx-auto size-8 text-slate-300 dark:text-slate-600 mb-3" />
                                    <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                                        No hay posts con esta etiqueta todavía
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">
                                        Asigna #{tag.name} a publicaciones desde el panel administrativo para verlas aquí.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {posts.map((post) => {
                                        const cat = post.primary_category ?? post.categories?.[0];
                                        return (
                                            <article
                                                key={post.id}
                                                className="group rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
                                            >
                                                <Link href={`/blog/${post.slug}`} aria-label={post.title} className="block relative aspect-[16/10] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                    {post.intro_image_url ? (
                                                        <img
                                                            src={post.intro_image_url}
                                                            alt=""
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-slate-600 dark:text-slate-400">
                                                            <BookOpen className="w-10 h-10" />
                                                        </div>
                                                    )}
                                                    {cat && (
                                                        <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-white text-[10px] font-semibold backdrop-blur-sm">
                                                            {cat.name}
                                                        </span>
                                                    )}
                                                </Link>

                                                <div className="p-6 flex flex-col flex-1 justify-between">
                                                    <div>
                                                        <div className="flex items-center gap-3 text-xs text-slate-500 mb-2 dark:text-slate-400">
                                                            {post.published_at && (
                                                                <span className="inline-flex items-center gap-1">
                                                                    <Calendar className="w-3 h-3" />
                                                                    {formatDate(post.published_at)}
                                                                </span>
                                                            )}
                                                            {post.reading_time && (
                                                                <span className="inline-flex items-center gap-1">
                                                                    <Clock className="w-3 h-3" />
                                                                    {post.reading_time} min
                                                                </span>
                                                            )}
                                                        </div>

                                                        <Link href={`/blog/${post.slug}`} className="block">
                                                            <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-[var(--site-accent-ink,#0369a1)] transition">
                                                                {post.title}
                                                            </h3>
                                                        </Link>

                                                        {post.excerpt && (
                                                            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-3">
                                                                {post.excerpt}
                                                            </p>
                                                        )}
                                                    </div>

                                                    <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                                        <div className="flex flex-wrap gap-1">
                                                            {post.tags?.slice(0, 3).map((t) => (
                                                                <span
                                                                    key={t.id}
                                                                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold text-white"
                                                                    style={badgeColors(t.color || '#0284c7')}
                                                                >
                                                                    #{t.name}
                                                                </span>
                                                            ))}
                                                        </div>
                                                        <Link
                                                            href={`/blog/${post.slug}`}
                                                            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--site-accent-ink,#0369a1)] hover:underline"
                                                        >
                                                            <span>Leer</span>
                                                            <ArrowRight className="size-3.5" />
                                                        </Link>
                                                    </div>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    )}
                </div>

                {/* Related Tag Cloud */}
                {allTags.length > 1 && (
                    <section className="mt-16 pt-10 border-t border-slate-200 dark:border-slate-800">
                        <div className="flex items-center gap-2 mb-6">
                            <Sparkles className="size-4 text-[var(--site-accent-ink,#0369a1)]" />
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                Explorar Otras Etiquetas & Tecnologías
                            </h3>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {allTags.map((t) => {
                                const isCurrent = t.id === tag.id;
                                return (
                                    <Link
                                        key={t.id}
                                        href={`/tag/${t.slug}`}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                                            isCurrent
                                                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-sm'
                                                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400 hover:shadow-sm'
                                        }`}
                                    >
                                        <span
                                            className="size-2 rounded-full"
                                            style={badgeColors(t.color || '#0284c7')}
                                        />
                                        <span>#{t.name}</span>
                                        {t.posts_count !== undefined && t.posts_count > 0 && (
                                            <span className="text-[10px]">
                                                ({t.posts_count})
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    </section>
                )}
            </div>
        </SiteLayout>
    );
}
