import { badgeColors } from '@/features/site/lib/accessible-colors';
import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { 
    Tag as TagIcon, 
    ArrowLeft, 
    BookOpen, 
    FileText, 
    Search,
    Sparkles, 
    Layers
} from 'lucide-react';
import SiteLayout from '@/layouts/site-layout';
import { ThemePosition, PositionModule } from '@/features/themes';

type TagDirectoryItem = {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    color?: string | null;
    posts_count?: number;
    pages_count?: number;
};

interface TagsIndexProps {
    site: {
        identity?: { name?: string; tagline?: string };
        locale?: string;
        positions?: Record<string, PositionModule[]>;
        styles?: { accent_color?: string; surface_color?: string; font_family?: string; border_radius?: string };
    };
    menu: Array<{ id: number; label: string; url: string }>;
    tags: TagDirectoryItem[];
    title?: string;
    seo?: any;
}

/** Presenta el directorio público de etiquetas. */
export default function TagsIndex({
    site,
    menu,
    tags = [],
    title,
    seo,
}: TagsIndexProps) {
    const [search, setSearch] = useState('');

    const filteredTags = tags.filter((t) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return t.name.toLowerCase().includes(q) || (t.description && t.description.toLowerCase().includes(q));
    });

    return (
        <SiteLayout title={title ?? 'Directorio de Etiquetas - Atlas CMS'} site={site} menu={menu} seo={seo}>
            <div className="mx-auto max-w-6xl px-6 py-12">
                {/* Back Link */}
                <div className="mb-8">
                    <Link
                        href="/blog"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Volver al blog</span>
                    </Link>
                </div>

                {/* Hero Header */}
                <header className="mb-12 text-center max-w-2xl mx-auto">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-4 border border-slate-200 dark:border-slate-700">
                        <TagIcon className="w-3.5 h-3.5 text-[var(--site-accent-ink,#0369a1)]" />
                        <span>Taxonomía Transversal Estilo Joomla</span>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                        {title ?? 'Directorio de Etiquetas & Tecnologías'}
                    </h1>
                    <p className="mt-4 text-base md:text-lg text-slate-600 dark:text-slate-400">
                        Explora todas las tecnologías, áreas de conocimiento y temas transversales utilizados en nuestros proyectos y publicaciones.
                    </p>

                    {/* Search filter */}
                    <div className="mt-8 relative max-w-md mx-auto">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-slate-600 dark:text-slate-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Buscar etiqueta o tecnología..."
                            className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-3 pl-11 pr-4 text-sm text-slate-900 dark:text-white shadow-sm placeholder:text-slate-600 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                        />
                    </div>
                </header>

                {/* Tags Directory Grid */}
                {filteredTags.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 p-12 text-center">
                        <TagIcon className="mx-auto size-10 text-slate-300 dark:text-slate-600 mb-3" />
                        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                            No se encontraron etiquetas
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">
                            Intenta con otro término de búsqueda.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {filteredTags.map((tag) => {
                            const color = tag.color || '#0284c7';
                            const postsCount = tag.posts_count ?? 0;
                            const pagesCount = tag.pages_count ?? 0;
                            const total = postsCount + pagesCount;

                            return (
                                <Link
                                    key={tag.id}
                                    href={`/tag/${tag.slug}`}
                                    className="group rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="flex items-center justify-between mb-4">
                                            <span
                                                className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm"
                                                style={badgeColors(color)}
                                            >
                                                #{tag.name}
                                            </span>
                                            <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
                                                {total} {total === 1 ? 'item' : 'items'}
                                            </span>
                                        </div>

                                        {tag.description ? (
                                            <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                                                {tag.description}
                                            </p>
                                        ) : (
                                            <p className="text-xs text-slate-600 italic dark:text-slate-400">
                                                Tecnología y contenido indexado.
                                            </p>
                                        )}
                                    </div>

                                    <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                                        <span>📝 {postsCount} posts</span>
                                        {pagesCount > 0 && <span>📄 {pagesCount} pág</span>}
                                        <span className="text-[var(--site-accent-ink,#0369a1)] font-semibold group-hover:underline">
                                            Ver →
                                        </span>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </SiteLayout>
    );
}
