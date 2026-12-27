import { useCallback } from 'react';

export type CleanupFn = () => void;

/** Prepara el cierre de navegación y la limpieza del foco al seguir un enlace. */
export function useMobileNavigation(): CleanupFn {
    return useCallback(() => {
        // Remove pointer-events style from body...
        document.body.style.removeProperty('pointer-events');
    }, []);
}
