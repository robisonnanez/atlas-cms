<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Tag;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/** Administra las categorías jerárquicas y etiquetas del contenido. */
class TaxonomyController extends Controller
{
    /** Presenta categorías, padres disponibles y etiquetas en el panel. */
    public function index(): Response
    {
        $categoriesTree = Category::getHierarchicalTree();
        $tags = Tag::query()->withCount(['posts', 'pages'])->orderBy('name')->get();

        $metrics = [
            'total_categories' => $categoriesTree->count(),
            'root_categories' => $categoriesTree->where('parent_id', null)->count(),
            'sub_categories' => $categoriesTree->whereNotNull('parent_id')->count(),
            'total_tags' => $tags->count(),
        ];

        return Inertia::render('admin/taxonomies/index', [
            'categories' => $categoriesTree->values(),
            'parentOptions' => $categoriesTree->map(fn (Category $c) => [
                'id' => $c->id,
                'name' => $c->hierarchical_name,
                'depth' => $c->depth,
            ])->values(),
            'tags' => $tags,
            'metrics' => $metrics,
        ]);
    }

    /** Valida y crea una categoría y su asociación jerárquica. */
    public function storeCategory(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'unique:categories,slug'],
            'description' => ['nullable', 'string'],
            'parent_id' => ['nullable', 'integer', 'exists:categories,id'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'color' => ['nullable', 'string', 'max:50'],
            'icon' => ['nullable', 'string', 'max:50'],
        ]);

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['name']);
        }

        // Guarantee unique slug
        $originalSlug = $validated['slug'];
        $count = 1;
        while (Category::query()->where('slug', $validated['slug'])->exists()) {
            $validated['slug'] = "{$originalSlug}-{$count}";
            $count++;
        }

        $validated['sort_order'] = $validated['sort_order'] ?? 0;

        Category::query()->create($validated);

        return back()->with('success', 'Categoría guardada exitosamente.');
    }

    /** Actualiza una categoría y valida el nuevo padre. */
    public function updateCategory(Request $request, Category $category): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', Rule::unique('categories', 'slug')->ignore($category->id)],
            'description' => ['nullable', 'string'],
            'parent_id' => [
                'nullable',
                'integer',
                'exists:categories,id',
                Rule::notIn([$category->id]),
            ],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'color' => ['nullable', 'string', 'max:50'],
            'icon' => ['nullable', 'string', 'max:50'],
        ]);

        // Prevent circular hierarchy: category cannot be set under one of its own descendants
        if (!empty($validated['parent_id'])) {
            $descendantIds = $category->descendantsAndSelfIds();
            if (in_array((int) $validated['parent_id'], $descendantIds, true)) {
                return back()->withErrors(['parent_id' => 'No puedes asignar como categoría padre a una de sus propias subcategorías.']);
            }
        }

        $category->update($validated);

        return back()->with('success', 'Categoría actualizada exitosamente.');
    }

    /** Elimina la categoría según las reglas de la jerarquía. */
    public function destroyCategory(Category $category): RedirectResponse
    {
        // Reassign immediate children to parent category (or null if root) to preserve category hierarchy
        $category->children()->update(['parent_id' => $category->parent_id]);
        $category->delete();

        return back()->with('success', 'Categoría eliminada exitosamente.');
    }

    /** Valida y crea una etiqueta. */
    public function storeTag(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'unique:tags,slug'],
            'description' => ['nullable', 'string'],
            'color' => ['nullable', 'string', 'max:50'],
        ]);

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['name']);
        }

        $validated['color'] = $validated['color'] ?? '#0284c7';

        Tag::query()->create($validated);

        return back()->with('success', 'Etiqueta creada exitosamente.');
    }

    /** Guarda el nombre, el slug y los metadatos de la etiqueta. */
    public function updateTag(Request $request, Tag $tag): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', Rule::unique('tags', 'slug')->ignore($tag->id)],
            'description' => ['nullable', 'string'],
            'color' => ['nullable', 'string', 'max:50'],
        ]);

        $validated['color'] = $validated['color'] ?? '#0284c7';

        $tag->update($validated);

        return back()->with('success', 'Etiqueta actualizada exitosamente.');
    }

    /** Retira la etiqueta seleccionada. */
    public function destroyTag(Tag $tag): RedirectResponse
    {
        $tag->delete();

        return back()->with('success', 'Etiqueta eliminada.');
    }
}
