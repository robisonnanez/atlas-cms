<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Agrupa los enlaces administrativos de una sección del panel. */
class Modulo extends Model
{
    use LogsActivity;

    protected $table = 'modulos';

    protected $primaryKey = 'idModulos';

    public $incrementing = false;

    protected $keyType = 'int';

    protected $fillable = [
        'idModulos',
        'nmodulo',
        'orden',
        'icono',
        'color',
        'detalle',
        'activo',
        'translations',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('navigation')
            ->logOnly(['idModulos', 'nmodulo', 'orden', 'icono', 'color', 'detalle', 'activo', 'translations'])
            ->logOnlyDirty();
    }

    /** Define cómo Eloquent convierte los atributos al leerlos y guardarlos. */
    protected function casts(): array
    {
        return [
            'activo' => 'boolean',
            'translations' => 'array',
        ];
    }

    /** Devuelve los enlaces asignados al módulo. */
    public function menus(): HasMany
    {
        return $this->hasMany(Menu::class, 'idModulos', 'idModulos');
    }

    /** Resuelve el nombre del módulo en el idioma solicitado. */
    public function labelFor(string $locale = 'es'): string
    {
        return data_get($this->translations, $locale)
            ?: data_get($this->translations, 'es')
            ?: $this->nmodulo;
    }
}
