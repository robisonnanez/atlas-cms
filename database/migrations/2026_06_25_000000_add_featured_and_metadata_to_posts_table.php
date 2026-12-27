<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Migración que gestiona la marca de destacado y metadatos de las entradas. */
return new class extends Migration
{
    /** Aplica la estructura de base de datos para la marca de destacado y metadatos de las entradas. */
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->boolean('is_featured')->default(false)->after('featured_media_id');
            $table->unsignedInteger('views_count')->default(0)->after('is_featured');
            $table->string('intro_image_url', 500)->nullable()->after('views_count');
            $table->timestamp('expires_at')->nullable()->after('published_at');
        });
    }

    /** Revierte los cambios de esta migración en la marca de destacado y metadatos de las entradas. */
    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->dropColumn(['is_featured', 'views_count', 'intro_image_url', 'expires_at']);
        });
    }
};