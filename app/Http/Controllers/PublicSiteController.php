<?php

namespace App\Http\Controllers;

use Atlas\Content\Domain\Contracts\ContentRendererContract;
use Atlas\Menus\Domain\Contracts\MenuResolverContract;
use Atlas\Modules\Domain\Contracts\ContentModuleManagerContract;
use App\Models\Category;
use App\Models\Media;
use App\Models\MediaDirectory;
use App\Models\Page;
use App\Models\Post;
use App\Models\Setting;
use App\Models\Tag;
use Atlas\Plugins\Application\CmsHookManager;
use Atlas\Content\Application\SeoMetadataBuilder;
use Atlas\Themes\Infrastructure\ThemeManager;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

/** Resuelve las páginas, entradas y búsquedas que visitan los lectores del sitio. */
class PublicSiteController extends Controller
{
    /** Recibe los servicios que construyen contenido, SEO, menús y posiciones del tema. */
    public function __construct(
        protected ContentRendererContract $renderer,
        protected MenuResolverContract $menus,
        protected SeoMetadataBuilder $seo,
        protected ThemeManager $themes,
        protected CmsHookManager $hooks,
        protected ?ContentModuleManagerContract $modules = null,
    ) {
        $this->modules = $modules ?? (app()->bound(ContentModuleManagerContract::class) ? app(ContentModuleManagerContract::class) : null);
    }

    /** Prepara la portada con su contenido y la configuración pública. */
    public function home(): Response
    {
        $page = Page::query()->published()->where('slug', 'home')->first();
        $this->hooks->doAction('site.home_viewed');

        return Inertia::render('site/home', [
            'site' => $this->siteProps('home', 'home'),
            'menu' => $this->menus->resolve('primary'),
            'hero' => $page ? $this->serializePage($page) : null,
            'mediaLibrary' => $this->mediaLibrary(),
            'latestPosts' => $this->latestPosts(),
            'seo' => $this->seo->forHome($page),
        ]);
    }

    /** Busca la página publicada y construye su vista y metadatos. */
    public function page(Page $page): Response
    {
        abort_unless($page->isPublished(), 404);

        $pagePayload = $this->serializePage($page);
        $pagePayload = $this->hooks->applyFilters('site.page_payload', $pagePayload, $page);
        $this->hooks->doAction('site.page_viewed', $page);

        return Inertia::render('site/page', [
            'site' => $this->siteProps('page', $page->slug),
            'menu' => $this->menus->resolve('primary'),
            'page' => $pagePayload,
            'mediaLibrary' => $this->mediaLibrary(),
            'latestPosts' => $this->latestPosts(),
            'seo' => $this->seo->forPage($page),
        ]);
    }

    /** Lista entradas publicadas y aplica filtros de búsqueda o categoría. */
    public function blog(Request $request): Response
    {
        $query = trim((string) $request->query('q', ''));
        $categorySlug = trim((string) $request->query('category', ''));

        $categories = Category::query()
            ->whereHas('posts', fn ($q) => $q->published())
            ->withCount(['posts' => fn ($q) => $q->published()])
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        $postsQuery = Post::query()
            ->published()
            ->with(['author:id,name', 'categories:id,name,slug', 'primaryCategory:id,name,slug'])
            ->latest('published_at');

        if ($categorySlug !== '') {
            $matchedCategory = Category::query()->where('slug', $categorySlug)->first();
            if ($matchedCategory) {
                $categoryIds = $matchedCategory->descendantsAndSelfIds();
                $postsQuery->whereHas('categories', fn ($q) => $q->whereIn('categories.id', $categoryIds));
            } else {
                $postsQuery->whereHas('categories', fn ($q) => $q->where('slug', $categorySlug));
            }
        }

        if ($query !== '') {
            $postsQuery->where(function ($q) use ($query) {
                $q->where('title', 'like', "%{$query}%")
                    ->orWhere('excerpt', 'like', "%{$query}%")
                    ->orWhere('content_html', 'like', "%{$query}%");
            });
        }

        $featuredPost = null;
        if ($query === '' && $categorySlug === '' && ! $request->has('page')) {
            $featuredPost = (clone $postsQuery)->where('is_featured', true)->first();
            if (! $featuredPost) {
                $featuredPost = (clone $postsQuery)->first();
            }
            if ($featuredPost) {
                $postsQuery->where('id', '!=', $featuredPost->id);
            }
        }

        $posts = $postsQuery->paginate(9)->withQueryString();

        $popularTags = Tag::query()
            ->whereHas('posts', fn ($q) => $q->published())
            ->withCount(['posts' => fn ($q) => $q->published()])
            ->orderByDesc('posts_count')
            ->take(12)
            ->get(['id', 'name', 'slug', 'color']);

        return Inertia::render('site/blog-index', [
            'site' => $this->siteProps('blog'),
            'menu' => $this->menus->resolve('primary'),
            'posts' => $posts,
            'featuredPost' => $featuredPost,
            'categories' => $categories,
            'activeCategory' => $categorySlug ?: null,
            'searchQuery' => $query ?: null,
            'tags' => $popularTags,
            'title' => 'Blog & Posts',
            'seo' => $this->seo->forBlog($matchedCategory?->name ?? ($categorySlug ?: null), $query ?: null),
        ]);
    }

