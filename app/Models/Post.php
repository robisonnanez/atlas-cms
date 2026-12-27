<?php

namespace App\Models;

use App\Models\Concerns\HasCustomFields;
use App\Models\Concerns\HasPublishingState;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\Relations\MorphToMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Representa una entrada editorial del blog con taxonomías, medios y revisiones. */
class Post extends Model
{
    use HasCustomFields, HasPublishingState, LogsActivity;

    protected $fillable = [
        'title',
        'slug',
        'status',
        'excerpt',
        'content_json',
        'content_html',
        'seo_title',
        'seo_description',
        'featured_media_id',
        'is_featured',
        'views_count',
        'intro_image_url',
        'published_at',
        'expires_at',
        'author_id',
        'primary_category_id',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('content')
            ->logOnly([
                'title',
                'slug',
                'status',
                'excerpt',
                'seo_title',
                'seo_description',
                'featured_media_id',
                'is_featured',
                'views_count',
                'intro_image_url',
                'published_at',
                'expires_at',
                'author_id',
                'primary_category_id',
            ])
            ->logOnlyDirty();
    }

    /** Define cómo Eloquent convierte los atributos al leerlos y guardarlos. */
    protected function casts(): array
    {
        return [
            'content_json' => 'array',
            'is_featured' => 'boolean',
            'views_count' => 'integer',
            'published_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    /** Selecciona entradas marcadas como destacadas. */
    public function scopeFeatured(Builder $query): Builder
    {
        return $query->where('is_featured', true);
    }

    /** Devuelve la cuenta autora de la entrada. */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    /** Devuelve la categoría principal de la entrada. */
    public function primaryCategory(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'primary_category_id');
    }

    /** Devuelve todas las categorías asignadas a la entrada. */
    public function categories(): MorphToMany
    {
        return $this->morphToMany(Category::class, 'categoryable');
    }

    /** Devuelve las etiquetas asociadas con la entrada. */
    public function tags(): MorphToMany
    {
        return $this->morphToMany(Tag::class, 'taggable');
    }

    /** Devuelve el historial de revisiones editoriales de la entrada. */
    public function revisions(): MorphMany
    {
        return $this->morphMany(Revision::class, 'revisable');
    }

    /** Devuelve el recurso asignado como medio destacado. */
    public function featuredMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'featured_media_id');
    }

    /** Incrementa el contador de visitas de la entrada. */
    public function incrementViews(): void
    {
        $this->increment('views_count');
    }
}