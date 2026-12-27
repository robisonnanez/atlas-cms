<?php

namespace Atlas\Installation\Infrastructure;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class InstallConfiguration
{
    public function path(): string
    {
        return storage_path('app/private/atlas-database.enc');
    }

    public function read(): ?array
    {
        if (! is_file($this->path())) {
            return null;
        }

        return json_decode(Crypt::decryptString(file_get_contents($this->path())), true, flags: JSON_THROW_ON_ERROR);
    }

    public function restore(): void
    {
        DB::extend('atlas-vault', function (array $config, string $name) {
            return app('db.factory')->make($this->connectionSettings($this->read()), $name);
        });

        config([
            'database.connections.atlas_installed' => ['driver' => 'atlas-vault'],
            'database.default' => 'atlas_installed',
        ]);
    }

    private function connectionSettings(array $settings): array
    {
        return array_replace(config('database.connections.'.$settings['driver']), $settings, [
            'url' => null,
            'unix_socket' => '',
        ]);
    }

    public function activate(array $settings): void
    {
        $connection = $this->connectionSettings($settings);

        config([
            'database.connections.atlas_installed' => $connection,
            'database.default' => 'atlas_installed',
        ]);

        DB::purge('atlas_installed');
    }

    public function reserve(array $settings): void
    {
        $existing = $this->read();

        if ($existing !== null) {
            if ($existing !== $settings) {
                throw ValidationException::withMessages([
                    'installation' => 'Una instalación ya inició en otra conexión. Usa la conexión original para reanudarla.',
                ]);
            }

            return;
        }

        $this->write($this->path(), Crypt::encryptString(json_encode($settings, JSON_THROW_ON_ERROR)));
    }

    public function write(string $path, string $contents): void
    {
        $directory = dirname($path);
        $temporary = tempnam($directory, '.atlas-');

        if ($temporary === false || dirname($temporary) !== $directory) {
            throw new RuntimeException('Atlas no pudo crear el archivo de configuración.');
        }

        try {
            if (! chmod($temporary, 0600) || file_put_contents($temporary, $contents) !== strlen($contents)
                || ! rename($temporary, $path)) {
                throw new RuntimeException('Atlas no pudo guardar la configuración.');
            }
        } finally {
            if (is_file($temporary)) {
                unlink($temporary);
            }
        }
    }

    public function exclusively(callable $callback): mixed
    {
        $lock = fopen(dirname($this->path()).'/atlas-setup.lock', 'c');

        if ($lock === false) {
            throw new RuntimeException('Atlas no pudo abrir el bloqueo de instalación.');
        }

        try {
            if (! flock($lock, LOCK_EX | LOCK_NB)) {
                throw ValidationException::withMessages([
                    'installation' => 'Hay otra instalación en curso. Espera antes de reintentar.',
                ]);
            }

            return $callback();
        } finally {
            fclose($lock);
        }
    }
}
