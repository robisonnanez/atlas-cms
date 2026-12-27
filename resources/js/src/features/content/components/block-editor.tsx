import AtlasForgeEditor from '@/features/content/components/atlas-forge-editor';
import ContentBlockRenderer from '@/features/content/components/content-block-renderer';
import type { AtlasBlock, AtlasLatestPostPreview, AtlasMediaAsset, AtlasMediaDirectory } from '@/features/content/types/atlas-content';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { InputSwitch } from 'primereact/inputswitch';
import { InputNumber } from 'primereact/inputnumber';
import { InputText } from 'primereact/inputtext';
import { MultiSelect } from 'primereact/multiselect';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';

const VIEW_MODES = [
    { value: 'edit', label: 'Editar' },
    { value: 'split', label: 'Dividido' },
    { value: 'preview', label: 'Previsualización' },
] as const;

const VIEWPORTS = [
    { value: 'desktop', label: 'Desktop', width: 'max-w-full' },
    { value: 'tablet', label: 'Tablet', width: 'max-w-[768px]' },
    { value: 'mobile', label: 'Móvil', width: 'max-w-[375px]' },
] as const;

type ViewMode = (typeof VIEW_MODES)[number]['value'];
type PreviewViewport = (typeof VIEWPORTS)[number]['value'];

const preferenceKeys = {
    mode: 'atlascms.block-editor.mode',
    viewport: 'atlascms.block-editor.viewport',
} as const;

function savePreference(key: string, value: string) {
    try {
        window.localStorage.setItem(key, value);
    } catch {
        // El editor sigue funcionando si el navegador bloquea el almacenamiento.
    }
}

const segmentClass = 'rounded-md px-2.5 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const activeSegment = 'bg-card text-foreground shadow-sm';
const inactiveSegment = 'text-muted-foreground hover:bg-card/70 hover:text-foreground';

const BLOCK_TYPES = [
    { type: 'heading', label: 'Título', icon: 'pi pi-heading' },
    { type: 'rich_text', label: 'Texto', icon: 'pi pi-align-left' },
    { type: 'image', label: 'Imagen', icon: 'pi pi-image' },
    { type: 'video', label: 'Video', icon: 'pi pi-play-circle' },
    { type: 'button', label: 'Botón', icon: 'pi pi-link' },
    { type: 'carousel', label: 'Carrusel', icon: 'pi pi-images' },
    { type: 'gallery', label: 'Galería', icon: 'pi pi-images' },
    { type: 'latest_posts', label: 'Últimas publicaciones', icon: 'pi pi-file-edit' },
    { type: 'embed', label: 'Código embebido', icon: 'pi pi-code' },
    { type: 'html', label: 'HTML libre', icon: 'pi pi-code' },
] as const;

const sourceModeOptions = [
    { label: 'Usar un directorio', value: 'directory' },
    { label: 'Seleccionar imágenes', value: 'manual' },
];

/** Usa el valor por defecto cuando un bloque antiguo carece de un campo. */
function fieldValue<T>(value: unknown, fallback: T): T {
    return (value as T) ?? fallback;
}

