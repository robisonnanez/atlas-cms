<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Agrupa archivos en una carpeta de la biblioteca de medios. */
class MediaDirectory extends Model
{
    use LogsActivity;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'created_by',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('media_directories')
            ->logOnly(['name', 'slug', 'description', 'created_by'])
            ->logOnlyDirty();
    }

    /** Relaciona el directorio con la cuenta que lo creó. */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** Devuelve los archivos que guarda el directorio. */
    public function media(): HasMany
    {
        return $this->hasMany(Media::class, 'directory_id');
    }
}
