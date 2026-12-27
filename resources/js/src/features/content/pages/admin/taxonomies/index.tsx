import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { 
    FolderTree, 
    Folder, 
    Tag as TagIcon, 
    Plus, 
    Pencil, 
    Trash2, 
    Layers, 
    CornerDownRight, 
    FileText,
    Check,
    Palette
} from 'lucide-react';
import { Button } from 'primereact/button';
import { Column } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Tag } from 'primereact/tag';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { useAtlasLocale } from '@/app/lib/atlas-locale';

export type CategoryRecord = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    parent_id: number | null;
    sort_order: number;
    color: string | null;
    icon: string | null;
    depth?: number;
    hierarchical_name?: string;
    parent?: { id: number; name: string } | null;
    posts_count?: number;
};

export type TagRecord = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    color?: string | null;
    posts_count?: number;
    pages_count?: number;
};

type ParentOption = {
    id: number;
    name: string;
    depth?: number;
};

const COLOR_PALETTE = [
    { name: 'Emerald', hex: '#10b981', bgClass: 'bg-emerald-500' },
    { name: 'Sky', hex: '#0284c7', bgClass: 'bg-sky-600' },
    { name: 'Indigo', hex: '#6366f1', bgClass: 'bg-indigo-500' },
    { name: 'Violet', hex: '#8b5cf6', bgClass: 'bg-violet-500' },
    { name: 'Rose', hex: '#f43f5e', bgClass: 'bg-rose-500' },
    { name: 'Amber', hex: '#f59e0b', bgClass: 'bg-amber-500' },
    { name: 'Slate', hex: '#64748b', bgClass: 'bg-slate-500' },
];

