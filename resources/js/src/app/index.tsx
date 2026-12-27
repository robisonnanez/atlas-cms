import { createInertiaApp } from '@inertiajs/react';
import { PrimeReactProvider } from 'primereact/api';
import { initializeTheme } from '@/app/appearance/store';
import { NavigationProgress } from '@/app/navigation-progress';
import AppLayout from '@/layouts/app-layout';
import AtlantisLayout from '@/layouts/atlantis/atlantis-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { Toaster } from '@/shared/ui/sonner';
import { TooltipProvider } from '@/shared/ui/tooltip';
import { resolvePage } from './resolve-page';

import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';
const uiTheme = import.meta.env.VITE_UI_THEME || 'laravel';

const primeAccessibility = {
    datatable: {
        wrapper: () => ({
            tabIndex: 0,
            role: 'region',
            'aria-label': typeof document !== 'undefined' && document.documentElement.lang.startsWith('es')
                ? 'Área desplazable de la tabla'
                : 'Scrollable table area',
        }),
    },
    dropdown: {
        root: { 'aria-activedescendant': undefined },
        trigger: { 'aria-hidden': true, role: undefined, 'aria-label': undefined, 'aria-expanded': undefined, 'aria-haspopup': undefined },
        select: { 'aria-hidden': true },
    },
    inputswitch: {
        root: { role: undefined, 'aria-checked': undefined, 'aria-label': undefined },
    },
    multiselect: {
        root: { 'aria-label': undefined },
    },
};

initializeTheme();

// Un punto de arranque aplica el layout, los proveedores y el progreso a todas las páginas.
createInertiaApp({
    resolve: resolvePage,
    /** Compone el título de la pestaña con el título de página y el nombre del sitio. */
    title: (title) => (title ? `${title} - ${appName}` : appName),
    // Los prefijos coinciden con los identificadores que devuelve Laravel.
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
                return null;
            case name.startsWith('install/'):
                return null;
            case name.startsWith('site/'):
                return null;
            case ['auth/login', 'auth/login-atlantis', 'auth/login-default', 'auth/error', 'auth/access', 'auth/not-found'].includes(name):
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return uiTheme === 'atlantis' ? AtlantisLayout : [AppLayout, SettingsLayout];
            default:
                return uiTheme === 'atlantis' ? AtlantisLayout : AppLayout;
        }
    },
    strictMode: true,
    /** Envuelve las páginas con los proveedores de PrimeReact, tooltips y notificaciones. */
    withApp(app) {
        return (
            <PrimeReactProvider
                value={{
                    ripple: true,
                    inputStyle: 'outlined',
                    pt: primeAccessibility,
                }}
            >
                <TooltipProvider delayDuration={0}>
                    <NavigationProgress />
                    {app}
                    <Toaster />
                </TooltipProvider>
            </PrimeReactProvider>
        );
    },
    progress: false,
});
