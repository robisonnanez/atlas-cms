<?php

namespace App\Providers;

use App\Actions\Fortify\CreateNewUser;
use App\Actions\Fortify\ResetUserPassword;
use App\Models\Plugin;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;
use Modules\Plugins\AtlasOAuthConnect\Support\OAuthProviderRegistry;
use Throwable;

/** Adapta las pantallas, acciones y límites de autenticación de Fortify a Atlas. */
class FortifyServiceProvider extends ServiceProvider
{
    /** Registra los servicios de autenticación que utiliza el proveedor. */
    public function register(): void
    {
        //
    }

    /** Conecta las acciones, pantallas y límites de Fortify. */
    public function boot(): void
    {
        $this->configureActions();
        $this->configureViews();
        $this->configureRateLimiting();
    }

    /** Asocia las acciones de registro, perfil y contraseña con las implementaciones del CMS. */
    private function configureActions(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
        Fortify::createUsersUsing(CreateNewUser::class);
    }

    /** Indica a Fortify qué páginas de Inertia debe mostrar en cada flujo. */
    private function configureViews(): void
    {
        Fortify::loginView(function (Request $request) {
            $theme = (string) env('VITE_UI_THEME', 'laravel');
            $view = $theme === 'atlantis' ? 'auth/login-atlantis' : 'auth/login-default';

            return Inertia::render($view, [
                'canResetPassword' => Features::enabled(Features::resetPasswords()),
                'canRegister' => Features::enabled(Features::registration()),
                'status' => $request->session()->get('status'),
                'oauthMessage' => $request->session()->get('oauth_message'),
                'oauthProviders' => $this->resolveOAuthProviders(),
            ]);
        });

        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('auth/reset-password', [
            'email' => $request->email,
            'token' => $request->route('token'),
        ]));

        Fortify::requestPasswordResetLinkView(fn (Request $request) => Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::verifyEmailView(fn (Request $request) => Inertia::render('auth/verify-email', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::registerView(fn () => Inertia::render('auth/register'));

        Fortify::twoFactorChallengeView(fn () => Inertia::render('auth/two-factor-challenge'));

        Fortify::confirmPasswordView(fn () => Inertia::render('auth/confirm-password'));
    }

    /** Obtiene los proveedores externos que deben aparecer como opciones de inicio de sesión. */
    private function resolveOAuthProviders(): array
    {
        try {
            if (! Schema::hasTable('plugins')) {
                return [];
            }

            $pluginActive = Plugin::query()
                ->where('slug', 'atlas-oauth-connect')
                ->where('is_active', true)
                ->exists();

            if (! $pluginActive) {
                return [];
            }

            $registry = OAuthProviderRegistry::enabled();

            return collect($registry)
                ->map(fn (array $provider, string $key) => [
                    'key' => $key,
                    'label' => $provider['label'],
                    'redirect_url' => url("/auth/oauth/{$key}/redirect"),
                ])
                ->values()
                ->all();
        } catch (Throwable) {
            return [];
        }
    }

    /** Define los límites de solicitudes de autenticación. */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('two-factor', function (Request $request) {
            return Limit::perMinute(5)->by($request->session()->get('login.id'));
        });

        RateLimiter::for('login', function (Request $request) {
            $throttleKey = Str::transliterate(Str::lower($request->input(Fortify::username())).'|'.$request->ip());

            return Limit::perMinute(5)->by($throttleKey);
        });
    }
}
