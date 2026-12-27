<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Representa una regla que redirige una URL con su código y destino. */
class RedirectRule extends Model
{
    use LogsActivity;

    protected $fillable = [
        'source_path',
        'target_url',
        'status_code',
        'hits',
        'is_active',
        'description',
        'last_accessed_at',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('redirect_rule')
            ->logOnly(['source_path', 'target_url', 'status_code', 'is_active'])
            ->logOnlyDirty();
    }

    /** Define cómo Eloquent convierte los atributos al leerlos y guardarlos. */
    protected function casts(): array
    {
        return [
            'status_code' => 'integer',
            'hits' => 'integer',
            'is_active' => 'boolean',
            'last_accessed_at' => 'datetime',
        ];
    }

    /** Limita la consulta a redirecciones habilitadas. */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /** Actualiza el contador de usos de la regla y, cuando corresponde, la fecha del último uso. */
    public function recordHit(): void
    {
        $this->increment('hits');
        $this->updateQuietly(['last_accessed_at' => now()]);
    }
}
