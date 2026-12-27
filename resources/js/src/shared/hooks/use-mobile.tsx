import { useSyncExternalStore } from 'react';

const MOBILE_BREAKPOINT = 768;

const mql =
    typeof window === 'undefined'
        ? undefined
        : window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);

/** Suscribe al consumidor a los cambios del ancho de pantalla. */
function mediaQueryListener(callback: (event: MediaQueryListEvent) => void) {
    if (!mql) {
        return () => {};
    }

    mql.addEventListener('change', callback);

    return () => {
        mql.removeEventListener('change', callback);
    };
}

/** Comprueba si la ventana está por debajo del punto de quiebre móvil. */
function isSmallerThanBreakpoint(): boolean {
    return mql?.matches ?? false;
}

/** Proporciona el valor inicial de la detección móvil durante SSR. */
function getServerSnapshot(): boolean {
    return false;
}

/** Devuelve si la ventana usa el tamaño móvil y actualiza el estado al cambiar. */
export function useIsMobile(): boolean {
    return useSyncExternalStore(
        mediaQueryListener,
        isSmallerThanBreakpoint,
        getServerSnapshot,
    );
}