/** Edita la lista de bloques y muestra una vista previa usando los mismos datos. */
export default function BlockEditor({
    value,
    onChange,
    directories = [],
    mediaAssets = [],
    latestPostsPreview = [],
}: {
    value: AtlasBlock[];
    onChange: (blocks: AtlasBlock[]) => void;
    directories?: AtlasMediaDirectory[];
    mediaAssets?: AtlasMediaAsset[];
    latestPostsPreview?: AtlasLatestPostPreview[];
}) {
    const [viewMode, setViewMode] = useState<ViewMode>('edit');
    const [viewport, setViewport] = useState<PreviewViewport>('desktop');
    const [isFullscreen, setIsFullscreen] = useState(false);
    const fullscreenDialog = useRef<HTMLDialogElement>(null);
    const fullscreenTrigger = useRef<HTMLButtonElement>(null);
    const fullscreenClose = useRef<HTMLButtonElement>(null);
    const editorId = useId();
    const previewWidth = VIEWPORTS.find((option) => option.value === viewport)?.width;
    const isSplit = viewMode === 'split';

    useEffect(() => {
        try {
            const storedMode = window.localStorage.getItem(preferenceKeys.mode);
            const storedViewport = window.localStorage.getItem(preferenceKeys.viewport);
            const mode = VIEW_MODES.find((option) => option.value === storedMode);
            const viewportOption = VIEWPORTS.find((option) => option.value === storedViewport);

            if (mode) {
                setViewMode(mode.value);
            }

            if (viewportOption) {
                setViewport(viewportOption.value);
            }
        } catch {
            // Conserva los valores iniciales cuando no hay acceso al almacenamiento.
        }
    }, []);

    function selectMode(mode: ViewMode) {
        setViewMode(mode);
        savePreference(preferenceKeys.mode, mode);
    }

    function selectViewport(option: PreviewViewport) {
        setViewport(option);
        savePreference(preferenceKeys.viewport, option);
    }

    function navigateModes(event: KeyboardEvent<HTMLButtonElement>, index: number) {
        let next: number;

        switch (event.key) {
            case 'ArrowLeft':
                next = (index + VIEW_MODES.length - 1) % VIEW_MODES.length;
                break;
            case 'ArrowRight':
                next = (index + 1) % VIEW_MODES.length;
                break;
            case 'Home':
                next = 0;
                break;
            case 'End':
                next = VIEW_MODES.length - 1;
                break;
            default:
                return;
        }

        event.preventDefault();
        const mode = VIEW_MODES[next].value;
        selectMode(mode);
        document.getElementById(`${editorId}-${mode}`)?.focus();
    }

    const directoryOptions = useMemo(
        () => directories.map((directory) => ({ label: `${directory.name} (${directory.slug})`, value: directory.id })),
        [directories],
    );

    const mediaOptions = useMemo(
        () => mediaAssets.map((asset) => ({ label: asset.directory_name ? `${asset.title} · ${asset.directory_name}` : asset.title, value: asset.id })),
        [mediaAssets],
    );

    /** Reemplaza solo el bloque seleccionado sin modificar la lista recibida. */
    function updateBlock(index: number, next: AtlasBlock) {
        onChange(value.map((block, current) => (current === index ? next : block)));
    }

    /** Proporciona los valores iniciales que necesita cada tipo de bloque. */
    function initialData(type: string): AtlasBlock['data'] {
        if (type === 'carousel') {
            const defaultDirectory = directories.find((directory) => ['carousel', 'carrusel'].includes(directory.slug));
            return {
                source_mode: 'directory',
                directory_id: defaultDirectory?.id ?? null,
                media_ids: [],
                title: 'Carrusel principal',
                autoplay_interval: 5000,
                show_captions: true,
            };
        }

        if (type === 'gallery') {
            const defaultDirectory = directories.find((directory) => ['gallery', 'galeria'].includes(directory.slug));
            return {
                source_mode: 'directory',
                directory_id: defaultDirectory?.id ?? null,
                media_ids: [],
                title: 'Galería destacada',
                thumbnails: true,
                show_indicators: true,
            };
        }

        if (type === 'latest_posts') {
            return { title: 'Novedades recientes', limit: 3 };
        }

        if (type === 'rich_text') {
            return { html: '<p>Escribe aquí tu contenido.</p>' };
        }

        if (type === 'html') {
            return { html: '' };
        }

        if (type === 'embed') {
            return { html: '' };
        }

        if (type === 'button') {
            return { label: 'Más información', url: '#' };
        }

        return { text: '' };
    }

    /** Agrega un bloque al final con la configuración inicial de su tipo. */
    function addBlock(type = 'rich_text') {
        onChange([...value, { type, data: initialData(type) }]);
    }

    /** Retira el bloque que ocupa la posición seleccionada. */
    function removeBlock(index: number) {
        onChange(value.filter((_, current) => current !== index));
    }

    /** Aplica un cambio parcial y deja intactas las demás opciones del bloque. */
    function updateBlockData(index: number, patch: AtlasBlock['data']) {
        const current = value[index];
        updateBlock(index, { ...current, data: { ...current.data, ...patch } });
    }

    function closeFullscreen() {
        fullscreenDialog.current?.close();
    }

    const viewportControls = (
        <div role="group" aria-label="Tamaño de la previsualización" className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-muted p-1">
            {VIEWPORTS.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={viewport === option.value}
                    className={`${segmentClass} ${viewport === option.value ? activeSegment : inactiveSegment}`}
                    onClick={() => selectViewport(option.value)}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );

    const previewHeight = isFullscreen
        ? 'min-h-0 flex-1 overscroll-contain [container-type:size] [--atlas-preview-frame-height:100cqh]'
        : isSplit ? 'max-h-[620px]' : 'max-h-[70vh]';
    const previewContent = (
        <div
            role="region"
            aria-label="Contenido de la previsualización"
            tabIndex={0}
            className={`overflow-y-auto rounded-b-2xl bg-muted/50 ${previewHeight}`}
        >
            <div className={`mx-auto w-full overflow-x-hidden rounded-xl bg-white text-slate-950 shadow-sm motion-safe:transition-[max-width] motion-safe:duration-300 ${previewWidth}`}>
                {value.length > 0 ? (
                    <ContentBlockRenderer
                        blocks={value}
                        mediaAssets={mediaAssets}
                        latestPosts={latestPostsPreview}
                        preview
                        onPreviewEscape={isFullscreen ? closeFullscreen : undefined}
                    />
                ) : (
                    <p className="p-4 text-sm text-slate-600">La previsualización aparecerá cuando agregues bloques.</p>
                )}
            </div>
        </div>
    );

    return (
        <div className="@container min-w-0 space-y-4">
            <header className="space-y-4 rounded-2xl border border-border bg-muted/80 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-sm font-semibold text-foreground">Editor visual</h3>
                        <p className="text-sm text-muted-foreground">Construye el contenido con bloques y revisa cómo se verá publicado.</p>
                    </div>
                    <div role="tablist" aria-label="Modo del editor visual" className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-muted p-1">
                        {VIEW_MODES.map((mode, index) => (
                            <button
                                key={mode.value}
                                id={`${editorId}-${mode.value}`}
                                type="button"
                                role="tab"
                                aria-selected={viewMode === mode.value}
                                aria-controls={`${editorId}-panel`}
                                tabIndex={viewMode === mode.value ? 0 : -1}
                                className={`${segmentClass} ${viewMode === mode.value ? activeSegment : inactiveSegment}`}
                                onClick={() => selectMode(mode.value)}
                                onKeyDown={(event) => navigateModes(event, index)}
                            >
                                {mode.label}
                            </button>
                        ))}
                    </div>
                </div>
                {viewMode !== 'preview' && (
                    <div className="flex flex-wrap gap-2">
                        {BLOCK_TYPES.map((block) => (
                            <Button key={block.type} type="button" outlined className="border-input bg-card text-foreground" onClick={() => addBlock(block.type)}>
                                <i className={`${block.icon} mr-2`} aria-hidden="true" />
                                {block.label}
                            </Button>
                        ))}
                    </div>
                )}
            </header>

            <div
                id={`${editorId}-panel`}
                role="tabpanel"
                aria-labelledby={`${editorId}-${viewMode}`}
                className={isSplit ? 'grid grid-cols-1 items-start gap-4 xl:@min-[42rem]:grid-cols-2' : undefined}
            >
                <div
                    hidden={viewMode === 'preview'}
                    role={isSplit ? 'region' : undefined}
                    aria-label={isSplit ? 'Bloques de contenido' : undefined}
                    tabIndex={isSplit ? 0 : undefined}
                    className={`min-w-0 space-y-4 ${isSplit ? 'max-h-[620px] overflow-y-auto pr-1' : ''}`}
                >
                    {value.map((block, index) => {
                        const sourceMode = String(fieldValue(block.data.source_mode, 'directory'));

                        return (
                            <div key={`${block.type}-${index}`} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                                <div className="mb-4 flex items-center justify-between gap-4">
                                    <div className="grid flex-1 gap-2">
                                        <label htmlFor={`block-type-${index}`} className="text-sm font-medium text-foreground">Tipo de bloque</label>
                                        <Dropdown aria-label="Tipo de bloque"
                                            id={`block-type-${index}`}
                                            value={block.type}
                                            options={BLOCK_TYPES.map((type) => ({ label: type.label, value: type.type }))}
                                            onChange={(event) => updateBlock(index, { type: event.value, data: initialData(event.value) })}
                                            className="w-full"
                                        />
                                    </div>
                                    <Button aria-label="Eliminar" type="button" text severity="danger" icon="pi pi-trash" rounded onClick={() => removeBlock(index)} />
                                </div>

                                {block.type === 'heading' && (
                                    <div className="grid gap-2">
                                        <label className="text-sm font-medium text-foreground">Título</label>
                                        <InputText
                                            value={String(fieldValue(block.data.text, ''))}
                                            onChange={(event) => updateBlockData(index, { text: event.target.value })}
                                            placeholder="Título de la sección"
                                            className="w-full"
                                        />
                                    </div>
                                )}

                                {block.type === 'image' && (
                                    <div className="grid gap-4 md:grid-cols-2">
                                        <div className="grid gap-2 md:col-span-2">
                                            <label htmlFor={`image-url-${index}`} className="text-sm font-medium text-foreground">URL de la imagen</label>
                                            <InputText
                                                id={`image-url-${index}`}
                                                value={String(fieldValue(block.data.url, ''))}
                                                onChange={(event) => updateBlockData(index, { url: event.target.value })}
                                                placeholder="https://..."
                                                className="w-full"
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <label htmlFor={`image-alt-${index}`} className="text-sm font-medium text-foreground">Texto alternativo</label>
                                            <InputText
                                                id={`image-alt-${index}`}
                                                disabled={Boolean(block.data.decorative)}
                                                aria-describedby={`image-alt-help-${index}`}
                                                value={String(fieldValue(block.data.alt, ''))}
                                                onChange={(event) => updateBlockData(index, { alt: event.target.value })}
                                                placeholder="Descripción accesible"
                                                className="w-full"
                                            />
                                            <p id={`image-alt-help-${index}`} className="text-sm text-muted-foreground">Describe la información que aporta la imagen en este contexto.</p>
                                            <label className="flex items-center gap-2 text-sm">
                                                <input type="checkbox" className="size-5" checked={Boolean(block.data.decorative)} onChange={(event) => updateBlockData(index, { decorative: event.target.checked })} />
                                                Imagen decorativa
                                            </label>
                                            <label htmlFor={`image-caption-${index}`} className="text-sm font-medium text-foreground">Pie de imagen</label>
                                            <InputText id={`image-caption-${index}`} value={String(block.data.caption ?? '')} onChange={(event) => updateBlockData(index, { caption: event.target.value })} className="w-full" />
                                        </div>
                                        <div className="grid gap-2">
                                            <label className="text-sm font-medium text-foreground">Etiqueta interna</label>
                                            <InputText
                                                value={String(fieldValue(block.data.label, ''))}
                                                onChange={(event) => updateBlockData(index, { label: event.target.value })}
                                                placeholder="Imagen principal"
                                                className="w-full"
                                            />
                                        </div>
                                    </div>
                                )}

                                {block.type === 'video' && (
                                    <div className="grid gap-4">
                                        <div className="grid gap-2">
                                            <label htmlFor={`video-url-${index}`} className="text-sm font-medium text-foreground">URL del video o embed</label>
                                            <InputText
                                                id={`video-url-${index}`}
                                                value={String(fieldValue(block.data.url, ''))}
                                                onChange={(event) => updateBlockData(index, { url: event.target.value })}
                                                placeholder="https://www.youtube.com/embed/..."
                                                className="w-full"
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <label htmlFor={`video-title-${index}`} className="text-sm font-medium text-foreground">Título del video</label>
                                            <InputText
                                                id={`video-title-${index}`}
                                                value={String(fieldValue(block.data.title, ''))}
                                                onChange={(event) => updateBlockData(index, { title: event.target.value })}
                                                placeholder="Video institucional"
                                                className="w-full"
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <label htmlFor={`video-transcript-${index}`} className="text-sm font-medium text-foreground">URL de la transcripción del video</label>
                                            <InputText id={`video-transcript-${index}`} value={String(block.data.transcript_url ?? '')} onChange={(event) => updateBlockData(index, { transcript_url: event.target.value })} className="w-full" aria-describedby={`video-accessibility-${index}`} />
                                            <p id={`video-accessibility-${index}`} className="text-sm text-muted-foreground">Comprueba los subtítulos y describe la información visual necesaria. Usa una transcripción que incluya los sonidos relevantes.</p>
                                        </div>
                                    </div>
                                )}

                                {block.type === 'button' && (
                                    <div className="grid gap-4 md:grid-cols-2">
                                        <div className="grid gap-2">
                                            <label className="text-sm font-medium text-foreground">Texto del botón</label>
                                            <InputText
                                                value={String(fieldValue(block.data.label, ''))}
                                                onChange={(event) => updateBlockData(index, { label: event.target.value })}
                                                placeholder="Leer más"
                                                className="w-full"
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <label className="text-sm font-medium text-foreground">URL</label>
                                            <InputText
                                                value={String(fieldValue(block.data.url, ''))}
                                                onChange={(event) => updateBlockData(index, { url: event.target.value })}
                                                placeholder="/contacto"
                                                className="w-full"
                                            />
                                        </div>
                                    </div>
                                )}

                                {block.type === 'rich_text' && (
                                    <div className="grid gap-2">
                                        <label className="text-sm font-medium text-foreground">Texto editorial</label><p className="text-xs text-muted-foreground">Úsalo para párrafos, citas y contenido normal del sitio.</p>
                                        <AtlasForgeEditor
                                            value={String(fieldValue(block.data.html, ''))}
                                            onChange={(html) => updateBlockData(index, { html })}
                                            placeholder="Escribe aquí el contenido del bloque."
                                            config={{ defaultHeight: 360, stickyToolbar: true, allowHtmlMode: true, allowTables: true, allowMedia: true }}
                                        />
                                    </div>
                                )}

                                {(block.type === 'html' || block.type === 'embed') && (
                                    <div className="grid gap-2">
                                        <label htmlFor={`${editorId}-html-${index}`} className="text-sm font-medium text-foreground">
                                            {block.type === 'html' ? 'HTML libre' : 'Código embebido'}
                                        </label>
                                        <textarea
                                            id={`${editorId}-html-${index}`}
                                            value={String(fieldValue(block.data.html ?? block.data.text, ''))}
                                            onChange={(event) => updateBlockData(index, { html: event.target.value })}
                                            placeholder={block.type === 'html' ? 'Pega o construye aquí tu HTML.' : 'Pega aquí el código embed.'}
                                            spellCheck={false}
                                            className="min-h-80 w-full resize-y rounded-xl border border-input bg-background p-3 font-mono text-sm text-foreground"
                                        />
                                        <p className="text-xs text-muted-foreground">{block.type === 'html' ? 'HTML libre para layouts o secciones personalizadas.' : 'Embeds para iframes, widgets o componentes de terceros.'}</p>
                                    </div>
                                )}

                                {(block.type === 'carousel' || block.type === 'gallery') && (
                                    <div className="space-y-4">
                                        <div className="grid gap-4 md:grid-cols-2">
                                            <div className="grid gap-2">
                                                <label className="text-sm font-medium text-foreground">Título del bloque</label>
                                                <InputText
                                                    value={String(fieldValue(block.data.title, ''))}
                                                    onChange={(event) => updateBlockData(index, { title: event.target.value })}
                                                    placeholder={block.type === 'carousel' ? 'Carrusel principal' : 'Galería destacada'}
                                                    className="w-full"
                                                />
                                            </div>
                                            <div className="grid gap-2">
                                                <label className="text-sm font-medium text-foreground">Fuente de imágenes</label>
                                                <Dropdown aria-label="Fuente de imágenes"
                                                    value={sourceMode}
                                                    options={sourceModeOptions}
                                                    onChange={(event) => updateBlockData(index, {
                                                        source_mode: event.value,
                                                        directory_id: event.value === 'directory' ? fieldValue(block.data.directory_id, null) : null,
                                                        media_ids: event.value === 'manual' ? fieldValue(block.data.media_ids, []) : [],
                                                    })}
                                                    className="w-full"
                                                />
                                            </div>
                                        </div>

                                        {sourceMode === 'directory' ? (
                                            <div className="grid gap-2">
                                                <label className="text-sm font-medium text-foreground">Directorio</label>
                                                <Dropdown aria-label="Directorio"
                                                    value={fieldValue(block.data.directory_id, null)}
                                                    options={directoryOptions}
                                                    onChange={(event) => updateBlockData(index, { directory_id: event.value })}
                                                    placeholder={block.type === 'carousel' ? 'Selecciona el directorio del carrusel' : 'Selecciona el directorio de la galería'}
                                                    className="w-full"
                                                />
                                            </div>
                                        ) : (
                                            <div className="grid gap-2">
                                                <label className="text-sm font-medium text-foreground">Imágenes seleccionadas</label>
                                                <MultiSelect aria-label="Imágenes seleccionadas"
                                                    value={Array.isArray(block.data.media_ids) ? block.data.media_ids : []}
                                                    options={mediaOptions}
                                                    onChange={(event) => updateBlockData(index, { media_ids: event.value ?? [] })}
                                                    placeholder="Selecciona una o varias imágenes"
                                                    display="chip"
                                                    filter
                                                    className="w-full"
                                                />
                                            </div>
                                        )}

                                        {block.type === 'carousel' ? (
                                            <div className="grid gap-4 md:grid-cols-2">
                                                <div className="grid gap-2">
                                                    <label className="text-sm font-medium text-foreground">Autoplay (ms)</label>
                                                    <InputNumber aria-label="Autoplay (ms)"
                                                        value={Number(fieldValue(block.data.autoplay_interval, 5000))}
                                                        onValueChange={(event) => updateBlockData(index, { autoplay_interval: Number(event.value ?? 0) })}
                                                        min={0}
                                                        max={20000}
                                                        useGrouping={false}
                                                        className="w-full"
                                                        inputClassName="w-full"
                                                    />
                                                </div>
                                                <div className="flex items-center justify-between rounded-2xl border border-border bg-muted px-4 py-4">
                                                    <span className="text-sm font-medium text-foreground">Mostrar pie de imagen</span>
                                                    <InputSwitch aria-label="Mostrar pie de imagen"
                                                        checked={Boolean(fieldValue(block.data.show_captions, true))}
                                                        onChange={(event) => updateBlockData(index, { show_captions: Boolean(event.value) })}
                                                    />
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="grid gap-4 md:grid-cols-2">
                                                <div className="flex items-center justify-between rounded-2xl border border-border bg-muted px-4 py-4">
                                                    <span className="text-sm font-medium text-foreground">Miniaturas</span>
                                                    <InputSwitch aria-label="Miniaturas"
                                                        checked={Boolean(fieldValue(block.data.thumbnails, true))}
                                                        onChange={(event) => updateBlockData(index, { thumbnails: Boolean(event.value) })}
                                                    />
                                                </div>
                                                <div className="flex items-center justify-between rounded-2xl border border-border bg-muted px-4 py-4">
                                                    <span className="text-sm font-medium text-foreground">Indicadores</span>
                                                    <InputSwitch aria-label="Indicadores"
                                                        checked={Boolean(fieldValue(block.data.show_indicators, true))}
                                                        onChange={(event) => updateBlockData(index, { show_indicators: Boolean(event.value) })}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {block.type === 'latest_posts' && (
                                    <div className="grid gap-4 md:grid-cols-2">
                                        <div className="grid gap-2">
                                            <label className="text-sm font-medium text-foreground">Título del bloque</label>
                                            <InputText
                                                value={String(fieldValue(block.data.title, ''))}
                                                onChange={(event) => updateBlockData(index, { title: event.target.value })}
                                                className="w-full"
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <label className="text-sm font-medium text-foreground">Cantidad de publicaciones</label>
                                            <InputNumber aria-label="Cantidad de publicaciones"
                                                value={Number(fieldValue(block.data.limit, 3))}
                                                onValueChange={(event) => updateBlockData(index, { limit: Number(event.value ?? 3) })}
                                                min={1}
                                                max={12}
                                                useGrouping={false}
                                                className="w-full"
                                                inputClassName="w-full"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {value.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-input bg-card p-6 text-sm text-muted-foreground">
                            Todavía no hay bloques. Empieza por un título, texto enriquecido, carrusel o galería.
                        </div>
                    ) : null}
                </div>

                {viewMode !== 'edit' && (
                    <section
                        aria-label="Previsualización en vivo"
                        className={`min-w-0 rounded-2xl border border-border bg-card shadow-sm ${isSplit ? 'xl:@min-[42rem]:sticky xl:@min-[42rem]:top-20' : ''}`}
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-3">
                            <h4 className="text-sm font-semibold text-foreground">Previsualización en vivo</h4>
                            <div className="flex flex-wrap items-center gap-2">
                                {viewportControls}
                                <button
                                    ref={fullscreenTrigger}
                                    type="button"
                                    aria-haspopup="dialog"
                                    aria-controls={`${editorId}-fullscreen`}
                                    className={`${segmentClass} border border-border bg-card text-foreground hover:bg-muted`}
                                    onClick={() => {
                                        fullscreenDialog.current?.showModal();
                                        setIsFullscreen(true);
                                        fullscreenClose.current?.focus();
                                    }}
                                >
                                    <i className="pi pi-expand mr-1.5" aria-hidden="true" />
                                    Pantalla completa
                                </button>
                            </div>
                        </div>
                        {!isFullscreen && previewContent}
                        <dialog
                            ref={fullscreenDialog}
                            id={`${editorId}-fullscreen`}
                            aria-labelledby={`${editorId}-fullscreen-title`}
                            className="fixed inset-0 m-auto h-[calc(100dvh-2rem)] max-h-none w-[calc(100%-2rem)] max-w-none overflow-hidden rounded-2xl border border-border bg-card text-foreground shadow-2xl backdrop:bg-slate-950/70 backdrop:backdrop-blur-sm sm:h-[calc(100dvh-4rem)] sm:w-[calc(100%-4rem)]"
                            onClose={() => {
                                setIsFullscreen(false);
                                fullscreenTrigger.current?.focus();
                            }}
                        >
                            <div className="flex h-full min-h-0 flex-col">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-3">
                                    <h4 id={`${editorId}-fullscreen-title`} className="text-sm font-semibold">Previsualización en pantalla completa</h4>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {isFullscreen && viewportControls}
                                        <button
                                            ref={fullscreenClose}
                                            type="button"
                                            className={`${segmentClass} border border-border bg-card text-foreground hover:bg-muted`}
                                            onClick={closeFullscreen}
                                        >
                                            <i className="pi pi-times mr-1.5" aria-hidden="true" />
                                            Cerrar
                                        </button>
                                    </div>
                                </div>
                                {isFullscreen && previewContent}
                            </div>
                        </dialog>
                    </section>
                )}
            </div>
        </div>
    );
}
