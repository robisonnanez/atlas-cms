<?php

namespace Atlas\Installation\Application;

use Atlas\Installation\Infrastructure\InstallConfiguration;
use Illuminate\Database\Connection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

class ValidateAtlasDatabase
{
    public function __construct(private InstallConfiguration $configuration) {}

    public function connect(array $settings): Connection
    {
        $this->configuration->activate($settings);
        $connection = DB::connection();

        try {
            $connection->getPdo();
        } catch (Throwable) {
            throw ValidationException::withMessages([
                'database' => 'No se pudo comprobar la base. Revisa el servidor, las credenciales y los permisos del usuario.',
            ]);
        }

        try {
            $this->assertAvailable($connection, $settings);
            $this->assertPrivileges($connection, $settings['database']);
        } catch (ValidationException $exception) {
            throw $exception;
        } catch (Throwable) {
            throw ValidationException::withMessages([
                'database' => 'No se pudo comprobar la base y sus permisos. Revisa los permisos del usuario indicado.',
            ]);
        }

        return $connection;
    }

    public function assertAvailable(Connection $connection, array $settings): void
    {
        $schema = $connection->getSchemaBuilder();
        $hasObjects = $schema->getTables(schema: $settings['database']) !== []
            || $schema->getViews(schema: $settings['database']) !== [];
        $reserved = $this->configuration->read();

        if ($reserved !== null && $reserved !== $settings) {
            throw ValidationException::withMessages([
                'database' => 'Una instalación ya inició. Introduce la conexión original para reanudarla.',
            ]);
        }

        if ($hasObjects && $reserved !== $settings) {
            throw ValidationException::withMessages([
                'database' => 'La base ya contiene objetos. Usa una base vacía dedicada a esta instalación.',
            ]);
        }

    }

    private function assertPrivileges(Connection $connection, string $database): void
    {
        $available = [];

        foreach ($connection->select('SHOW GRANTS FOR CURRENT_USER()') as $row) {
            $grant = (string) array_values((array) $row)[0];

            if (! preg_match('/\AGRANT (.+?) ON (\*|\x60[^\x60]+\x60)\.\* TO /i', $grant, $match)) {
                continue;
            }

            $schema = str_replace(['\\_', '\\%'], ['_', '%'], trim($match[2], chr(96)));

            if ($schema === '*' || $schema === $database) {
                $available = array_merge($available, explode(', ', strtoupper($match[1])));
            }
        }

        $required = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'ALTER', 'INDEX', 'DROP', 'REFERENCES'];

        if (! in_array('ALL PRIVILEGES', $available, true) && array_diff($required, $available) !== []) {
            throw ValidationException::withMessages([
                'database' => 'Asigna directamente al usuario los permisos de lectura, escritura y cambios de esquema sobre esta base.',
            ]);
        }
    }
}
