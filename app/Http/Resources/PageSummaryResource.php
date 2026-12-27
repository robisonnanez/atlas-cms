<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Define el resumen de cada página en el listado de la API pública. */
class PageSummaryResource extends JsonResource
{
    /** Entrega los campos editoriales y el autor sin exponer el modelo completo. */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id,
            'title' => $this->resource->title,
            'slug' => $this->resource->slug,
            'excerpt' => $this->resource->excerpt,
            'published_at' => $this->resource->published_at?->toIso8601String(),
            'author' => $this->resource->author?->name,
            'custom_fields' => $this->resource->customFieldsPayload(),
        ];
    }
}
