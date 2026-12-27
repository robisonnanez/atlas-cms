const offlinePage = "<!doctype html>\n<html lang=\"es\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>Instalador de Atlas sin conexión</title>\n<style>\nbody { margin: 0; padding: 2rem; background: #f8fafc; color: #0f172a; font-family: system-ui, sans-serif }\nmain { margin: 12vh auto; max-width: 34rem }\na { display: inline-block; margin-top: 1rem; padding: .7rem 1.2rem; border-radius: .5rem; background: #0f172a; color: #fff }\n</style>\n</head>\n<body><main>\n<h1>Se perdió la conexión</h1>\n<p>Vuelve a conectarte al servidor para continuar. Al volver, Atlas comprobará el estado de la instalación.</p>\n<a href=\"/install/start\">Volver al asistente</a>\n</main></body>\n</html>";

self.addEventListener('install', (event) => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    if (event.request.mode !== 'navigate' || event.request.method !== 'GET'
        || url.origin !== self.location.origin || !url.pathname.startsWith('/install/')) {
        return;
    }

    event.respondWith(fetch(event.request).catch(() => new Response(offlinePage, {
        status: 503,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
        },
    })));
});

