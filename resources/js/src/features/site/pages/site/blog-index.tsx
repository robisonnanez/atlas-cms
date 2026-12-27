import { badgeColors } from '@/features/site/lib/accessible-colors';
import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { 
    Calendar, 
    Clock, 
    Eye, 
    Search, 
    Sparkles, 
    Tag as TagIcon, 
    ArrowRight, 
    BookOpen, 
    Folder,
    X
} from 'lucide-react';
import SiteLayout from '@/layouts/site-layout';
import { ThemePosition, PositionModule } from '@/features/themes';

export type PostCategory = {
    id: number;
    name: string;
    slug: string;
    color?: string | null;
    depth?: number;
    parent_id?: number | null;
    posts_count?: number;
};

export type PostItem = {
    id: number;
    title: string;
    slug: string;
    excerpt?: string | null;
    intro_image_url?: string | null;
    views_count?: number;
    is_featured?: boolean;
    published_at?: string | null;
    created_at?: string;
    author?: { id: number; name: string } | null;
    primary_category?: PostCategory | null;
    categories?: PostCategory[];
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedPosts = {
    data: PostItem[];
    links?: PaginationLink[];
    current_page?: number;
    last_page?: number;
    total?: number;
    from?: number;
    to?: number;
};

/** Lista las publicaciones del sitio y permite buscar y filtrar por categoría. */
export default function BlogIndex({
    site,
    menu,
    posts,
    featuredPost,
    categories = [],
    activeCategory,
    searchQuery = '',
    tags = [],
    title,
    seo,
}: {
    site: {
        identity?: { name?: string; tagline?: string };
        positions?: Record<string, PositionModule[]>;
        styles?: { accent_color?: string; surface_color?: string; font_family?: string; border_radius?: string };
    };
    menu: Array<{ id: number; label: string; url: string }>;
    posts: PaginatedPosts | PostItem[];
    featuredPost?: PostItem | null;
    categories?: PostCategory[];
    activeCategory?: string | null;
    searchQuery?: string | null;
    tags?: Array<{ id: number; name: string; slug: string; color?: string | null }>;
    title?: string;
    seo?: any;
}) {
    const [searchTerm, setSearchTerm] = useState(searchQuery ?? '');
    const postItems = Array.isArray(posts) ? posts : (posts.data ?? []);
    const paginationLinks = !Array.isArray(posts) ? (posts.links ?? []) : [];
    const totalCount = !Array.isArray(posts) ? (posts.total ?? postItems.length) : postItems.length;

    /** Envía la consulta de búsqueda desde el formulario del blog. */
    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/blog', {
            q: searchTerm.trim() || undefined,
            category: activeCategory || undefined,
        }, { preserveState: true });
    };

    /** Limpia la consulta y vuelve a cargar el listado. */
    const handleClearSearch = () => {
        setSearchTerm('');
        router.get('/blog', {
            category: activeCategory || undefined,
        }, { preserveState: true });
    };

    /** Aplica la categoría seleccionada al listado. */
    const handleCategoryFilter = (slug: string | null) => {
        router.get('/blog', {
            category: slug || undefined,
            q: searchTerm.trim() || undefined,
        }, { preserveState: true });
    };

    /** Prepara la fecha de publicación para mostrarla al lector. */
    const formatDate = (dateStr?: string | null) => {
        if (!dateStr) return '';
        try {
            const date = new Date(dateStr);
            return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
        } catch {
            return dateStr;
        }
    };

    return (
        <SiteLayout site={site} menu={menu} title={title ?? 'Blog & Posts'} seo={seo}>
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
                {/* Content Top Position */}
                {site.positions?.content_top?.length ? (
                    <div className="mb-10">
                        <ThemePosition position="content_top" modules={site.positions.content_top} />
                    </div>
                ) : null}

                {/* Hero Header */}
                <header className="mb-12 text-center max-w-3xl mx-auto">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-4 border border-slate-200 dark:border-slate-700">
                        <BookOpen className="w-3.5 h-3.5 text-[var(--site-accent-ink,#0369a1)]" />
                        <span>Hub de Publicaciones & Posts</span>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                        {title ?? 'Explora Nuestras Publicaciones'}
                    </h1>
                    <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">
                        Novedades, guías técnicas, arquitectura de software y análisis detallados compartidos por nuestro equipo.
                    </p>

                    {/* Search Bar */}
                    <form onSubmit={handleSearch} className="mt-8 flex items-center max-w-lg mx-auto relative">
                        <div className="relative w-full">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 dark:text-slate-400" />
                            <input
                                type="search"
                                aria-label="Buscar publicaciones"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Buscar en los posts..."
                                className="w-full pl-11 pr-10 py-3 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[var(--site-accent,#0369a1)] transition text-sm"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={handleClearSearch}
                                    aria-label="Limpiar búsqueda"
                                    className="absolute inline-flex size-7 items-center justify-center right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-600 dark:hover:text-slate-200 p-1 dark:text-slate-400"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                        <button
                            type="submit"
                            className="ml-2 px-5 py-3 rounded-full bg-[var(--site-accent,#0369a1)] text-white text-sm font-semibold hover:opacity-90 transition shadow-sm whitespace-nowrap"
                        >
                            Buscar
                        </button>
                    </form>
                </header>

                {/* Category Filter Pills */}
                {categories.length > 0 && (
                    <div className="mb-10 flex flex-wrap items-center justify-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-6">
                        <button
                            onClick={() => handleCategoryFilter(null)}
                            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition ${
                                !activeCategory
                                    ? 'bg-[var(--site-accent,#0369a1)] text-white shadow-md'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                        >
                            <Folder className="w-3.5 h-3.5" />
                            <span>Todos</span>
                            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10">
                                {totalCount}
                            </span>
                        </button>

                        {categories.map((cat) => {
                            const isActive = activeCategory === cat.slug;
                            return (
                                <button
                                    key={cat.id}
                                    onClick={() => handleCategoryFilter(cat.slug)}
                                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition ${
                                        isActive
                                            ? 'bg-[var(--site-accent,#0369a1)] text-white shadow-md'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <span
                                        className="w-2 h-2 rounded-full flex-shrink-0"
                                        style={{ backgroundColor: cat.color || '#0284c7' }}
                                    />
                                    {cat.depth && cat.depth > 0 ? (
                                        <span className="text-slate-600 font-mono text-[10px] dark:text-slate-400">↳</span>
                                    ) : null}
                                    <span>{cat.name}</span>
                                    {cat.posts_count !== undefined && (
                                        <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10">
                                            {cat.posts_count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Popular Tags Cloud (Joomla com_tags style) */}
                {tags && tags.length > 0 && (
                    <div className="mb-10 flex flex-wrap items-center justify-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-600 mr-1 flex items-center gap-1.5 dark:text-slate-400">
                            <TagIcon className="size-3.5 text-slate-600 dark:text-slate-400" /> Tags:
                        </span>
                        {tags.map((t) => (
                            <Link
                                key={t.id}
                                href={`/tag/${t.slug}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400 hover:shadow-sm transition"
                            >
                                <span
                                    className="size-2 rounded-full"
                                    style={badgeColors(t.color || '#0284c7')}
                                />
                                <span>#{t.name}</span>
                            </Link>
                        ))}
                        <Link
                            href="/tags"
                            className="text-xs font-semibold text-[var(--site-accent-ink,#0369a1)] hover:underline ml-1"
                        >
                            Ver todos →
                        </Link>
                    </div>
                )}

                {/* Featured / Lead Post Hero Card */}
                {featuredPost && (
                    <section className="mb-14">
                        <div className="group relative rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0">
                            {/* Lead Image */}
                            <div className="lg:col-span-7 relative min-h-[300px] lg:min-h-[420px] overflow-hidden bg-slate-100 dark:bg-slate-800">
                                {featuredPost.intro_image_url ? (
                                    <img
                                        src={featuredPost.intro_image_url}
                                        alt=""
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-white">
                                        <Sparkles className="w-16 h-16 text-slate-500 dark:text-slate-400" />
                                    </div>
                                )}
                                <div className="absolute top-4 left-4 flex gap-2">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-300 text-slate-950 text-xs font-bold shadow-md backdrop-blur-sm">
                                        <Sparkles className="w-3.5 h-3.5" /> Destacado ⭐
                                    </span>
                                    {featuredPost.primary_category && (
                                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-900/80 text-white text-xs font-semibold backdrop-blur-sm">
                                            {featuredPost.primary_category.name}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Lead Content */}
                            <div className="lg:col-span-5 p-8 lg:p-12 flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mb-3">
                                        {featuredPost.published_at && (
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar className="w-3.5 h-3.5" />
                                                {formatDate(featuredPost.published_at)}
                                            </span>
                                        )}
                                        {featuredPost.views_count !== undefined && (
                                            <span className="inline-flex items-center gap-1">
                                                <Eye className="w-3.5 h-3.5" />
                                                {featuredPost.views_count} lecturas
                                            </span>
                                        )}
                                    </div>
                                    <Link href={`/blog/${featuredPost.slug}`}>
                                        <h2 className="text-2xl lg:text-3xl font-black text-slate-950 dark:text-white group-hover:text-[var(--site-accent-ink,#0369a1)] transition-colors leading-tight">
                                            {featuredPost.title}
                                        </h2>
                                    </Link>
                                    <p className="mt-4 text-slate-600 dark:text-slate-300 text-base line-clamp-4 leading-relaxed">
                                        {featuredPost.excerpt}
                                    </p>
                                </div>

                                <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-800 to-indigo-700 text-white flex items-center justify-center font-bold text-sm shadow">
                                            {featuredPost.author?.name ? featuredPost.author.name[0] : 'A'}
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-slate-900 dark:text-white">
                                                {featuredPost.author?.name ?? 'Admin'}
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">Autor</p>
                                        </div>
                                    </div>

                                    <Link
                                        href={`/blog/${featuredPost.slug}`}
                                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--site-accent,#0369a1)] text-white text-xs font-bold hover:opacity-90 transition shadow-sm"
                                    >
                                        <span>Leer post</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* Posts Section Title */}
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                            {activeCategory ? `Posts en esta categoría` : searchQuery ? `Resultados de búsqueda` : `Todas las publicaciones`}
                        </h2>
                        <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">
                            {postItems.length} {postItems.length === 1 ? 'publicación encontrada' : 'publicaciones encontradas'}
                        </p>
                    </div>
                </div>

                {/* Posts Grid */}
                {postItems.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {postItems.map((post) => {
                            const category = post.primary_category ?? post.categories?.[0];
                            return (
                                <article
                                    key={post.id}
                                    className="group rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1.5 flex flex-col overflow-hidden"
                                >
                                    {/* Cover Image */}
                                    <Link href={`/blog/${post.slug}`} aria-label={post.title} className="relative aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-800 block">
                                        {post.intro_image_url ? (
                                            <img
                                                src={post.intro_image_url}
                                                alt=""
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                                                loading="lazy"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900">
                                                <BookOpen className="w-10 h-10 text-slate-600 dark:text-slate-600" />
                                            </div>
                                        )}
                                        {category && (
                                            <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-white text-xs font-semibold shadow backdrop-blur-sm">
                                                {category.name}
                                            </span>
                                        )}
                                        {post.is_featured && !featuredPost && (
                                            <span className="absolute top-4 right-4 px-2 py-0.5 rounded-full bg-amber-800 text-white text-[10px] font-bold shadow">
                                                ⭐ Destacado
                                            </span>
                                        )}
                                    </Link>

                                    {/* Content Body */}
                                    <div className="p-6 flex flex-col flex-1 justify-between">
                                        <div>
                                            {/* Meta */}
                                            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mb-2.5">
                                                {post.published_at && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Calendar className="w-3.5 h-3.5" />
                                                        {formatDate(post.published_at)}
                                                    </span>
                                                )}
                                                {post.views_count !== undefined && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Eye className="w-3.5 h-3.5" />
                                                        {post.views_count}
                                                    </span>
                                                )}
                                            </div>

                                            {/* Title */}
                                            <Link href={`/blog/${post.slug}`}>
                                                <h3 className="text-lg font-bold text-slate-950 dark:text-white group-hover:text-[var(--site-accent-ink,#0369a1)] transition-colors line-clamp-2 leading-snug">
                                                    {post.title}
                                                </h3>
                                            </Link>

                                            {/* Excerpt */}
                                            {post.excerpt && (
                                                <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                                                    {post.excerpt}
                                                </p>
                                            )}
                                        </div>

                                        {/* Card Footer */}
                                        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                                {post.author?.name ?? 'Admin'}
                                            </span>
                                            <Link
                                                href={`/blog/${post.slug}`}
                                                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--site-accent-ink,#0369a1)] group-hover:translate-x-0.5 transition-transform"
                                            >
                                                <span>Leer más</span>
                                                <ArrowRight className="w-3.5 h-3.5" />
                                            </Link>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    /* Empty State */
                    <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center bg-slate-50/50 dark:bg-slate-900/50">
                        <BookOpen className="mx-auto w-12 h-12 text-slate-600 dark:text-slate-400" />
                        <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                            No se encontraron posts
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
                            No hay publicaciones que coincidan con tu búsqueda o filtro de categoría.
                        </p>
                        <button
                            onClick={() => {
                                setSearchTerm('');
                                handleCategoryFilter(null);
                            }}
                            className="mt-6 px-6 py-2.5 rounded-full bg-[var(--site-accent,#0369a1)] text-white text-xs font-bold shadow hover:opacity-90 transition"
                        >
                            Ver todos los posts
                        </button>
                    </div>
                )}

                {/* Popular Tags Cloud (Joomla com_tags style) */}
                {tags && tags.length > 0 && (
                    <div className="mb-10 flex flex-wrap items-center justify-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-600 mr-1 flex items-center gap-1.5 dark:text-slate-400">
                            <TagIcon className="size-3.5 text-slate-600 dark:text-slate-400" /> Tags:
                        </span>
                        {tags.map((t) => (
                            <Link
                                key={t.id}
                                href={`/tag/${t.slug}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400 hover:shadow-sm transition"
                            >
                                <span
                                    className="size-2 rounded-full"
                                    style={badgeColors(t.color || '#0284c7')}
                                />
                                <span>#{t.name}</span>
                            </Link>
                        ))}
                        <Link
                            href="/tags"
                            className="text-xs font-semibold text-[var(--site-accent-ink,#0369a1)] hover:underline ml-1"
                        >
                            Ver todos →
                        </Link>
                    </div>
                )}

                {/* Pagination */}
                {paginationLinks.length > 3 && (
                    <nav className="mt-14 flex justify-center items-center gap-1">
                        {paginationLinks.map((link, idx) => {
                            if (!link.url) {
                                return (
                                    <span
                                        key={idx}
                                        className="px-3.5 py-2 text-xs rounded-xl text-slate-600 bg-slate-100 dark:bg-slate-800 cursor-not-allowed dark:text-slate-400"
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                );
                            }
                            return (
                                <Link
                                    key={idx}
                                    href={link.url}
                                    preserveScroll
                                    className={`px-3.5 py-2 text-xs rounded-xl font-medium transition ${
                                        link.active
                                            ? 'bg-[var(--site-accent,#0369a1)] text-white font-bold shadow'
                                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            );
                        })}
                    </nav>
                )}

                {/* Content Bottom Position */}
                {site.positions?.content_bottom?.length ? (
                    <div className="mt-14">
                        <ThemePosition position="content_bottom" modules={site.positions.content_bottom} />
                    </div>
                ) : null}
            </div>
        </SiteLayout>
    );
}
