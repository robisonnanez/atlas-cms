<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Migración que gestiona los directorios de la biblioteca y la relación con sus archivos. */
return new class extends Migration
{
    /** Aplica la estructura de base de datos para los directorios de la biblioteca y la relación con sus archivos. */
    public function up(): void
    {
        Schema::create('media_directories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::table('media', function (Blueprint $table) {
            $table->foreignId('directory_id')->nullable()->after('id')->constrained('media_directories')->nullOnDelete();
        });
    }

    /** Revierte los cambios de esta migración en los directorios de la biblioteca y la relación con sus archivos. */
    public function down(): void
    {
        Schema::table('media', function (Blueprint $table) {
            $table->dropConstrainedForeignId('directory_id');
        });

        Schema::dropIfExists('media_directories');
    }
};
