<?php

namespace Modules\Plugins\AtlasOAuthConnect\Support;

use App\Models\Setting;
use Illuminate\Support\Facades\Config;
use Throwable;

/** Lee y guarda las opciones OAuth y las aplica a la configuración activa de Laravel. */
class OAuthConfig
{
    protected const SETTINGS_KEY = 'plugin.atlas_oauth_connect';

    /** Aplica los ajustes que necesitan los proveedores en tiempo de ejecución. */
    public static function boot(): void
    {
        foreach (OAuthProviderRegistry::all() as $provider => $meta) {
            Config::set("services.{$meta['driver']}", [
                'enabled' => (bool) static::setting($meta['enabled_key'], false),
                'client_id' => static::setting($meta['client_id_key']),
                'client_secret' => static::setting($meta['client_secret_key']),
                'redirect' => url("/auth/oauth/{$provider}/callback"),
            ]);
        }
    }

    /** Recupera la configuración persistida del proveedor o la opción solicitada. */
    public static function setting(string $key, mixed $default = null): mixed
    {
        try {
            $settings = Setting::query()->where('key', static::SETTINGS_KEY)->first()?->value ?? [];

            return data_get($settings, $key, $default);
        } catch (Throwable) {
            return cache()->get('settings.'.static::SETTINGS_KEY.".{$key}", $default);
        }
    }

    /** Guarda la configuración OAuth a través del almacén del CMS. */
    public static function saveSetting(string $key, mixed $value): void
    {
        try {
            $existing = Setting::query()->where('key', static::SETTINGS_KEY)->first();
            $payload = (array) ($existing?->value ?? []);
            data_set($payload, $key, $value);

            Setting::query()->updateOrCreate(
                ['key' => static::SETTINGS_KEY],
                [
                    'group' => 'plugins',
                    'value' => $payload,
                    'is_public' => false,
                ],
            );
        } catch (Throwable) {
            cache()->forever('settings.'.static::SETTINGS_KEY.".{$key}", $value);
        }
    }

    /** Indica si se permite crear cuentas desde un proveedor externo. */
    public static function allowAutoRegister(): bool
    {
        return (bool) static::setting('allow_auto_register', true);
    }
}
