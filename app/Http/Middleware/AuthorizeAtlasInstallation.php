<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthorizeAtlasInstallation
{
    public function handle(Request $request, Closure $next): Response
    {
        $key = (string) config('atlas.installation_key');
        $authorization = $request->session()->get('atlas.setup.authorization', []);

        if (($authorization['expires'] ?? 0) < time()
            || ! hash_equals(hash('sha256', $key), $authorization['key_hash'] ?? '')) {
            $request->session()->forget('atlas.setup');

            return redirect()->route('install.welcome');
        }

        return $next($request);
    }
}
