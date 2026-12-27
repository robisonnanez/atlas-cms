<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/** Coordina la carga inicial de datos de la aplicación. */
class DatabaseSeeder extends Seeder
{
    /** Ejecuta los seeders que preparan una instalación de Atlas. */
    public function run(): void
    {
        $this->call(SuperAdminSeeder::class);
        $this->call(AtlasCmsSeeder::class);
    }
}
