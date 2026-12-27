<?php

namespace Modules\Plugins\AtlasOAuthConnect;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Modules\Plugins\AtlasOAuthConnect\Support\OAuthConfig;

/** Conecta el plugin con los puntos de extensión y las rutas de Atlas CMS. */
class PluginServiceProvider extends ServiceProvider
{
    /** Registra los servicios y la configuración que utiliza la extensión. */
    public function register(): void
    {
        // V1.0.0 usa Laravel Socialite para Google/Gmail.
    }

    /** Inicializa los hooks o rutas que ofrece la extensión una vez iniciado Laravel. */
    public function boot(): void
    {
        OAuthConfig::boot();

        $this->loadMigrationsFrom(__DIR__.'/../database/migrations');

        $this->registerRoutes();
    }

    /** Carga los archivos de rutas que distribuye el plugin. */
    protected function registerRoutes(): void
    {
        Route::middleware(['web'])
            ->group(__DIR__.'/../routes/web.php');

        Route::middleware(['web', 'auth'])
            ->prefix('admin/plugins/atlas-oauth-connect')
            ->name('admin.plugins.atlas-oauth-connect.')
            ->group(__DIR__.'/../routes/admin.php');
    }
}
