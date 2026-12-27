<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Plugin;
use Atlas\Plugins\Application\CmsHookManager;
use Atlas\Plugins\Infrastructure\ExtensionArchiveInstaller;
use Atlas\Plugins\Infrastructure\PluginManager;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** Administra la instalación y habilitación de extensiones del CMS. */
class PluginController extends Controller
{
    /** Recibe los servicios que descubren plugins y procesan sus paquetes. */
    public function __construct(
        protected PluginManager $plugins,
        protected ExtensionArchiveInstaller $installer,
        protected ?CmsHookManager $hooks = null,
    ) {
        $this->hooks = $hooks ?? app(CmsHookManager::class);
    }

    /** Presenta los plugins instalados y su estado. */
    public function index(): Response
    {
        $discovered = $this->plugins->syncDiscovered();

        return Inertia::render('admin/plugins/index', [
            'plugins' => Plugin::query()->orderByDesc('is_active')->orderBy('name')->get(),
            'discovered' => $discovered,
        ]);
    }

    /** Valida el archivo seleccionado, instala el plugin y comunica el resultado. */
    public function install(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'archive' => ['required', 'file', 'mimes:zip'],
        ]);

        $installed = $this->installer->installPluginArchive($data['archive']);
        $this->plugins->syncDiscovered();

        return back()->with('success', "Plugin {$installed['slug']} instalado correctamente.");
    }

    /** Cambia el estado de habilitación de un plugin. */
    public function toggle(Plugin $plugin): RedirectResponse
    {
        $plugin->update(['is_active' => ! $plugin->is_active]);

        $this->hooks->doAction('plugin.toggled', $plugin, $plugin->is_active);
        $this->hooks->doAction($plugin->is_active ? 'plugin.activated' : 'plugin.deactivated', $plugin);

        return back()->with('success', $plugin->is_active ? 'Plugin activado correctamente.' : 'Plugin desactivado correctamente.');
    }
}
