import { useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { 
    GitCompare, 
    RotateCcw, 
    Eye, 
    Calendar, 
    User, 
    FileText, 
    Image as ImageIcon,
    Tag as TagIcon,
    ArrowRight,
    Check,
    X,
    FileDiff
} from 'lucide-react';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { Tag } from 'primereact/tag';
import { diffWords, stripHtml } from '@/features/content/lib/diff-helper';

export type PostRevisionItem = {
    id: number;
    created_at: string | null;
    author_name: string | null;
    version_note?: string | null;
    character_count?: number;
    snapshot: {
        title?: string;
        slug?: string;
        status?: string;
        excerpt?: string | null;
        content_json?: any[];
        content_html?: string | null;
        intro_image_url?: string | null;
        is_featured?: boolean;
        primary_category_id?: number | null;
        category_ids?: number[];
        tag_ids?: number[];
        [key: string]: any;
    };
};

type CurrentPostData = {
    id: number;
    title: string;
    slug: string;
    status: string;
    excerpt?: string | null;
    content_html?: string | null;
    content_json?: any[];
    intro_image_url?: string | null;
    is_featured?: boolean;
    primary_category_id?: number | null;
};

/** Compara la revisión elegida con los datos actuales de la entrada. */
export default function RevisionDiffDialog({
    visible,
    onHide,
    postId,
    currentPost,
    selectedRevision,
    allRevisions = [],
}: {
    visible: boolean;
    onHide: () => void;
    postId: number;
    currentPost: CurrentPostData;
    selectedRevision: PostRevisionItem | null;
    allRevisions: PostRevisionItem[];
}) {
    const [viewMode, setViewMode] = useState<'diff' | 'preview'>('diff');
    const [compareTargetId, setCompareTargetId] = useState<number | 'current'>('current');

    // Resolve base snapshot (the selected revision)
    const baseSnapshot = selectedRevision?.snapshot ?? {};

    // Resolve target snapshot to compare against
    const targetSnapshot = useMemo(() => {
        if (compareTargetId === 'current') {
            return currentPost;
        }
        const targetRev = allRevisions.find((r) => r.id === compareTargetId);
        return targetRev ? targetRev.snapshot : currentPost;
    }, [compareTargetId, currentPost, allRevisions]);

    // Computed Diffs
    const titleDiff = useMemo(() => {
        return diffWords(baseSnapshot.title ?? '', targetSnapshot.title ?? '');
    }, [baseSnapshot.title, targetSnapshot.title]);

    const excerptDiff = useMemo(() => {
        return diffWords(baseSnapshot.excerpt ?? '', targetSnapshot.excerpt ?? '');
    }, [baseSnapshot.excerpt, targetSnapshot.excerpt]);

    const contentDiff = useMemo(() => {
        const baseText = stripHtml(baseSnapshot.content_html ?? '');
        const targetText = stripHtml(targetSnapshot.content_html ?? '');
        return diffWords(baseText, targetText);
    }, [baseSnapshot.content_html, targetSnapshot.content_html]);

    /** Envía la solicitud de restauración de la revisión seleccionada. */
    const handleRestore = () => {
        if (!selectedRevision) return;
        if (window.confirm(`¿Confirmas que deseas restaurar el post a la versión #${selectedRevision.id} (${new Date(selectedRevision.created_at ?? '').toLocaleString()})?`)) {
            router.post(`/admin/posts/${postId}/revisions/${selectedRevision.id}/restore`, {}, {
                preserveScroll: true,
                /** Actualiza la interfaz cuando el servidor confirma la operación. */
                onSuccess: () => onHide(),
            });
        }
    };

    if (!selectedRevision) return null;

    return (
        <Dialog
            header={
                <div className="flex items-center justify-between gap-4 pr-6">
                    <div className="flex items-center gap-2">
                        <GitCompare className="w-5 h-5 text-[var(--site-accent,#0284c7)]" />
                        <div>
                            <h3 className="text-base font-bold text-foreground">
                                Comparador de Revisiones — Post #{postId}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Comparando Revisión #{selectedRevision.id} con {compareTargetId === 'current' ? 'la Versión Actual' : `Revisión #${compareTargetId}`}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="inline-flex rounded-lg border border-border bg-muted p-0.5 text-xs font-semibold">
                            <button
                                type="button"
                                onClick={() => setViewMode('diff')}
                                className={`px-3 py-1 rounded-md transition ${viewMode === 'diff' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                                <span className="flex items-center gap-1">
                                    <FileDiff className="w-3.5 h-3.5" />
                                    <span>Ver Diferencias (Diff)</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('preview')}
                                className={`px-3 py-1 rounded-md transition ${viewMode === 'preview' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                                <span className="flex items-center gap-1">
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Vista Previa Histórica</span>
                                </span>
                            </button>
                        </div>

                        <Button
                            label="Restaurar esta versión"
                            icon="pi pi-replay"
                            severity="warning"
                            size="small"
                            onClick={handleRestore}
                            className="rounded-full text-xs font-semibold"
                        />
                    </div>
                </div>
            }
            visible={visible}
            style={{ width: '1050px', maxWidth: '96vw' }}
            onHide={onHide}
        >
            <div className="space-y-6 pt-2">
                {/* Revision Metadata Banner */}
                <div className="rounded-2xl border border-border bg-muted p-4 grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                        <span className="text-muted-foreground font-medium block">Versión Histórica</span>
                        <span className="font-bold text-foreground text-sm">#{selectedRevision.id}</span>
                    </div>
                    <div>
                        <span className="text-muted-foreground font-medium block">Fecha de Guardado</span>
                        <span className="font-semibold text-foreground">
                            {selectedRevision.created_at ? new Date(selectedRevision.created_at).toLocaleString() : '-'}
                        </span>
                    </div>
                    <div>
                        <span className="text-muted-foreground font-medium block">Autor del Cambio</span>
                        <span className="font-semibold text-foreground">
                            {selectedRevision.author_name ?? 'Super Admin'}
                        </span>
                    </div>
                    <div>
                        <span className="text-muted-foreground font-medium block">Nota de Versión</span>
                        <span className="font-semibold text-foreground italic">
                            {selectedRevision.version_note || '(Sin nota registrada)'}
                        </span>
                    </div>
                </div>

                {viewMode === 'diff' ? (
                    <div className="space-y-6">
                        {/* Diff Legend */}
                        <div className="flex items-center gap-4 text-xs">
                            <span className="font-semibold text-muted-foreground">Convención de cambios:</span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-danger-surface text-danger-text font-mono">
                                - Texto Eliminado
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-success-surface text-emerald-800 font-mono">
                                + Texto Añadido
                            </span>
                        </div>

                        {/* Title Comparison */}
                        <div className="rounded-2xl border border-border overflow-hidden">
                            <div className="bg-muted px-4 py-2 text-xs font-bold text-foreground uppercase tracking-wider flex items-center justify-between">
                                <span>Título</span>
                                <span className="font-normal text-muted-foreground lowercase">
                                    {baseSnapshot.title === targetSnapshot.title ? 'Sin cambios' : 'Modificado'}
                                </span>
                            </div>
                            <div className="p-4 bg-card font-medium text-base">
                                {titleDiff.map((part, idx) => (
                                    <span
                                        key={idx}
                                        className={
                                            part.type === 'added'
                                                ? 'bg-success-surface text-success-text font-bold px-1 rounded'
                                                : part.type === 'removed'
                                                  ? 'bg-danger-surface text-danger-text line-through px-1 rounded opacity-75'
                                                  : 'text-foreground'
                                        }
                                    >
                                        {part.value}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Status & Featured Comparison */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="rounded-2xl border border-border overflow-hidden">
                                <div className="bg-muted px-4 py-2 text-xs font-bold text-foreground uppercase tracking-wider">
                                    Estado
                                </div>
                                <div className="p-4 bg-card flex items-center gap-3 text-sm">
                                    <Tag value={baseSnapshot.status ?? 'draft'} severity="secondary" rounded />
                                    <ArrowRight className="w-4 h-4 text-slate-400" />
                                    <Tag value={targetSnapshot.status ?? 'draft'} severity="success" rounded />
                                </div>
                            </div>

                            <div className="rounded-2xl border border-border overflow-hidden">
                                <div className="bg-muted px-4 py-2 text-xs font-bold text-foreground uppercase tracking-wider">
                                    Destacado ⭐
                                </div>
                                <div className="p-4 bg-card flex items-center gap-3 text-sm">
                                    <span className="font-semibold text-foreground">
                                        {baseSnapshot.is_featured ? '⭐ Destacado' : 'Estándar'}
                                    </span>
                                    <ArrowRight className="w-4 h-4 text-slate-400" />
                                    <span className="font-semibold text-foreground">
                                        {targetSnapshot.is_featured ? '⭐ Destacado' : 'Estándar'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Cover Image Comparison */}
                        {(baseSnapshot.intro_image_url || targetSnapshot.intro_image_url) && (
                            <div className="rounded-2xl border border-border overflow-hidden">
                                <div className="bg-muted px-4 py-2 text-xs font-bold text-foreground uppercase tracking-wider">
                                    Imagen de Portada (Intro Image)
                                </div>
                                <div className="p-4 bg-card grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1.5 font-medium">Versión Histórica (#{selectedRevision.id})</p>
                                        {baseSnapshot.intro_image_url ? (
                                            <img
                                                src={baseSnapshot.intro_image_url}
                                                alt="Portada previa"
                                                className="w-full h-32 object-cover rounded-xl border border-border shadow-sm"
                                            />
                                        ) : (
                                            <div className="w-full h-32 rounded-xl bg-muted flex items-center justify-center text-xs text-slate-400">
                                                Sin portada
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1.5 font-medium">Versión Comparada</p>
                                        {targetSnapshot.intro_image_url ? (
                                            <img
                                                src={targetSnapshot.intro_image_url}
                                                alt="Portada comparada"
                                                className="w-full h-32 object-cover rounded-xl border border-border shadow-sm"
                                            />
                                        ) : (
                                            <div className="w-full h-32 rounded-xl bg-muted flex items-center justify-center text-xs text-slate-400">
                                                Sin portada
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Excerpt Comparison */}
                        <div className="rounded-2xl border border-border overflow-hidden">
                            <div className="bg-muted px-4 py-2 text-xs font-bold text-foreground uppercase tracking-wider flex items-center justify-between">
                                <span>Extracto</span>
                                <span className="font-normal text-muted-foreground lowercase">
                                    {baseSnapshot.excerpt === targetSnapshot.excerpt ? 'Sin cambios' : 'Modificado'}
                                </span>
                            </div>
                            <div className="p-4 bg-card text-sm leading-relaxed">
                                {excerptDiff.length ? (
                                    excerptDiff.map((part, idx) => (
                                        <span
                                            key={idx}
                                            className={
                                                part.type === 'added'
                                                    ? 'bg-success-surface text-success-text font-semibold px-0.5 rounded'
                                                    : part.type === 'removed'
                                                      ? 'bg-danger-surface text-danger-text line-through px-0.5 rounded opacity-75'
                                                      : 'text-foreground'
                                            }
                                        >
                                            {part.value}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-slate-400 italic">Sin extracto</span>
                                )}
                            </div>
                        </div>

                        {/* Content Diff */}
                        <div className="rounded-2xl border border-border overflow-hidden">
                            <div className="bg-muted px-4 py-2 text-xs font-bold text-foreground uppercase tracking-wider flex items-center justify-between">
                                <span>Contenido del Post</span>
                                <span className="font-normal text-muted-foreground">
                                    {contentDiff.filter((p) => p.type !== 'unchanged').length === 0
                                        ? 'Contenido idéntico'
                                        : 'Cambios detectados'}
                                </span>
                            </div>
                            <div className="p-5 bg-card text-sm leading-relaxed max-h-96 overflow-y-auto space-y-2 font-sans">
                                {contentDiff.map((part, idx) => (
                                    <span
                                        key={idx}
                                        className={
                                            part.type === 'added'
                                                ? 'bg-success-surface text-emerald-950 font-medium px-0.5 rounded'
                                                : part.type === 'removed'
                                                  ? 'bg-danger-surface text-rose-900 line-through px-0.5 rounded opacity-70'
                                                  : 'text-foreground'
                                        }
                                    >
                                        {part.value}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : (
                    /* Historical Preview Mode */
                    <div className="rounded-2xl border border-border bg-card p-8 max-h-[600px] overflow-y-auto space-y-6">
                        {baseSnapshot.intro_image_url && (
                            <img
                                src={baseSnapshot.intro_image_url}
                                alt={baseSnapshot.title}
                                className="w-full h-64 object-cover rounded-2xl shadow-sm border border-border"
                            />
                        )}
                        <div>
                            <h2 className="text-3xl font-black text-foreground">{baseSnapshot.title}</h2>
                            {baseSnapshot.excerpt && (
                                <p className="mt-3 text-lg text-muted-foreground italic border-l-4 border-[var(--site-accent,#0284c7)] pl-4">
                                    {baseSnapshot.excerpt}
                                </p>
                            )}
                        </div>
                        <div
                            className="prose prose-slate max-w-none pt-4 border-t border-border"
                            dangerouslySetInnerHTML={{
                                __html:
                                    baseSnapshot.content_html ||
                                    '<p class="text-slate-400 italic">Sin contenido HTML renderizado.</p>',
                            }}
                        />
                    </div>
                )}
            </div>
        </Dialog>
    );
}
