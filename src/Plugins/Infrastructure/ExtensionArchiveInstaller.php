<?php

namespace Atlas\Plugins\Infrastructure;

use Atlas\Plugins\Application\CmsHookManager;
use Atlas\Themes\Infrastructure\ThemeManager;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use RuntimeException;
use ZipArchive;

/** Instala paquetes de extensiones a partir de sus archivos ZIP y manifiestos. */
class ExtensionArchiveInstaller
{
    /** Resuelve los servicios que registran las extensiones instaladas y notifican al CMS. */
    public function __construct(
        protected ?PluginAutoloader $autoloader = null,
        protected ?CmsHookManager $hooks = null,
        protected ?PluginManager $pluginManager = null,
        protected ?ThemeManager $themeManager = null,
    ) {
        $this->autoloader = $autoloader ?? app(PluginAutoloader::class);
        $this->hooks = $hooks ?? app(CmsHookManager::class);
        $this->pluginManager = $pluginManager ?? app(PluginManager::class);
        $this->themeManager = $themeManager ?? app(ThemeManager::class);
    }

    /** Extrae un plugin, registra su namespace y sincroniza los metadatos de instalación. */
    public function installPluginArchive(UploadedFile $archive): array
    {
        $result = $this->installArchive(
            archive: $archive,
            manifestName: 'plugin.json',
            destinationRoot: config('atlas.plugin_path', base_path('modules/plugins')),
        );

        $targetPath = $result['target_path'];
        $slug = $result['slug'];
        $manifest = $result['manifest'];

        // Registrar inmediatamente el autoloader PSR-4 para el nuevo plugin
        $this->autoloader->registerPluginDirectory($targetPath);

        // Si el plugin incluye migraciones, ejecutarlas
        $migrationsPath = $targetPath.'/database/migrations';
        if (File::isDirectory($migrationsPath)) {
            $relativePath = str_replace(base_path().'/', '', $migrationsPath);
            Artisan::call('migrate', [
                '--path' => $relativePath,
                '--force' => true,
            ]);
        }

        // Sincronizar en base de datos
        $this->pluginManager->syncDiscovered();

        // Disparar hook de instalación de plugin
        $this->hooks->doAction('plugin.installed', $slug, $targetPath, $manifest);

        return $result;
    }

    /** Extrae el tema y sincroniza el catálogo con el manifiesto instalado. */
    public function installThemeArchive(UploadedFile $archive): array
    {
        $result = $this->installArchive(
            archive: $archive,
            manifestName: 'theme.json',
            destinationRoot: resource_path('views/themes'),
        );

        $targetPath = $result['target_path'];
        $slug = $result['slug'];
        $manifest = $result['manifest'];

        // Sincronizar en base de datos
        $this->themeManager->syncDiscovered();

        // Disparar hook de instalación de tema
        $this->hooks->doAction('theme.installed', $slug, $targetPath, $manifest);

        return $result;
    }

    /** Ubica el manifiesto esperado en el ZIP y prepara el directorio de la extensión. */
    protected function installArchive(UploadedFile $archive, string $manifestName, string $destinationRoot): array
    {
        if (! class_exists(ZipArchive::class)) {
            throw new RuntimeException('La extensión ZIP no está disponible en el servidor.');
        }

        $tempRoot = storage_path('app/tmp/'.Str::uuid());
        $extractPath = $tempRoot.'/extract';
        File::ensureDirectoryExists($extractPath);

        try {
            $zip = new ZipArchive;
            $status = $zip->open($archive->getRealPath());

            if ($status !== true) {
                throw new RuntimeException('No se pudo abrir el archivo ZIP cargado.');
            }

            $zip->extractTo($extractPath);
            $zip->close();

            $manifestPath = collect(File::allFiles($extractPath))
                ->filter(fn ($file) => $file->getFilename() === $manifestName)
                ->sortBy(fn ($file) => substr_count($file->getPathname(), DIRECTORY_SEPARATOR))
                ->map(fn ($file) => $file->getPathname())
                ->first();

            if (! $manifestPath) {
                throw new RuntimeException("No se encontró {$manifestName} dentro del ZIP.");
            }

            $manifest = json_decode(File::get($manifestPath), true);

            if (! is_array($manifest)) {
                throw new RuntimeException("El archivo {$manifestName} no contiene JSON válido.");
            }

            $packageRoot = dirname($manifestPath);
            $slug = Str::slug($manifest['slug'] ?? basename($packageRoot));
            $targetPath = rtrim($destinationRoot, DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR.$slug;

            File::ensureDirectoryExists($destinationRoot);

            if (File::isDirectory($targetPath)) {
                File::deleteDirectory($targetPath);
            }

            if (! File::copyDirectory($packageRoot, $targetPath)) {
                throw new RuntimeException('No fue posible copiar el paquete al directorio final.');
            }

            return [
                'slug' => $slug,
                'target_path' => $targetPath,
                'manifest' => $manifest,
            ];
        } finally {
            if (File::isDirectory($tempRoot)) {
                File::deleteDirectory($tempRoot);
            }
        }
    }
}
