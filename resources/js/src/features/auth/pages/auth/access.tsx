import { Head, Link } from '@inertiajs/react';

/** Presenta la pantalla de acceso denegado con navegación de retorno. */
export default function AuthAccessPage() {
  return (
    <>
      <Head title="Access Denied" />
      <div className="atlantis-theme flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-xl rounded-2xl border border-border bg-card p-10 text-center atlas-shadow">
          <p className="text-6xl font-bold text-warning-text">403</p>
          <h1 className="mt-4 text-3xl font-semibold text-foreground">Access Denied</h1>
          <p className="mt-3 text-muted-foreground">You do not have permission to access this section. Contact your administrator if needed.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard" className="rounded-lg bg-brand px-5 py-2 font-medium text-white hover:bg-brand-hover">Back to dashboard</Link>
            <Link href="/login" className="rounded-lg border border-input px-5 py-2 font-medium text-foreground hover:bg-border">Login with another account</Link>
          </div>
        </div>
      </div>
    </>
  );
}