<?php

namespace App\Http\Middleware;

use App\Models\Menu;
use App\Models\Setting;
use Atlas\AccessControl\Application\PermissionSyncService;
use Illuminate\Http\Request;
use Inertia\Middleware;

/** Prepara los datos comunes de las respuestas Inertia. */
class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    /** Devuelve la versión de los recursos que permite detectar si el cliente debe recargar. */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /** Comparte los datos de sesión, navegación y configuración que consume el frontend. */
    public function share(Request $request): array
    {
        $user = $request->user();
        $navigation = [];
        $locale = app()->getLocale() === 'en' ? 'en' : 'es';

        if ($user) {
            $rows = Menu::query()
                ->with('modulo')
                ->where('cesdo', true)
                ->whereHas('modulo', fn ($query) => $query->where('activo', true))
                ->orderBy('idModulos')
                ->orderByRaw('COALESCE(orden, 9999) asc')
                ->get();

            $directPermissions = $user->getDirectPermissions()->pluck('name')->flip();

            $moduleDirectOverrides = $rows
                ->groupBy('idModulos')
                ->map(function ($menus, $moduleId) use ($directPermissions) {
                    $modulePermission = PermissionSyncService::modulePermissionName((int) $moduleId);

                    if ($directPermissions->has($modulePermission)) {
                        return true;
                    }

                    return $menus
                        ->pluck('permission_name')
                        ->filter()
                        ->contains(fn ($permission) => $directPermissions->has($permission));
                });

            $allowed = $rows->filter(function (Menu $item) use ($user, $directPermissions, $moduleDirectOverrides) {
                $moduleId = (int) $item->idModulos;
                $modulePermission = PermissionSyncService::modulePermissionName($moduleId);
                $hasDirectOverride = (bool) $moduleDirectOverrides->get($moduleId, false);

                if ($hasDirectOverride) {
                    if (! $directPermissions->has($modulePermission)) {
                        return false;
                    }

                    if (! $item->permission_name) {
                        return true;
                    }

                    return $directPermissions->has($item->permission_name);
                }

                if (! $user->can($modulePermission)) {
                    return false;
                }

                if (! $item->permission_name) {
                    return true;
                }

                return $user->can($item->permission_name);
            });

            $navigation = $allowed
                ->whereNull('id_menu')
                ->map(function (Menu $item) use ($allowed, $locale) {
                    $children = $allowed
                        ->where('id_menu', $item->id)
                        ->sortBy(fn (Menu $menu) => $menu->orden ?? 9999)
                        ->values()
                        ->map(fn (Menu $menu) => [
                            'id' => $menu->id,
                            'label' => $menu->labelFor($locale),
                            'href' => $menu->url,
                            'icon' => $menu->icono,
                        ])
                        ->all();

                    return [
                        'id' => $item->id,
                        'label' => $item->labelFor($locale),
                        'href' => $item->url,
                        'icon' => $item->icono,
                        'children' => $children,
                    ];
                })
                ->filter(function (array $item) {
                    $href = (string) ($item['href'] ?? '');
                    $hasChildren = ! empty($item['children']);

                    return $hasChildren || ($href !== '' && $href !== '#');
                })
                ->values()
                ->all();
        }

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user,
                'permissions' => $user?->getAllPermissions()->pluck('name')->values()->all() ?? [],
                'is_super_admin' => $user?->hasRole('super-admin') ?? false,
            ],
            'navigation' => $navigation,
            'blockPreviewStyles' => function () use ($request): ?array {
                if (! $request->routeIs('admin.pages.create', 'admin.pages.edit', 'admin.posts.create', 'admin.posts.edit')) {
                    return null;
                }

                $styles = Setting::query()->where('key', 'site.styles')->first()?->value ?? [];

                return [
                    'font_family' => $styles['font_family'] ?? 'Plus Jakarta Sans',
                    'custom_css' => $styles['custom_css'] ?? '',
                ];
            },
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'locale' => [
                'current' => $locale,
                'available' => [
                    ['label' => 'Español', 'value' => 'es'],
                    ['label' => 'English', 'value' => 'en'],
                ],
            ],
        ];
    }
}
