<?php

namespace Atlas\Menus\Infrastructure;

use Atlas\Plugins\Application\CmsHookManager;
use Atlas\Menus\Domain\Contracts\MenuResolverContract;
use App\Models\CmsMenu;
use App\Models\MenuItem;

/** Construye menús públicos a partir de los enlaces y submenús almacenados. */
class MenuResolver implements MenuResolverContract
{
    /** Obtiene los filtros que pueden personalizar los menús y sus enlaces. */
    public function __construct(
        protected ?CmsHookManager $hooks = null,
    ) {
        $this->hooks = $hooks ?? app(CmsHookManager::class);
    }

    /** Busca el menú por ubicación y ordena los enlaces de primer nivel. */
    public function resolve(string $location): array
    {
        $menu = CmsMenu::query()
            ->with(['items.children.children.children'])
            ->where('location', $location)
            ->first();

        $items = $menu?->items
            ->whereNull('parent_id')
            ->sortBy('sort_order')
            ->values()
            ->map(fn (MenuItem $item) => $this->transformItem($item, 1))
            ->all() ?? [];

        return $this->hooks->applyFilters('menu.resolved', $items, $location, $menu);
    }

    /** Resuelve el árbol de un menú cuyo ID fue configurado explícitamente. */
    public function resolveById(int $id): array
    {
        $menu = CmsMenu::query()
            ->with(['items.children.children.children'])
            ->find($id);

        $items = $menu?->items
            ->whereNull('parent_id')
            ->sortBy('sort_order')
            ->values()
            ->map(fn (MenuItem $item) => $this->transformItem($item, 1))
            ->all() ?? [];

        return $this->hooks->applyFilters('menu.resolved', $items, 'id:'.$id, $menu);
    }

    /** Prepara un enlace para la vista y limita la navegación a cuatro niveles. */
    protected function transformItem(MenuItem $item, int $depth): array
    {
        $itemPayload = [
            'id' => $item->id,
            'label' => $item->label,
            'url' => $item->url,
            'target' => $item->target,
            'children' => $depth >= 4
                ? []
                : $item->children
                    ->sortBy('sort_order')
                    ->values()
                    ->map(fn (MenuItem $child) => $this->transformItem($child, $depth + 1))
                    ->all(),
        ];

        return $this->hooks->applyFilters('menu.item', $itemPayload, $item, $depth);
    }
}
