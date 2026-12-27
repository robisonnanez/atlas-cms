import { Form, Head, Link } from '@inertiajs/react';
import { LoginOAuthNotice, LoginOAuthProviders } from '@/features/auth/components/login-oauth';
import type { LoginOAuthProvider } from '@/features/auth/components/login-oauth';
import { ThemeSwitcher } from '@/layouts/components/theme-switcher';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = { status?: string; canResetPassword: boolean; oauthProviders?: LoginOAuthProvider[]; oauthMessage?: string };

/** Presenta el formulario de inicio de sesión del diseño base. */
export default function LoginDefault({ canResetPassword, oauthProviders = [], oauthMessage, status }: Props) {
  return (
    <>
      <div className="absolute end-3 top-2 sm:end-5">
        <ThemeSwitcher />
      </div>
      <Head title="Log in" />
      <main lang="en" className="flex min-h-screen items-center justify-center bg-muted px-4 pb-10 pt-16">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-foreground">Log in</h1>
          <p className="mt-1 text-sm text-muted-foreground">Access your account with your credentials.</p>

          <LoginOAuthNotice message={oauthMessage} />
          {status && <div role="status" className="mt-4 rounded-lg border border-emerald-200 bg-success-surface px-4 py-3 text-sm text-success-text">{status}</div>}

          <Form {...store.form()} className="mt-6 space-y-4">
            {({ processing, errors }) => (
              <>
                <div>
                  <label className="mb-1 block text-sm font-medium text-foreground" htmlFor="email">Email</label>
                  <input id="email" name="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} type="email" autoComplete="username" className="w-full rounded-lg border border-input px-3 py-2 text-foreground outline-none focus:border-slate-500" placeholder="you@example.com" />
                  {errors.email && <p id="email-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.email}</p>}
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-foreground" htmlFor="password">Password</label>
                  <input id="password" name="password" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : undefined} type="password" autoComplete="current-password" className="w-full rounded-lg border border-input px-3 py-2 text-foreground outline-none focus:border-slate-500" placeholder="Your password" />
                  {errors.password && <p id="password-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.password}</p>}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-sm text-foreground">
                    <input name="remember" value="1" type="checkbox" className="h-4 w-4 rounded border-input" />
                    Remember me
                  </label>
                  {canResetPassword && <a href={request().url} className="text-sm text-foreground hover:text-foreground">Forgot password?</a>}
                </div>

                <button type="submit" disabled={processing} className="w-full rounded-lg bg-slate-900 px-4 py-2.5 font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">
                  {processing ? 'Signing in...' : 'Sign in'}
                </button>

                <LoginOAuthProviders providers={oauthProviders} />

                <p className="text-center text-xs text-muted-foreground">
                  Need help? <Link href="/auth/error" className="text-link underline underline-offset-2">Open support page</Link>
                </p>
              </>
            )}
          </Form>
        </div>
      </main>
    </>
  );
}
