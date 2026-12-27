<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Migración que gestiona la eliminación de la tabla histórica de llaves de acceso. */
return new class extends Migration
{
    /** Elimina la tabla histórica de llaves de acceso. */
    public function up(): void
    {
        if (Schema::hasTable('passkeys')) {
            Schema::drop('passkeys');
        }
    }

    /** Vuelve a crear la tabla de llaves de acceso para revertir su eliminación. */
    public function down(): void
    {
        Schema::create('passkeys', function (Blueprint $table): void {
            $table->id();
            $table->morphs('authenticatable');
            $table->string('credential_id')->unique();
            $table->text('credential_public_key');
            $table->unsignedBigInteger('counter')->default(0);
            $table->string('name')->nullable();
            $table->timestamps();
        });
    }
};
