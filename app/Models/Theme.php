<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Representa un tema instalado y las opciones que utiliza el sitio público. */
class Theme extends Model
{
    use LogsActivity;

    protected $fillable = [
        'name',
        'slug',
        'version',
        'author',
        'is_active',
        'settings',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('theme')
            ->logOnly(['name', 'slug', 'version', 'author', 'is_active', 'settings'])
            ->logOnlyDirty();
    }

    /** Define cómo Eloquent convierte los atributos al leerlos y guardarlos. */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'settings' => 'array',
        ];
    }
}
