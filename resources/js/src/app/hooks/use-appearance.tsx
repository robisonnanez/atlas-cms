import { useSyncExternalStore } from 'react';
import { getAppearance, getServerAppearance, subscribe, updateAppearance } from '@/app/appearance/store';

/** Expone la preferencia elegida y el tema efectivo a los componentes. */
export function useAppearance() {
    return { ...useSyncExternalStore(subscribe, getAppearance, getServerAppearance), updateAppearance };
}
