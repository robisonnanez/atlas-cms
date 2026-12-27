<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Representa la definición reutilizable de un campo adicional del contenido. */
class CustomField extends Model
{
    use LogsActivity;

    protected $fillable = [
        'name',
        'slug',
        'type',
        'target_type',
        'group_name',
        'options',
        'placeholder',
        'description',
        'is_required',
        'sort_order',
        'is_active',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('custom_field')
            ->logOnly(['name', 'slug', 'type', 'target_type', 'group_name', 'is_active'])
            ->logOnlyDirty();
    }

    /** Define cómo Eloquent convierte los atributos al leerlos y guardarlos. */
    protected function casts(): array
    {
        return [
            'options' => 'array',
            'is_required' => 'boolean',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    /** Relaciona la definición con los valores guardados en páginas o entradas. */
    public function values(): HasMany
    {
        return $this->hasMany(CustomFieldValue::class, 'custom_field_id');
    }

    /** Selecciona únicamente definiciones habilitadas. */
    public function scopeActive($query)
    {
        return $query->where('is_active', true)
            ->orderBy('group_name')
            ->orderBy('sort_order')
            ->orderBy('name');
    }

    /** Selecciona campos aplicables al tipo de contenido solicitado o comunes a todos. */
    public function scopeForTarget($query, string $targetType)
    {
        return $query->whereIn('target_type', [$targetType, 'all']);
    }
}
