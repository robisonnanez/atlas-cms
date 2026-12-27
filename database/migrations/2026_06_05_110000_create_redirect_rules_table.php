<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Migración que gestiona la tabla de reglas de redirección. */
return new class extends Migration
{
    /** Aplica la estructura de base de datos para la tabla de reglas de redirección. */
    public function up(): void
    {
        Schema::create('redirect_rules', function (Blueprint $table) {
            $table->id();
            $table->string('source_path')->unique();
            $table->string('target_url');
            $table->unsignedSmallInteger('status_code')->default(301);
            $table->unsignedBigInteger('hits')->default(0);
            $table->boolean('is_active')->default(true);
            $table->text('description')->nullable();
            $table->timestamp('last_accessed_at')->nullable();
            $table->timestamps();
        });
    }

    /** Revierte los cambios de esta migración en la tabla de reglas de redirección. */
    public function down(): void
    {
        Schema::dropIfExists('redirect_rules');
    }
};
