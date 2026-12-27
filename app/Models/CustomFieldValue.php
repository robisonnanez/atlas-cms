<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/** Representa el valor de un campo en una página o entrada concreta. */
class CustomFieldValue extends Model
{
    protected $fillable = [
        'custom_field_id',
        'fieldable_type',
        'fieldable_id',
        'value',
    ];

    /** Recupera la definición que determina el significado del valor. */
    public function customField(): BelongsTo
    {
        return $this->belongsTo(CustomField::class, 'custom_field_id');
    }

    /** Recupera la página o entrada a la que pertenece el valor. */
    public function fieldable(): MorphTo
    {
        return $this->morphTo();
    }
}
