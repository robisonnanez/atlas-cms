import { fileURLToPath, URL } from 'node:url';
import inertia from '@inertiajs/vite';
import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import { defineConfig } from 'vite';

export default defineConfig({
    resolve: {
        alias: [
            { find: '@/actions', replacement: fileURLToPath(new URL('./resources/js/actions', import.meta.url)) },
            { find: '@/routes', replacement: fileURLToPath(new URL('./resources/js/routes', import.meta.url)) },
            { find: '@/wayfinder', replacement: fileURLToPath(new URL('./resources/js/wayfinder', import.meta.url)) },
            { find: '@/plugins', replacement: fileURLToPath(new URL('./resources/js/plugins', import.meta.url)) },
            { find: '@', replacement: fileURLToPath(new URL('./resources/js/src', import.meta.url)) },
        ],
    },
    plugins: [
        laravel({
            input: [
                'resources/css/app.css',
                'resources/css/prime-light.css',
                'resources/css/prime-dark.css',
                'resources/js/app.tsx',
            ],
            refresh: true,
            fonts: [
                bunny('Instrument Sans', {
                    weights: [400, 500, 600],
                }),
            ],
        }),
        inertia(),
        react({
            babel: {
                plugins: ['babel-plugin-react-compiler'],
            },
        }),
        tailwindcss(),
        wayfinder({
            formVariants: true,
        }),
    ],
});