    /** Prepara una entrada publicada, su contenido y las publicaciones relacionadas. */
    public function post(Post $post): Response
    {
        abort_unless($post->isPublished(), 404);

        $post->incrementViews();
        $post->loadMissing(['author:id,name', 'categories:id,name,slug', 'primaryCategory:id,name,slug', 'tags:id,name,slug,color']);

        $catIds = $post->categories->pluck('id');
        $relatedPosts = Post::query()
            ->published()
            ->whereKeyNot($post->id)
            ->when($catIds->isNotEmpty(), function ($q) use ($catIds) {
                $q->whereHas('categories', fn ($cq) => $cq->whereIn('categories.id', $catIds));
            })
            ->with(['author:id,name', 'categories:id,name,slug', 'primaryCategory:id,name,slug', 'tags:id,name,slug,color'])
            ->latest('published_at')
            ->take(3)
            ->get();

        if ($relatedPosts->count() < 3) {
            $fallback = Post::query()
                ->published()
                ->whereKeyNot($post->id)
                ->whereNotIn('id', $relatedPosts->pluck('id'))
                ->with(['author:id,name', 'categories:id,name,slug', 'primaryCategory:id,name,slug', 'tags:id,name,slug,color'])
                ->latest('published_at')
                ->take(3 - $relatedPosts->count())
                ->get();
            $relatedPosts = $relatedPosts->concat($fallback);
        }

        $postPayload = [
            ...$post->toArray(),
            'author_name' => $post->author?->name ?? 'Admin',
            'primary_category' => $post->primaryCategory ?? $post->categories->first(),
            'reading_time' => max(1, (int) ceil(str_word_count(strip_tags($post->content_html ?? '')) / 200)),
            'content_json' => $post->content_json ?? [],
            'rendered_html' => $post->content_html ?: $this->renderer->render($post->content_json ?? []),
            'custom_fields' => $post->customFieldsPayload(),
            'tags' => $post->tags->map(fn (Tag $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'slug' => $t->slug,
                'color' => $t->color ?? '#0284c7',
            ]),
        ];
        $postPayload = $this->hooks->applyFilters('site.post_payload', $postPayload, $post);
        $this->hooks->doAction('site.post_viewed', $post);

        return Inertia::render('site/post', [
            'site' => $this->siteProps('post', $post->slug),
            'menu' => $this->menus->resolve('primary'),
            'post' => $postPayload,
            'relatedPosts' => $relatedPosts,
            'mediaLibrary' => $this->mediaLibrary(),
            'latestPosts' => $this->latestPosts(),
            'seo' => $this->seo->forPost($post),
        ]);
    }

    /** Presenta las entradas que corresponden a la categoría solicitada. */
    public function category(Category $category): Response
    {
        $categories = Category::query()
            ->whereHas('posts', fn ($q) => $q->published())
            ->withCount(['posts' => fn ($q) => $q->published()])
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        $categoryIds = $category->descendantsAndSelfIds();

        $posts = Post::query()
            ->published()
            ->whereHas('categories', fn ($query) => $query->whereIn('categories.id', $categoryIds))
            ->with(['author:id,name', 'categories:id,name,slug', 'primaryCategory:id,name,slug'])
            ->latest('published_at')
            ->paginate(9);

        return Inertia::render('site/blog-index', [
            'site' => $this->siteProps('category', $category->slug),
            'menu' => $this->menus->resolve('primary'),
            'posts' => $posts,
            'featuredPost' => null,
            'categories' => $categories,
            'activeCategory' => $category->slug,
            'searchQuery' => null,
            'title' => 'Categoría: '.$category->name,
            'seo' => $this->seo->forCategory($category),
        ]);
    }

    /** Presenta el contenido asociado a una etiqueta. */
    public function tag(string $slug): Response
    {
        $tag = Tag::query()->where('slug', $slug)->firstOrFail();

        $posts = $tag->posts()
            ->published()
            ->with(['author:id,name', 'categories:id,name,slug', 'primaryCategory:id,name,slug', 'tags:id,name,slug,color'])
            ->latest('posts.published_at')
            ->get(['posts.*']);

        $pages = $tag->pages()
            ->published()
            ->with('tags:id,name,slug,color')
            ->get(['pages.id', 'pages.title', 'pages.slug', 'pages.excerpt', 'pages.template']);

        $allTags = Tag::query()
            ->withCount(['posts' => fn ($q) => $q->published(), 'pages' => fn ($q) => $q->published()])
            ->orderBy('name')
            ->get(['tags.id', 'tags.name', 'tags.slug', 'tags.color', 'tags.description']);

        return Inertia::render('site/tag-show', [
            'site' => $this->siteProps('tag', $slug),
            'menu' => $this->menus->resolve('primary'),
            'tag' => [
                'id' => $tag->id,
                'name' => $tag->name,
                'slug' => $tag->slug,
                'description' => $tag->description,
                'color' => $tag->color ?? '#0284c7',
                'posts_count' => $posts->count(),
                'pages_count' => $pages->count(),
            ],
            'posts' => $posts,
            'pages' => $pages,
            'allTags' => $allTags,
            'title' => 'Etiqueta: #'.$tag->name,
            'seo' => $this->seo->forTag($tag),
        ]);
    }

