<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use App\Models\User;
use Atlas\Installation\Application\ValidateAtlasDatabase;
use Atlas\Installation\Infrastructure\InstallConfiguration;
use Atlas\Installation\Infrastructure\InstallStateStore;
use Database\Seeders\SuperAdminSeeder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Throwable;

class InstallController extends Controller
{
    public function __construct(
        private InstallConfiguration $configuration,
        private InstallStateStore $state,
        private ValidateAtlasDatabase $databaseValidator,
    ) {}

    public function welcome(): Response
    {
        return $this->page('welcome');
    }

    public function unlock(Request $request): RedirectResponse
    {
        $data = $request->validate(['setup_key' => ['required', 'string', 'max:512']]);
        $key = (string) config('atlas.installation_key');

        if (! hash_equals($key, $data['setup_key'])) {
            throw ValidationException::withMessages(['setup_key' => 'La clave de instalación no es válida.']);
        }

        $request->session()->regenerate();
        $request->session()->forget('atlas.setup');
        $request->session()->put('atlas.setup.authorization', [
            'key_hash' => hash('sha256', $key),
            'expires' => time() + 1200,
        ]);

        return redirect()->route('install.requirements');
    }

    public function requirements(): Response
    {
        return $this->page('requirements', ['requirements' => $this->checks()]);
    }

    public function database(): Response
    {
        return $this->page('database');
    }

    public function validateDatabase(Request $request): RedirectResponse
    {
        $request->session()->forget('atlas.setup.database');

        $settings = $request->validate([
            'driver' => ['required', 'in:mysql,mariadb'],
            'host' => ['required', 'string', 'max:253', 'regex:/\A[a-zA-Z0-9.:\-]+\z/'],
            'port' => ['required', 'integer', 'between:1,65535'],
            'database' => ['required', 'string', 'max:64', 'regex:/\A[a-zA-Z0-9_\-]+\z/'],
            'username' => ['required', 'string', 'max:128'],
            'database_password' => ['required', 'string', 'max:1024'],
        ]);

        $settings['port'] = (int) $settings['port'];
        $settings['password'] = $settings['database_password'];
        unset($settings['database_password']);

        try {
            $this->databaseValidator->connect($settings);
        } finally {
            DB::purge('atlas_installed');
        }

        $request->session()->put('atlas.setup.database', Crypt::encrypt($settings));

        return redirect()->route('install.admin');
    }

    public function admin(Request $request): Response|RedirectResponse
    {
        if (! $request->session()->has('atlas.setup.database')) {
            return redirect()->route('install.database');
        }

        return $this->page('admin');
    }

    public function site(Request $request): Response|RedirectResponse
    {
        if (! $request->session()->has('atlas.setup.database')) {
            return redirect()->route('install.database');
        }

        return $this->page('site', [
            'timezones' => ['America/Bogota', 'America/Mexico_City', 'America/Lima', 'America/Santiago', 'Europe/Madrid', 'UTC'],
            'locales' => [
                ['label' => 'Español', 'value' => 'es'],
                ['label' => 'English', 'value' => 'en'],
            ],
        ]);
    }

