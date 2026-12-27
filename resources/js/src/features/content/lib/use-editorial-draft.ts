import type { AtlasBlock } from '@/features/content/types/atlas-content';
import { usePage } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';

export type LocalDraftStatus = 'none' | 'saved' | 'unavailable';

type StoredDraft = {
    raw: string;
    snapshot: string;
    savedAt: string | null;
};

function readDraft<T>(raw: string, isDraft: (value: unknown) => value is T) {
    const value: unknown = JSON.parse(raw);
    if (isDraft(value)) {
        // Los borradores anteriores guardaban solo los campos del formulario.
        return { data: value, savedAt: null };
    }

    if (!value || typeof value !== 'object' || !('data' in value) || !isDraft(value.data)) {
        return null;
    }

    const timestamp = 'savedAt' in value ? value.savedAt : null;
    const savedAt = typeof timestamp === 'string' && Number.isFinite(Date.parse(timestamp)) ? timestamp : null;

    return { data: value.data, savedAt };
}

type EditorialDraftFields = {
    title: string;
    slug: string;
    status: string;
    excerpt: string;
    seo_title: string;
    seo_description: string;
    custom_fields: Record<string, unknown>;
    tag_ids: number[];
    content_json: AtlasBlock[];
};

export function hasEditorialDraftFields(value: unknown): value is EditorialDraftFields {
    if (!value || typeof value !== 'object') {
        return false;
    }

    const data = value as Partial<EditorialDraftFields>;
    return (
        [data.title, data.slug, data.status, data.excerpt, data.seo_title, data.seo_description].every((field) => typeof field === 'string') &&
        !!data.custom_fields && typeof data.custom_fields === 'object' &&
        Array.isArray(data.tag_ids) && data.tag_ids.every((id) => typeof id === 'number') &&
        Array.isArray(data.content_json) && data.content_json.every((block) => (
            block && typeof block.type === 'string' && block.data && typeof block.data === 'object'
        ))
    );
}

export function useEditorialDraftKey(kind: 'page' | 'post', id?: number) {
    const userId = usePage<{ auth: { user?: { id?: number } | null } }>().props.auth.user?.id;
    return userId == null ? null : `atlascms.${kind}-draft.v1.${userId}.${id ?? 'new'}`;
}

export function useEditorialDraft<T>(
    storageKey: string | null,
    data: T,
    serverData: T,
    applyData: (data: T) => void,
    isDraft: (value: unknown) => value is T,
) {
    const snapshot = useMemo(() => JSON.stringify(data), [data]);
    const serverSnapshot = useMemo(() => JSON.stringify(serverData), [serverData]);
    const latestSnapshot = useRef(snapshot);
    const storedDraft = useRef<StoredDraft | null>(null);
    const [draftReady, setDraftReady] = useState(false);
    const [draftStatus, setDraftStatus] = useState<LocalDraftStatus>('none');
    const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

    useEffect(() => {
        if (!storageKey) {
            return;
        }

        try {
            const raw = window.localStorage.getItem(storageKey);
            if (raw !== null) {
                const draft = readDraft(raw, isDraft);
                if (draft) {
                    storedDraft.current = { raw, snapshot: JSON.stringify(draft.data), savedAt: draft.savedAt };
                    applyData(draft.data);
                }
            }
        } catch {
            // Un borrador inválido o inaccesible deja el formulario en su versión del servidor.
        }

        setDraftReady(true);
    }, [applyData, isDraft, storageKey]);

    useEffect(() => {
        latestSnapshot.current = snapshot;
        if (!storageKey || !draftReady) {
            return;
        }

        try {
            if (snapshot === serverSnapshot) {
                // Una pestaña con cambios más recientes puede haber sustituido el borrador.
                if (storedDraft.current !== null && window.localStorage.getItem(storageKey) === storedDraft.current.raw) {
                    window.localStorage.removeItem(storageKey);
                }
                storedDraft.current = null;
                setLastSavedAt(null);
                setDraftStatus('none');
                return;
            }

            if (storedDraft.current?.snapshot !== snapshot) {
                const savedAt = new Date().toISOString();
                const raw = JSON.stringify({ savedAt, data });
                window.localStorage.setItem(storageKey, raw);
                storedDraft.current = { raw, snapshot, savedAt };
            }
            setLastSavedAt(storedDraft.current.savedAt);
            setDraftStatus('saved');
        } catch {
            setDraftStatus('unavailable');
        }
    }, [data, draftReady, serverSnapshot, snapshot, storageKey]);

    function clearSavedDraft() {
        if (!storageKey) {
            return;
        }

        try {
            const stored = storedDraft.current;
            if (stored?.snapshot === snapshot && window.localStorage.getItem(storageKey) === stored.raw) {
                window.localStorage.removeItem(storageKey);
            }
        } catch {
            // El guardado en Atlas ya se completó.
        }
    }

    function applyRestoredRevision(restored: T) {
        clearSavedDraft();
        if (latestSnapshot.current === snapshot) {
            applyData(restored);
        }
    }

    return { draftStatus, lastSavedAt, clearSavedDraft, applyRestoredRevision };
}
