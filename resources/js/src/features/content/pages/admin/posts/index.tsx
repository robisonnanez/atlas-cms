import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { useAtlasLocale } from '@/app/lib/atlas-locale';
import { Head, Link, router } from '@inertiajs/react';
import {
    Clock,
    Eye,
    FileText,
    FolderTree,
    Globe,
    PenSquare,
    Search,
    Sparkles,
    Star,
    Trash2,
} from 'lucide-react';
import { Button } from 'primereact/button';
import { Column } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { InputText } from 'primereact/inputtext';
import { Tag } from 'primereact/tag';
import { useState } from 'react';

type PostRecord = {
    id: number;
    title: string;
    slug: string;
    status: string;
    is_featured?: boolean;
    views_count?: number;
    published_at?: string | null;
    expires_at?: string | null;
    author?: { id: number; name: string } | null;
    primary_category?: { id: number; name: string } | null;
};

type PostsIndexProps = {
    posts: PostRecord[];
    counts: {
        all: number;
        published: number;
        draft: number;
        featured: number;
    };
    filters: {
        status?: string | null;
        featured?: string | null;
        search?: string | null;
    };
};

/** Asocia el estado editorial con el color de la etiqueta de estado. */
function statusSeverity(status: string): 'success' | 'warning' | 'info' | 'danger' | 'secondary' {
    if (status === 'published') return 'success';
    if (status === 'draft') return 'warning';
    if (status === 'scheduled') return 'info';
    return 'secondary';
}

/** Convierte el estado guardado en el texto que muestra el listado. */
function statusLabel(status: string): string {
    if (status === 'published') return 'Publicado';
    if (status === 'draft') return 'Borrador';
    if (status === 'scheduled') return 'Programado';
    return status;
}

