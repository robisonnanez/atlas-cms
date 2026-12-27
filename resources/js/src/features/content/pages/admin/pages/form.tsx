import { useCallback, useMemo, useState } from 'react';
import CustomFieldsEditor, { type CustomFieldDefinition } from '@/features/content/components/custom-fields-editor';
import BlockEditor from '@/features/content/components/block-editor';
import LocalDraftNotice from '@/features/content/components/local-draft-notice';
import { hasEditorialDraftFields, useEditorialDraft, useEditorialDraftKey } from '@/features/content/lib/use-editorial-draft';
import type { AtlasBlock, AtlasLatestPostPreview, AtlasMediaAsset, AtlasMediaDirectory } from '@/features/content/types/atlas-content';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { FormErrors } from '@/shared/ui/form-errors';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { MultiSelect } from 'primereact/multiselect';

type PageFormProps = {
    page: null | {
        id: number;
        title: string;
        slug: string;
        status: string;
        template: string;
        excerpt: string | null;
        content_json: AtlasBlock[] | null;
        seo_title: string | null;
        seo_description: string | null;
        custom_fields?: Record<string, any>;
        tag_ids?: number[];
    };
    revisions?: Array<{ id: number; created_at: string | null; author_name: string | null }>;
    editorMedia: { directories: AtlasMediaDirectory[]; assets: AtlasMediaAsset[] };
    latestPostsPreview: AtlasLatestPostPreview[];
    availableCustomFields?: CustomFieldDefinition[];
    tags?: Array<{ id: number; name: string; slug: string; color?: string | null }>;
};

const statusOptions = [
    { label: 'Borrador', value: 'draft' },
    { label: 'Publicado', value: 'published' },
];

function pageFormData(page: PageFormProps['page']) {
    return {
        title: page?.title ?? '',
        slug: page?.slug ?? '',
        status: page?.status ?? 'draft',
        template: page?.template ?? 'page',
        excerpt: page?.excerpt ?? '',
        seo_title: page?.seo_title ?? '',
        seo_description: page?.seo_description ?? '',
        custom_fields: page?.custom_fields ?? {},
        tag_ids: page?.tag_ids ?? [],
        content_json: page?.content_json ?? [],
    };
}

type PageFormData = ReturnType<typeof pageFormData>;
function isPageDraft(value: unknown): value is PageFormData {
    return hasEditorialDraftFields(value) && 'template' in value && typeof value.template === 'string';
}

/** Separa el estado del editor y su borrador local por cuenta y página. */
export default function PageForm(props: PageFormProps) {
    const storageKey = useEditorialDraftKey('page', props.page?.id);
    return <PageFormEditor key={storageKey ?? props.page?.id ?? 'new'} storageKey={storageKey} {...props} />;
}

