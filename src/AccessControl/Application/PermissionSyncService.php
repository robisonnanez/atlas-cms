<?php

namespace Atlas\AccessControl\Application;

use App\Models\Menu;
use App\Models\Modulo;
use App\Models\Permission;

/** Mantiene disponibles los permisos que la navegación administrativa referencia. */
class PermissionSyncService
{
    /** Construye el identificador de permiso de acceso a partir del ID del módulo. */
    public static function modulePermissionName(int $moduleId): string
    {
        return "module.{$moduleId}.access";
    }

    /** Crea los permisos faltantes de menús y módulos y devuelve cuántos se agregaron. */
    public function syncFromMenu(): int
    {
        $menuPermissionNames = Menu::query()
            ->whereNotNull('permission_name')
            ->where('permission_name', '!=', '')
            ->pluck('permission_name');

        $modulePermissionNames = Modulo::query()
            ->pluck('idModulos')
            ->map(fn (int $id) => self::modulePermissionName($id));

        $permissionNames = $menuPermissionNames
            ->merge($modulePermissionNames)
            ->unique()
            ->values();

        $created = 0;

        foreach ($permissionNames as $name) {
            $permission = Permission::findOrCreate($name, 'web');

            if ($permission->wasRecentlyCreated) {
                $created++;
            }
        }

        return $created;
    }
}