/** Administra las categorías jerárquicas y etiquetas del contenido. */
export default function TaxonomiesIndex({
    categories,
    parentOptions,
    tags,
    metrics,
}: {
    categories: CategoryRecord[];
    parentOptions: ParentOption[];
    tags: TagRecord[];
    metrics?: {
        total_categories: number;
        root_categories: number;
        sub_categories: number;
        total_tags: number;
    };
}) {
    const { t } = useAtlasLocale();

    // Create Category Form
    const createCategoryForm = useForm({
        name: '',
        slug: '',
        description: '',
        parent_id: null as number | null,
        sort_order: 0,
        color: '#0284c7',
    });

    // Edit Category State & Form
    const [editingCategory, setEditingCategory] = useState<CategoryRecord | null>(null);
    const editCategoryForm = useForm({
        name: '',
        slug: '',
        description: '',
        parent_id: null as number | null,
        sort_order: 0,
        color: '#0284c7',
    });

    // Delete Category Modal
    const [deletingCategory, setDeletingCategory] = useState<CategoryRecord | null>(null);

    // Tags Form & Edit State
    const tagForm = useForm({ name: '', slug: '', description: '', color: '#0284c7' });
    const [editingTag, setEditingTag] = useState<TagRecord | null>(null);
    const editTagForm = useForm({ name: '', slug: '', description: '', color: '#0284c7' });

    /** Carga la etiqueta que se va a editar. */
    const openEditTag = (tag: TagRecord) => {
        setEditingTag(tag);
        editTagForm.setData({
            name: tag.name,
            slug: tag.slug,
            description: tag.description ?? '',
            color: tag.color ?? '#0284c7',
        });
    };

    /** Envía los cambios realizados en la etiqueta. */
    const handleUpdateTag = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingTag) return;
        editTagForm.put(`/admin/tags/${editingTag.id}`, {
            preserveScroll: true,
            /** Actualiza la interfaz cuando el servidor confirma la operación. */
            onSuccess: () => setEditingTag(null),
        });
    };

    // Handle Open Edit Category
    const openEditCategory = (cat: CategoryRecord) => {
        setEditingCategory(cat);
        editCategoryForm.setData({
            name: cat.name,
            slug: cat.slug,
            description: cat.description ?? '',
            parent_id: cat.parent_id,
            sort_order: cat.sort_order ?? 0,
            color: cat.color ?? '#0284c7',
        });
    };

    /** Envía la nueva categoría con su configuración jerárquica. */
    const handleCreateCategory = (e: React.FormEvent) => {
        e.preventDefault();
        createCategoryForm.post('/admin/categories', {
            preserveScroll: true,
            /** Limpia el formulario tras confirmar la operación. */
            onSuccess: () => {
                createCategoryForm.reset();
            },
        });
    };

    /** Guarda los cambios de la categoría seleccionada. */
    const handleUpdateCategory = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingCategory) return;
        editCategoryForm.put(`/admin/categories/${editingCategory.id}`, {
            preserveScroll: true,
            /** Actualiza la interfaz cuando el servidor confirma la operación. */
            onSuccess: () => {
                setEditingCategory(null);
            },
        });
    };

    /** Solicita eliminar la categoría elegida. */
    const handleDeleteCategory = () => {
        if (!deletingCategory) return;
        router.delete(`/admin/categories/${deletingCategory.id}`, {
            preserveScroll: true,
            /** Actualiza la interfaz cuando el servidor confirma la operación. */
            onSuccess: () => setDeletingCategory(null),
        });
    };

    // Filter parent options for edit so category cannot choose itself
    const editParentOptions = parentOptions.filter(
        (opt) => !editingCategory || opt.id !== editingCategory.id
    );

    return (
        <>
            <Head title={t('Taxonomías y Categorías', 'Taxonomies and Categories')} />
            <div className="space-y-6">
                {/* Header Banner */}
                <section className="grid gap-4 md:grid-cols-4">
                    <Card className="rounded-3xl border border-border/80 shadow-sm md:col-span-2">
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <FolderTree className="w-4 h-4 text-[var(--site-accent,#0284c7)]" />
                                <p className="text-xs font-semibold uppercase tracking-[0.35em] text-muted-foreground">
                                    {t('Gestión de Contenido', 'Content Hub')}
                                </p>
                            </div>
                            <CardTitle className="text-3xl mt-1">
                                {t('Categorías y Taxonomías', 'Categories & Taxonomies')}
                            </CardTitle>
                            <CardDescription>
                                {t(
                                    'Estructura el contenido con jerarquías anidadas padre/hijo estilo Joomla, colores distintivos y etiquetas para posts.',
                                    'Structure content with Joomla-style nested parent/child hierarchies, custom colors and tags for posts.'
                                )}
                            </CardDescription>
                        </CardHeader>
                    </Card>

                    {/* KPI Metrics */}
                    <Card className="rounded-3xl border border-border/80 shadow-sm md:col-span-2">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base font-semibold">{t('Resumen de Estructura', 'Structure Overview')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                                <div className="rounded-2xl border border-border bg-muted p-3">
                                    <p className="text-xs text-muted-foreground font-medium">{t('Categorías', 'Categories')}</p>
                                    <p className="text-2xl font-bold text-foreground mt-1">{metrics?.total_categories ?? categories.length}</p>
                                </div>
                                <div className="rounded-2xl border border-border bg-accent p-3">
                                    <p className="text-xs text-link font-medium">{t('Raíz', 'Root')}</p>
                                    <p className="mt-1 text-2xl font-bold text-foreground">{metrics?.root_categories ?? 0}</p>
                                </div>
                                <div className="rounded-2xl border border-border bg-accent p-3">
                                    <p className="text-xs font-medium text-link">{t('Subcategorías', 'Subcategories')}</p>
                                    <p className="mt-1 text-2xl font-bold text-foreground">{metrics?.sub_categories ?? 0}</p>
                                </div>
                                <div className="rounded-2xl border border-border bg-muted p-3">
                                    <p className="text-xs text-muted-foreground font-medium">{t('Etiquetas', 'Tags')}</p>
                                    <p className="text-2xl font-bold text-foreground mt-1">{metrics?.total_tags ?? tags.length}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </section>

                {/* Main Content: Categories & Tags */}
                <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
                    {/* Categories Column */}
                    <div className="space-y-6">
                        <Card className="rounded-3xl border border-border/80 shadow-sm">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <div>
                                    <CardTitle className="text-xl flex items-center gap-2">
                                        <Folder className="w-5 h-5 text-[var(--site-accent,#0284c7)]" />
                                        <span>{t('Árbol Jerárquico de Categorías', 'Hierarchical Category Tree')}</span>
                                    </CardTitle>
                                    <CardDescription>
                                        {t('Las categorías con sangría son subcategorías anidadas bajo su respectivo padre.', 'Indented categories are subcategories nested under their parent.')}
                                    </CardDescription>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {/* Create Category Inline Card */}
                                <form onSubmit={handleCreateCategory} className="rounded-2xl border border-border bg-muted/70 p-5 space-y-4">
                                    <div className="flex items-center gap-2 pb-1 border-b border-border">
                                        <Plus className="w-4 h-4 text-muted-foreground" />
                                        <span className="text-sm font-bold text-foreground">{t('Nueva Categoría', 'New Category')}</span>
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-foreground">{t('Nombre *', 'Name *')}</label>
                                            <InputText
                                                value={createCategoryForm.data.name}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    createCategoryForm.setData('name', val);
                                                    if (!createCategoryForm.data.slug || createCategoryForm.data.slug === '') {
                                                        // auto-slug
                                                    }
                                                }}
                                                placeholder={t('Ej. Inteligencia Artificial', 'e.g. Artificial Intelligence')}
                                                className="w-full text-sm"
                                                required
                                            />
                                            {createCategoryForm.errors.name && <p className="text-xs text-danger-text">{createCategoryForm.errors.name}</p>}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-foreground">{t('Slug (opcional)', 'Slug (optional)')}</label>
                                            <InputText
                                                value={createCategoryForm.data.slug}
                                                onChange={(e) => createCategoryForm.setData('slug', e.target.value)}
                                                placeholder="inteligencia-artificial"
                                                className="w-full text-sm font-mono"
                                            />
                                            {createCategoryForm.errors.slug && <p className="text-xs text-danger-text">{createCategoryForm.errors.slug}</p>}
                                        </div>
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-3">
                                        <div className="space-y-1.5 md:col-span-2">
                                            <label className="text-xs font-semibold text-foreground">
                                                {t('Categoría Padre (Jerarquía Joomla)', 'Parent Category (Joomla Hierarchy)')}
                                            </label>
                                            <Dropdown aria-label={t('Selecciona categoría padre', 'Select parent category')}
                                                value={createCategoryForm.data.parent_id}
                                                options={[
                                                    { label: t('— Ninguna (Categoría Raíz / Nivel 1) —', '— None (Root Category / Level 1) —'), value: null },
                                                    ...parentOptions.map((opt) => ({ label: opt.name, value: opt.id })),
                                                ]}
                                                onChange={(e) => createCategoryForm.setData('parent_id', e.value)}
                                                placeholder={t('Selecciona categoría padre', 'Select parent category')}
                                                className="w-full text-sm"
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-foreground">{t('Orden', 'Sort Order')}</label>
                                            <InputNumber aria-label={t('Orden', 'Sort Order')}
                                                value={createCategoryForm.data.sort_order}
                                                onValueChange={(e) => createCategoryForm.setData('sort_order', e.value ?? 0)}
                                                min={0}
                                                className="w-full"
                                                inputClassName="w-full text-sm"
                                            />
                                        </div>
                                    </div>

                                    {/* Color Picker Chips */}
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                            <Palette className="w-3.5 h-3.5 text-muted-foreground" />
                                            <span>{t('Color identificador', 'Identifier Color')}</span>
                                        </label>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {COLOR_PALETTE.map((c) => (
                                                <button
                                                    key={c.hex}
                                                    type="button"
                                                    onClick={() => createCategoryForm.setData('color', c.hex)}
                                                    className={`w-7 h-7 rounded-full flex items-center justify-center transition shadow-sm ${c.bgClass} ${
                                                        createCategoryForm.data.color === c.hex
                                                            ? 'ring-2 ring-offset-2 ring-slate-900 scale-110'
                                                            : 'opacity-80 hover:opacity-100'
                                                    }`}
                                                    title={c.name}
                                                >
                                                    {createCategoryForm.data.color === c.hex && (
                                                        <Check className="w-3.5 h-3.5 text-white" />
                                                    )}
                                                </button>
                                            ))}
                                            <input
                                                type="color" aria-label="Color personalizado"
                                                value={createCategoryForm.data.color ?? '#0284c7'}
                                                onChange={(e) => createCategoryForm.setData('color', e.target.value)}
                                                className="w-7 h-7 rounded-full border border-input cursor-pointer p-0.5"
                                                title={t('Color personalizado', 'Custom Color')}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-foreground">{t('Descripción', 'Description')}</label>
                                        <InputTextarea aria-label={t('Descripción', 'Description')}
                                            value={createCategoryForm.data.description}
                                            onChange={(e) => createCategoryForm.setData('description', e.target.value)}
                                            placeholder={t('Breve resumen para editores y meta descripción SEO...', 'Short summary for editors and SEO meta description...')}
                                            rows={2}
                                            autoResize
                                            className="w-full text-sm"
                                        />
                                    </div>

                                    <Button
                                        label={t('Guardar Categoría', 'Save Category')}
                                        icon="pi pi-plus"
                                        type="submit"
                                        loading={createCategoryForm.processing}
                                        className="w-full rounded-full text-sm font-semibold"
                                    />
                                </form>

                                {/* Hierarchical Categories DataTable */}
                                <DataTable
                                    value={categories}
                                    dataKey="id"
                                    stripedRows
                                    className="rounded-2xl border border-border text-sm overflow-hidden"
                                    emptyMessage={t('No hay categorías registradas.', 'No categories registered yet.')}
                                >
                                    <Column
                                        header={t('Categoría / Jerarquía', 'Category / Hierarchy')}
                                        body={(row: CategoryRecord) => {
                                            const depth = row.depth ?? 0;
                                            return (
                                                <div className="flex items-center gap-2 py-1">
                                                    {depth > 0 && (
                                                        <div
                                                            className="flex items-center text-muted-foreground select-none font-mono"
                                                            style={{ paddingLeft: `${(depth - 1) * 1.25}rem` }}
                                                        >
                                                            <CornerDownRight className="w-4 h-4 text-muted-foreground mr-1" />
                                                        </div>
                                                    )}
                                                    <span
                                                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                                        style={{ backgroundColor: row.color || '#0284c7' }}
                                                    />
                                                    <div>
                                                        <p className={`font-semibold text-foreground ${depth > 0 ? 'text-foreground' : 'text-base font-bold'}`}>
                                                            {row.name}
                                                        </p>
                                                        {row.description && (
                                                            <p className="text-xs text-muted-foreground line-clamp-1 max-w-xs">
                                                                {row.description}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        }}
                                        sortable
                                        field="name"
                                    />

                                    <Column
                                        header="Slug"
                                        body={(row: CategoryRecord) => (
                                            <span className="font-mono text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                                                {row.slug}
                                            </span>
                                        )}
                                    />

                                    <Column
                                        header={t('Padre', 'Parent')}
                                        body={(row: CategoryRecord) =>
                                            row.parent ? (
                                                <Tag
                                                    value={row.parent.name}
                                                    severity="info"
                                                    rounded
                                                    className="text-xs font-normal"
                                                />
                                            ) : (
                                                <span className="text-xs text-muted-foreground italic">
                                                    {t('Raíz', 'Root')}
                                                </span>
                                            )
                                        }
                                    />

                                    <Column
                                        header={t('Posts', 'Posts')}
                                        body={(row: CategoryRecord) => (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-muted text-foreground">
                                                <FileText className="w-3 h-3 text-muted-foreground" />
                                                {row.posts_count ?? 0}
                                            </span>
                                        )}
                                        sortable
                                        field="posts_count"
                                    />

                                    <Column
                                        header={t('Acciones', 'Actions')}
                                        body={(row: CategoryRecord) => (
                                            <div className="flex items-center gap-1.5">
                                                <Button aria-label="Editar"
                                                    icon="pi pi-pencil"
                                                    severity="secondary"
                                                    text
                                                    rounded
                                                    size="small"
                                                    onClick={() => openEditCategory(row)}
                                                    title={t('Editar categoría', 'Edit category')}
                                                />
                                                <Button aria-label="Eliminar"
                                                    icon="pi pi-trash"
                                                    severity="danger"
                                                    text
                                                    rounded
                                                    size="small"
                                                    onClick={() => setDeletingCategory(row)}
                                                    title={t('Eliminar categoría', 'Delete category')}
                                                />
                                            </div>
                                        )}
                                    />
                                </DataTable>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Tags Column */}
                    <div className="space-y-6">
                        <Card className="rounded-3xl border border-border/80 shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-xl flex items-center gap-2">
                                    <TagIcon className="w-5 h-5 text-[var(--site-accent,#0284c7)]" />
                                    <span>{t('Etiquetas Transversales (Tags)', 'Tags')}</span>
                                </CardTitle>
                                <CardDescription>
                                    {t('Etiquetas transversales estilo Joomla para vincular posts, proyectos y páginas bajo conceptos técnicos comunes.', 'Polymorphic tags to link posts, projects and pages under technical concepts.')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        tagForm.post('/admin/tags', {
                                            preserveScroll: true,
                                            /** Limpia el formulario tras confirmar la operación. */
                                            onSuccess: () => tagForm.reset(),
                                        });
                                    }}
                                    className="grid gap-3 rounded-2xl border border-border bg-muted/70 p-4"
                                >
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="space-y-1">
                                            <label className="text-xs font-semibold text-foreground">{t('Nombre de la etiqueta', 'Tag Name')}</label>
                                            <InputText
                                                value={tagForm.data.name}
                                                onChange={(e) => tagForm.setData('name', e.target.value)}
                                                placeholder={t('Ej. Docker, Laravel, Go', 'e.g. Docker, Laravel, Go')}
                                                className="w-full text-sm"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-xs font-semibold text-foreground">{t('Slug (opcional)', 'Slug (optional)')}</label>
                                            <InputText
                                                value={tagForm.data.slug}
                                                onChange={(e) => tagForm.setData('slug', e.target.value)}
                                                placeholder="docker"
                                                className="w-full text-sm font-mono"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                                            <span>{t('Color identificador', 'Badge Color')}</span>
                                            <span className="font-mono text-[11px] text-muted-foreground">{tagForm.data.color}</span>
                                        </label>
                                        <div className="flex items-center gap-2">
                                            {COLOR_PALETTE.map((c) => (
                                                <button
                                                    key={c.hex}
                                                    type="button"
                                                    onClick={() => tagForm.setData('color', c.hex)}
                                                    className={`w-6 h-6 rounded-full transition shadow-sm ${c.bgClass} ${
                                                        tagForm.data.color === c.hex ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'opacity-80 hover:opacity-100'
                                                    }`}
                                                    title={c.name}
                                                />
                                            ))}
                                            <input
                                                type="color" aria-label="Color personalizado"
                                                value={tagForm.data.color ?? '#0284c7'}
                                                onChange={(e) => tagForm.setData('color', e.target.value)}
                                                className="w-7 h-7 rounded-full border border-input cursor-pointer p-0.5"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-foreground">{t('Descripción (opcional)', 'Description (optional)')}</label>
                                        <InputText
                                            value={tagForm.data.description}
                                            onChange={(e) => tagForm.setData('description', e.target.value)}
                                            placeholder={t('Breve explicación de la tecnología o tema', 'Brief technology or topic overview')}
                                            className="w-full text-xs"
                                        />
                                    </div>

                                    <Button
                                        label={t('Agregar Etiqueta', 'Add Tag')}
                                        icon="pi pi-plus"
                                        type="submit"
                                        loading={tagForm.processing}
                                        className="w-full rounded-full text-sm font-semibold mt-1"
                                    />
                                </form>

                                <DataTable
                                    value={tags}
                                    dataKey="id"
                                    paginator
                                    rows={8}
                                    stripedRows
                                    className="rounded-2xl border border-border text-sm overflow-hidden"
                                    emptyMessage={t('No hay etiquetas registradas.', 'No tags registered yet.')}
                                >
                                    <Column
                                        field="name"
                                        header={t('Etiqueta', 'Tag')}
                                        body={(row: TagRecord) => (
                                            <div className="flex flex-col gap-1">
                                                <span
                                                    className="inline-flex w-fit items-center px-2.5 py-1 rounded-full text-xs font-bold text-white shadow-sm"
                                                    style={{ backgroundColor: row.color || '#0284c7' }}
                                                >
                                                    #{row.name}
                                                </span>
                                                {row.description && (
                                                    <span className="text-[11px] text-muted-foreground truncate max-w-[140px]" title={row.description}>
                                                        {row.description}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                        sortable
                                    />
                                    <Column
                                        field="slug"
                                        header="Slug"
                                        body={(row: TagRecord) => (
                                            <code className="text-[11px] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                                {row.slug}
                                            </code>
                                        )}
                                    />
                                    <Column
                                        header={t('Contenidos', 'Contents')}
                                        body={(row: TagRecord) => (
                                            <div className="flex flex-col gap-0.5 text-xs">
                                                <span className="text-foreground font-medium">
                                                    📝 {row.posts_count ?? 0} {row.posts_count === 1 ? 'post' : 'posts'}
                                                </span>
                                                {(row.pages_count ?? 0) > 0 && (
                                                    <span className="text-link font-medium">
                                                        📄 {row.pages_count} {row.pages_count === 1 ? 'página' : 'páginas'}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    />
                                    <Column
                                        header=""
                                        body={(row: TagRecord) => (
                                            <div className="flex items-center gap-1 justify-end">
                                                <a
                                                    href={`/tag/${row.slug}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition"
                                                    title={t('Ver tag en el sitio web', 'View tag on website')}
                                                >
                                                    <span className="text-xs">↗</span>
                                                </a>
                                                <Button aria-label={t('Editar', 'Edit')}
                                                    icon="pi pi-pencil"
                                                    severity="secondary"
                                                    text
                                                    rounded
                                                    size="small"
                                                    onClick={() => openEditTag(row)}
                                                    tooltip={t('Editar', 'Edit')}
                                                />
                                                <Button aria-label={t('Eliminar', 'Delete')}
                                                    icon="pi pi-trash"
                                                    severity="danger"
                                                    text
                                                    rounded
                                                    size="small"
                                                    onClick={() => {
                                                        if (confirm(t('¿Eliminar esta etiqueta?', 'Delete this tag?'))) {
                                                            router.delete(`/admin/tags/${row.id}`, { preserveScroll: true });
                                                        }
                                                    }}
                                                    tooltip={t('Eliminar', 'Delete')}
                                                />
                                            </div>
                                        )}
                                    />
                                </DataTable>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Edit Category Modal Dialog */}
            <Dialog
                header={t('Editar Categoría', 'Edit Category')}
                visible={!!editingCategory}
                onHide={() => setEditingCategory(null)}
                className="w-full max-w-xl mx-4"
            >
                {editingCategory && (
                    <form onSubmit={handleUpdateCategory} className="space-y-4 pt-2">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-foreground">{t('Nombre *', 'Name *')}</label>
                                <InputText
                                    value={editCategoryForm.data.name}
                                    onChange={(e) => editCategoryForm.setData('name', e.target.value)}
                                    className="w-full text-sm"
                                    required
                                />
                                {editCategoryForm.errors.name && <p className="text-xs text-danger-text">{editCategoryForm.errors.name}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-foreground">{t('Slug *', 'Slug *')}</label>
                                <InputText
                                    value={editCategoryForm.data.slug}
                                    onChange={(e) => editCategoryForm.setData('slug', e.target.value)}
                                    className="w-full text-sm font-mono"
                                    required
                                />
                                {editCategoryForm.errors.slug && <p className="text-xs text-danger-text">{editCategoryForm.errors.slug}</p>}
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5 sm:col-span-2">
                                <label className="text-xs font-semibold text-foreground">
                                    {t('Categoría Padre (Joomla)', 'Parent Category (Joomla)')}
                                </label>
                                <Dropdown aria-label={t('Categoría Padre (Joomla)', 'Parent Category (Joomla)')}
                                    value={editCategoryForm.data.parent_id}
                                    options={[
                                        { label: t('— Ninguna (Categoría Raíz) —', '— None (Root Category) —'), value: null },
                                        ...editParentOptions.map((opt) => ({ label: opt.name, value: opt.id })),
                                    ]}
                                    onChange={(e) => editCategoryForm.setData('parent_id', e.value)}
                                    className="w-full text-sm"
                                />
                                {editCategoryForm.errors.parent_id && <p className="text-xs text-danger-text">{editCategoryForm.errors.parent_id}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-foreground">{t('Orden', 'Sort Order')}</label>
                                <InputNumber aria-label={t('Orden', 'Sort Order')}
                                    value={editCategoryForm.data.sort_order}
                                    onValueChange={(e) => editCategoryForm.setData('sort_order', e.value ?? 0)}
                                    min={0}
                                    className="w-full"
                                    inputClassName="w-full text-sm"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                <Palette className="w-3.5 h-3.5 text-muted-foreground" />
                                <span>{t('Color identificador', 'Identifier Color')}</span>
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                                {COLOR_PALETTE.map((c) => (
                                    <button
                                        key={c.hex}
                                        type="button"
                                        onClick={() => editCategoryForm.setData('color', c.hex)}
                                        className={`w-7 h-7 rounded-full flex items-center justify-center transition shadow-sm ${c.bgClass} ${
                                            editCategoryForm.data.color === c.hex
                                                ? 'ring-2 ring-offset-2 ring-slate-900 scale-110'
                                                : 'opacity-80 hover:opacity-100'
                                        }`}
                                        title={c.name}
                                    >
                                        {editCategoryForm.data.color === c.hex && (
                                            <Check className="w-3.5 h-3.5 text-white" />
                                        )}
                                    </button>
                                ))}
                                <input
                                    type="color" aria-label="Color personalizado"
                                    value={editCategoryForm.data.color ?? '#0284c7'}
                                    onChange={(e) => editCategoryForm.setData('color', e.target.value)}
                                    className="w-7 h-7 rounded-full border border-input cursor-pointer p-0.5"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">{t('Descripción', 'Description')}</label>
                            <InputTextarea aria-label={t('Descripción', 'Description')}
                                value={editCategoryForm.data.description}
                                onChange={(e) => editCategoryForm.setData('description', e.target.value)}
                                rows={3}
                                autoResize
                                className="w-full text-sm"
                            />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
                            <Button
                                label={t('Cancelar', 'Cancel')}
                                severity="secondary"
                                text
                                type="button"
                                onClick={() => setEditingCategory(null)}
                            />
                            <Button
                                label={t('Guardar Cambios', 'Save Changes')}
                                icon="pi pi-check"
                                type="submit"
                                loading={editCategoryForm.processing}
                                className="rounded-full"
                            />
                        </div>
                    </form>
                )}
            </Dialog>

            {/* Delete Category Confirmation Dialog */}
            <Dialog
                header={t('Eliminar Categoría', 'Delete Category')}
                visible={!!deletingCategory}
                onHide={() => setDeletingCategory(null)}
                className="w-full max-w-md mx-4"
            >
                {deletingCategory && (
                    <div className="space-y-4 pt-2">
                        <p className="text-sm text-foreground">
                            {t(
                                `¿Estás seguro de que deseas eliminar la categoría "${deletingCategory.name}"?`,
                                `Are you sure you want to delete category "${deletingCategory.name}"?`
                            )}
                        </p>
                        {deletingCategory.posts_count ? (
                            <div className="rounded-xl border border-amber-200 bg-warning-surface p-3 text-xs text-warning-text">
                                {t(
                                    `Esta categoría tiene ${deletingCategory.posts_count} post(s) asociados. Los posts no se eliminarán, pero perderán esta categoría.`,
                                    `This category has ${deletingCategory.posts_count} post(s) associated. Posts will not be deleted, but will lose this category.`
                                )}
                            </div>
                        ) : null}
                        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
                            <Button
                                label={t('Cancelar', 'Cancel')}
                                severity="secondary"
                                text
                                onClick={() => setDeletingCategory(null)}
                            />
                            <Button
                                label={t('Eliminar', 'Delete')}
                                icon="pi pi-trash"
                                severity="danger"
                                onClick={handleDeleteCategory}
                                className="rounded-full"
                            />
                        </div>
                    </div>
                )}
            </Dialog>

            {/* Edit Tag Dialog */}
            <Dialog
                header={t('Editar Etiqueta', 'Edit Tag')}
                visible={!!editingTag}
                onHide={() => setEditingTag(null)}
                className="w-full max-w-md mx-4"
            >
                {editingTag && (
                    <form onSubmit={handleUpdateTag} className="space-y-4 pt-2">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">{t('Nombre *', 'Name *')}</label>
                            <InputText
                                value={editTagForm.data.name}
                                onChange={(e) => editTagForm.setData('name', e.target.value)}
                                className="w-full text-sm"
                                required
                            />
                            {editTagForm.errors.name && <p className="text-xs text-danger-text">{editTagForm.errors.name}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">{t('Slug *', 'Slug *')}</label>
                            <InputText
                                value={editTagForm.data.slug}
                                onChange={(e) => editTagForm.setData('slug', e.target.value)}
                                className="w-full text-sm font-mono"
                                required
                            />
                            {editTagForm.errors.slug && <p className="text-xs text-danger-text">{editTagForm.errors.slug}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                                <span>{t('Color identificador', 'Badge Color')}</span>
                                <span className="font-mono text-[11px] text-muted-foreground">{editTagForm.data.color}</span>
                            </label>
                            <div className="flex items-center gap-2">
                                {COLOR_PALETTE.map((c) => (
                                    <button
                                        key={c.hex}
                                        type="button"
                                        onClick={() => editTagForm.setData('color', c.hex)}
                                        className={`w-6 h-6 rounded-full transition shadow-sm ${c.bgClass} ${
                                            editTagForm.data.color === c.hex ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'opacity-80 hover:opacity-100'
                                        }`}
                                        title={c.name}
                                    />
                                ))}
                                <input
                                    type="color" aria-label="Color personalizado"
                                    value={editTagForm.data.color ?? '#0284c7'}
                                    onChange={(e) => editTagForm.setData('color', e.target.value)}
                                    className="w-7 h-7 rounded-full border border-input cursor-pointer p-0.5"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">{t('Descripción', 'Description')}</label>
                            <InputTextarea aria-label={t('Descripción', 'Description')}
                                value={editTagForm.data.description}
                                onChange={(e) => editTagForm.setData('description', e.target.value)}
                                rows={2}
                                autoResize
                                className="w-full text-sm"
                            />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
                            <Button
                                label={t('Cancelar', 'Cancel')}
                                severity="secondary"
                                text
                                type="button"
                                onClick={() => setEditingTag(null)}
                            />
                            <Button
                                label={t('Guardar Cambios', 'Save Changes')}
                                icon="pi pi-check"
                                type="submit"
                                loading={editTagForm.processing}
                                className="rounded-full"
                            />
                        </div>
                    </form>
                )}
            </Dialog>
        </>
    );
}
