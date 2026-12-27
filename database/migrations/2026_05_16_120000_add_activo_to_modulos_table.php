<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Migración que gestiona la columna que indica si un módulo de navegación está activo. */
return new class extends Migration
{
    /** Aplica la estructura de base de datos para la columna que indica si un módulo de navegación está activo. */
    public function up(): void
    {
        Schema::table('modulos', function (Blueprint $table): void {
            $table->boolean('activo')->default(true)->after('detalle')->comment('Estado del modulo');
        });
    }

    /** Revierte los cambios de esta migración en la columna que indica si un módulo de navegación está activo. */
    public function down(): void
    {
        Schema::table('modulos', function (Blueprint $table): void {
            $table->dropColumn('activo');
        });
    }
};
