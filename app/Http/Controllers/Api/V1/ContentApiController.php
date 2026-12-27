<?php

namespace App\Http\Controllers\Api\V1;

use Atlas\Content\Domain\Contracts\ContentRendererContract;
use Atlas\Menus\Domain\Contracts\MenuResolverContract;
use Atlas\Modules\Domain\Contracts\ContentModuleManagerContract;
use App\Http\Controllers\Controller;
use App\Http\Resources\PageSummaryResource;
use App\Models\Category;
use App\Models\Page;
use App\Models\Post;
use App\Models\Setting;
use App\Models\Tag;
use Atlas\Plugins\Application\CmsHookManager;
use Atlas\Content\Application\SeoMetadataBuilder;
use Atlas\Themes\Infrastructure\ThemeManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Entrega contenido publicado y datos del sitio mediante la API JSON v1. */
class ContentApiController extends Controller
{
    /** Recibe los servicios que resuelven contenido, menús, temas y metadatos. */
    public function __construct(
        protected ContentRendererContract $renderer,
        protected MenuResolverContract $menus,
        protected SeoMetadataBuilder $seo,
        protected ThemeManager $themes,
        protected ?CmsHookManager $hooks = null,
        protected ?ContentModuleManagerContract $modules = null,
    ) {
        $this->hooks = $hooks ?? app(CmsHookManager::class);
        $this->modules = $modules ?? (app()->bound(ContentModuleManagerContract::class) ? app(ContentModuleManagerContract::class) : null);
    }

    /** Pagina los resúmenes de páginas publicadas. */
    public function pages(Request $request): JsonResponse
    {
        $limit = min((int) ($request->query('limit', 15)), 50);

        $pages = Page::query()
            ->published()
            ->with(['author:id,name'])
            ->latest('published_at')
            ->paginate($limit);

        $pages->getCollection()->transform(
            fn (Page $page) => (new PageSummaryResource($page))->resolve($request),
        );

        return response()->json([
            'status' => 'success',
            'data' => $pages->items(),
            'meta' => [
                'current_page' => $pages->currentPage(),
                'last_page' => $pages->lastPage(),
                'total' => $pages->total(),
            ],
        ]);
    }

    /** Devuelve la página publicada identificada por su slug. */
    public function page(string $slug): JsonResponse
    {
        $page = Page::query()
            ->published()
            ->with(['author:id,name'])
            ->where('slug', $slug)
            ->firstOrFail();

        $payload = [
            'id' => $page->id,
            'title' => $page->title,
            'slug' => $page->slug,
            'template' => $page->template,
            'excerpt' => $page->excerpt,
            'content_json' => $page->content_json ?? [],
            'content_html' => $page->content_html ?: $this->renderer->render($page->content_json ?? []),
            'published_at' => $page->published_at?->toIso8601String(),
            'author' => $page->author?->name,
            'seo' => $this->seo->forContent($page->seo_title ?: $page->title, $page->seo_description, url('/'.$page->slug)),
            'custom_fields' => $page->customFieldsPayload(),
        ];

        $payload = $this->hooks->applyFilters('api.page_payload', $payload, $page);

        return response()->json([
            'status' => 'success',
            'data' => $payload,
        ]);
    }

    /** Lista entradas publicadas según los parámetros de la consulta. */
    public function posts(Request $request): JsonResponse
    {
        $limit = min((int) ($request->query('limit', 12)), 50);

        $query = Post::query()
            ->published()
            ->with(['author:id,name', 'categories:id,name,slug', 'tags:id,name,slug'])
            ->latest('published_at');

        if ($cat = $request->query('category')) {
            $query->whereHas('categories', fn ($q) => $q->where('slug', $cat));
        }

        if ($tag = $request->query('tag')) {
            $query->whereHas('tags', fn ($q) => $q->where('slug', $tag));
        }

        $posts = $query->paginate($limit);

        $posts->getCollection()->transform(fn (Post $post) => [
            'id' => $post->id,
            'title' => $post->title,
            'slug' => $post->slug,
            'excerpt' => $post->excerpt,
            'published_at' => $post->published_at?->toIso8601String(),
            'author' => $post->author?->name,
            'categories' => $post->categories->map(fn ($c) => ['id' => $c->id, 'name' => $c->name, 'slug' => $c->slug]),
            'tags' => $post->tags->map(fn ($t) => ['id' => $t->id, 'name' => $t->name, 'slug' => $t->slug]),
            'custom_fields' => $post->customFieldsPayload(),
        ]);

        return response()->json([
            'status' => 'success',
            'data' => $posts->items(),
            'meta' => [
                'current_page' => $posts->currentPage(),
                'last_page' => $posts->lastPage(),
                'total' => $posts->total(),
            ],
        ]);
    }

