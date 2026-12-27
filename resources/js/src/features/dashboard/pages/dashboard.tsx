import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { useAtlasLocale } from '@/app/lib/atlas-locale';
import { Head, Link } from '@inertiajs/react';

type DashboardProps = {
    stats: Record<string, number>;
    recentPages: Array<{ id: number; title: string; status: string; updated_at: string }>;
    recentPosts: Array<{ id: number; title: string; status: string; updated_at: string }>;
    system: { php: string; app: string; environment: string };
};

/** Resume las estadísticas y la actividad reciente del CMS en el panel. */
export default function Dashboard({ stats, recentPages, recentPosts, system }: DashboardProps) {
    const { t } = useAtlasLocale();

    return (
        <>
            <Head title={t('Dashboard Atlas', 'Atlas Dashboard')} />
            <div className="space-y-6">
                <section className="rounded-3xl bg-[linear-gradient(135deg,_#0f172a,_#1e3a8a_55%,_#245c8b)] p-8 text-white shadow-xl">
                    <p className="text-sm uppercase tracking-[0.3em] text-sky-200">Atlas CMS</p>
                    <h1 className="mt-3 text-3xl font-semibold">{t('Un cockpit editorial limpio para páginas, entradas y crecimiento.', 'A clean editorial cockpit for pages, posts and growth.')}</h1>
                    <p className="mt-3 max-w-2xl text-sm text-slate-200">
                        {t('Gestiona contenido, temas, multimedia y plugins desde un dashboard modular.', 'Manage content, themes, media and plugins from one modular dashboard.')}
                    </p>
                </section>

                <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {[
                        [t('Páginas', 'Pages'), stats.pages],
                        [t('Entradas', 'Posts'), stats.posts],
                        [t('Usuarios', 'Users'), stats.users],
                        [t('Media', 'Media'), stats.media],
                    ].map(([label, value]) => (
                        <Card key={String(label)} className="text-foreground">
                            <CardHeader>
                                <CardDescription className="text-muted-foreground">{label}</CardDescription>
                                <CardTitle className="text-3xl text-foreground">{Number(value)}</CardTitle>
                            </CardHeader>
                        </Card>
                    ))}
                </section>

                <section className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
                    <Card className="text-foreground">
                        <CardHeader>
                            <CardTitle className="text-foreground">{t('Contenido reciente', 'Recent content')}</CardTitle>
                            <CardDescription className="text-muted-foreground">{t('Últimas páginas y entradas actualizadas desde el editor de Atlas.', 'Latest pages and articles updated from the Atlas editor.')}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div>
                                <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t('Páginas', 'Pages')}</h3>
                                <div className="space-y-3">
                                    {recentPages.map((item) => (
                                        <div key={item.id} className="flex items-center justify-between rounded-xl border border-border bg-muted p-3">
                                            <div>
                                                <p className="font-medium text-foreground">{item.title}</p>
                                                <p className="text-xs capitalize text-muted-foreground">{item.status}</p>
                                            </div>
                                            <Link href={`/admin/pages/${item.id}/edit`} className="text-sm text-link">
                                                {t('Editar', 'Edit')}
                                            </Link>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{t('Entradas', 'Posts')}</h3>
                                <div className="space-y-3">
                                    {recentPosts.map((item) => (
                                        <div key={item.id} className="flex items-center justify-between rounded-xl border border-border bg-muted p-3">
                                            <div>
                                                <p className="font-medium text-foreground">{item.title}</p>
                                                <p className="text-xs capitalize text-muted-foreground">{item.status}</p>
                                            </div>
                                            <Link href={`/admin/posts/${item.id}/edit`} className="text-sm text-link">
                                                {t('Editar', 'Edit')}
                                            </Link>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="text-foreground">
                        <CardHeader>
                            <CardTitle className="text-foreground">{t('Estado del sistema', 'System status')}</CardTitle>
                            <CardDescription className="text-muted-foreground">{t('Resumen rápido del entorno de Atlas.', 'Quick environment snapshot for Atlas.')}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                            <div className="flex justify-between rounded-lg bg-muted px-3 py-2 text-foreground">
                                <span className="font-medium text-muted-foreground">{t('Aplicación', 'Application')}</span>
                                <span className="font-semibold text-foreground">{system.app}</span>
                            </div>
                            <div className="flex justify-between rounded-lg bg-muted px-3 py-2 text-foreground">
                                <span className="font-medium text-muted-foreground">{t('Entorno', 'Environment')}</span>
                                <span className="font-semibold capitalize text-foreground">{system.environment}</span>
                            </div>
                            <div className="flex justify-between rounded-lg bg-muted px-3 py-2 text-foreground">
                                <span className="font-medium text-muted-foreground">PHP</span>
                                <span className="font-semibold text-foreground">{system.php}</span>
                            </div>
                        </CardContent>
                    </Card>
                </section>
            </div>
        </>
    );
}