    public function finish(Request $request): \Symfony\Component\HttpFoundation\Response
    {
        $encrypted = $request->session()->get('atlas.setup.database');

        if (! is_string($encrypted)) {
            return redirect()->route('install.database');
        }

        foreach ($this->checks() as $check) {
            if (! $check['passed']) {
                return redirect()->route('install.requirements');
            }
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'max:72', Password::defaults()],
            'site_name' => ['required', 'string', 'max:255'],
            'site_tagline' => ['nullable', 'string', 'max:255'],
            'site_url' => ['nullable', 'url:http,https', 'max:255'],
            'timezone' => ['required', 'timezone'],
            'locale' => ['required', 'in:es,en'],
            'seo_title' => ['nullable', 'string', 'max:255'],
            'seo_description' => ['nullable', 'string', 'max:255'],
            'mail_from_name' => ['nullable', 'string', 'max:255'],
            'mail_from_address' => ['nullable', 'email', 'max:255'],
        ]);

        try {
            $this->configuration->exclusively(function () use ($encrypted, $data): void {
                if ($this->state->installed()) {
                    return;
                }

                $settings = Crypt::decrypt($encrypted);
                $connection = $this->databaseValidator->connect($settings);
                $lock = 'atlas:'.substr(hash('sha256', $settings['database']), 0, 50);
                $acquired = $connection->selectOne('SELECT GET_LOCK(?, 0) AS acquired', [$lock]);

                if ((int) ($acquired->acquired ?? 0) !== 1) {
                    throw ValidationException::withMessages(['installation' => 'La base está ocupada por otra instalación. Reintenta en unos momentos.']);
                }

                try {
                    if (Schema::hasTable('users') && DB::table('users')->exists()) {
                        throw ValidationException::withMessages(['installation' => 'La base ya tiene usuarios. No se modificó ninguna cuenta.']);
                    }

                    $this->databaseValidator->assertAvailable($connection, $settings);
                    $this->configuration->reserve($settings);

                    if (Artisan::call('migrate', ['--force' => true, '--no-interaction' => true]) !== 0) {
                        throw new RuntimeException('Las migraciones no se completaron.');
                    }

                    DB::transaction(function () use ($data): void {
                        if (DB::table('users')->exists()) {
                            throw new RuntimeException('La base ya tiene usuarios.');
                        }

                        app(SuperAdminSeeder::class)->__invoke();

                        $user = new User([
                            'name' => $data['name'],
                            'email' => $data['email'],
                            'password' => $data['password'],
                        ]);
                        $user->forceFill(['email_verified_at' => now()])->save();
                        $user->assignRole('super-admin');
                        $this->saveSettings($data);
                    });

                    $this->state->markInstalled();
                } finally {
                    $connection->selectOne('SELECT RELEASE_LOCK(?)', [$lock]);
                }
            });
        } catch (ValidationException $exception) {
            return back()->withErrors($exception->errors());
        } catch (Throwable $exception) {
            if ($this->state->installed()) {
                Log::warning('Atlas terminó la instalación, pero un paso de cierre requiere revisión.', ['type' => $exception::class]);
            } else {
                Log::warning('Atlas no completó la instalación.', ['type' => $exception::class]);

                return back()->withErrors(['installation' => 'No se completó la instalación. Revisa los permisos de la base y del directorio de almacenamiento. Si quedaron migraciones parciales, revisa su estado antes de reintentar.']);
            }
        }

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Inertia::location(route('login'));
    }

    private function page(string $step, array $props = []): Response
    {
        return Inertia::render('install/'.$step, [
            'steps' => [
                ['key' => 'welcome', 'label' => 'Bienvenida'],
                ['key' => 'requirements', 'label' => 'Requisitos'],
                ['key' => 'database', 'label' => 'Base de datos'],
                ['key' => 'admin', 'label' => 'Administrador'],
                ['key' => 'site', 'label' => 'Sitio'],
            ],
            'currentStep' => $step,
            ...$props,
        ]);
    }

    private function checks(): array
    {
        return [
            ['label' => 'PHP 8.3 o superior', 'passed' => PHP_VERSION_ID >= 80300],
            ['label' => 'PDO MySQL', 'passed' => extension_loaded('pdo_mysql')],
            ['label' => 'OpenSSL, mbstring y Fileinfo', 'passed' => extension_loaded('openssl') && extension_loaded('mbstring') && extension_loaded('fileinfo')],
            ['label' => 'Clave de aplicación configurada', 'passed' => filled(config('app.key'))],
            ['label' => 'Almacenamiento privado escribible', 'passed' => is_writable(storage_path('app/private'))],
            ['label' => 'Sesiones, caché y vistas escribibles', 'passed' => is_writable(storage_path('framework/sessions')) && is_writable(storage_path('framework/cache/data')) && is_writable(storage_path('framework/views'))],
            ['label' => 'Recursos web generados', 'passed' => is_file(public_path('build/manifest.json')) || is_file(public_path('hot'))],
        ];
    }

    private function saveSettings(array $data): void
    {
        $settings = [
            'site.identity' => ['general', true, [
                'name' => $data['site_name'],
                'tagline' => $data['site_tagline'] ?? null,
                'url' => $data['site_url'] ?? config('app.url'),
            ]],
            'site.system' => ['general', false, [
                'timezone' => $data['timezone'],
                'locale' => $data['locale'],
            ]],
            'site.seo' => ['seo', true, [
                'title' => $data['seo_title'] ?? $data['site_name'],
                'description' => $data['seo_description'] ?? $data['site_tagline'] ?? null,
            ]],
            'site.mail' => ['mail', false, [
                'from_name' => $data['mail_from_name'] ?? $data['site_name'],
                'from_address' => $data['mail_from_address'] ?? $data['email'],
            ]],
        ];

        foreach ($settings as $key => [$group, $public, $value]) {
            Setting::query()->create(['key' => $key, 'group' => $group, 'value' => $value, 'is_public' => $public]);
        }
    }
}
