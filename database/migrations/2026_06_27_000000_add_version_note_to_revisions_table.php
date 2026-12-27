<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Migración que gestiona la nota de versión de las revisiones. */
return new class extends Migration
{
    /** Aplica la estructura de base de datos para la nota de versión de las revisiones. */
    public function up(): void
    {
        Schema::table('revisions', function (Blueprint $table) {
            $table->string('version_note')->nullable()->after('author_id');
        });
    }

    /** Revierte los cambios de esta migración en la nota de versión de las revisiones. */
    public function down(): void
    {
        Schema::table('revisions', function (Blueprint $table) {
            $table->dropColumn('version_note');
        });
    }
};
