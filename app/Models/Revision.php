<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Representa una instantánea editorial de una página o entrada. */
class Revision extends Model
{
    use LogsActivity;

    protected $fillable = [
        'revisable_type',
        'revisable_id',
        'snapshot',
        'author_id',
        'version_note',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('revision')
            ->logOnly(['revisable_type', 'revisable_id', 'author_id', 'version_note'])
            ->logOnlyDirty();
    }

    /** Define cómo Eloquent convierte los atributos al leerlos y guardarlos. */
    protected function casts(): array
    {
        return [
            'snapshot' => 'array',
        ];
    }

    /** Resuelve el contenido al que pertenece la instantánea. */
    public function revisable(): MorphTo
    {
        return $this->morphTo();
    }

    /** Devuelve la cuenta que generó la revisión. */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }
}
