import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { SidebarProvider } from '@/shared/ui/sidebar';
import type { AppVariant } from '@/shared/types';

type Props = {
    children: ReactNode;
    variant?: AppVariant;
};

/** Construye el contenedor del panel con el proveedor lateral cuando corresponde. */
export function AppShell({ children, variant = 'sidebar' }: Props) {
    const isOpen = usePage().props.sidebarOpen;

    if (variant === 'header') {
        return (
            <div className="flex min-h-screen w-full flex-col">{children}</div>
        );
    }

    return <SidebarProvider defaultOpen={isOpen}>{children}</SidebarProvider>;
}
