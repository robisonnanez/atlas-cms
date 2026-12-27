import type { InertiaLinkProps } from '@inertiajs/react';
import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Combina clases condicionales y resuelve conflictos de utilidades Tailwind. */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

/** Obtiene la URL textual de un enlace normal o de un descriptor de ruta. */
export function toUrl(url: NonNullable<InertiaLinkProps['href']>): string {
    return typeof url === 'string' ? url : url.url;
}
