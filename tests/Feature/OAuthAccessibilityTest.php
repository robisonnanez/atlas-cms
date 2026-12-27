<?php

use App\Models\User;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Psr7\Request;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;
use Laravel\Socialite\Two\User as ProviderUser;
use Modules\Plugins\AtlasOAuthConnect\PluginServiceProvider;

beforeEach(function () {
    $this->app->register(PluginServiceProvider::class);
    config(['services.google.enabled' => true]);
    $this->withSession(['atlas.locale' => 'es']);
});

it('allows a visitor to retry after cancelling provider sign-in', function () {
    Socialite::shouldReceive('driver')->never();

    $this->get('/auth/oauth/google/callback?error=access_denied')
        ->assertRedirect(route('login'))
        ->assertSessionHas('oauth_message', fn (string $message) => str_contains($message, 'Cancelaste'));

    $this->assertGuest();
});

it('returns a visitor to a repeatable sign-in after a provider failure', function () {
    Socialite::shouldReceive('driver->user')->once()->andThrow(new ConnectException('Provider unavailable', new Request('GET', 'https://provider.example.test')));

    $this->get('/auth/oauth/google/callback?code=fixture')
        ->assertRedirect(route('login'))
        ->assertSessionHas('oauth_message', fn (string $message) => str_contains($message, 'No pudimos'));

    $this->assertGuest();
});

it('returns a visitor to sign-in if the provider session has expired', function () {
    Socialite::shouldReceive('driver->user')->once()->andThrow(new InvalidStateException);

    $this->get('/auth/oauth/google/callback?code=fixture')
        ->assertRedirect(route('login'))
        ->assertSessionHas('oauth_message', fn (string $message) => str_contains($message, 'venció'));

    $this->assertGuest();
});

it('provides a sign-in alternative when the provider is disabled', function () {
    config(['services.google.enabled' => false]);
    Socialite::shouldReceive('driver')->never();

    $this->get('/auth/oauth/google/redirect')
        ->assertRedirect(route('login'))
        ->assertSessionHas('oauth_message', fn (string $message) => str_contains($message, 'no está disponible'));

    $this->assertGuest();
});

it('returns the existing account to the dashboard after successful provider sign-in', function () {
    $this->artisan('migrate', ['--path' => 'modules/plugins/atlas-oauth-connect/database/migrations'])->assertExitCode(0);
    $user = User::factory()->create(['email' => 'reader-qa@example.test']);
    $providerUser = (new ProviderUser)->map([
        'id' => 'reader-qa',
        'email' => $user->email,
        'name' => 'Atlas QA',
        'nickname' => null,
        'avatar' => null,
    ]);
    Socialite::shouldReceive('driver->user')->once()->andReturn($providerUser);

    $this->get('/auth/oauth/google/callback?code=fixture')->assertRedirect('/dashboard');
    $this->assertAuthenticatedAs($user);
});
