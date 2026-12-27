<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Representa un enlace y su posición en un menú público. */
class MenuItem extends Model
{
    use LogsActivity;

    protected $fillable = [
        'menu_id',
        'parent_id',
        'type',
        'label',
        'url',
        'target',
        'reference_type',
        'reference_id',
        'sort_order',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('menu-builder')
            ->logOnly(['menu_id', 'parent_id', 'type', 'label', 'url', 'target', 'reference_type', 'reference_id', 'sort_order'])
            ->logOnlyDirty();
    }

    /** Recupera el contenedor de navegación al que pertenece el enlace. */
    public function menu(): BelongsTo
    {
        return $this->belongsTo(CmsMenu::class, 'menu_id');
    }

    /** Devuelve el enlace inmediatamente superior en el árbol. */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    /** Devuelve los enlaces que dependen directamente del actual. */
    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('sort_order');
    }
}
