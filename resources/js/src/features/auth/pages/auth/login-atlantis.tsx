import { Form, Head, Link } from '@inertiajs/react';
import { Password } from 'primereact/password';
import { LoginOAuthNotice, LoginOAuthProviders } from '@/features/auth/components/login-oauth';
import type { LoginOAuthProvider } from '@/features/auth/components/login-oauth';
import { ThemeSwitcher } from '@/layouts/components/theme-switcher';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
  status?: string;
  canResetPassword: boolean;
  oauthProviders?: LoginOAuthProvider[];
  oauthMessage?: string;
};

/** Presenta el inicio de sesión con el diseño Atlantis y las opciones externas habilitadas. */
export default function LoginAtlantis({ canResetPassword, oauthProviders = [], oauthMessage, status }: Props) {
  return (
    <>
      <div className="absolute end-3 top-2 sm:end-5">
        <ThemeSwitcher />
      </div>
      <Head title="Acceso" />
      <main className="atlantis-theme min-h-screen bg-background px-4 pb-10 pt-16">
        <div className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-2xl border border-border bg-card atlas-shadow lg:grid-cols-2">
          <div className="hidden flex-col justify-between atlas-auth-banner p-10 lg:flex">
            <div className="space-y-4">
              <img src="/atlas-cms-logo.png" alt="Atlas CMS" className="atlas-logo-backdrop h-28 w-auto rounded-xl object-contain p-2" />
              <p className="text-sm text-muted-foreground">Panel editorial, sitios públicos y arquitectura modular para Atlas CMS.</p>
            </div>
            <div>
              <p className="text-3xl font-semibold text-foreground">Bienvenido de nuevo</p>
              <p className="mt-3 text-muted-foreground">Inicia sesión para continuar administrando contenido, permisos, temas, plugins y configuración del sitio.</p>
            </div>
          </div>

          <div className="p-6 sm:p-10">
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <img src="/atlas-cms-logo.png" alt="Atlas CMS" className="atlas-logo-backdrop h-16 w-auto rounded-lg object-contain p-1" />
              <div>
                <p className="text-2xl font-semibold text-foreground">Atlas CMS</p>
                <p className="text-sm text-muted-foreground">Acceso al panel administrativo</p>
              </div>
            </div>

            <h1 className="text-3xl font-semibold text-foreground">Iniciar sesión</h1>
            <p className="mt-2 text-sm text-muted-foreground">Usa tus credenciales para acceder a la plataforma.</p>

            <LoginOAuthNotice message={oauthMessage} />
            {status && <div role="status" className="mt-4 rounded-lg border border-emerald-500/40 bg-success-surface px-4 py-3 text-sm text-success-text">{status}</div>}

            <Form {...store.form()} className="mt-6 space-y-5">
              {({ processing, errors }) => (
                <>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-foreground" htmlFor="email">Correo</label>
                    <input id="email" name="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} type="email" autoComplete="username" className="w-full rounded-lg border border-input bg-muted px-3 py-2 text-foreground outline-none ring-0 placeholder:text-muted-foreground focus:border-brand-text" placeholder="tu@empresa.com" />
                    {errors.email && <p id="email-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.email}</p>}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-foreground" htmlFor="password">Contraseña</label>
                    <Password
                      inputId="password"
                      name="password" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : undefined}
                      autoComplete="current-password"
                      feedback={false}
                      toggleMask
                      className="atlantis-password-field"
                      inputClassName="rounded-lg border border-input bg-muted px-3 py-2 text-foreground outline-none ring-0 placeholder:text-muted-foreground focus:border-brand-text"
                      placeholder="Tu contraseña"
                    />
                    {errors.password && <p id="password-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.password}</p>}
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                      <input name="remember" value="1" type="checkbox" className="h-4 w-4 rounded border border-input bg-muted" />
                      Recordarme
                    </label>
                    {canResetPassword && <a href={request().url} className="text-sm text-brand-text hover:text-brand-text">Olvidé mi contraseña</a>}
                  </div>

                  <button type="submit" disabled={processing} className="w-full rounded-lg bg-brand px-4 py-2.5 font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60">
                    {processing ? 'Ingresando...' : 'Ingresar'}
                  </button>

                  <LoginOAuthProviders providers={oauthProviders} />

                  <p className="text-center text-xs text-muted-foreground">
                    ¿Necesitas ayuda? <Link href="/auth/error" className="text-brand-text underline underline-offset-2">Abrir soporte</Link>
                  </p>
                </>
              )}
            </Form>
          </div>
        </div>
      </main>
    </>
  );
}
