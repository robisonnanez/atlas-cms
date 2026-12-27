<?php

namespace Atlas\Installation\Infrastructure;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Throwable;

class InstallStateStore
{
    public function __construct(private InstallConfiguration $configuration) {}

    public function installed(): bool
    {
        if (is_file(config('atlas.installation_lock'))) {
            return true;
        }

        try {
            return Schema::hasTable('users') && DB::table('users')->exists();
        } catch (Throwable) {
            return false;
        }
    }

    public function markInstalled(): void
    {
        $this->configuration->write(config('atlas.installation_lock'), now()->toIso8601String());
    }
}
