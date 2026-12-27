import { Head } from '@inertiajs/react';
import { Tag } from 'primereact/tag';
import { useAtlasLocale } from '@/app/lib/atlas-locale';
import { Card, CardContent, CardDescription, CardHeader } from '@/shared/ui/card';

export default function ForgeEditorSettings({ editor }: { editor: { name: string; description: string; supports: string[] } }) {
    const { t } = useAtlasLocale();

    return (
        <>
            <Head title={editor.name} />
            <Card>
                <CardHeader>
                    <div><Tag value={t('Plugin activo', 'Active plugin')} severity="success" /></div>
                    <h1 className="text-2xl font-semibold text-foreground">{editor.name}</h1>
                    <CardDescription lang="es">{editor.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                    <h2 className="text-lg font-semibold">{t('Integración', 'Integration')}</h2>
                    <p className="text-sm text-muted-foreground">
                        {t('El editor visual está disponible en el formulario de páginas y entradas.', 'The visual editor is available in the page and post forms.')}
                    </p>
                    <ul className="flex flex-wrap gap-2">
                        {editor.supports.map(feature => <li key={feature}><Tag value={feature} /></li>)}
                    </ul>
                </CardContent>
            </Card>
        </>
    );
}
