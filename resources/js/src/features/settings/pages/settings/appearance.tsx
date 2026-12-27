import { Head } from '@inertiajs/react';
import { useAtlasLocale } from '@/app/lib/atlas-locale';
import AppearanceTabs from '@/features/settings/components/appearance-tabs';
import { edit as editAppearance } from '@/routes/appearance';
import Heading from '@/shared/ui/heading';

/** Presenta las preferencias de tema de la cuenta. */
export default function Appearance() {
    const { t } = useAtlasLocale();
    const title = t('Apariencia', 'Appearance');

    return (
        <>
            <Head title={title} />

            <h1 className="sr-only">{title}</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title={title}
                    description={t('Elige la apariencia de AtlasCMS en este navegador.', 'Choose the AtlasCMS appearance in this browser.')}
                />
                <AppearanceTabs />
            </div>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: 'Appearance settings',
            href: editAppearance(),
        },
    ],
};
