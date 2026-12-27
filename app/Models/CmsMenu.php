<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Representa un contenedor de enlaces que el tema puede mostrar por ubicación. */
class CmsMenu extends Model
{
    use LogsActivity;

    protected $table = 'menus';

    protected $fillable = [
        'name',
        'location',
        'description',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('menu-builder')
            ->logOnly(['name', 'location', 'description'])
            ->logOnlyDirty();
    }

    /** Devuelve los enlaces que componen el menú público. */
    public function items(): HasMany
    {
        return $this->hasMany(MenuItem::class, 'menu_id')->orderBy('sort_order');
    }
}
