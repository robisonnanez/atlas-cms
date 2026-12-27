<?php

namespace App\Providers;

use Atlas\Content\Domain\Contracts\ContentRendererContract;
use Atlas\Menus\Domain\Contracts\MenuResolverContract;
use Atlas\Modules\Domain\Contracts\ContentModuleManagerContract;
use App\Models\Plugin;
use Atlas\Plugins\Application\CmsHookManager;
use Atlas\Modules\Application\ContentModuleManager;
use Atlas\Content\Application\ContentRenderer;
use Atlas\Installation\Infrastructure\InstallStateStore;
use Atlas\Menus\Infrastructure\MenuResolver;
use Atlas\Plugins\Infrastructure\PluginAutoloader;
use Atlas\Plugins\Infrastructure\PluginManager;
use Atlas\Content\Application\SeoMetadataBuilder;
use Atlas\Themes\Infrastructure\ThemeManager;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;
use Throwable;

/** Conecta los contratos del CMS, las extensiones y los servicios de Laravel. */
class CmsServiceProvider extends ServiceProvider
{
    /** Registra implementaciones compartidas y mantiene los alias de extensiones existentes. */
    public function register(): void
    {
        $this->app->singleton(CmsHookManager::class);
        $this->app->singleton(InstallStateStore::class);
        $this->app->singleton(ThemeManager::class);
        $this->app->singleton(PluginManager::class);
        $this->app->singleton(PluginAutoloader::class);
        $this->app->singleton(SeoMetadataBuilder::class);
        $this->app->singleton(ContentRendererContract::class, ContentRenderer::class);
        $this->app->singleton(MenuResolverContract::class, MenuResolver::class);
        $this->app->singleton(ContentModuleManagerContract::class, ContentModuleManager::class);
        $this->app->singleton(ContentModuleManager::class);

        foreach (require base_path('bootstrap/cms-class-aliases.php') as $class => $alias) {
            $this->app->alias($class, $alias);
        }

        $this->autoloadPlugins();
    }

    /** Inicializa los proveedores de los plugins habilitados. */
    public function boot(): void
    {
        $this->registerPluginProviders();
    }

    /**
     * Autocarga dinámica de espacios de nombres para todos los plugins
     * presentes en el directorio de módulos de Atlas CMS.
     */
    protected function autoloadPlugins(): void
    {
        try {
            $pluginPath = config('atlas.plugin_path', base_path('modules/plugins'));
            /** @var PluginAutoloader $autoloader */
            $autoloader = $this->app->make(PluginAutoloader::class);
            $autoloader->registerAll($pluginPath);
        } catch (Throwable) {
            // Silencioso durante etapas tempranas de arranque
        }
    }

    /** Activa los proveedores de plugins habilitados y registra sus migraciones si existen. */
    protected function registerPluginProviders(): void
    {
        try {
            if (! Schema::hasTable('plugins')) {
                return;
            }

            $pluginPath = config('atlas.plugin_path', base_path('modules/plugins'));

            Plugin::query()
                ->where('is_active', true)
                ->whereNotNull('provider')
                ->get(['slug', 'provider'])
                ->filter(fn (Plugin $plugin) => ! empty($plugin->provider))
                ->each(function (Plugin $plugin) use ($pluginPath): void {
                    $provider = (string) $plugin->provider;

                    if (! class_exists($provider)) {
                        return;
                    }

                    if (method_exists($this->app, 'providerIsLoaded') && $this->app->providerIsLoaded($provider)) {
                        return;
                    }

                    $this->app->register($provider);

                    // Registro automático de migraciones si el plugin contiene directorio database/migrations
                    $migrationsDir = $pluginPath.'/'.$plugin->slug.'/database/migrations';
                    if (File::isDirectory($migrationsDir)) {
                        $this->loadMigrationsFrom($migrationsDir);
                    }
                });
        } catch (Throwable) {
            // Durante instalación o migraciones iniciales Atlas no debe romper
            // si la tabla de plugins todavía no existe o la BD no está lista.
        }
    }
}
