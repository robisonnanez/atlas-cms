<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Representa un enlace de navegación dentro del panel administrativo. */
class Menu extends Model
{
    use LogsActivity;

    protected $table = 'menu';

    protected $fillable = [
        'idModulos',
        'nombre',
        'url',
        'icono',
        'id_menu',
        'main',
        'orden',
        'cesdo',
        'permission_name',
        'translations',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('navigation')
            ->logOnly(['idModulos', 'nombre', 'url', 'icono', 'id_menu', 'main', 'orden', 'cesdo', 'permission_name', 'translations'])
            ->logOnlyDirty();
    }

    /** Define cómo Eloquent convierte los atributos al leerlos y guardarlos. */
    protected function casts(): array
    {
        return [
            'main' => 'boolean',
            'cesdo' => 'boolean',
            'translations' => 'array',
        ];
    }

    /** Relaciona el enlace con su módulo de navegación. */
    public function modulo(): BelongsTo
    {
        return $this->belongsTo(Modulo::class, 'idModulos', 'idModulos');
    }

    /** Devuelve el enlace padre cuando forma parte de un submenú. */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'id_menu');
    }

    /** Devuelve los enlaces subordinados a este enlace. */
    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'id_menu')->orderBy('orden');
    }

    /** Resuelve la etiqueta traducida para el idioma solicitado. */
    public function labelFor(string $locale = 'es'): string
    {
        $defaults = trans('admin-navigation', [], $locale);
        $default = is_array($defaults) ? ($defaults[$this->idModulos][$this->nombre] ?? null) : null;

        return data_get($this->translations, $locale)
            ?: $default
            ?: data_get($this->translations, 'es')
            ?: $this->nombre;
    }
}
