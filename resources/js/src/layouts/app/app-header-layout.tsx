import { AppContent } from '@/layouts/components/app-content';
import { AppHeader } from '@/layouts/components/app-header';
import { AppShell } from '@/layouts/components/app-shell';
import type { AppLayoutProps } from '@/shared/types';

/** Envuelve la página con la variante de panel que usa una cabecera superior. */
export default function AppHeaderLayout({
    children,
    breadcrumbs,
}: AppLayoutProps) {
    return (
        <AppShell variant="header">
            <AppHeader breadcrumbs={breadcrumbs} />
            <AppContent variant="header">{children}</AppContent>
        </AppShell>
    );
}
