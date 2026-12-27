<?php

namespace App\Http\Middleware;

use Atlas\Installation\Infrastructure\InstallStateStore;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Guía al asistente de instalación según el estado del CMS. */
class EnsureAtlasInstalled
{
    /** Recibe el almacén que comprueba si la instalación se completó. */
    public function __construct(
        protected InstallStateStore $installStateStore,
    ) {}

    /** Permite o redirige la solicitud según la marca de instalación y la ruta. */
    public function handle(Request $request, Closure $next): Response
    {
        if (app()->runningUnitTests()) {
            return $next($request);
        }

        if ($this->installStateStore->installed()) {
            return $next($request);
        }

        if ($request->is('install*') || $request->is('up') || $request->is('storage/*')) {
            return $next($request);
        }

        return redirect()->route('install.welcome');
    }
}
