import { useEffect, useRef } from 'react';
import { useAtlasLocale } from '@/app/lib/atlas-locale';

export function FormErrors({ errors }: { errors: object }) {
    const { t } = useAtlasLocale();
    const alert = useRef<HTMLDivElement>(null);
    const messages = Object.values(errors).flat().filter((value): value is string => typeof value === 'string' && value.length > 0);
    const hasErrors = messages.length > 0;

    useEffect(() => {
        if (hasErrors) {
            alert.current?.focus();
        }
    }, [hasErrors]);

    if (!hasErrors) {
        return null;
    }

    return (
        <div ref={alert} role="alert" tabIndex={-1} className="rounded-xl bg-danger-surface p-4 text-danger-text">
            <h2 className="font-semibold">{t('Revisa los datos del formulario', 'Review the form fields')}</h2>
            <ul className="mt-1 list-disc ps-5">
                {[...new Set(messages)].map(message => <li key={message}>{message}</li>)}
            </ul>
        </div>
    );
}