    /** Prepara el directorio público de etiquetas. */
    public function tags(): Response
    {
        $tags = Tag::query()
            ->withCount(['posts' => fn ($q) => $q->published(), 'pages' => fn ($q) => $q->published()])
            ->orderBy('name')
            ->get();

        return Inertia::render('site/tags-index', [
            'site' => $this->siteProps('tags', 'tags'),
            'menu' => $this->menus->resolve('primary'),
            'tags' => $tags,
            'title' => 'Directorio de Etiquetas & Tecnologías',
            'seo' => $this->seo->forTagsIndex(),
        ]);
    }

    /** Busca contenido publicado para una consulta desde el sitio. */
    public function search(Request $request): Response
    {
        $query = trim((string) $request->query('q', ''));

        $categories = Category::query()
            ->whereHas('posts', fn ($q) => $q->published())
            ->withCount(['posts' => fn ($q) => $q->published()])
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        $posts = Post::query()
            ->published()
            ->when($query !== '', function ($builder) use ($query) {
                $builder->where(function ($q) use ($query) {
                    $q->where('title', 'like', "%{$query}%")
                        ->orWhere('excerpt', 'like', "%{$query}%")
                        ->orWhere('content_html', 'like', "%{$query}%");
                });
            })
            ->with(['author:id,name', 'categories:id,name,slug', 'primaryCategory:id,name,slug'])
            ->latest('published_at')
            ->paginate(9)
            ->withQueryString();

        return Inertia::render('site/blog-index', [
            'site' => $this->siteProps('search'),
            'menu' => $this->menus->resolve('primary'),
            'posts' => $posts,
            'featuredPost' => null,
            'categories' => $categories,
            'activeCategory' => null,
            'searchQuery' => $query,
            'title' => $query !== '' ? "Resultados para: {$query}" : 'Búsqueda de posts',
            'seo' => $this->seo->forBlog(null, $query ?: null),
        ]);
    }

    /** Reúne ajustes, tema y posiciones compartidos por las vistas públicas. */
    protected function siteProps(string $context = 'general', ?string $pageSlug = null): array
    {
        $themePayload = $this->themes->activePayload();
        $positions = $this->modules
            ? $this->modules->resolvePositionsForContext($context, $pageSlug, $themePayload['slug'] ?? null)
            : [];

        $stylesSetting = Setting::query()->where('key', 'site.styles')->first()?->value ?? [];

        $styles = [
            'accent_color' => $stylesSetting['accent_color'] ?? ($themePayload['settings']['accent'] ?? '#0284c7'),
            'surface_color' => $stylesSetting['surface_color'] ?? ($themePayload['settings']['surface'] ?? '#ffffff'),
            'font_family' => $stylesSetting['font_family'] ?? 'Plus Jakarta Sans',
            'border_radius' => $stylesSetting['border_radius'] ?? 'rounded-2xl',
            'header_style' => $stylesSetting['header_style'] ?? 'glass',
            'custom_css' => $stylesSetting['custom_css'] ?? '',
        ];

        $props = [
            'identity' => Setting::query()->where('key', 'site.identity')->first()?->value ?? ['name' => 'Atlas CMS'],
            'seo' => Setting::query()->where('key', 'site.seo')->first()?->value ?? [],
            'chrome' => Setting::query()->where('key', 'site.chrome')->first()?->value ?? [],
            'styles' => $styles,
            'theme' => $themePayload,
            'positions' => $positions,
            'locale' => app()->getLocale(),
        ];

        return $this->hooks->applyFilters('site.props', $props);
    }

    /** Prepara la página publicada en el formato que consume Inertia. */
    protected function serializePage(Page $page): array
    {
        $page->loadMissing('tags:id,name,slug,color');

        return [
            ...$page->toArray(),
            'content_json' => $page->content_json ?? [],
            'rendered_html' => $page->content_html ?: $this->renderer->render($page->content_json ?? []),
            'custom_fields' => $page->customFieldsPayload(),
            'tags' => $page->tags->map(fn (Tag $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'slug' => $t->slug,
                'color' => $t->color ?? '#0284c7',
            ]),
        ];
    }

    /** Recupera entradas recientes para bloques y listados del sitio. */
    protected function latestPosts(): array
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
                'url' => '/blog/'.$post->slug,
            ])
            ->values()
            ->all();
    }

    /** Entrega los medios y directorios necesarios para renderizar bloques. */
    protected function mediaLibrary(): array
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
}
