import CustomFieldsEditor, { type CustomFieldDefinition } from '@/features/content/components/custom-fields-editor';
import RevisionDiffDialog, { type PostRevisionItem } from '@/features/content/components/revision-diff-dialog';
import BlockEditor from '@/features/content/components/block-editor';
import LocalDraftNotice from '@/features/content/components/local-draft-notice';
import { hasEditorialDraftFields, useEditorialDraft, useEditorialDraftKey } from '@/features/content/lib/use-editorial-draft';
import type { AtlasBlock, AtlasLatestPostPreview, AtlasMediaAsset, AtlasMediaDirectory } from '@/features/content/types/atlas-content';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { FormErrors } from '@/shared/ui/form-errors';
import {
    Calendar,
    Clock,
    Eye,
    GitCompare,
    Globe,
    History,
    ImageIcon,
    PenSquare,
    RotateCcw,
    Save,
    Sparkles,
    Star,
} from 'lucide-react';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Dropdown } from 'primereact/dropdown';
import { InputSwitch } from 'primereact/inputswitch';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { MultiSelect } from 'primereact/multiselect';
import { useCallback, useMemo, useState } from 'react';

type Option = { id: number; name: string };

type PostFormProps = {
    post: null | {
        id: number;
        title: string;
        slug: string;
        status: string;
        is_featured?: boolean;
        views_count?: number;
        intro_image_url?: string | null;
        excerpt: string | null;
        content_json: AtlasBlock[] | null;
        seo_title: string | null;
        seo_description: string | null;
        primary_category_id: number | null;
        published_at?: string | null;
        expires_at?: string | null;
        categories?: Array<{ id: number }>;
        tags?: Array<{ id: number }>;
        custom_fields?: Record<string, any>;
    };
    categories: Option[];
    tags: Option[];
    revisions?: PostRevisionItem[];
    editorMedia: { directories: AtlasMediaDirectory[]; assets: AtlasMediaAsset[] };
    latestPostsPreview: AtlasLatestPostPreview[];
    availableCustomFields?: CustomFieldDefinition[];
};

function postFormData(post: PostFormProps['post']) {
    return {
        title: post?.title ?? '',
        slug: post?.slug ?? '',
        status: post?.status ?? 'draft',
        is_featured: post?.is_featured ?? false,
        intro_image_url: post?.intro_image_url ?? '',
        published_at: post?.published_at ?? '',
        expires_at: post?.expires_at ?? '',
        excerpt: post?.excerpt ?? '',
        seo_title: post?.seo_title ?? '',
        seo_description: post?.seo_description ?? '',
        primary_category_id: post?.primary_category_id ?? '',
        category_ids: post?.categories?.map((c) => c.id) ?? [],
        tag_ids: post?.tags?.map((t) => t.id) ?? [],
        custom_fields: post?.custom_fields ?? {},
        version_note: '',
        content_json: post?.content_json ?? [],
    };
}

type PostFormData = ReturnType<typeof postFormData>;

function isPostDraft(value: unknown): value is PostFormData {
    if (!hasEditorialDraftFields(value)) {
        return false;
    }

    const data = value as Partial<PostFormData>;
    return (
        [data.intro_image_url, data.published_at, data.expires_at, data.version_note].every((field) => typeof field === 'string') &&
        typeof data.is_featured === 'boolean' &&
        (data.primary_category_id === '' || typeof data.primary_category_id === 'number') &&
        Array.isArray(data.category_ids) && data.category_ids.every((id) => typeof id === 'number')
    );
}

export default function PostForm(props: PostFormProps) {
    const storageKey = useEditorialDraftKey('post', props.post?.id);
    return <PostFormEditor key={storageKey ?? props.post?.id ?? 'new'} storageKey={storageKey} {...props} />;
}