/** Presenta el listado editorial con búsqueda, estados y acciones de publicación. */
export default function PostsIndex({ posts, counts, filters }: PostsIndexProps) {
    const { t } = useAtlasLocale();
    const [searchTerm, setSearchTerm] = useState(filters.search ?? '');

    /** Aplica la búsqueda al listado de entradas. */
    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/posts',
            {
                ...filters,
                search: searchTerm || undefined,
            },
            { preserveState: true }
        );
    };

    /** Actualiza el filtro de estado según la pestaña elegida. */
    const handleTabFilter = (status?: string | null, featured?: string | null) => {
        router.get(
            '/admin/posts',
            {
                status: status || undefined,
                featured: featured || undefined,
                search: searchTerm || undefined,
            },
            { preserveState: true }
        );
    };

    /** Solicita cambiar la marca de destacado de la entrada. */
    const toggleFeatured = (post: PostRecord) => {
        router.post(
            `/admin/posts/${post.id}/toggle-featured`,
            {},
            { preserveScroll: true }
        );
    };

    const currentTab = filters.featured === '1' ? 'featured' : filters.status ?? 'all';

    return (
        <>
            <Head title="Gestión de Posts" />

            <div className="space-y-6">
                {/* Header Section */}
                <section className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <span className="inline-flex size-7 items-center justify-center rounded-xl bg-accent text-link">
                                    <Sparkles className="size-4" />
                                </span>
                                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Módulo Editorial Atlas</p>
                            </div>
                            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Gestión de Posts</h1>
                            <p className="max-w-2xl text-sm text-muted-foreground">
                                Escribe, categoriza, fija posts destacados en portada y supervisa las lecturas de tus publicaciones.
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <Link
                                href="/admin/posts/create"
                                className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                            >
                                <PenSquare className="size-4" />
                                Nuevo post
                            </Link>
                        </div>
                    </div>

                    {/* KPI Stats Cards */}
                    <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border pt-5 md:grid-cols-4">
                        <div
                            onClick={() => handleTabFilter(null, null)}
                            className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                                currentTab === 'all'
                                    ? 'border-slate-950 bg-muted ring-2 ring-slate-950'
                                    : 'border-border hover:border-input hover:bg-muted/50'
                            }`}
                        >
                            <span className="text-xs font-medium text-muted-foreground">Total posts</span>
                            <p className="mt-1 text-2xl font-bold text-foreground">{counts.all}</p>
                        </div>

                        <div
                            onClick={() => handleTabFilter('published', null)}
                            className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                                currentTab === 'published'
                                    ? 'border-emerald-600 bg-success-surface/50 ring-2 ring-emerald-600'
                                    : 'border-border hover:border-input hover:bg-muted/50'
                            }`}
                        >
                            <span className="text-xs font-medium text-success-text">Publicados</span>
                            <p className="mt-1 text-2xl font-bold text-success-text">{counts.published}</p>
                        </div>

                        <div
                            onClick={() => handleTabFilter('draft', null)}
                            className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                                currentTab === 'draft'
                                    ? 'border-amber-600 bg-warning-surface/50 ring-2 ring-amber-600'
                                    : 'border-border hover:border-input hover:bg-muted/50'
                            }`}
                        >
                            <span className="text-xs font-medium text-warning-text">Borradores</span>
                            <p className="mt-1 text-2xl font-bold text-warning-text">{counts.draft}</p>
                        </div>

                        <div
                            onClick={() => handleTabFilter(null, '1')}
                            className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                                currentTab === 'featured'
                                    ? 'border-sky-600 bg-accent/50 ring-2 ring-sky-600'
                                    : 'border-border hover:border-input hover:bg-muted/50'
                            }`}
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-link">Destacados</span>
                                <Star className="size-3.5 fill-amber-400 text-warning-text" />
                            </div>
                            <p className="mt-1 text-2xl font-bold text-link">{counts.featured}</p>
                        </div>
                    </div>
                </section>

                {/* Main Content Table Card */}
                <Card className="rounded-3xl border border-border/80 shadow-sm">
                    <CardHeader className="flex flex-col gap-4 border-b border-border sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => handleTabFilter(null, null)}
                                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                                    currentTab === 'all'
                                        ? 'bg-slate-950 text-white'
                                        : 'bg-muted text-muted-foreground hover:bg-accent'
                                }`}
                            >
                                Todos ({counts.all})
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTabFilter('published', null)}
                                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                                    currentTab === 'published'
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-muted text-muted-foreground hover:bg-accent'
                                }`}
                            >
                                Publicados ({counts.published})
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTabFilter('draft', null)}
                                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                                    currentTab === 'draft'
                                        ? 'bg-amber-600 text-white'
                                        : 'bg-muted text-muted-foreground hover:bg-accent'
                                }`}
                            >
                                Borradores ({counts.draft})
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTabFilter(null, '1')}
                                className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                                    currentTab === 'featured'
                                        ? 'bg-sky-600 text-white'
                                        : 'bg-muted text-muted-foreground hover:bg-accent'
                                }`}
                            >
                                <Star className="size-3 fill-amber-400 text-warning-text" />
                                Destacados ({counts.featured})
                            </button>
                        </div>

                        {/* Search Bar */}
                        <form onSubmit={handleSearch} className="flex items-center gap-2">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                <InputText
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Buscar posts..."
                                    className="h-9 w-48 pl-8 text-xs sm:w-60"
                                />
                            </div>
                            <Button label="Buscar" type="submit" size="small" outlined className="rounded-xl px-3 text-xs" />
                        </form>
                    </CardHeader>

                    <CardContent className="p-0">
                        <DataTable
                            value={posts}
                            dataKey="id"
                            paginator
                            rows={10}
                            rowsPerPageOptions={[10, 20, 50]}
                            stripedRows
                            emptyMessage="No se encontraron posts en este criterio."
                            className="border-none"
                        >
                            {/* Featured Star Column */}
                            <Column
                                header="⭐"
                                body={(row: PostRecord) => (
                                    <button
                                        type="button"
                                        onClick={() => toggleFeatured(row)}
                                        title={row.is_featured ? 'Post destacado (clic para desmarcar)' : 'Marcar como destacado'}
                                        className="inline-flex size-8 items-center justify-center rounded-lg transition hover:bg-muted"
                                    >
                                        <Star
                                            className={`size-4.5 transition ${
                                                row.is_featured
                                                    ? 'fill-amber-400 text-warning-text scale-110'
                                                    : 'text-slate-300 hover:text-amber-400'
                                            }`}
                                        />
                                    </button>
                                )}
                                style={{ width: '50px', textAlign: 'center' }}
                            />

                            {/* Title & Slug */}
                            <Column
                                header="Título & Slug"
                                body={(row: PostRecord) => (
                                    <div className="py-1">
                                        <Link
                                            href={`/admin/posts/${row.id}/edit`}
                                            className="font-semibold text-foreground transition hover:text-link"
                                        >
                                            {row.title}
                                        </Link>
                                        <p className="font-mono text-xs text-muted-foreground">/{row.slug}</p>
                                    </div>
                                )}
                                sortable
                                field="title"
                            />

                            {/* Category */}
                            <Column
                                header="Categoría"
                                body={(row: PostRecord) => (
                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <FolderTree className="size-3 text-muted-foreground" />
                                        <span>{row.primary_category?.name || 'General'}</span>
                                    </div>
                                )}
                            />

                            {/* Status */}
                            <Column
                                header="Estado"
                                body={(row: PostRecord) => (
                                    <Tag
                                        value={statusLabel(row.status)}
                                        severity={statusSeverity(row.status)}
                                        rounded
                                        className="text-[11px]"
                                    />
                                )}
                                sortable
                                field="status"
                                style={{ width: '120px' }}
                            />

                            {/* Hits / Views */}
                            <Column
                                header="Lecturas"
                                body={(row: PostRecord) => (
                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Eye className="size-3.5 text-muted-foreground" />
                                        <span className="font-medium text-foreground">{row.views_count ?? 0}</span>
                                    </div>
                                )}
                                sortable
                                field="views_count"
                                style={{ width: '110px' }}
                            />

                            {/* Publication Date */}
                            <Column
                                header="Publicado"
                                body={(row: PostRecord) => (
                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Clock className="size-3 text-muted-foreground" />
                                        <span>
                                            {row.published_at
                                                ? new Date(row.published_at).toLocaleDateString()
                                                : '—'}
                                        </span>
                                    </div>
                                )}
                                sortable
                                field="published_at"
                                style={{ width: '130px' }}
                            />

                            {/* Actions */}
                            <Column
                                header="Acciones"
                                body={(row: PostRecord) => (
                                    <div className="flex items-center gap-1">
                                        {row.status === 'published' && (
                                            <a
                                                href={`/blog/${row.slug}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                title="Ver post público"
                                                className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
                                            >
                                                <Globe className="size-3.5" />
                                            </a>
                                        )}
                                        <Button aria-label="Editar"
                                            icon="pi pi-pencil"
                                            text
                                            rounded
                                            size="small"
                                            onClick={() => router.visit(`/admin/posts/${row.id}/edit`)}
                                            title="Editar post"
                                        />
                                        <Button aria-label="Eliminar"
                                            icon="pi pi-trash"
                                            severity="danger"
                                            text
                                            rounded
                                            size="small"
                                            onClick={() => {
                                                if (window.confirm(`¿Eliminar el post "${row.title}"?`)) {
                                                    router.delete(`/admin/posts/${row.id}`);
                                                }
                                            }}
                                            title="Eliminar post"
                                        />
                                    </div>
                                )}
                                style={{ width: '130px' }}
                            />
                        </DataTable>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
