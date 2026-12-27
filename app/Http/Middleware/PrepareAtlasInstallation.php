<?php

namespace App\Http\Middleware;

use Atlas\Installation\Infrastructure\InstallStateStore;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PrepareAtlasInstallation
{
    public function __construct(private InstallStateStore $state) {}

    public function handle(Request $request, Closure $next): Response
    {
        $installer = $request->is('install', 'install/*');

        if (! $installer && app()->runningUnitTests()) {
            return $next($request);
        }

        if ($request->is('up')) {
            return $next($request);
        }

        if ($this->state->installed()) {
            return $installer
                ? redirect()->route('login')->header('Cache-Control', 'no-store')
                : $next($request);
        }

        $key = (string) config('atlas.installation_key');

        if (strlen($key) < 32) {
            abort(503, 'El operador debe habilitar el asistente antes de instalar Atlas.');
        }

        if (! $installer) {
            return $request->is('api', 'api/*')
                ? response()->json(['message' => 'Atlas está pendiente de instalación.'], 503)
                : redirect()->route('install.welcome')->header('Cache-Control', 'no-store');
        }

        $local = app()->environment(['local', 'testing']) && in_array($request->getHost(), ['localhost', '127.0.0.1', '::1'], true);
        abort_unless($request->isSecure() || $local, 403, 'El instalador requiere HTTPS.');

        config([
            'session.driver' => 'file',
            'session.cookie' => 'atlas_setup_session',
            'session.secure' => $request->isSecure(),
            'session.lifetime' => 20,
            'cache.default' => 'file',
        ]);

        return $next($request)->header('Cache-Control', 'private, no-store');
    }
}
