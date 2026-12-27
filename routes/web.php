<?php

use App\Http\Controllers\Admin\ActivityLogController;
use App\Http\Controllers\Admin\ContentModuleController;
use App\Http\Controllers\Admin\CustomFieldController;
use App\Http\Controllers\Admin\MediaController;
use App\Http\Controllers\Admin\MenuController;
use App\Http\Controllers\Admin\NavigationAdminController;
use App\Http\Controllers\Admin\PageController;
use App\Http\Controllers\Admin\PluginController;
use App\Http\Controllers\Admin\PostController;
use App\Http\Controllers\Admin\RedirectRuleController;
use App\Http\Controllers\Admin\RolePermissionController;
use App\Http\Controllers\Admin\ScheduledTaskController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\TaxonomyController;
use App\Http\Controllers\Admin\ThemeController;
use App\Http\Controllers\Admin\UserManagementController;
use App\Http\Controllers\Admin\UserPermissionController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\InstallController;
use App\Http\Controllers\PublicSiteController;
use App\Http\Controllers\SitemapController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('install')->name('install.')
    ->withoutMiddleware([
        \App\Http\Middleware\HandleRedirects::class,
        \App\Http\Middleware\SetAtlasLocale::class,
        \App\Http\Middleware\HandleInertiaRequests::class,
    ])
    ->middleware(\Inertia\Middleware::class)
    ->group(function (): void {
        Route::get('/', fn () => redirect()->route('install.welcome'));
        Route::get('/start', [InstallController::class, 'welcome'])->name('welcome');
        Route::post('/unlock', [InstallController::class, 'unlock'])->middleware('throttle:6,1')->name('unlock');

        Route::middleware(\App\Http\Middleware\AuthorizeAtlasInstallation::class)->group(function (): void {
            Route::get('/requirements', [InstallController::class, 'requirements'])->name('requirements');
            Route::get('/database', [InstallController::class, 'database'])->name('database');
            Route::post('/database', [InstallController::class, 'validateDatabase'])->middleware('throttle:12,1')->name('database.validate');
            Route::get('/admin', [InstallController::class, 'admin'])->name('admin');
            Route::get('/site', [InstallController::class, 'site'])->name('site');
            Route::post('/finish', [InstallController::class, 'finish'])->name('finish');
        });
    });

// El alta pública se bloquea y la ruta presenta un resultado 404.
Route::any('register', static function () {
    abort(404);
})->name('register.blocked');

// Pantallas de error que se pueden mostrar fuera del panel autenticado.
Route::get('/auth/error', static fn () => inertia('auth/error'))->name('auth.error');
Route::get('/auth/access', static fn () => inertia('auth/access'))->name('auth.access');

// Guarda el idioma elegido en la sesión y vuelve a la página anterior.
Route::post('/locale', function (Request $request) {
    $data = $request->validate([
        'locale' => ['required', 'in:es,en'],
    ]);

    $request->session()->put('atlas.locale', $data['locale']);

    return back();
})->name('locale.switch');

