<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Migración que gestiona la jerarquía y los metadatos de categorías. */
return new class extends Migration
{
    /** Aplica la estructura de base de datos para la jerarquía y los metadatos de categorías. */
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->unsignedInteger('sort_order')->default(0)->after('parent_id');
            $table->string('color', 50)->nullable()->after('sort_order');
            $table->string('icon', 50)->nullable()->after('color');
        });
    }

    /** Revierte los cambios de esta migración en la jerarquía y los metadatos de categorías. */
    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->dropColumn(['sort_order', 'color', 'icon']);
        });
    }
};
