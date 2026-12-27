import { useAtlasLocale } from '@/app/lib/atlas-locale';
import type { LocalDraftStatus } from '@/features/content/lib/use-editorial-draft';

export default function LocalDraftNotice({ status, lastSavedAt, disabled, onDiscard }: {
    status: LocalDraftStatus;
    lastSavedAt: string | null;
    disabled: boolean;
    onDiscard: () => void;
}) {
    const { locale, t } = useAtlasLocale();
    if (status === 'none') {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted px-4 py-2 text-sm">
            <div>
                <p role="status">
                    {status === 'saved'
                        ? t('Borrador guardado en este navegador.', 'Draft saved in this browser.')
                        : t('El navegador no pudo guardar el borrador local.', 'The browser could not save the local draft.')}
                </p>
                {lastSavedAt ? (
                    <p className="text-xs text-muted-foreground">
                        {t('Último guardado local', 'Last local save')}{' '}
                        <time dateTime={lastSavedAt}>
                            {new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' }).format(new Date(lastSavedAt))}
                        </time>
                    </p>
                ) : status === 'saved' && (
                    <p className="text-xs text-muted-foreground">
                        {t('Fecha de guardado sin registrar.', 'Save date was not recorded.')}
                    </p>
                )}
            </div>
            <button
                type="button"
                disabled={disabled}
                className="rounded-md px-2 py-1 font-medium text-foreground hover:bg-card disabled:opacity-50"
                onClick={onDiscard}
            >
                {t('Descartar borrador local', 'Discard local draft')}
            </button>
        </div>
    );
}
