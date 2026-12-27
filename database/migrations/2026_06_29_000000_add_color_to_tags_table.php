<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Migración que gestiona el color de las etiquetas. */
return new class extends Migration
{
    /** Aplica la estructura de base de datos para el color de las etiquetas. */
    public function up(): void
    {
        Schema::table('tags', function (Blueprint $table) {
            $table->string('color', 50)->nullable()->default('#0284c7')->after('description');
        });
    }

    /** Revierte los cambios de esta migración en el color de las etiquetas. */
    public function down(): void
    {
        Schema::table('tags', function (Blueprint $table) {
            $table->dropColumn('color');
        });
    }
};
