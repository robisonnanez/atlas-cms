<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Theme;
use Atlas\Plugins\Application\CmsHookManager;
use Atlas\Plugins\Infrastructure\ExtensionArchiveInstaller;
use Atlas\Themes\Infrastructure\ThemeManager;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** Administra el catálogo de temas y el tema público activo. */
class ThemeController extends Controller
{
    /** Recibe los servicios que descubren temas y procesan sus paquetes. */
    public function __construct(
        protected ThemeManager $themes,
        protected ExtensionArchiveInstaller $installer,
        protected ?CmsHookManager $hooks = null,
    ) {
        $this->hooks = $hooks ?? app(CmsHookManager::class);
    }

    /** Presenta los temas instalados y el tema seleccionado. */
    public function index(): Response
    {
        $discovered = $this->themes->syncDiscovered();

        return Inertia::render('admin/themes/index', [
            'themes' => Theme::query()->orderByDesc('is_active')->orderBy('name')->get(),
            'discovered' => $discovered,
        ]);
    }

    /** Valida e instala un archivo de tema y comunica el resultado. */
    public function install(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'archive' => ['required', 'file', 'mimes:zip'],
        ]);

        $installed = $this->installer->installThemeArchive($data['archive']);
        $this->themes->syncDiscovered();

        return back()->with('success', "Tema {$installed['slug']} instalado correctamente.");
    }

    /** Selecciona el tema que se utilizará en el sitio público. */
    public function activate(Theme $theme): RedirectResponse
    {
        DB::transaction(function () use ($theme): void {
            Theme::query()->update(['is_active' => false]);
            $theme->update(['is_active' => true]);
        });

        $this->hooks->doAction('theme.activated', $theme);

        return back()->with('success', 'Tema activado correctamente.');
    }
}
