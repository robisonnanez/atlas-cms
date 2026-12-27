import { AppContent } from '@/layouts/components/app-content';
import { AppShell } from '@/layouts/components/app-shell';
import { AppSidebar } from '@/layouts/components/app-sidebar';
import { AppSidebarHeader } from '@/layouts/components/app-sidebar-header';
import type { AppLayoutProps } from '@/shared/types';

/** Envuelve la página con la navegación lateral y las migas de pan del panel. */
export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent variant="sidebar" className="overflow-x-hidden">
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                {children}
            </AppContent>
        </AppShell>
    );
}