/** Edita una entrada, su publicación y taxonomías, y permite consultar sus revisiones. */
function PostFormEditor({
    post,
    categories,
    tags,
    revisions = [],
    editorMedia,
    latestPostsPreview,
    availableCustomFields = [],
    storageKey,
}: PostFormProps & { storageKey: string | null }) {
    const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
    const [diffModalOpen, setDiffModalOpen] = useState(false);
    const [selectedRevisionForDiff, setSelectedRevisionForDiff] = useState<PostRevisionItem | null>(null);

    const [serverData, setServerData] = useState(() => postFormData(post));
    const { content_json: serverBlocks, ...serverFields } = serverData;
    const [blocks, setBlocks] = useState(serverBlocks);
    const form = useForm(serverFields);
    const { setData } = form;
    const draftData = useMemo(() => ({ ...form.data, content_json: blocks }), [form.data, blocks]);

    const applyData = useCallback(({ content_json, ...fields }: PostFormData) => {
        setData(fields);
        setBlocks(content_json);
    }, [setData]);
    const { draftStatus, lastSavedAt, clearSavedDraft, applyRestoredRevision } = useEditorialDraft(storageKey, draftData, serverData, applyData, isPostDraft);

    /** Asigna el recurso elegido como imagen de portada y cierra el selector. */
    const handleSelectMedia = (url: string) => {
        form.setData('intro_image_url', url);
        setMediaPickerOpen(false);
    };

    return (
        <>
            <Head title={post ? `Editar: ${post.title}` : 'Crear nuevo post'} />

            <form
                className="space-y-6"
                aria-busy={form.processing}
                onSubmit={(event) => {
                    event.preventDefault();
                    form.transform((data) => ({ ...data, content_json: blocks }));
                    const options = {
                        onSuccess: () => {
                            clearSavedDraft();
                            setServerData(draftData);
                        },
                    };
                    if (post) {
                        form.put(`/admin/posts/${post.id}`, options);
                        return;
                    }
                    form.post('/admin/posts', options);
                }}
            >
                <FormErrors errors={form.errors} />
                <LocalDraftNotice
                    status={draftStatus}
                    lastSavedAt={lastSavedAt}
                    disabled={form.processing}
                    onDiscard={() => {
                        applyData(serverData);
                        form.clearErrors();
                    }}
                />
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
                            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                                {post ? 'Editar Post' : 'Nuevo Post'}
                            </h1>
                            <p className="max-w-2xl text-sm text-muted-foreground">
                                Redacta contenido, asigna imagen de portada, vigencia y fija el post como destacado.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            {post && (
                                <div className="hidden md:flex items-center gap-2 rounded-full border border-border bg-muted px-3.5 py-1.5 text-xs shadow-xs">
                                    <GitCompare className="size-3.5 text-muted-foreground" />
                                    <input
                                        type="text"
                                        value={form.data.version_note}
                                        onChange={(e) => form.setData('version_note', e.target.value)}
                                        placeholder="Nota de versión (ej: Corregida intro)"
                                        className="border-none bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none w-48"
                                    />
                                </div>
                            )}
                            {post && post.status === 'published' && (
                                <a
                                    href={`/blog/${post.slug}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-2 rounded-full border border-input bg-card px-4 py-2.5 text-xs font-semibold text-foreground transition hover:bg-muted shadow-sm"
                                >
                                    <Globe className="size-3.5" />
                                    Ver en web
                                </a>
                            )}
                            <Link
                                href="/admin/posts"
                                className="inline-flex items-center justify-center rounded-full border border-input bg-card px-5 py-2.5 text-xs font-semibold text-foreground transition hover:bg-muted shadow-sm"
                            >
                                Cancelar
                            </Link>
                            <Button
                                label={form.processing ? 'Guardando...' : post ? 'Actualizar post' : 'Publicar post'}
                                icon="pi pi-save"
                                type="submit"
                                loading={form.processing}
                                className="rounded-full px-6 shadow-sm"
                            />
                        </div>
                    </div>
                </section>

                <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
                    {/* Left Column: Content, Excerpt, Custom Fields */}
                    <div className="space-y-6">
                        {/* Title, Slug & Intro */}
                        <div className="space-y-5 rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                            <label className="block space-y-2">
                                <span className="text-sm font-semibold text-foreground">Título del post</span>
                                <InputText
                                    value={form.data.title}
                                    onChange={(e) => form.setData('title', e.target.value)}
                                    placeholder="Ej: Nuevas capacidades y arquitectura en Atlas CMS"
                                    className="w-full text-base font-medium"
                                />
                            </label>

                            <label className="block space-y-2">
                                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Slug (URL amigable)</span>
                                <div className="flex items-center rounded-2xl border border-border bg-muted px-3">
                                    <span className="font-mono text-xs text-muted-foreground">/blog/</span>
                                    <input
                                        type="text"
                                        value={form.data.slug}
                                        onChange={(e) => form.setData('slug', e.target.value)}
                                        placeholder="nuevas-capacidades-atlas-cms"
                                        className="w-full border-none bg-transparent py-2 font-mono text-xs text-foreground focus:outline-none"
                                    />
                                </div>
                            </label>

                            <label className="block space-y-2">
                                <span className="text-sm font-semibold text-foreground">Extracto / Resumen de portada (Lead text)</span>
                                <InputTextarea aria-label="Extracto / Resumen de portada (Lead text)"
                                    value={form.data.excerpt}
                                    onChange={(e) => form.setData('excerpt', e.target.value)}
                                    rows={3}
                                    autoResize
                                    placeholder="Breve párrafo introductorio que aparecerá en las tarjetas de listado del blog y en redes sociales."
                                    className="w-full text-sm leading-relaxed"
                                />
                            </label>
                        </div>

                        {/* Editor de Bloques */}
                        <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                            <div className="mb-4">
                                <h2 className="text-base font-semibold text-foreground">Cuerpo del post</h2>
                                <p className="text-xs text-muted-foreground">Diseña el contenido utilizando el editor de bloques Atlas.</p>
                            </div>
                            <BlockEditor
                                value={blocks}
                                onChange={setBlocks}
                                directories={editorMedia.directories}
                                mediaAssets={editorMedia.assets}
                                latestPostsPreview={latestPostsPreview}
                            />
                        </div>

                        {/* Custom Fields */}
                        {availableCustomFields && availableCustomFields.length > 0 && (
                            <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                                <CustomFieldsEditor
                                    fields={availableCustomFields}
                                    values={form.data.custom_fields}
                                    onChange={(slug, value) => {
                                        form.setData('custom_fields', {
                                            ...form.data.custom_fields,
                                            [slug]: value,
                                        });
                                    }}
                                />
                            </div>
                        )}
                    </div>

                    {/* Right Column: Publishing, Featured, Category, Images, SEO, Revisions */}
                    <div className="space-y-6">
                        {/* Featured Post Card (Joomla Style) */}
                        <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                            <div className="flex items-center justify-between">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-1.5">
                                        <Star className={`size-4 ${form.data.is_featured ? 'fill-amber-400 text-warning-text' : 'text-muted-foreground'}`} />
                                        <h3 className="text-sm font-bold text-foreground">Post Destacado</h3>
                                    </div>
                                    <p className="text-xs text-muted-foreground">Fija este post en el carrusel de portada y módulos destacados.</p>
                                </div>
                                <InputSwitch
                                    aria-label="Entrada destacada"
                                    checked={form.data.is_featured}
                                    onChange={(e) => form.setData('is_featured', Boolean(e.value))}
                                />
                            </div>
                        </div>

                        {/* Estado & Categorías */}
                        <div className="space-y-4 rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                            <h3 className="text-sm font-bold text-foreground border-b border-border pb-3">Publicación & Categorías</h3>

                            <label className="block space-y-2">
                                <span className="text-xs font-semibold text-foreground">Estado</span>
                                <Dropdown aria-label="Estado"
                                    value={form.data.status}
                                    options={[
                                        { label: 'Borrador', value: 'draft' },
                                        { label: 'Publicado', value: 'published' },
                                        { label: 'Programado', value: 'scheduled' },
                                    ]}
                                    onChange={(e) => form.setData('status', e.value)}
                                    className="w-full"
                                />
                            </label>

                            <label className="block space-y-2">
                                <span className="text-xs font-semibold text-foreground">Categoría principal</span>
                                <Dropdown aria-label="Categoría principal"
                                    value={form.data.primary_category_id}
                                    options={categories.map((c) => ({ label: c.name, value: c.id }))}
                                    onChange={(e) => form.setData('primary_category_id', e.value ?? '')}
                                    placeholder="Selecciona una categoría"
                                    showClear
                                    className="w-full"
                                />
                            </label>

                            <label className="block space-y-2">
                                <span className="text-xs font-semibold text-foreground">Categorías secundarias</span>
                                <MultiSelect aria-label="Categorías secundarias"
                                    value={form.data.category_ids}
                                    options={categories.map((c) => ({ label: c.name, value: c.id }))}
                                    onChange={(e) => form.setData('category_ids', e.value)}
                                    placeholder="Elige categorías"
                                    display="chip"
                                    className="w-full"
                                />
                            </label>

                            <label className="block space-y-2">
                                <span className="text-xs font-semibold text-foreground">Etiquetas (Tags)</span>
                                <MultiSelect aria-label="Etiquetas (Tags)"
                                    value={form.data.tag_ids}
                                    options={tags.map((t) => ({ label: t.name, value: t.id }))}
                                    onChange={(e) => form.setData('tag_ids', e.value)}
                                    placeholder="Elige etiquetas"
                                    display="chip"
                                    className="w-full"
                                />
                            </label>
                        </div>

                        {/* Imagen de Portada / Introducción */}
                        <div className="space-y-4 rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                            <div className="flex items-center justify-between border-b border-border pb-3">
                                <div>
                                    <h3 className="text-sm font-bold text-foreground">Imagen de Portada / Intro</h3>
                                    <p className="text-xs text-muted-foreground">Para tarjetas, vista previa de blog y redes sociales.</p>
                                </div>
                                <Button
                                    icon="pi pi-images"
                                    label="Biblioteca"
                                    size="small"
                                    outlined
                                    type="button"
                                    onClick={() => setMediaPickerOpen(true)}
                                    className="rounded-xl text-xs"
                                />
                            </div>

                            {form.data.intro_image_url ? (
                                <div className="space-y-2">
                                    <div className="relative overflow-hidden rounded-2xl border border-border bg-muted">
                                        <img
                                            src={form.data.intro_image_url}
                                            alt="Portada del post"
                                            className="h-40 w-full object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => form.setData('intro_image_url', '')}
                                            className="absolute right-2 top-2 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur hover:bg-rose-600"
                                        >
                                            Quitar
                                        </button>
                                    </div>
                                    <InputText
                                        value={form.data.intro_image_url}
                                        onChange={(e) => form.setData('intro_image_url', e.target.value)}
                                        placeholder="URL de imagen"
                                        className="w-full text-xs font-mono"
                                    />
                                </div>
                            ) : (
                                <div
                                    onClick={() => setMediaPickerOpen(true)}
                                    className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-input bg-muted/70 p-6 text-center transition hover:border-slate-400 hover:bg-muted/50"
                                >
                                    <ImageIcon className="size-8 text-muted-foreground mb-1" />
                                    <p className="text-xs font-semibold text-foreground">Seleccionar imagen de portada</p>
                                    <p className="text-[11px] text-muted-foreground">Elige desde tu biblioteca de medios o pega una URL</p>
                                </div>
                            )}
                        </div>

                        {/* Vigencia y Fechas (Joomla publish_up / publish_down) */}
                        <div className="space-y-4 rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                            <h3 className="text-sm font-bold text-foreground border-b border-border pb-3">Vigencia & Calendario</h3>

                            <label className="block space-y-1.5">
                                <span className="text-xs font-semibold text-foreground">Fecha de publicación (Inicio)</span>
                                <input
                                    type="datetime-local"
                                    value={form.data.published_at ?? ''}
                                    onChange={(e) => form.setData('published_at', e.target.value)}
                                    className="w-full rounded-xl border border-input p-2.5 text-xs text-foreground"
                                />
                            </label>

                            <label className="block space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-foreground">Fecha de caducidad (Opcional)</span>
                                    <span className="text-[10px] text-muted-foreground">Joomla publish_down</span>
                                </div>
                                <input
                                    type="datetime-local"
                                    value={form.data.expires_at ?? ''}
                                    onChange={(e) => form.setData('expires_at', e.target.value)}
                                    className="w-full rounded-xl border border-input p-2.5 text-xs text-foreground"
                                />
                                <p className="text-[11px] text-muted-foreground">
                                    Al llegar a esta fecha, el post dejará de mostrarse automáticamente a los visitantes.
                                </p>
                            </label>
                        </div>

                        {/* Métricas del Post (Si ya existe) */}
                        {post && (
                            <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                                <h3 className="text-sm font-bold text-foreground border-b border-border pb-3">Métricas de lectura</h3>
                                <div className="mt-3 flex items-center justify-between rounded-2xl border border-border bg-muted p-4">
                                    <div className="flex items-center gap-2">
                                        <Eye className="size-4 text-link" />
                                        <span className="text-xs font-medium text-muted-foreground">Total de lecturas (Hits)</span>
                                    </div>
                                    <span className="text-lg font-bold text-foreground">{post.views_count ?? 0}</span>
                                </div>
                            </div>
                        )}

                        {/* SEO */}
                        <div className="space-y-4 rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                            <h3 className="text-sm font-bold text-foreground border-b border-border pb-3">SEO & Metadatos</h3>

                            <label className="block space-y-1.5">
                                <span className="text-xs font-semibold text-foreground">Título SEO</span>
                                <InputText
                                    value={form.data.seo_title}
                                    onChange={(e) => form.setData('seo_title', e.target.value)}
                                    placeholder="Título para buscadores"
                                    className="w-full text-xs"
                                />
                            </label>

                            <label className="block space-y-1.5">
                                <span className="text-xs font-semibold text-foreground">Descripción SEO</span>
                                <InputTextarea aria-label="Descripción SEO"
                                    value={form.data.seo_description}
                                    onChange={(e) => form.setData('seo_description', e.target.value)}
                                    rows={3}
                                    autoResize
                                    placeholder="Descripción corta para los resultados de Google."
                                    className="w-full text-xs leading-relaxed"
                                />
                            </label>
                        </div>

                        {/* Historial de Revisiones Estilo Joomla (Fase 4) */}
                        {post && (
                            <div className="space-y-4 rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                                <div className="flex items-center justify-between border-b border-border pb-3">
                                    <div className="flex items-center gap-2">
                                        <div className="flex size-7 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                                            <History className="size-4" />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-bold text-foreground">Historial de Revisiones</h3>
                                            <p className="text-[11px] text-muted-foreground">Versiones y comparador de cambios</p>
                                        </div>
                                    </div>
                                    <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs font-bold text-foreground">
                                        {revisions.length}
                                    </span>
                                </div>

                                {/* Version Note Input */}
                                <div className="space-y-1.5 rounded-2xl border border-border bg-muted/70 p-3">
                                    <label className="flex items-center justify-between text-xs font-semibold text-foreground">
                                        <span className="flex items-center gap-1.5">
                                            <GitCompare className="size-3.5 text-link" />
                                            Nota para el próximo guardado
                                        </span>
                                        <span className="text-[10px] text-muted-foreground">Joomla version_note</span>
                                    </label>
                                    <InputText
                                        value={form.data.version_note}
                                        onChange={(e) => form.setData('version_note', e.target.value)}
                                        placeholder="Ej: Ajuste de títulos y nuevo párrafo"
                                        className="w-full text-xs"
                                    />
                                    <p className="text-[11px] text-muted-foreground">
                                        Registra el motivo del cambio para consultarlo en el comparador de diffs.
                                    </p>
                                </div>

                                {revisions.length > 0 ? (
                                    <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
                                        {revisions.map((rev) => (
                                            <div
                                                key={rev.id}
                                                className="group space-y-2 rounded-2xl border border-border/70 bg-card p-3 shadow-xs transition hover:border-input"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold text-foreground">
                                                                #v{rev.id}
                                                            </span>
                                                            <span className="text-xs font-semibold text-foreground">
                                                                {rev.created_at
                                                                    ? new Date(rev.created_at).toLocaleString([], {
                                                                          month: 'short',
                                                                          day: 'numeric',
                                                                          hour: '2-digit',
                                                                          minute: '2-digit',
                                                                      })
                                                                    : 'Sin fecha'}
                                                            </span>
                                                        </div>
                                                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                            Por <span className="font-medium text-foreground">{rev.author_name || 'Admin'}</span>
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <Button
                                                            type="button"
                                                            icon="pi pi-search"
                                                            label="Diff"
                                                            size="small"
                                                            outlined
                                                            onClick={() => {
                                                                setSelectedRevisionForDiff(rev);
                                                                setDiffModalOpen(true);
                                                            }}
                                                            className="h-7 rounded-lg px-2.5 text-[11px] font-semibold"
                                                        />
                                                        <Button aria-label="Restaurar esta versión"
                                                            type="button"
                                                            icon="pi pi-replay"
                                                            size="small"
                                                            text
                                                            severity="warning"
                                                            onClick={() => {
                                                                if (
                                                                    window.confirm(
                                                                        `¿Confirmas restaurar el post a la versión #${rev.id} (${new Date(
                                                                            rev.created_at ?? ''
                                                                        ).toLocaleString()})?`
                                                                    )
                                                                ) {
                                                                    router.post(
                                                                        `/admin/posts/${post.id}/revisions/${rev.id}/restore`,
                                                                        {},
                                                                        {
                                                                            preserveScroll: true,
                                                                            onSuccess: ({ props }) => {
                                                                                const restored = postFormData(props.post as PostFormProps['post']);
                                                                                setServerData(restored);
                                                                                applyRestoredRevision(restored);
                                                                            },
                                                                        }
                                                                    );
                                                                }
                                                            }}
                                                            className="h-7 w-7 rounded-lg p-0 text-[11px]"
                                                            tooltip="Restaurar esta versión"
                                                        />
                                                    </div>
                                                </div>
                                                {rev.version_note && (
                                                    <div className="rounded-xl border border-sky-100 bg-accent/80 px-2.5 py-1 text-[11px] italic text-link">
                                                        &ldquo;{rev.version_note}&rdquo;
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="rounded-2xl border border-dashed border-border p-4 text-center">
                                        <p className="text-xs text-muted-foreground">No hay versiones previas aún.</p>
                                        <p className="text-[11px] text-muted-foreground">Cada vez que guardas, se creará una versión histórica.</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </form>

            {/* Media Selector Modal */}
            <Dialog
                header="Seleccionar imagen de portada"
                visible={mediaPickerOpen}
                style={{ width: '850px', maxWidth: '95vw' }}
                onHide={() => setMediaPickerOpen(false)}
            >
                <div className="space-y-4">
                    <p className="text-xs text-muted-foreground">
                        Haz clic sobre cualquier imagen de tu biblioteca de medios para asignarla como portada del post:
                    </p>
                    <div className="grid max-h-96 grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-4">
                        {editorMedia.assets.map((asset) => (
                            <button
                                key={asset.id}
                                type="button"
                                onClick={() => handleSelectMedia(asset.url)}
                                className="group relative overflow-hidden rounded-xl border border-border bg-muted p-1 text-left transition hover:border-sky-600 hover:ring-2 hover:ring-sky-600"
                            >
                                <img
                                    src={asset.url}
                                    alt={asset.alt ?? ''}
                                    className="h-24 w-full rounded-lg object-cover transition group-hover:scale-105"
                                />
                                <p className="mt-1 truncate text-[11px] font-medium text-foreground">{asset.title}</p>
                            </button>
                        ))}
                    </div>
                </div>
            </Dialog>

            {/* Revision Diff & History Dialog */}
            {post && (
                <RevisionDiffDialog
                    visible={diffModalOpen}
                    onHide={() => {
                        setDiffModalOpen(false);
                        setSelectedRevisionForDiff(null);
                    }}
                    postId={post.id}
                    currentPost={{
                        id: post.id,
                        title: form.data.title,
                        slug: form.data.slug,
                        status: form.data.status,
                        excerpt: form.data.excerpt,
                        content_json: blocks,
                        intro_image_url: form.data.intro_image_url,
                        is_featured: form.data.is_featured,
                        primary_category_id: Number(form.data.primary_category_id) || null,
                    }}
                    selectedRevision={selectedRevisionForDiff}
                    allRevisions={revisions}
                />
            )}
        </>
    );
}