    /** Devuelve una entrada publicada con su contenido y metadatos. */
    public function post(string $slug): JsonResponse
    {
        $post = Post::query()
            ->published()
            ->with(['author:id,name', 'categories:id,name,slug', 'tags:id,name,slug'])
            ->where('slug', $slug)
            ->firstOrFail();

        $payload = [
            'id' => $post->id,
            'title' => $post->title,
            'slug' => $post->slug,
            'excerpt' => $post->excerpt,
            'content_json' => $post->content_json ?? [],
            'content_html' => $post->content_html ?: $this->renderer->render($post->content_json ?? []),
            'published_at' => $post->published_at?->toIso8601String(),
            'author' => $post->author?->name,
            'categories' => $post->categories->map(fn ($c) => ['id' => $c->id, 'name' => $c->name, 'slug' => $c->slug]),
            'tags' => $post->tags->map(fn ($t) => ['id' => $t->id, 'name' => $t->name, 'slug' => $t->slug]),
            'seo' => $this->seo->forContent($post->seo_title ?: $post->title, $post->seo_description, url('/blog/'.$post->slug)),
            'custom_fields' => $post->customFieldsPayload(),
        ];

        $payload = $this->hooks->applyFilters('api.post_payload', $payload, $post);

        return response()->json([
            'status' => 'success',
            'data' => $payload,
        ]);
    }

    /** Entrega las categorías que puede consultar el cliente de la API. */
    public function categories(): JsonResponse
    {
        $categories = Category::query()
            ->withCount(['posts' => fn ($q) => $q->published()])
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'description']);

        return response()->json([
            'status' => 'success',
            'data' => $categories,
        ]);
    }

    /** Devuelve las etiquetas del sitio. */
    public function tags(): JsonResponse
    {
        $tags = Tag::query()
            ->withCount(['posts' => fn ($q) => $q->published()])
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'description']);

        return response()->json([
            'status' => 'success',
            'data' => $tags,
        ]);
    }

    /** Resuelve el árbol de enlaces de un menú público. */
    public function menu(string $location = 'primary'): JsonResponse
    {
        $items = $this->menus->resolve($location);

        return response()->json([
            'status' => 'success',
            'location' => $location,
            'data' => $items,
        ]);
    }

    /** Lista las posiciones disponibles para el tema o contexto solicitado. */
    public function positions(Request $request): JsonResponse
    {
        $context = (string) $request->query('context', 'general');
        $page = $request->query('page');
        $positions = $this->modules ? $this->modules->resolvePositionsForContext($context, $page) : [];

        return response()->json([
            'status' => 'success',
            'data' => $positions,
        ]);
    }

    /** Entrega los módulos de la posición indicada. */
    public function position(string $position, Request $request): JsonResponse
    {
        $context = (string) $request->query('context', 'general');
        $page = $request->query('page');
        $positions = $this->modules ? $this->modules->resolvePositionsForContext($context, $page) : [];
        $modules = $positions[$position] ?? [];

        return response()->json([
            'status' => 'success',
            'position' => $position,
            'data' => $modules,
        ]);
    }

    /** Devuelve la configuración pública que consume el cliente. */
    public function settings(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => [
                'identity' => Setting::query()->where('key', 'site.identity')->first()?->value ?? ['name' => 'Atlas CMS'],
                'seo' => Setting::query()->where('key', 'site.seo')->first()?->value ?? [],
                'theme' => $this->themes->activePayload(),
                'locale' => app()->getLocale(),
            ],
        ]);
    }

    /** Busca contenido publicado y prepara los resultados para la API. */
    public function search(Request $request): JsonResponse
    {
        $query = trim((string) $request->query('q', ''));

        if (mb_strlen($query) < 2) {
            return response()->json([
                'status' => 'success',
                'query' => $query,
                'data' => ['pages' => [], 'posts' => []],
            ]);
        }

        $pages = Page::query()
            ->published()
            ->where(function ($q) use ($query) {
                $q->where('title', 'like', "%{$query}%")
                    ->orWhere('excerpt', 'like', "%{$query}%");
            })
            ->latest('published_at')
            ->take(8)
            ->get(['id', 'title', 'slug', 'excerpt']);

        $posts = Post::query()
            ->published()
            ->where(function ($q) use ($query) {
                $q->where('title', 'like', "%{$query}%")
                    ->orWhere('excerpt', 'like', "%{$query}%");
            })
            ->latest('published_at')
            ->take(8)
            ->get(['id', 'title', 'slug', 'excerpt']);

        return response()->json([
            'status' => 'success',
            'query' => $query,
            'data' => [
                'pages' => $pages->map(fn ($p) => [
                    'id' => $p->id,
                    'title' => $p->title,
                    'slug' => $p->slug,
                    'url' => '/'.$p->slug,
                    'excerpt' => $p->excerpt,
                ]),
                'posts' => $posts->map(fn ($p) => [
                    'id' => $p->id,
                    'title' => $p->title,
                    'slug' => $p->slug,
                    'url' => '/blog/'.$p->slug,
                    'excerpt' => $p->excerpt,
                ]),
            ],
        ]);
    }
}
