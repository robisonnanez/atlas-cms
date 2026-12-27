<?php

return [
    'installation_key' => env('ATLAS_INSTALL_KEY'),
    'installation_lock' => storage_path('app/atlas.installed'),
    'default_theme' => 'atlas-default',
    'plugin_path' => base_path('modules/plugins'),
];
