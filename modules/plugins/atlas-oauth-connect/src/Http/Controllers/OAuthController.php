<?php

namespace Modules\Plugins\AtlasOAuthConnect\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use GuzzleHttp\Exception\GuzzleException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;
use Modules\Plugins\AtlasOAuthConnect\Models\OAuthAccount;
use Modules\Plugins\AtlasOAuthConnect\Support\OAuthConfig;
use Modules\Plugins\AtlasOAuthConnect\Support\OAuthProviderRegistry;

/** Coordina la redirección y el regreso del proveedor de inicio de sesión. */
class OAuthController extends Controller
{
    /** Inicia el flujo con el proveedor habilitado que eligió el usuario. */
    public function redirect(string $provider): RedirectResponse
    {
        $meta = OAuthProviderRegistry::get($provider);

        abort_unless($meta, 404);
        if (! config("services.{$meta['driver']}.enabled")) {
            return $this->backToLogin('unavailable');
        }

        return Socialite::driver($meta['driver'])
            ->scopes($meta['scopes'] ?? [])
            ->redirect();
    }

    /** Procesa el regreso del proveedor y asocia o inicia la sesión según la configuración. */
    public function callback(Request $request, string $provider): RedirectResponse
    {
        $meta = OAuthProviderRegistry::get($provider);

        abort_unless($meta, 404);
        if (! config("services.{$meta['driver']}.enabled")) {
            return $this->backToLogin('unavailable');
        }

        if ($request->query->has('error')) {
            return $this->backToLogin($request->query('error') === 'access_denied' ? 'cancelled' : 'provider_error');
        }

        if (! $request->filled('code')) {
            return $this->backToLogin('interrupted');
        }

        try {
            $socialUser = Socialite::driver($meta['driver'])->user();
        } catch (InvalidStateException) {
            return $this->backToLogin('interrupted');
        } catch (GuzzleException) {
            return $this->backToLogin('provider_error');
        }

        $oauthAccount = OAuthAccount::query()
            ->where('provider', $provider)
            ->where('provider_user_id', (string) $socialUser->getId())
            ->first();

        if ($oauthAccount) {
            $this->syncOAuthAccount($oauthAccount, $socialUser);
            Auth::login($oauthAccount->user, true);

            return redirect()->intended(route('dashboard', absolute: false));
        }

        $email = $socialUser->getEmail();
        if (! $email) {
            return $this->backToLogin('missing_email');
        }

        $user = User::query()->where('email', $email)->first();

        if (! $user) {
            if (! OAuthConfig::allowAutoRegister()) {
                return $this->backToLogin('account_unavailable');
            }

            $user = User::query()->create([
                'name' => $socialUser->getName() ?: $socialUser->getNickname() ?: $email,
                'email' => $email,
                'password' => Hash::make(Str::random(48)),
                'email_verified_at' => now(),
            ]);
        }

        $oauthAccount = OAuthAccount::query()->create([
            'user_id' => $user->id,
            'provider' => $provider,
            'provider_user_id' => (string) $socialUser->getId(),
            'email' => $email,
            'name' => $socialUser->getName(),
            'avatar' => $socialUser->getAvatar(),
            'access_token' => $socialUser->token ?? null,
            'refresh_token' => $socialUser->refreshToken ?? null,
            'token_expires_at' => isset($socialUser->expiresIn) ? now()->addSeconds($socialUser->expiresIn) : null,
        ]);

        Auth::login($user, true);

        return redirect()->intended(route('dashboard', absolute: false));
    }

    private function backToLogin(string $reason): RedirectResponse
    {
        return redirect()->route('login')->with('oauth_message', __("atlas-oauth.{$reason}"));
    }

    /** Vincula el registro externo con la cuenta local correspondiente. */
    protected function syncOAuthAccount(OAuthAccount $account, mixed $socialUser): void
    {
        $account->update([
            'email' => $socialUser->getEmail(),
            'name' => $socialUser->getName(),
            'avatar' => $socialUser->getAvatar(),
            'access_token' => $socialUser->token ?? $account->access_token,
            'refresh_token' => $socialUser->refreshToken ?? $account->refresh_token,
            'token_expires_at' => isset($socialUser->expiresIn) ? now()->addSeconds($socialUser->expiresIn) : $account->token_expires_at,
        ]);
    }
}
