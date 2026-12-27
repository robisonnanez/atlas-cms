// Punto de entrada de Vite que carga el arranque de React e Inertia.
import './src/app';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && window.location.pathname === '/login') {
    void navigator.serviceWorker.getRegistration('/install/start').then(async (registration) => {
        if (registration?.scope === new URL('/install/', window.location.origin).href) {
            await registration.unregister();
        }

        if ('caches' in window) {
            const names = await caches.keys();
            await Promise.all(names.filter((name) => name.startsWith('atlas-installer-offline-'))
                .map((name) => caches.delete(name)));
        }
    }).catch(() => {
        // Login works independently of browser storage permissions.
    });
}
