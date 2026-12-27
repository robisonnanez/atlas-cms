<?php

namespace App\Http\Controllers\Admin;

use Atlas\Content\Domain\Contracts\ContentRendererContract;
use App\Http\Controllers\Controller;
use App\Models\CustomField;
use App\Models\Media;
use App\Models\MediaDirectory;
use App\Models\Page;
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
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/** Administra el ciclo editorial de páginas, revisiones y publicación. */
class PageController extends Controller
{
    /** Recibe el renderizador que convierte los bloques de una página en HTML. */
    public function __construct(
        protected ContentRendererContract $renderer,
        protected ?CmsHookManager $hooks = null,
    ) {
        $this->hooks = $hooks ?? app(CmsHookManager::class);
    }

    /** Lista las páginas que se pueden administrar. */
    public function index(): Response
    {
        $status = request()->query('status');

        return Inertia::render('admin/pages/index', [
            'pages' => Page::query()
                ->when($status, fn ($q) => $q->where('status', $status))
                ->latest()
                ->get(),
            'filters' => [
                'status' => $status,
            ],
            'allowedStatuses' => Page::allowedStatuses(),
        ]);
    }

    /** Prepara un formulario vacío con los recursos y opciones del editor. */
    public function create(): Response
    {
        return Inertia::render('admin/pages/form', [
            'page' => null,
            'revisions' => [],
            'editorMedia' => $this->editorMediaPayload(),
            'latestPostsPreview' => $this->latestPostsPreview(),
            'availableCustomFields' => CustomField::query()->active()->forTarget('page')->get(),
            'tags' => Tag::query()->orderBy('name')->get(),
        ]);
    }

    /** Valida y guarda una página con su contenido, taxonomías y campos adicionales. */
    public function store(Request $request): RedirectResponse
    {
        $payload = $this->hooks->applyFilters('admin.page.before_store', $this->payload($request), $request);

        $page = Page::query()->create($payload + [
            'author_id' => $request->user()?->id,
        ]);

        if ($request->has('tag_ids')) {
            $page->tags()->sync($request->input('tag_ids', []));
        }

        if ($request->has('custom_fields')) {
            $page->syncCustomFields($request->input('custom_fields', []));
        }

        $this->storeRevision($page, $request);

        $this->hooks->doAction('admin.page.created', $page, $request);

        return redirect()->route('admin.pages.index')->with('success', 'Página creada correctamente.');
    }

    /** Carga la página y las opciones necesarias para editarla. */
    public function edit(Page $page): Response
    {
        $page->load('tags:id,name,slug,color');

        return Inertia::render('admin/pages/form', [
            'page' => [
                ...$page->toArray(),
                'content_json' => $this->editableBlocks($page->content_json, $page->content_html),
                'custom_fields' => $page->customFieldsPayload(),
                'tag_ids' => $page->tags->pluck('id')->values()->all(),
            ],
            'tags' => Tag::query()->orderBy('name')->get(),
            'revisions' => $page->revisions()
                ->with('author:id,name')
                ->latest()
                ->take(8)
                ->get()
                ->map(fn (Revision $revision) => [
                    'id' => $revision->id,
                    'created_at' => $revision->created_at?->toIso8601String(),
                    'author_name' => $revision->author?->name,
                ]),
            'editorMedia' => $this->editorMediaPayload(),
            'latestPostsPreview' => $this->latestPostsPreview(),
            'availableCustomFields' => CustomField::query()->active()->forTarget('page')->get(),
        ]);
    }

    /** Guarda los cambios editoriales y registra la revisión correspondiente. */
    public function update(Request $request, Page $page): RedirectResponse
    {
        $payload = $this->hooks->applyFilters('admin.page.before_update', $this->payload($request), $page, $request);

        $page->update($payload);

        if ($request->has('tag_ids')) {
            $page->tags()->sync($request->input('tag_ids', []));
        }

        if ($request->has('custom_fields')) {
            $page->syncCustomFields($request->input('custom_fields', []));
        }

        $this->storeRevision($page, $request);

        $this->hooks->doAction('admin.page.updated', $page, $request);

        return redirect()->route('admin.pages.index')->with('success', 'Página actualizada correctamente.');
    }

