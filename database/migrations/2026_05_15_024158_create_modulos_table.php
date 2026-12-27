<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Migración que gestiona la tabla de módulos de navegación del panel. */
return new class extends Migration
{
    /** Aplica la estructura de base de datos para la tabla de módulos de navegación del panel. */
    public function up(): void
    {
        Schema::create('modulos', function (Blueprint $table): void {
            $table->integer('idModulos')->comment('Id del Modulo');
            $table->primary('idModulos');
            $table->string('nmodulo', 60)->comment('Nombre del modulo');
            $table->tinyInteger('orden')->nullable()->comment('Orden de los modulos');
            $table->string('icono', 60)->nullable()->comment('Icono del modulo');
            $table->string('color', 60)->nullable()->comment('Color del modulo');
            $table->string('detalle', 60)->nullable()->comment('Texto descriptivo del modulo');
            $table->timestamps();
        });
    }

    /** Revierte los cambios de esta migración en la tabla de módulos de navegación del panel. */
    public function down(): void
    {
        Schema::dropIfExists('modulos');
    }
};
