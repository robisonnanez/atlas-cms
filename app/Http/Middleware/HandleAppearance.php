<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\View;
use Symfony\Component\HttpFoundation\Response;

/** Expone la preferencia visual del usuario a la vista inicial. */
class HandleAppearance
{
    /**
     * Lee la preferencia de apariencia de la solicitud y la comparte con la vista.
     *
     * @param  Closure(Request): (Response)  $next
     *
     */
    public function handle(Request $request, Closure $next): Response
    {
        View::share('appearance', $request->cookie('appearance') ?? 'system');

        return $next($request);
    }
}
