<?php

use App\Http\Middleware\PrepareAtlasInstallation;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\HandleRedirects;
use App\Http\Middleware\SetAtlasLocale;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Spatie\Permission\Middleware\PermissionMiddleware;
use Spatie\Permission\Middleware\RoleMiddleware;
use Spatie\Permission\Middleware\RoleOrPermissionMiddleware;
use Symfony\Component\HttpKernel\Exception\HttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    // Aplica redirecciones, instalación, idioma y datos de Inertia a las peticiones web.
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->append(PrepareAtlasInstallation::class);
        $middleware->trimStrings(except: ['setup_key', 'database_password']);
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        $middleware->alias([
            'role' => RoleMiddleware::class,
            'permission' => PermissionMiddleware::class,
            'role_or_permission' => RoleOrPermissionMiddleware::class,
        ]);

        $middleware->web(prepend: [
            HandleRedirects::class,
        ]);

        $middleware->web(append: [
            HandleAppearance::class,
            SetAtlasLocale::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);
    })
    // Presenta los errores web con Inertia y deja intactas las respuestas JSON.
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->dontFlash(['setup_key', 'database_password']);
        // Selecciona la página de error correspondiente al código HTTP.
        $exceptions->render(function (HttpException $exception, Request $request) {
            if ($request->expectsJson()) {
                return null;
            }

            if ($exception->getStatusCode() === 404) {
                return inertia('auth/not-found')->toResponse($request)->setStatusCode(404);
            }

            if ($exception->getStatusCode() === 403) {
                return inertia('auth/access')->toResponse($request)->setStatusCode(403);
            }

            if ($exception->getStatusCode() >= 500) {
                return inertia('auth/error')->toResponse($request)->setStatusCode($exception->getStatusCode());
            }

            return null;
        });
    })->create();
