<?php

namespace App\Providers;

use Atlas\Installation\Infrastructure\InstallConfiguration;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

/** Configura los valores comunes de Laravel para Atlas CMS. */
class AppServiceProvider extends ServiceProvider
{
    /** Incorpora la configuración de Atlas al contenedor de Laravel. */
    public function register(): void
    {
        $this->mergeConfigFrom(config_path('atlas.php'), 'atlas');

        $installation = $this->app->make(InstallConfiguration::class);

        if (is_file($installation->path())) {
            $installation->restore();
        }
    }

    /** Configura el acceso de superadministración y aplica los valores por defecto de la aplicación. */
    public function boot(): void
    {
        Gate::before(static function ($user, string $ability): ?bool {
            return method_exists($user, 'hasRole') && $user->hasRole('super-admin') ? true : null;
        });

        $this->configureDefaults();
    }

    /** Establece fechas inmutables y las reglas del entorno para comandos y contraseñas. */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
