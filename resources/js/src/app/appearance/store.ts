import { router } from '@inertiajs/react';

export type ResolvedTheme = 'light' | 'dark';
export type ThemePreference = ResolvedTheme | 'system';

const storageKey = 'atlascms.theme';
const legacyKey = 'appearance';
const schemeQuery = '(prefers-color-scheme: dark)';
const initial = { appearance: 'system', resolvedAppearance: 'light' } as const;
const listeners = new Set<() => void>();

let snapshot: { appearance: ThemePreference; resolvedAppearance: ResolvedTheme } = initial;
let media: MediaQueryList | undefined;
let isAdmin = false;

function parsePreference(value: string | null): ThemePreference {
    return value === 'light' || value === 'dark' ? value : 'system';
}

function readPreference(migrate = false): ThemePreference {
    try {
        const stored = window.localStorage.getItem(storageKey);

        if (stored !== null || !migrate) {
            return parsePreference(stored);
        }

        const legacy = window.localStorage.getItem(legacyKey);
        const preference = parsePreference(legacy);

        if (legacy !== null) {
            window.localStorage.setItem(storageKey, preference);
            window.localStorage.removeItem(legacyKey);
        }

        return preference;
    } catch {
        return snapshot.appearance;
    }
}

function applyTheme() {
    const root = document.documentElement;
    const dark = isAdmin && snapshot.resolvedAppearance === 'dark';

    if (isAdmin) {
        root.dataset.atlasTheme = snapshot.resolvedAppearance;
    } else {
        delete root.dataset.atlasTheme;
    }

    for (const link of document.querySelectorAll<HTMLLinkElement>('link[data-atlas-prime]')) {
        link.media = link.dataset.atlasPrime === (dark ? 'dark' : 'light') ? 'all' : 'not all';
    }
}

function setPreference(appearance: ThemePreference) {
    const resolvedAppearance = appearance === 'system' ? (media?.matches ? 'dark' : 'light') : appearance;

    if (snapshot.appearance === appearance && snapshot.resolvedAppearance === resolvedAppearance) {
        return;
    }

    snapshot = { appearance, resolvedAppearance };
    applyTheme();
    listeners.forEach((listener) => listener());
}

export function updateAppearance(appearance: ThemePreference) {
    setPreference(appearance);

    try {
        window.localStorage.setItem(storageKey, appearance);
    } catch {
        // The current tab can still change appearance when browser storage is restricted.
    }
}

export function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

export const getAppearance = () => snapshot;
export const getServerAppearance = () => initial;

export function initializeTheme() {
    if (typeof window === 'undefined' || media) {
        return;
    }

    media = window.matchMedia(schemeQuery);
    isAdmin = document.documentElement.hasAttribute('data-atlas-theme');
    setPreference(readPreference(true));
    applyTheme();

    const handleScheme = () => {
        if (snapshot.appearance === 'system') {
            setPreference('system');
        }
    };
    const handleStorage = (event: StorageEvent) => {
        if (event.key !== storageKey && event.key !== null) {
            return;
        }

        try {
            if (event.storageArea !== window.localStorage) {
                return;
            }
        } catch {
            return;
        }

        setPreference(readPreference());
    };

    media.addEventListener('change', handleScheme);
    window.addEventListener('storage', handleStorage);
    const removeNavigationListener = router.on('navigate', ({ detail: { page } }) => {
        const nextIsAdmin = !page.component.startsWith('site/') && page.component !== 'welcome';

        if (nextIsAdmin === isAdmin) {
            return;
        }

        isAdmin = nextIsAdmin;
        applyTheme();
    });

    import.meta.hot?.dispose(() => {
        media?.removeEventListener('change', handleScheme);
        media = undefined;
        window.removeEventListener('storage', handleStorage);
        removeNavigationListener();
    });
}