    /** Retira la página del CMS. */
    public function destroy(Page $page): RedirectResponse
    {
        $this->hooks->doAction('admin.page.deleting', $page);

        $page->delete();

        $this->hooks->doAction('admin.page.deleted', $page);

        return redirect()->route('admin.pages.index')->with('success', 'Página eliminada correctamente.');
    }

    /** Recupera el contenido de una revisión de la página. */
    public function restoreRevision(Request $request, Page $page, Revision $revision): RedirectResponse
    {
        if ($revision->revisable_type !== Page::class || $revision->revisable_id !== $page->id) {
            throw new NotFoundHttpException;
        }

        $snapshot = $revision->snapshot ?? [];
        $blocks = $snapshot['content_json'] ?? [];

        $page->update([
            'title' => $snapshot['title'] ?? $page->title,
            'slug' => $snapshot['slug'] ?? $page->slug,
            'status' => $snapshot['status'] ?? $page->status,
            'template' => $snapshot['template'] ?? $page->template,
            'excerpt' => $snapshot['excerpt'] ?? $page->excerpt,
            'content_json' => $blocks,
            'content_html' => $this->renderer->render($blocks),
            'seo_title' => $snapshot['seo_title'] ?? $page->seo_title,
            'seo_description' => $snapshot['seo_description'] ?? $page->seo_description,
            'published_at' => ($snapshot['status'] ?? $page->status) === 'published' ? now() : null,
        ]);

        $this->storeRevision($page, $request);

        $this->hooks->doAction('admin.page.restored', $page, $revision);

        return back()->with('success', 'La página se restauró desde la revisión seleccionada.');
    }

    /** Aplica el cambio de estado editorial solicitado. */
    public function updateStatus(Request $request, Page $page): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'string', 'in:'.implode(',', Page::allowedStatuses())],
            'published_at' => ['nullable', 'date'],
        ]);

        $publishedAt = ! empty($data['published_at']) ? Carbon::parse($data['published_at']) : null;
        $page->transitionTo($data['status'], $publishedAt);

        return back()->with('success', "El estado de la página cambió a '{$data['status']}'.");
    }

    /** Prepara los datos de la página que necesita el editor. */
    protected function payload(Request $request): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255'],
            'status' => ['required', 'string', 'in:'.implode(',', Page::allowedStatuses())],
            'template' => ['nullable', 'string', 'max:255'],
            'excerpt' => ['nullable', 'string'],
            'content_json' => ['nullable', 'array'],
            'seo_title' => ['nullable', 'string', 'max:255'],
            'seo_description' => ['nullable', 'string'],
            'published_at' => ['nullable', 'date'],
        ]);

        $blocks = $data['content_json'] ?? [];
        $data['content_html'] = $this->renderer->render($blocks);

        if ($data['status'] === Page::STATUS_PUBLISHED) {
            $data['published_at'] = ! empty($data['published_at']) ? Carbon::parse($data['published_at']) : now();
        } elseif ($data['status'] === Page::STATUS_SCHEDULED) {
            $data['published_at'] = ! empty($data['published_at']) ? Carbon::parse($data['published_at']) : now()->addHour();
        } elseif (! empty($data['published_at'])) {
            $data['published_at'] = Carbon::parse($data['published_at']);
        } else {
            $data['published_at'] = null;
        }

        return $data;
    }

    /** Recupera los bloques del editor o adapta contenido guardado en el formato anterior. */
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

    /** Guarda una instantánea de la página para su historial. */
    protected function storeRevision(Page $page, Request $request): void
    {
        Revision::query()->create([
            'revisable_type' => Page::class,
            'revisable_id' => $page->id,
            'snapshot' => $page->fresh()->only(['title', 'slug', 'status', 'template', 'excerpt', 'content_json', 'seo_title', 'seo_description']),
            'author_id' => $request->user()?->id,
        ]);
    }

    /** Prepara directorios y medios que se pueden insertar desde el editor. */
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

    /** Reúne entradas recientes para previsualizar el bloque de publicaciones. */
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
