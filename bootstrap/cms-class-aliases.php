<?php

// Legacy class names remain available to installed CMS extensions.
return [
    Atlas\Content\Domain\Contracts\ContentRendererContract::class => 'App\Domain\Content\Contracts\ContentRendererContract',
    Atlas\Menus\Domain\Contracts\MenuResolverContract::class => 'App\Domain\Menus\Contracts\MenuResolverContract',
    Atlas\Modules\Domain\Contracts\ContentModuleManagerContract::class => 'App\Domain\Modules\Contracts\ContentModuleManagerContract',
    Atlas\Plugins\Domain\Contracts\PluginContract::class => 'App\Domain\Plugins\Contracts\PluginContract',
    Atlas\Themes\Domain\Contracts\ThemeContract::class => 'App\Domain\Themes\Contracts\ThemeContract',
    Atlas\Content\Application\ContentRenderer::class => 'App\Support\Cms\ContentRenderer',
    Atlas\Content\Application\SeoMetadataBuilder::class => 'App\Support\Cms\SeoMetadataBuilder',
    Atlas\Menus\Infrastructure\MenuResolver::class => 'App\Support\Cms\MenuResolver',
    Atlas\Modules\Application\ContentModuleManager::class => 'App\Support\Cms\ContentModuleManager',
    Atlas\Plugins\Application\CmsHookManager::class => 'App\Support\Cms\CmsHookManager',
    Atlas\Plugins\Infrastructure\PluginAutoloader::class => 'App\Support\Cms\PluginAutoloader',
    Atlas\Plugins\Infrastructure\PluginManager::class => 'App\Support\Cms\PluginManager',
    Atlas\Plugins\Infrastructure\ExtensionArchiveInstaller::class => 'App\Support\Cms\ExtensionArchiveInstaller',
    Atlas\Themes\Infrastructure\ThemeManager::class => 'App\Support\Cms\ThemeManager',
    Atlas\Installation\Infrastructure\InstallStateStore::class => 'App\Support\Cms\InstallStateStore',
    Atlas\AccessControl\Application\PermissionSyncService::class => 'App\Services\PermissionSyncService',
];
