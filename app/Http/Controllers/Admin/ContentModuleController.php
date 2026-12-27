<?php

namespace App\Http\Controllers\Admin;

use Atlas\Modules\Domain\Contracts\ContentModuleManagerContract;
use App\Http\Controllers\Controller;
use App\Models\CmsMenu;
use App\Models\ContentModule;
use App\Models\Page;
use Atlas\Themes\Infrastructure\ThemeManager;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** Administra módulos colocados en las posiciones del tema público. */
class ContentModuleController extends Controller
{
    /** Recibe el gestor de módulos que describe sus tipos y posiciones. */
    public function __construct(
        protected ContentModuleManagerContract $moduleManager,
        protected ThemeManager $themeManager,
    ) {}

    /** Prepara el listado de módulos, filtros, asignaciones y opciones del tema. */
    public function index(Request $request): Response
    {
        $position = $request->query('position');
        $status = $request->query('status');

        $modules = ContentModule::query()
            ->when($position, fn ($q) => $q->where('position', $position))
            ->when($status === 'active', fn ($q) => $q->where('is_active', true))
            ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->ordered()
            ->get();

        $activeTheme = $this->themeManager->active();
        $positions = $this->moduleManager->getAvailablePositions($activeTheme?->slug);
        $types = array_values($this->moduleManager->getAvailableTypes());
        $menus = CmsMenu::query()->get(['id', 'name', 'location']);
        $pages = Page::query()->published()->get(['id', 'title', 'slug']);

        return Inertia::render('admin/content-modules/index', [
            'modules' => $modules,
            'positions' => $positions,
            'types' => $types,
            'menus' => $menus,
            'pages' => $pages,
            'activeTheme' => $activeTheme,
            'filters' => [
                'position' => $position,
                'status' => $status,
            ],
            'stats' => [
                'total' => ContentModule::count(),
                'active' => ContentModule::query()->active()->count(),
                'positions_count' => count($positions),
            ],
        ]);
    }

    /** Valida y guarda un módulo nuevo. */
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'show_title' => ['boolean'],
            'type' => ['required', 'string', 'max:60'],
            'position' => ['required', 'string', 'max:60'],
            'theme_slug' => ['nullable', 'string', 'max:60'],
            'order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
            'content' => ['nullable', 'array'],
            'assignment' => ['nullable', 'array'],
            'custom_classes' => ['nullable', 'string', 'max:255'],
        ]);

        if (! isset($data['order'])) {
            $data['order'] = (ContentModule::query()->where('position', $data['position'])->max('order') ?? -1) + 1;
        }

        $module = ContentModule::query()->create($data);

        return redirect()->route('admin.content-modules.index')
            ->with('success', "Módulo «{$module->title}» creado exitosamente.");
    }

    /** Actualiza la configuración, la posición y las reglas de asignación del módulo. */
    public function update(Request $request, ContentModule $contentModule): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'show_title' => ['boolean'],
            'type' => ['required', 'string', 'max:60'],
            'position' => ['required', 'string', 'max:60'],
            'theme_slug' => ['nullable', 'string', 'max:60'],
            'order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
            'content' => ['nullable', 'array'],
            'assignment' => ['nullable', 'array'],
            'custom_classes' => ['nullable', 'string', 'max:255'],
        ]);

        $contentModule->update($data);

        return redirect()->route('admin.content-modules.index')
            ->with('success', "Módulo «{$contentModule->title}» actualizado exitosamente.");
    }

    /** Retira el módulo del catálogo. */
    public function destroy(ContentModule $contentModule): RedirectResponse
    {
        $title = $contentModule->title;
        $contentModule->delete();

        return redirect()->route('admin.content-modules.index')
            ->with('success', "Módulo «{$title}» eliminado.");
    }

    /** Invierte el estado de activación del módulo. */
    public function toggle(ContentModule $contentModule): RedirectResponse
    {
        $contentModule->update(['is_active' => ! $contentModule->is_active]);

        return back()->with('success', $contentModule->is_active ? 'Módulo activado.' : 'Módulo desactivado.');
    }

    /** Copia la configuración en un módulo independiente. */
    public function duplicate(ContentModule $contentModule): RedirectResponse
    {
        $newOrder = (ContentModule::query()->where('position', $contentModule->position)->max('order') ?? $contentModule->order) + 1;
        $replica = $contentModule->replicate();
        $replica->title = $contentModule->title . ' (Copia)';
        $replica->order = $newOrder;
        $replica->is_active = false;
        $replica->save();

        return redirect()->route('admin.content-modules.index')
            ->with('success', "Módulo duplicado como «{$replica->title}».");
    }

    /** Valida y guarda el nuevo orden y posición de los módulos enviados. */
    public function reorder(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'items' => ['required', 'array'],
            'items.*.id' => ['required', 'integer', 'exists:content_modules,id'],
            'items.*.order' => ['required', 'integer', 'min:0'],
            'items.*.position' => ['nullable', 'string', 'max:60'],
        ]);

        foreach ($data['items'] as $item) {
            $update = ['order' => $item['order']];
            if (! empty($item['position'])) {
                $update['position'] = $item['position'];
            }
            ContentModule::query()->where('id', $item['id'])->update($update);
        }

        return back()->with('success', 'Orden de módulos actualizado correctamente.');
    }
}
