<?php

namespace App\Http\Controllers\Admin;

use Atlas\Content\Domain\Contracts\ContentRendererContract;
use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\CustomField;
use App\Models\Media;
use App\Models\MediaDirectory;
use App\Models\Post;
use App\Models\Revision;
use App\Models\Tag;
use Atlas\Plugins\Application\CmsHookManager;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

/** Administra entradas del blog, taxonomías, revisiones y programación editorial. */
class PostController extends Controller
{
    /** Recibe el renderizador que convierte los bloques de una entrada en HTML. */
    public function __construct(
        protected ContentRendererContract $renderer,
        protected ?CmsHookManager $hooks = null,
    ) {
        $this->hooks = $hooks ?? app(CmsHookManager::class);
    }

    /** Lista las entradas y aplica los filtros editoriales solicitados. */
    public function index(): Response
    {
        $status = request()->query('status');
        $featured = request()->query('featured');
        $search = trim((string) request()->query('search', ''));

        $query = Post::query()
            ->with(['author:id,name', 'primaryCategory:id,name'])
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($featured !== null && $featured !== '', fn ($q) => $q->where('is_featured', (bool) $featured))
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('title', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%")
                        ->orWhere('excerpt', 'like', "%{$search}%");
                });
            })
            ->latest();

        return Inertia::render('admin/posts/index', [
            'posts' => $query->get(),
            'counts' => [
                'all' => Post::query()->count(),
                'published' => Post::query()->where('status', 'published')->count(),
                'draft' => Post::query()->where('status', 'draft')->count(),
                'featured' => Post::query()->where('is_featured', true)->count(),
            ],
            'filters' => [
                'status' => $status,
                'featured' => $featured,
                'search' => $search,
            ],
            'allowedStatuses' => Post::allowedStatuses(),
        ]);
    }

    /** Alterna la marca de contenido destacado. */
    public function toggleFeatured(Post $post): RedirectResponse
    {
        $post->update(['is_featured' => ! $post->is_featured]);
        $message = $post->is_featured ? 'Post marcado como destacado.' : 'Post desmarcado de destacados.';

        return back()->with('success', $message);
    }

    /** Prepara el editor de una entrada junto con taxonomías y medios. */
    public function create(): Response
    {
        return Inertia::render('admin/posts/form', [
            'post' => null,
            'categories' => Category::getHierarchicalTree()->map(fn (Category $c) => [
                'id' => $c->id,
                'name' => $c->hierarchical_name,
                'depth' => $c->depth,
                'color' => $c->color,
            ])->values(),
            'tags' => Tag::query()->orderBy('name')->get(),
            'revisions' => [],
            'editorMedia' => $this->editorMediaPayload(),
            'latestPostsPreview' => $this->latestPostsPreview(),
            'availableCustomFields' => CustomField::query()->active()->forTarget('post')->get(),
        ]);
    }

    /** Valida y guarda una entrada con su contenido y relaciones. */
    public function store(Request $request): RedirectResponse
    {
        $payload = $this->hooks->applyFilters('admin.post.before_store', $this->payload($request), $request);

        $post = Post::query()->create($payload + [
            'author_id' => $request->user()?->id,
        ]);

        $post->categories()->sync($request->input('category_ids', []));
        $post->tags()->sync($request->input('tag_ids', []));

        if ($request->has('custom_fields')) {
            $post->syncCustomFields($request->input('custom_fields', []));
        }

        $this->storeRevision($post, $request);

        $this->hooks->doAction('admin.post.created', $post, $request);

        return redirect()->route('admin.posts.index')->with('success', 'Post creado correctamente.');
    }

    /** Carga la entrada y los datos que utiliza su formulario. */
    public function edit(Post $post): Response
    {
        $post->load(['categories:id', 'tags:id', 'primaryCategory:id,name', 'featuredMedia']);

        return Inertia::render('admin/posts/form', [
            'post' => [
                ...$post->toArray(),
                'is_featured' => (bool) $post->is_featured,
                'views_count' => (int) $post->views_count,
                'intro_image_url' => $post->intro_image_url,
                'expires_at' => $post->expires_at?->format('Y-m-d\TH:i'),
                'published_at' => $post->published_at?->format('Y-m-d\TH:i'),
                'content_json' => $this->editableBlocks($post->content_json, $post->content_html),
                'custom_fields' => $post->customFieldsPayload(),
            ],
            'categories' => Category::getHierarchicalTree()->map(fn (Category $c) => [
                'id' => $c->id,
                'name' => $c->hierarchical_name,
                'depth' => $c->depth,
                'color' => $c->color,
            ])->values(),
            'tags' => Tag::query()->orderBy('name')->get(),
            'revisions' => $post->revisions()
                ->with('author:id,name')
                ->latest()
                ->take(15)
                ->get()
                ->map(fn (Revision $revision) => [
                    'id' => $revision->id,
                    'created_at' => $revision->created_at?->toIso8601String(),
                    'author_name' => $revision->author?->name ?? 'Admin',
                    'version_note' => $revision->version_note,
                    'snapshot' => $revision->snapshot,
                    'character_count' => strlen(strip_tags($revision->snapshot['content_html'] ?? json_encode($revision->snapshot['content_json'] ?? ''))),
                ]),
            'editorMedia' => $this->editorMediaPayload(),
            'latestPostsPreview' => $this->latestPostsPreview(),
            'availableCustomFields' => CustomField::query()->active()->forTarget('post')->get(),
        ]);
    }

    /** Actualiza la entrada y conserva una revisión de sus cambios. */
    public function update(Request $request, Post $post): RedirectResponse
    {
        $payload = $this->hooks->applyFilters('admin.post.before_update', $this->payload($request), $post, $request);

        $post->update($payload);
        $post->categories()->sync($request->input('category_ids', []));
        $post->tags()->sync($request->input('tag_ids', []));

        if ($request->has('custom_fields')) {
            $post->syncCustomFields($request->input('custom_fields', []));
        }

        $this->storeRevision($post, $request);

        $this->hooks->doAction('admin.post.updated', $post, $request);

        return redirect()->route('admin.posts.index')->with('success', 'Post actualizado correctamente.');
    }

    /** Elimina la entrada solicitada. */
    public function destroy(Post $post): RedirectResponse
    {
        $this->hooks->doAction('admin.post.deleting', $post);

        $post->delete();

        $this->hooks->doAction('admin.post.deleted', $post);

        return redirect()->route('admin.posts.index')->with('success', 'Post eliminado correctamente.');
    }

    /** Restaura la instantánea editorial elegida. */
    public function restoreRevision(Request $request, Post $post, Revision $revision): RedirectResponse
    {
        if ((int) $revision->revisable_id !== (int) $post->id || $revision->revisable_type !== Post::class) {
            throw new \Symfony\Component\HttpKernel\Exception\NotFoundHttpException();
        }

        $snapshot = $revision->snapshot ?? [];
        $blocks = $snapshot['content_json'] ?? [];

        $post->update([
            'title' => $snapshot['title'] ?? $post->title,
            'slug' => $snapshot['slug'] ?? $post->slug,
            'status' => $snapshot['status'] ?? $post->status,
            'excerpt' => $snapshot['excerpt'] ?? $post->excerpt,
            'content_json' => $blocks,
            'content_html' => $this->renderer->render($blocks),
            'seo_title' => $snapshot['seo_title'] ?? $post->seo_title,
            'seo_description' => $snapshot['seo_description'] ?? $post->seo_description,
            'primary_category_id' => $snapshot['primary_category_id'] ?? $post->primary_category_id,
            'is_featured' => $snapshot['is_featured'] ?? $post->is_featured,
            'published_at' => ($snapshot['status'] ?? $post->status) === 'published' ? now() : null,
        ]);

        $post->categories()->sync($snapshot['category_ids'] ?? []);
        $post->tags()->sync($snapshot['tag_ids'] ?? []);
        $request->merge(['version_note' => 'Restaurado desde versión #' . $revision->id]);
        $this->storeRevision($post, $request);

        $this->hooks->doAction('admin.post.restored', $post, $revision);

        return back()->with('success', 'El post se restauró desde la revisión seleccionada.');
    }

    /** Cambia el estado de publicación de una entrada. */
    public function updateStatus(Request $request, Post $post): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'string', 'in:'.implode(',', Post::allowedStatuses())],
            'published_at' => ['nullable', 'date'],
        ]);

        $publishedAt = ! empty($data['published_at']) ? Carbon::parse($data['published_at']) : null;
        $post->transitionTo($data['status'], $publishedAt);

        return back()->with('success', "El estado del post cambió a '{$data['status']}'.");
    }

    /** Prepara atributos y relaciones de la entrada para Inertia. */
    protected function payload(Request $request): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255'],
            'status' => ['required', 'string', 'in:'.implode(',', Post::allowedStatuses())],
            'excerpt' => ['nullable', 'string'],
            'content_json' => ['nullable', 'array'],
            'seo_title' => ['nullable', 'string', 'max:255'],
            'seo_description' => ['nullable', 'string'],
            'primary_category_id' => ['nullable', 'integer'],
            'published_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date'],
            'is_featured' => ['nullable', 'boolean'],
            'intro_image_url' => ['nullable', 'string', 'max:500'],
            'featured_media_id' => ['nullable', 'integer'],
        ]);

        $blocks = $data['content_json'] ?? [];
        $data['content_html'] = $this->renderer->render($blocks);
        $data['is_featured'] = (bool) ($data['is_featured'] ?? false);

        if ($data['status'] === Post::STATUS_PUBLISHED) {
            $data['published_at'] = ! empty($data['published_at']) ? Carbon::parse($data['published_at']) : now();
        } elseif ($data['status'] === Post::STATUS_SCHEDULED) {
            $data['published_at'] = ! empty($data['published_at']) ? Carbon::parse($data['published_at']) : now()->addHour();
        } elseif (! empty($data['published_at'])) {
            $data['published_at'] = Carbon::parse($data['published_at']);
        } else {
            $data['published_at'] = null;
        }

        if (! empty($data['expires_at'])) {
            $data['expires_at'] = Carbon::parse($data['expires_at']);
        } else {
            $data['expires_at'] = null;
        }

        return $data;
    }

    /** Devuelve los bloques editables y adapta contenido registrado en el formato anterior. */
    protected function editableBlocks(?array $blocks, ?string $html): array
    {
        if (! empty($blocks)) {
            return $blocks;
        }

        if ($html) {
            return [[
                'type' => 'html',
                'data' => ['html' => $html],
            ]];
        }

        return [];
    }

    /** Guarda la instantánea de la entrada con su autor y nota de versión. */
    protected function storeRevision(Post $post, Request $request): void
    {
        Revision::query()->create([
            'revisable_type' => Post::class,
            'revisable_id' => $post->id,
            'snapshot' => [
                ...$post->fresh()->only(['title', 'slug', 'status', 'excerpt', 'content_json', 'content_html', 'seo_title', 'seo_description', 'primary_category_id', 'is_featured', 'intro_image_url', 'expires_at']),
                'category_ids' => $post->categories()->pluck('categories.id')->all(),
                'tag_ids' => $post->tags()->pluck('tags.id')->all(),
            ],
            'author_id' => $request->user()?->id,
            'version_note' => $request->input('version_note') ?: null,
        ]);
    }

    /** Prepara directorios y archivos de la biblioteca para el selector del editor. */
    protected function editorMediaPayload(): array
    {
        return [
            'directories' => MediaDirectory::query()
                ->orderBy('name')
                ->get(['id', 'name', 'slug'])
                ->map(fn (MediaDirectory $directory) => [
                    'id' => $directory->id,
                    'name' => $directory->name,
                    'slug' => $directory->slug,
                ])
                ->values(),
            'assets' => Media::query()
                ->with('directory')
                ->where('mime_type', 'like', 'image/%')
                ->latest()
                ->get()
                ->map(fn (Media $media) => [
                    'id' => $media->id,
                    'title' => $media->title ?: $media->filename,
                    'alt' => $media->alt_text ?: $media->title ?: $media->filename,
                    'url' => $media->metadata['url'] ?? Storage::disk($media->disk)->url($media->path),
                    'directory_id' => $media->directory?->id,
                    'directory_name' => $media->directory?->name,
                ])
                ->values(),
        ];
    }

    /** Obtiene las últimas entradas que sirven como vista previa de un bloque. */
    protected function latestPostsPreview(): array
    {
        return Post::query()
            ->published()
            ->latest('published_at')
            ->take(6)
            ->get(['id', 'title', 'slug', 'excerpt'])
            ->map(fn (Post $post) => [
                'id' => $post->id,
                'title' => $post->title,
                'slug' => $post->slug,
                'excerpt' => $post->excerpt,
            ])
            ->values()
            ->all();
    }
}