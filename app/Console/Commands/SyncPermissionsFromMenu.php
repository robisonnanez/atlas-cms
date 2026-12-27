<?php

namespace App\Console\Commands;

use Atlas\AccessControl\Application\PermissionSyncService;
use Illuminate\Console\Command;

/** Sincroniza los permisos que utiliza la navegación desde Artisan. */
class SyncPermissionsFromMenu extends Command
{
    protected $signature = 'permissions:sync-from-menu';

    protected $description = 'Sync permission names from menu.permission_name into spatie permissions table';

    /** Solicita la creación de permisos faltantes e informa su número. */
    public function handle(PermissionSyncService $service): int
    {
        $created = $service->syncFromMenu();
        $this->info("Permissions synced. Newly created: {$created}");

        return self::SUCCESS;
    }
}
