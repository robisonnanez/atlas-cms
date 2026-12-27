<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use App\Models\User;
use Atlas\Installation\Infrastructure\InstallStateStore;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

/** Guía la configuración inicial hasta que se marca la instalación como completada. */
class InstallController extends Controller
{
    /** Recibe el almacén de estado que indica si Atlas ya está instalado. */
    public function __construct(
        protected InstallStateStore $installStateStore,
    ) {}

    /** Muestra la bienvenida o lleva a la portada si la instalación terminó. */
    public function welcome(): Response|RedirectResponse
    {
        if ($this->installStateStore->installed()) {
            return redirect()->route('home');
        }

        return Inertia::render('install/welcome', [
            'requirements' => $this->installationRequirements(),
        ]);
    }

    /** Presenta los requisitos del entorno y el resultado de su comprobación. */
    public function requirements(): Response
    {
        return Inertia::render('install/requirements', [
            'requirements' => $this->installationRequirements(),
        ]);
    }

    /** Presenta la conexión de base de datos configurada para el instalador. */
    public function database(): Response
    {
        return Inertia::render('install/database', [
            'database' => [
                'driver' => config('database.default'),
                'database' => config('database.connections.'.config('database.default').'.database'),
            ],
        ]);
    }

    /** Presenta el paso que recoge los datos de la cuenta administradora. */
    public function admin(): Response
    {
        return Inertia::render('install/admin');
    }

    /** Presenta el paso de identidad y configuración inicial del sitio. */
    public function site(): Response
    {
        return Inertia::render('install/site');
    }

    /** Valida la solicitud y guarda la configuración inicial y la cuenta administradora. */
    public function finish(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:8'],
            'site_name' => ['required', 'string', 'max:255'],
            'site_tagline' => ['nullable', 'string', 'max:255'],
        ]);

        DB::transaction(function () use ($data): void {
            $role = Role::findOrCreate('super-admin', 'web');

            $user = User::query()->updateOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['name'],
                    'password' => Hash::make($data['password']),
                    'password_text' => $data['password'],
                    'email_verified_at' => now(),
                ],
            );

            $user->syncRoles([$role->name]);

            Setting::query()->updateOrCreate(
                ['key' => 'site.identity'],
                [
                    'group' => 'general',
                    'value' => [
                        'name' => $data['site_name'],
                        'tagline' => $data['site_tagline'],
                    ],
                    'is_public' => true,
                ],
            );
        });

        $this->installStateStore->markInstalled();

        return redirect()->route('login')->with('success', 'Atlas CMS installed successfully.');
    }

    /** Comprueba la versión de PHP, extensiones, permisos y conexión necesarios. */
    protected function installationRequirements(): array
    {
        $defaultConnection = config('database.default');
        $database = config("database.connections.{$defaultConnection}.database");

        return [
            ['label' => 'PHP 8.3+', 'passed' => version_compare(PHP_VERSION, '8.3.0', '>=')],
            ['label' => 'PDO extension', 'passed' => extension_loaded('pdo')],
            ['label' => 'JSON extension', 'passed' => extension_loaded('json')],
            ['label' => 'Writable storage', 'passed' => is_writable(storage_path())],
            ['label' => 'Database configured', 'passed' => ! empty($database)],
        ];
    }
}
