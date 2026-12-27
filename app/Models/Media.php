<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Representa un archivo de la biblioteca y sus metadatos. */
class Media extends Model
{
    use LogsActivity;

    protected $fillable = [
        'directory_id',
        'disk',
        'path',
        'filename',
        'mime_type',
        'extension',
        'size',
        'alt_text',
        'title',
        'metadata',
        'uploaded_by',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('media')
            ->logOnly(['directory_id', 'disk', 'path', 'filename', 'mime_type', 'extension', 'size', 'alt_text', 'title', 'uploaded_by'])
            ->logOnlyDirty();
    }

    /** Define cómo Eloquent convierte los atributos al leerlos y guardarlos. */
    protected function casts(): array
    {
        return [
            'metadata' => 'array',
        ];
    }

    /** Devuelve el directorio al que pertenece el archivo. */
    public function directory(): BelongsTo
    {
        return $this->belongsTo(MediaDirectory::class, 'directory_id');
    }

    /** Identifica al usuario que subió el archivo. */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