function PageFormEditor({
    page,
    revisions = [],
    editorMedia,
    latestPostsPreview,
    availableCustomFields = [],
    tags = [],
    storageKey,
}: PageFormProps & { storageKey: string | null }) {
    const [serverData, setServerData] = useState(() => pageFormData(page));
    const { content_json: serverBlocks, ...serverFields } = serverData;
    const [blocks, setBlocks] = useState(serverBlocks);
    const form = useForm(serverFields);
    const { setData } = form;
    const draftData = useMemo(() => ({ ...form.data, content_json: blocks }), [form.data, blocks]);

    const applyData = useCallback(({ content_json, ...fields }: PageFormData) => {
        setData(fields);
        setBlocks(content_json);
    }, [setData]);
    const { draftStatus, lastSavedAt, clearSavedDraft, applyRestoredRevision } = useEditorialDraft(storageKey, draftData, serverData, applyData, isPageDraft);

    return (
        <>
            <Head title={page ? 'Editar página' : 'Crear página'} />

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
                    if (page) {
                        form.put(`/admin/pages/${page.id}`, options);
                        return;
                    }
                    form.post('/admin/pages', options);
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
                <section className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                        <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-muted-foreground">Atlas páginas</p>
                            <h1 className="text-3xl font-semibold text-foreground">{page ? 'Editar página' : 'Crear página'}</h1>
                            <p className="max-w-2xl text-sm text-muted-foreground">Construye la estructura, la metadata y el estado de publicación desde un solo espacio editorial.</p>
                        </div>
                        <div className="flex w-full gap-3 lg:w-auto">
                            <Link href="/admin/pages" className="inline-flex w-full items-center justify-center rounded-full border border-input px-5 py-3 text-sm font-medium text-foreground transition hover:bg-muted lg:w-auto">
                                Cancelar
                            </Link>
                            <Button label={page ? 'Actualizar página' : 'Crear página'} icon={page ? 'pi pi-save' : 'pi pi-plus'} type="submit" loading={form.processing} className="w-full rounded-full lg:w-auto" />
                        </div>
                    </div>
                </section>

                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
                    <div className="min-w-0 space-y-6">
                        <div className="space-y-6 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6">
                            <div className="grid gap-4">
                                <label className="grid gap-2">
                                    <span className="text-sm font-medium text-foreground">Título</span>
                                    <InputText value={form.data.title} onChange={(event) => form.setData('title', event.target.value)} placeholder="Sobre Atlas CMS" className="w-full" />
                                </label>
                                <label className="grid gap-2">
                                    <span className="text-sm font-medium text-foreground">Slug</span>
                                    <InputText value={form.data.slug} onChange={(event) => form.setData('slug', event.target.value)} placeholder="sobre-atlas" className="w-full" />
                                </label>
                                <label className="grid gap-2">
                                    <span className="text-sm font-medium text-foreground">Extracto</span>
                                    <InputTextarea aria-label="Extracto" value={form.data.excerpt} onChange={(event) => form.setData('excerpt', event.target.value)} autoResize rows={4} placeholder="Resumen breve para listados y vistas previas." className="w-full" />
                                </label>
                            </div>

                            <BlockEditor value={blocks} onChange={setBlocks} directories={editorMedia.directories} mediaAssets={editorMedia.assets} latestPostsPreview={latestPostsPreview} />
                        </div>

                        {availableCustomFields && availableCustomFields.length > 0 && (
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
                        )}
                    </div>

                    <div className="min-w-0 space-y-6 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6">
                        <label className="grid gap-2">
                            <span className="text-sm font-medium text-foreground">Estado</span>
                            <Dropdown aria-label="Estado" value={form.data.status} options={statusOptions} onChange={(event) => form.setData('status', event.value)} className="w-full" />
                        </label>
                        <label className="grid gap-2">
                            <span className="text-sm font-medium text-foreground">Plantilla</span>
                            <InputText value={form.data.template} onChange={(event) => form.setData('template', event.target.value)} placeholder="page" className="w-full" />
                        </label>
                        <label className="grid gap-2">
                            <span className="text-sm font-medium text-foreground">Etiquetas (Tags)</span>
                            <MultiSelect aria-label="Etiquetas (Tags)"
                                value={form.data.tag_ids}
                                options={tags.map((t) => ({ label: t.name, value: t.id }))}
                                onChange={(event) => form.setData('tag_ids', event.value)}
                                placeholder="Elige etiquetas"
                                display="chip"
                                className="w-full"
                            />
                        </label>
                        <label className="grid gap-2">
                            <span className="text-sm font-medium text-foreground">Título SEO</span>
                            <InputText value={form.data.seo_title} onChange={(event) => form.setData('seo_title', event.target.value)} placeholder="Atlas CMS" className="w-full" />
                        </label>
                        <label className="grid gap-2">
                            <span className="text-sm font-medium text-foreground">Descripción SEO</span>
                            <InputTextarea aria-label="Descripción SEO" value={form.data.seo_description} onChange={(event) => form.setData('seo_description', event.target.value)} autoResize rows={4} placeholder="Resumen optimizado para buscadores." className="w-full" />
                        </label>
                        <div className="space-y-3 rounded-2xl border border-dashed border-input bg-muted p-4 text-sm text-muted-foreground">
                            <p className="font-medium text-foreground">Nota de publicación</p>
                            <p>Las páginas publicadas serán visibles en el sitio público tan pronto su slug esté disponible dentro del tema activo.</p>
                        </div>
                        {page && revisions.length > 0 ? (
                            <div className="space-y-3 rounded-2xl border border-border bg-muted p-4">
                                <div>
                                    <p className="font-medium text-foreground">Revisiones recientes</p>
                                    <p className="text-sm text-muted-foreground">Restaura una versión anterior si necesitas volver atrás.</p>
                                </div>
                                <div className="space-y-2">
                                    {revisions.map((revision) => (
                                        <button
                                            key={revision.id}
                                            type="button"
                                            disabled={form.processing}
                                            onClick={() => router.post(`/admin/pages/${page.id}/revisions/${revision.id}/restore`, {}, {
                                                onSuccess: ({ props }) => {
                                                    const restored = pageFormData(props.page as PageFormProps['page']);
                                                    setServerData(restored);
                                                    applyRestoredRevision(restored);
                                                },
                                            })}
                                            className="flex w-full items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 text-left transition hover:border-input hover:bg-muted"
                                        >
                                            <span className="text-sm font-medium text-foreground">{revision.created_at ? new Date(revision.created_at).toLocaleString() : 'Revisión guardada'}</span>
                                            <span className="text-xs text-muted-foreground">{revision.author_name ?? 'Editor Atlas'}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : null}
                        <div className="space-y-3">
                            <Button label={page ? 'Actualizar página' : 'Crear página'} icon={page ? 'pi pi-save' : 'pi pi-plus'} type="submit" loading={form.processing} className="w-full rounded-full" />
                            <Link href="/admin/pages" className="block w-full rounded-full border border-input px-5 py-3 text-center font-medium text-foreground transition hover:bg-muted">
                                Cancelar
                            </Link>
                        </div>
                    </div>
                </div>
            </form>
        </>
    );
}
