import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

export function NavigationProgress() {
    const [pending, setPending] = useState(0);

    useEffect(() => {
        const removeStart = router.on('start', () => setPending(count => count + 1));
        const removeFinish = router.on('finish', () => setPending(count => Math.max(0, count - 1)));

        return () => {
            removeStart();
            removeFinish();
        };
    }, []);

    const isSpanish = typeof document !== 'undefined' && document.documentElement.lang.startsWith('es');

    return (
        <>
            <div role="status" className="sr-only">{pending > 0 ? (isSpanish ? 'Cargando' : 'Loading') : ''}</div>
            {pending > 0 && <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-1 bg-accent"><div className="h-full w-1/3 bg-ring" /></div>}
        </>
    );
}
