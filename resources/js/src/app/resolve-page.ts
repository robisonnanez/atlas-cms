import type { ComponentType } from 'react';

const pages = import.meta.glob<ComponentType>('../features/*/pages/**/*.tsx', {
    import: 'default',
});

const pageLoaders = new Map(
    Object.entries(pages).map(([path, load]) => [
        path.replace(/^\.\.\/features\/[^/]+\/pages\//, '').replace(/\.tsx$/, ''),
        load,
    ]),
);

/** Carga el bundle de la página cuyo identificador entregó Laravel a Inertia. */
export function resolvePage(name: string) {
    const load = pageLoaders.get(name);

    if (!load) {
        throw new Error(`Unknown Inertia page: ${name}`);
    }

    return load();
}
