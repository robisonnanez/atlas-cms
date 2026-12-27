import { router } from '@inertiajs/react';
import { useEffect } from 'react';

/** Compone las vistas de correo y la navegación del buzón de demostración. */
export default function MailApp() {
    useEffect(() => {
        router.visit('/apps/mail/inbox', { replace: true });
    }, []);

    return null;
}
