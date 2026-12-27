import AuthLayoutTemplate from '@/layouts/auth/auth-simple-layout';

/** Proporciona el marco común de las páginas de autenticación. */
export default function AuthLayout({
    title = '',
    description = '',
    children,
}: {
    title?: string;
    description?: string;
    children: React.ReactNode;
}) {
    return (
        <AuthLayoutTemplate title={title} description={description}>
            {children}
        </AuthLayoutTemplate>
    );
}
