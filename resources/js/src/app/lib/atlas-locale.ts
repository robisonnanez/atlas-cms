import { usePage } from '@inertiajs/react';

/** Selecciona el idioma de Inertia y devuelve un traductor para textos en español e inglés. */
export function useAtlasLocale() {
    const page = usePage<{ locale?: { current?: string } }>();
    const locale: 'en' | 'es' = page.props.locale?.current === 'en' ? 'en' : 'es';

    return {
        locale,
        isEnglish: locale === 'en',
        isSpanish: locale === 'es',
        /** Selecciona la variante inglesa o española del texto recibido. */
        t: (es: string, en: string) => (locale === 'en' ? en : es),
    } as const;
}
