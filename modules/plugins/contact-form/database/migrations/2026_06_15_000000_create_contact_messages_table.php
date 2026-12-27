<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Migración que gestiona la tabla de mensajes del formulario de contacto. */
return new class extends Migration
{
    /** Aplica la estructura de base de datos para la tabla de mensajes del formulario de contacto. */
    public function up(): void
    {
        Schema::create('contact_messages', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email');
            $table->string('phone')->nullable();
            $table->string('subject')->nullable();
            $table->text('message');
            $table->string('ip_address')->nullable();
            $table->text('user_agent')->nullable();
            $table->boolean('is_read')->default(false);
            $table->timestamps();
        });
    }

    /** Revierte los cambios de esta migración en la tabla de mensajes del formulario de contacto. */
    public function down(): void
    {
        Schema::dropIfExists('contact_messages');
    }
};
