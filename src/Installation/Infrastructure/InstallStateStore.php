<?php

namespace Atlas\Installation\Infrastructure;

use Illuminate\Filesystem\Filesystem;

/** Representa el estado de instalación con el archivo de marca configurado por Atlas. */
class InstallStateStore
{
    /** Recibe el sistema de archivos que lee y escribe la marca de instalación. */
    public function __construct(
        protected Filesystem $files,
    ) {}

    /** Comprueba si existe la marca de instalación completada. */
    public function installed(): bool
    {
        return $this->files->exists(config('atlas.installation_lock'));
    }

    /** Crea la marca con la fecha de instalación y prepara su directorio si hace falta. */
    public function markInstalled(): void
    {
        $this->files->ensureDirectoryExists(dirname(config('atlas.installation_lock')));
        $this->files->put(config('atlas.installation_lock'), now()->toIso8601String());
    }
}
