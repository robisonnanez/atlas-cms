<?php

use App\Models\User;
use Atlas\Installation\Application\ValidateAtlasDatabase;
use Atlas\Installation\Infrastructure\InstallConfiguration;
use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;

beforeEach(function (): void {
    $directory = storage_path('framework/testing/atlas-install-'.Str::uuid());
    $files = app(Filesystem::class);
    $files->ensureDirectoryExists($directory.'/public/build');
    $files->ensureDirectoryExists($directory.'/sessions');
    $files->put($directory.'/public/build/manifest.json', '{}');

    config([
        'app.key' => 'base64:'.base64_encode(random_bytes(32)),
        'app.url' => 'http://localhost',
        'atlas.installation_key' => str_repeat('t', 40),
        'atlas.installation_lock' => $directory.'/atlas-install.lock',
        'cache.stores.file.path' => $directory.'/cache',
        'session.files' => $directory.'/sessions',
    ]);

    $this->app->usePublicPath($directory.'/public');
    $this->withoutVite();
    $this->partialMock(InstallConfiguration::class)
        ->shouldReceive('path')
        ->andReturn($directory.'/database.enc');
});

afterEach(function (): void {
    app(Filesystem::class)->deleteDirectory(dirname(config('atlas.installation_lock')));
});

test('install is unavailable until the operator enables it', function () {
    config(['atlas.installation_key' => null]);

    $this->get('/install/start')->assertStatus(503);
});

test('install welcome is accessible but configuration requires authorization', function () {
    $this->get('/install')->assertRedirect('/install/start');
    $this->get('/install/start')->assertOk();
    $this->get('/install/database')->assertRedirect('/install/start');
    $this->post('/install/finish')->assertRedirect('/install/start');

    $this->post('/install/unlock', ['setup_key' => 'invalid'])
        ->assertSessionHasErrors('setup_key');
});

test('all installer steps redirect to login after installation', function () {
    app(Filesystem::class)->put(config('atlas.installation_lock'), now()->toIso8601String());

    $this->get('/install')->assertRedirect('/login');
    $this->get('/install/start')->assertRedirect('/login');
    $this->post('/install/finish')->assertRedirect('/login');
});

test('the authorized installer creates exactly one administrator and closes', function () {
    if (! extension_loaded('pdo_mysql')) {
        $this->markTestSkipped('The installer requires the PDO MySQL extension.');
    }

    $database = [
        'driver' => 'mysql',
        'host' => '127.0.0.1',
        'port' => 3306,
        'database' => 'atlas_test',
        'username' => 'atlas_test',
    ];
    $databasePassword = 'fixture-database-secret';

    $connection = DB::connection();
    $connection->getPdo()->sqliteCreateFunction('GET_LOCK', static fn (): int => 1);
    $connection->getPdo()->sqliteCreateFunction('RELEASE_LOCK', static fn (): int => 1);

    $this->mock(ValidateAtlasDatabase::class, function ($validator) use ($connection, $database, $databasePassword): void {
        $settings = [...$database, 'password' => $databasePassword];
        $validator->shouldReceive('connect')->twice()->with($settings)->andReturn($connection);
        $validator->shouldReceive('assertAvailable')->once()->with($connection, $settings);
    });

    $keepSession = function (TestResponse $response): void {
        $cookie = $response->getCookie('atlas_setup_session', false);
        $this->withUnencryptedCookie('atlas_setup_session', $cookie->getValue());
    };

    $keepSession($this->post('/install/unlock', ['setup_key' => config('atlas.installation_key')])
        ->assertRedirect('/install/requirements'));

    $this->post('/install/finish')->assertRedirect('/install/database');

    $keepSession($this->post('/install/database', [...$database, 'database_password' => $databasePassword])
        ->assertRedirect('/install/admin'));

    $owner = [
        'name' => 'Atlas Owner',
        'email' => 'owner@atlascms.test',
        'password' => 'atlas-fixture-123',
        'site_name' => 'Atlas CMS',
        'timezone' => 'America/Bogota',
        'locale' => 'es',
    ];

    $this->post('/install/finish', $owner)->assertRedirect('/login');
    $this->post('/install/finish', $owner)->assertRedirect('/login');
    $this->assertDatabaseCount('users', 1);

    $user = User::query()->where('email', $owner['email'])->sole();
    expect($user->hasRole('super-admin'))->toBeTrue();
    expect($user->email_verified_at)->not->toBeNull();
    expect($user->password)->not->toBe($owner['password']);

    foreach (['site.identity', 'site.system', 'site.seo', 'site.mail'] as $key) {
        $this->assertDatabaseHas('settings', ['key' => $key]);
    }

    expect(is_file(config('atlas.installation_lock')))->toBeTrue();
    $configuration = app(InstallConfiguration::class);
    expect(file_get_contents($configuration->path()))->not->toContain($databasePassword);
    expect($configuration->read())->toBe([...$database, 'password' => $databasePassword]);
});
