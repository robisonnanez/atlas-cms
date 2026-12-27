<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Migración que gestiona el nombre de grupo de los campos personalizados. */
return new class extends Migration
{
    /** Aplica la estructura de base de datos para el nombre de grupo de los campos personalizados. */
    public function up(): void
    {
        Schema::table('custom_fields', function (Blueprint $table) {
            $table->string('group_name')->default('General')->after('target_type');
        });
    }

    /** Revierte los cambios de esta migración en el nombre de grupo de los campos personalizados. */
    public function down(): void
    {
        Schema::table('custom_fields', function (Blueprint $table) {
            $table->dropColumn('group_name');
        });
    }
};
