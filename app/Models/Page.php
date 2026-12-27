<?php

namespace App\Models;

use App\Models\Concerns\HasCustomFields;
use App\Models\Concerns\HasPublishingState;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\Relations\MorphToMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Representa una página editorial con autor, revisiones y etiquetas. */
class Page extends Model
{
    use HasCustomFields, HasPublishingState, LogsActivity;

    protected $fillable = [
        'title',
        'slug',
        'status',
        'template',
        'excerpt',
        'content_json',
        'content_html',
        'seo_title',
        'seo_description',
        'featured_media_id',
        'published_at',
        'author_id',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('content')
            ->logOnly(['title', 'slug', 'status', 'template', 'excerpt', 'seo_title', 'seo_description', 'featured_media_id', 'published_at', 'author_id'])
            ->logOnlyDirty();
    }

    /** Define cómo Eloquent convierte los atributos al leerlos y guardarlos. */
    protected function casts(): array
    {
        return [
            'content_json' => 'array',
            'published_at' => 'datetime',
        ];
    }

    /** Devuelve la cuenta autora de la página. */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    /** Devuelve el historial de revisiones de la página. */
    public function revisions(): MorphMany
    {
        return $this->morphMany(Revision::class, 'revisable');
    }

    /** Devuelve las etiquetas asignadas a la página. */
    public function tags(): MorphToMany
    {
        return $this->morphToMany(Tag::class, 'taggable');
    }
}