// Panel reservado a cuentas autenticadas con correo verificado.
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    // Agrupa los endpoints del panel y sus restricciones de permiso.
    Route::prefix('admin')->name('admin.')->group(function () {
        Route::get('pages', [PageController::class, 'index'])->middleware('permission:atlas.pages.view')->name('pages.index');
        Route::get('pages/create', [PageController::class, 'create'])->middleware('permission:atlas.pages.create')->name('pages.create');
        Route::post('pages', [PageController::class, 'store'])->middleware('permission:atlas.pages.create')->name('pages.store');
        Route::get('pages/{page}/edit', [PageController::class, 'edit'])->middleware('permission:atlas.pages.edit')->name('pages.edit');
        Route::put('pages/{page}', [PageController::class, 'update'])->middleware('permission:atlas.pages.edit')->name('pages.update');
        Route::delete('pages/{page}', [PageController::class, 'destroy'])->middleware('permission:atlas.pages.delete')->name('pages.destroy');
        Route::post('pages/{page}/status', [PageController::class, 'updateStatus'])->middleware('permission:atlas.pages.edit')->name('pages.status');
        Route::post('pages/{page}/revisions/{revision}/restore', [PageController::class, 'restoreRevision'])->middleware('permission:atlas.pages.restore')->name('pages.revisions.restore');

        Route::get('posts', [PostController::class, 'index'])->middleware('permission:atlas.posts.view')->name('posts.index');
        Route::get('posts/create', [PostController::class, 'create'])->middleware('permission:atlas.posts.create')->name('posts.create');
        Route::post('posts', [PostController::class, 'store'])->middleware('permission:atlas.posts.create')->name('posts.store');
        Route::get('posts/{post}/edit', [PostController::class, 'edit'])->middleware('permission:atlas.posts.edit')->name('posts.edit');
        Route::put('posts/{post}', [PostController::class, 'update'])->middleware('permission:atlas.posts.edit')->name('posts.update');
        Route::delete('posts/{post}', [PostController::class, 'destroy'])->middleware('permission:atlas.posts.delete')->name('posts.destroy');
        Route::post('posts/{post}/toggle-featured', [PostController::class, 'toggleFeatured'])->middleware('permission:atlas.posts.edit')->name('posts.toggle_featured');
        Route::post('posts/{post}/status', [PostController::class, 'updateStatus'])->middleware('permission:atlas.posts.edit')->name('posts.status');
        Route::post('posts/{post}/revisions/{revision}/restore', [PostController::class, 'restoreRevision'])->middleware('permission:atlas.posts.restore')->name('posts.revisions.restore');

        Route::get('categories', [TaxonomyController::class, 'index'])->middleware('permission:atlas.taxonomies.view')->name('taxonomies.index');
        Route::get('taxonomies', [TaxonomyController::class, 'index'])->middleware('permission:atlas.taxonomies.view');
        Route::post('categories', [TaxonomyController::class, 'storeCategory'])->middleware('permission:atlas.taxonomies.create')->name('categories.store');
        Route::put('categories/{category}', [TaxonomyController::class, 'updateCategory'])->middleware('permission:atlas.taxonomies.edit')->name('categories.update');
        Route::delete('categories/{category}', [TaxonomyController::class, 'destroyCategory'])->middleware('permission:atlas.taxonomies.delete')->name('categories.destroy');
        Route::post('tags', [TaxonomyController::class, 'storeTag'])->middleware('permission:atlas.taxonomies.create')->name('tags.store');
        Route::put('tags/{tag}', [TaxonomyController::class, 'updateTag'])->middleware('permission:atlas.taxonomies.edit')->name('tags.update');
        Route::delete('tags/{tag}', [TaxonomyController::class, 'destroyTag'])->middleware('permission:atlas.taxonomies.delete')->name('tags.destroy');

        Route::get('media', [MediaController::class, 'index'])->middleware('permission:atlas.media.view')->name('media.index');
        Route::post('media', [MediaController::class, 'store'])->middleware('permission:atlas.media.create')->name('media.store');
        Route::post('media/directories', [MediaController::class, 'storeDirectory'])->middleware('permission:atlas.media.create')->name('media.directories.store');
        Route::put('media/{medium}', [MediaController::class, 'update'])->middleware('permission:atlas.media.edit')->name('media.update');
        Route::delete('media/{medium}', [MediaController::class, 'destroy'])->middleware('permission:atlas.media.delete')->name('media.destroy');
        Route::delete('media/directories/{directory}', [MediaController::class, 'destroyDirectory'])->middleware('permission:atlas.media.delete')->name('media.directories.destroy');

        Route::get('menus', [MenuController::class, 'index'])->middleware('permission:atlas.menus.view')->name('menus.index');
        Route::post('menus', [MenuController::class, 'store'])->middleware('permission:atlas.menus.create')->name('menus.store');
        Route::delete('menus/{menu}', [MenuController::class, 'destroy'])->middleware('permission:atlas.menus.delete')->name('menus.destroy');
        Route::post('menus/{menu}/items', [MenuController::class, 'storeItem'])->middleware('permission:atlas.menus.create')->name('menus.items.store');
        Route::delete('menu-items/{item}', [MenuController::class, 'destroyItem'])->middleware('permission:atlas.menus.delete')->name('menus.items.destroy');
        Route::put('menus/{menu}/items/reorder', [MenuController::class, 'reorderItems'])->middleware('permission:atlas.menus.reorder')->name('menus.items.reorder');
        Route::put('menus/{menu}/items/tree', [MenuController::class, 'updateTree'])->middleware('permission:atlas.menus.reorder')->name('menus.items.tree');
        Route::put('menu-items/{item}', [MenuController::class, 'updateItem'])->middleware('permission:atlas.menus.edit')->name('menus.items.update');

        Route::get('custom-fields', [CustomFieldController::class, 'index'])->name('custom-fields.index');
        Route::post('custom-fields', [CustomFieldController::class, 'store'])->name('custom-fields.store');
        Route::put('custom-fields/{customField}', [CustomFieldController::class, 'update'])->name('custom-fields.update');
        Route::delete('custom-fields/{customField}', [CustomFieldController::class, 'destroy'])->name('custom-fields.destroy');

        Route::get('redirects', [RedirectRuleController::class, 'index'])->name('redirects.index');
        Route::post('redirects', [RedirectRuleController::class, 'store'])->name('redirects.store');
        Route::put('redirects/{redirectRule}', [RedirectRuleController::class, 'update'])->name('redirects.update');
        Route::delete('redirects/{redirectRule}', [RedirectRuleController::class, 'destroy'])->name('redirects.destroy');

        Route::get('scheduled-tasks', [ScheduledTaskController::class, 'index'])->middleware('permission:atlas.scheduled_tasks.view')->name('scheduled-tasks.index');
        Route::post('scheduled-tasks', [ScheduledTaskController::class, 'store'])->middleware('permission:atlas.scheduled_tasks.manage')->name('scheduled-tasks.store');
        Route::put('scheduled-tasks/{scheduledTask}', [ScheduledTaskController::class, 'update'])->middleware('permission:atlas.scheduled_tasks.manage')->name('scheduled-tasks.update');
        Route::delete('scheduled-tasks/{scheduledTask}', [ScheduledTaskController::class, 'destroy'])->middleware('permission:atlas.scheduled_tasks.manage')->name('scheduled-tasks.destroy');
        Route::post('scheduled-tasks/{scheduledTask}/run', [ScheduledTaskController::class, 'run'])->middleware('permission:atlas.scheduled_tasks.manage')->name('scheduled-tasks.run');
        Route::post('scheduled-tasks/{scheduledTask}/toggle', [ScheduledTaskController::class, 'toggle'])->middleware('permission:atlas.scheduled_tasks.manage')->name('scheduled-tasks.toggle');

        Route::get('activity-logs', [ActivityLogController::class, 'index'])->middleware('permission:admin.activity_logs.view')->name('activity-logs.index');
        Route::get('activity-logs/{activity}', [ActivityLogController::class, 'show'])->middleware('permission:admin.activity_logs.view')->name('activity-logs.show');
        Route::delete('activity-logs', [ActivityLogController::class, 'clear'])->middleware('permission:admin.activity_logs.manage')->name('activity-logs.clear');

        Route::get('themes', [ThemeController::class, 'index'])->middleware('permission:atlas.themes.view')->name('themes.index');
        Route::post('themes/install', [ThemeController::class, 'install'])->middleware('permission:atlas.themes.activate')->name('themes.install');
        Route::post('themes/{theme}/activate', [ThemeController::class, 'activate'])->middleware('permission:atlas.themes.activate')->name('themes.activate');
        Route::get('content-modules', [ContentModuleController::class, 'index'])->middleware('permission:atlas.content_modules.view')->name('content-modules.index');
        Route::post('content-modules', [ContentModuleController::class, 'store'])->middleware('permission:atlas.content_modules.manage')->name('content-modules.store');
        Route::put('content-modules/{contentModule}', [ContentModuleController::class, 'update'])->middleware('permission:atlas.content_modules.manage')->name('content-modules.update');
        Route::delete('content-modules/{contentModule}', [ContentModuleController::class, 'destroy'])->middleware('permission:atlas.content_modules.manage')->name('content-modules.destroy');
        Route::post('content-modules/reorder', [ContentModuleController::class, 'reorder'])->middleware('permission:atlas.content_modules.manage')->name('content-modules.reorder');
        Route::post('content-modules/{contentModule}/toggle', [ContentModuleController::class, 'toggle'])->middleware('permission:atlas.content_modules.manage')->name('content-modules.toggle');
        Route::post('content-modules/{contentModule}/duplicate', [ContentModuleController::class, 'duplicate'])->middleware('permission:atlas.content_modules.manage')->name('content-modules.duplicate');

        Route::get('plugins', [PluginController::class, 'index'])->middleware('permission:atlas.plugins.view')->name('plugins.index');
        Route::post('plugins/install', [PluginController::class, 'install'])->middleware('permission:atlas.plugins.toggle')->name('plugins.install');
        Route::post('plugins/{plugin}/toggle', [PluginController::class, 'toggle'])->middleware('permission:atlas.plugins.toggle')->name('plugins.toggle');

        Route::get('settings', [SettingController::class, 'edit'])->middleware('permission:atlas.settings.view')->name('settings.edit');
        Route::put('settings', [SettingController::class, 'update'])->middleware('permission:atlas.settings.edit')->name('settings.update');

        Route::get('roles-permissions', [RolePermissionController::class, 'index'])->middleware('permission:admin.roles_permissions.view')->name('roles-permissions.index');
        Route::post('roles-permissions/roles', [RolePermissionController::class, 'storeRole'])->middleware('permission:admin.roles_permissions.manage')->name('roles-permissions.roles.store');
        Route::post('roles-permissions/{role}/permissions', [RolePermissionController::class, 'syncRolePermissions'])->middleware('permission:admin.roles_permissions.manage')->name('roles-permissions.permissions.sync');

        Route::get('users-permissions', [UserPermissionController::class, 'index'])->middleware('permission:admin.user_permissions.view')->name('users-permissions.index');
        Route::post('users-permissions/{user}/role', [UserPermissionController::class, 'syncUserRole'])->middleware('permission:admin.user_permissions.manage')->name('users-permissions.role.sync');
        Route::post('users-permissions/{user}/permissions', [UserPermissionController::class, 'syncUserPermissions'])->middleware('permission:admin.user_permissions.manage')->name('users-permissions.permissions.sync');

        Route::get('navigation-management', [NavigationAdminController::class, 'index'])->middleware('permission:admin.navigation.view')->name('navigation-management.index');
        Route::post('navigation/modules', [NavigationAdminController::class, 'storeModule'])->middleware('permission:admin.navigation.manage')->name('navigation.modules.store');
        Route::put('navigation/modules/{modulo}', [NavigationAdminController::class, 'updateModule'])->middleware('permission:admin.navigation.manage')->name('navigation.modules.update');
        Route::delete('navigation/modules/{modulo}', [NavigationAdminController::class, 'destroyModule'])->middleware('permission:admin.navigation.manage')->name('navigation.modules.destroy');
        Route::post('navigation/menus', [NavigationAdminController::class, 'storeMenu'])->middleware('permission:admin.navigation.manage')->name('navigation.menus.store');
        Route::put('navigation/menus/{menu}', [NavigationAdminController::class, 'updateMenu'])->middleware('permission:admin.navigation.manage')->name('navigation.menus.update');
        Route::delete('navigation/menus/{menu}', [NavigationAdminController::class, 'destroyMenu'])->middleware('permission:admin.navigation.manage')->name('navigation.menus.destroy');

        Route::get('users', [UserManagementController::class, 'index'])->middleware('permission:admin.users.view')->name('users.index');
        Route::post('users', [UserManagementController::class, 'store'])->middleware('permission:admin.users.create')->name('users.store');
        Route::put('users/{user}', [UserManagementController::class, 'update'])->middleware('permission:admin.users.edit')->name('users.update');
        Route::delete('users/{user}', [UserManagementController::class, 'destroy'])->middleware('permission:admin.users.delete')->name('users.destroy');
    });
});

