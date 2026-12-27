<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="atlas-preview-css" content="{{ Vite::asset('resources/css/app.css') }}">

        <style>@layer theme, base, primereact, prime-theme, components, utilities;</style>
        <link rel="stylesheet" href="{{ Vite::asset('resources/css/prime-light.css') }}" data-atlas-prime="light">
        <link rel="stylesheet" href="{{ Vite::asset('resources/css/prime-dark.css') }}" data-atlas-prime="dark">
        {{-- Aplica la apariencia del panel antes de cargar React. --}}
        <script>
            (() => {
                if (@js(str_starts_with($page['component'], 'site/') || $page['component'] === 'welcome')) {
                    document.querySelector('[data-atlas-prime="dark"]').media = 'not all';
                    return;
                }

                let preference;
                try {
                    preference = localStorage.getItem('atlascms.theme') ?? localStorage.getItem('appearance');
                } catch {
                    // Follow the system when browser storage is unavailable.
                }
                const dark = preference === 'dark' ||
                    (preference !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);

                document.documentElement.dataset.atlasTheme = dark ? 'dark' : 'light';
                document.querySelector('[data-atlas-prime="' + (dark ? 'light' : 'dark') + '"]').media = 'not all';
            })();
        </script>

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link rel="stylesheet" data-atlas-preview-css href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
        <link rel="stylesheet" data-atlas-preview-css href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Poppins:wght@300;400;500;600;700&family=Roboto:wght@300;400;500;700&display=swap">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx'])
        <x-inertia::head>
            <title>{{ config('app.name', 'Laravel') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
