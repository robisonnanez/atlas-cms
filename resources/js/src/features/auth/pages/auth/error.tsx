import { Head, Link } from '@inertiajs/react';

/** Presenta la pantalla de error y sus acciones de navegación. */
export default function AuthErrorPage() {
  return (
    <>
      <Head title="Error" />
      <div className="atlantis-theme flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-xl rounded-2xl border border-border bg-card p-10 text-center atlas-shadow">
          <p className="text-6xl font-bold text-brand-text">500</p>
          <h1 className="mt-4 text-3xl font-semibold text-foreground">Unexpected Error</h1>
          <p className="mt-3 text-muted-foreground">Something went wrong while processing your request. Please try again or return to login.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/login" className="rounded-lg bg-brand px-5 py-2 font-medium text-white hover:bg-brand-hover">Return to login</Link>
            <Link href="/" className="rounded-lg border border-input px-5 py-2 font-medium text-foreground hover:bg-border">Go home</Link>
          </div>
        </div>
      </div>
    </>
  );
}