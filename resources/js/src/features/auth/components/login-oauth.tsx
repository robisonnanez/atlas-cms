import { useEffect, useRef } from 'react';
import { useAtlasLocale } from '@/app/lib/atlas-locale';

export type LoginOAuthProvider = {
    key: string;
    label: string;
    redirect_url: string;
};

export function LoginOAuthNotice({ message }: { message?: string }) {
    const notice = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (message) {
            notice.current?.focus();
        }
    }, [message]);

    if (!message) {
        return null;
    }

    return (
        <div ref={notice} role="alert" tabIndex={-1} className="mt-4 rounded-lg border border-input bg-danger-surface px-4 py-3 text-sm text-danger-text">
            {message}
        </div>
    );
}

export function LoginOAuthProviders({ providers }: { providers: LoginOAuthProvider[] }) {
    const { t } = useAtlasLocale();

    if (!providers.length) {
        return null;
    }

    return (
        <div className="space-y-2 border-t border-border pt-4">
            <p id="oauth-destination" className="text-center text-sm text-muted-foreground">
                {t('El proveedor abrirá su página de acceso en esta pestaña.', 'The provider will open its sign-in page in this tab.')}
            </p>
            {providers.map((provider) => (
                <a
                    key={provider.key}
                    href={provider.redirect_url}
                    aria-describedby="oauth-destination"
                    className="flex min-h-11 items-center justify-center rounded-lg border border-input bg-muted px-4 py-3 text-sm font-medium text-foreground hover:bg-accent"
                >
                    {t(`Continuar con ${provider.label}`, `Continue with ${provider.label}`)}
                </a>
            ))}
        </div>
    );
}