Route::get('/sitemap.xml', [SitemapController::class, 'sitemap'])->name('sitemap');
Route::get('/robots.txt', [SitemapController::class, 'robots'])->name('robots');

Route::get('/', [PublicSiteController::class, 'home'])->name('home');
Route::get('/search', [PublicSiteController::class, 'search'])->name('search');
Route::get('/blog', [PublicSiteController::class, 'blog'])->name('blog.index');
Route::get('/blog/{post:slug}', [PublicSiteController::class, 'post'])->name('blog.show');
Route::get('/category/{category:slug}', [PublicSiteController::class, 'category'])->name('category.show');
Route::get('/tags', [PublicSiteController::class, 'tags'])->name('tags.index');
Route::get('/tag/{slug}', [PublicSiteController::class, 'tag'])->name('tag.show');
// Las dos direcciones exponen el mismo portafolio estático.
Route::get('/portfolio', fn () => response()->file(public_path('portfolio/index.html')))->name('portfolio');
Route::get('/portafolio', fn () => response()->file(public_path('portfolio/index.html')))->name('portafolio');

// Se registra al final para que los slugs no desplacen rutas públicas específicas.
Route::get('/{page:slug}', [PublicSiteController::class, 'page'])->where('page', '[a-zA-Z0-9-_]+')->name('page.show');

require __DIR__.'/settings.php';
