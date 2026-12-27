<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('users', 'password_text')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->dropColumn('password_text');
            });
        }

        if (Schema::hasTable('activity_log')) {
            DB::table('activity_log')->select('id', 'properties')
                ->where('properties', 'like', '%password_text%')
                ->chunkById(200, function ($rows): void {
                    foreach ($rows as $row) {
                        $properties = json_decode($row->properties, true, flags: JSON_THROW_ON_ERROR);
                        unset($properties['attributes']['password_text'], $properties['old']['password_text'], $properties['password_text']);
                        DB::table('activity_log')->where('id', $row->id)->update([
                            'properties' => json_encode($properties, JSON_THROW_ON_ERROR),
                        ]);
                    }
                });
        }
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->text('password_text')->nullable();
        });
    }
};
