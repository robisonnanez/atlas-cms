<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphToMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

/** Representa una categoría editorial que puede tener padre y descendientes. */
class Category extends Model
{
    use LogsActivity;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'parent_id',
        'sort_order',
        'color',
        'icon',
    ];

    protected $casts = [
        'parent_id' => 'integer',
        'sort_order' => 'integer',
    ];

    /** Define qué campos del modelo registra el historial de actividad. */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('taxonomy')
            ->logOnly(['name', 'slug', 'description', 'parent_id', 'sort_order', 'color', 'icon'])
            ->logOnlyDirty();
    }

    /** Relaciona la categoría con su padre directo. */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    /** Relaciona la categoría con sus subcategorías inmediatas. */
    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('sort_order')->orderBy('name');
    }

    /** Carga recursivamente las subcategorías de la rama. */
    public function allChildren(): HasMany
    {
        return $this->children()->with(['allChildren', 'posts']);
    }

    /** Relaciona la categoría con las entradas que la utilizan. */
    public function posts(): MorphToMany
    {
        return $this->morphedByMany(Post::class, 'categoryable');
    }

    /** Limita la consulta a categorías sin padre. */
    public function scopeRoot(Builder $query): Builder
    {
        return $query->whereNull('parent_id');
    }

    /** Aplica el orden definido para presentar la taxonomía. */
    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sort_order')->orderBy('name');
    }

    /**
     * Reúne el ID de la categoría y de sus descendientes.
     *
     * @return array<int>
     *
     */
    public function descendantsAndSelfIds(): array
    {
        $ids = [$this->id];
        // Load children if not already eager-loaded
        $children = $this->relationLoaded('children') ? $this->children : $this->children()->get();
        foreach ($children as $child) {
            $ids = array_merge($ids, $child->descendantsAndSelfIds());
        }

        return array_values(array_unique($ids));
    }

    /**
     * Recorre la cadena de padres de la categoría.
     *
     * @return array<Category>
     *
     */
    public function ancestors(): array
    {
        $ancestors = [];
        $current = $this->parent;
        while ($current) {
            array_unshift($ancestors, $current);
            $current = $current->parent;
        }

        return $ancestors;
    }

    /**
     * Construye el árbol ordenado de categorías a partir de los registros.
     *
     * @return Collection<int, Category>
     *
     */
    public static function getHierarchicalTree(): Collection
    {
        $all = static::query()
            ->withCount('posts')
            ->with('parent:id,name')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        $grouped = $all->groupBy('parent_id');
        $result = new Collection();

        $build = function ($parentId, $depth = 0) use (&$build, $grouped, &$result) {
            $children = $grouped->get($parentId, collect());
            foreach ($children as $child) {
                $child->depth = $depth;
                $child->tree_prefix = $depth > 0 ? str_repeat('— ', $depth) : '';
                $child->hierarchical_name = $child->tree_prefix . $child->name;
                $result->push($child);
                $build($child->id, $depth + 1);
            }
        };

        $build(null, 0);

        // Include any orphaned categories (e.g. parent_id pointing to non-existent ID)
        $visitedIds = $result->pluck('id')->all();
        foreach ($all as $item) {
            if (!in_array($item->id, $visitedIds, true)) {
                $item->depth = 0;
                $item->tree_prefix = '';
                $item->hierarchical_name = $item->name;
                $result->push($item);
            }
        }

        return $result;
    }
}
