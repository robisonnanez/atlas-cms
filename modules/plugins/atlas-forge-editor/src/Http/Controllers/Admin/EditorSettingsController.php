<?php

namespace Modules\Plugins\AtlasForgeEditor\Http\Controllers\Admin;

use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Plugins\AtlasForgeEditor\Support\AtlasForgeEditor;

/** Presenta las opciones del editor Atlas Forge en el panel. */
class EditorSettingsController extends Controller
{
    /** Reúne los ajustes que expone la extensión y renderiza su pantalla. */
    public function __invoke(AtlasForgeEditor $editor): Response
    {
        return Inertia::render('admin/plugins/forge-editor', [
            'editor' => $editor->definition(),
        ]);
    }
}
