import { Breadcrumbs } from '@/layouts/components/breadcrumbs';
import { ThemeSwitcher } from '@/layouts/components/theme-switcher';
import { SidebarTrigger } from '@/shared/ui/sidebar';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/shared/types';

/** Muestra el control de navegación lateral y la ruta de la página. */
export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    return (
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-sidebar-border/50 px-6 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-4">
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            <ThemeSwitcher />
        </header>
    );
}
