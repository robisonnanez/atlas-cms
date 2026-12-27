<?php

namespace Atlas\Content\Application;

use Atlas\Plugins\Application\CmsHookManager;
use App\Models\Category;
use App\Models\Page;
use App\Models\Post;
use App\Models\Setting;
use App\Models\Tag;
use Illuminate\Support\Str;

/** Construye los metadatos, etiquetas sociales y datos estructurados de las páginas públicas. */
class SeoMetadataBuilder
{
    /** Obtiene el registro de hooks cuando el contenedor del CMS ya está disponible. */
    public function __construct(
        protected ?CmsHookManager $hooks = null,
    ) {
        $this->hooks = $hooks ?? (app()->bound(CmsHookManager::class) ? app(CmsHookManager::class) : null);
    }

    /** Obtiene la configuración SEO general del sitio. */
    public function globalSettings(): array
    {
        return Setting::query()->where('key', 'site.seo')->first()?->value ?? [];
    }

    /** Obtiene el nombre y el lema para construir la identidad pública. */
    public function identitySettings(): array
    {
        return Setting::query()->where('key', 'site.identity')->first()?->value ?? ['name' => config('app.name', 'Atlas CMS')];
    }

    /** Construye los metadatos y el esquema WebSite de la portada. */
    public function forHome(?Page $homePage = null): array
    {
        $identity = $this->identitySettings();
        $siteSeo = $this->globalSettings();
        $siteName = $identity['name'] ?? config('app.name', 'Atlas CMS');
        $tagline = $identity['tagline'] ?? '';

        $title = !empty($siteSeo['title']) 
            ? $siteSeo['title'] 
            : ($tagline ? "{$siteName} · {$tagline}" : $siteName);

        $description = !empty($siteSeo['description'])
            ? $siteSeo['description']
            : ($homePage?->seo_description ?: $homePage?->excerpt ?: "Sitio oficial de {$siteName}.");

        $canonical = url('/');
        $image = $siteSeo['og_image_default'] ?? null;

        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'WebSite',
            'name' => $siteName,
            'url' => $canonical,
            'description' => $description,
            'potentialAction' => [
                '@type' => 'SearchAction',
                'target' => [
                    '@type' => 'EntryPoint',
                    'urlTemplate' => url('/blog?q={search_term_string}'),
                ],
                'query-input' => 'required name=search_term_string',
            ],
        ];

        return $this->buildPayload(
            title: $title,
            description: $description,
            canonical: $canonical,
            type: 'website',
            image: $image,
            schema: $schema
        );
    }

    /** Construye los metadatos y el esquema WebPage de una página publicada. */
    public function forPage(Page $page): array
    {
        $identity = $this->identitySettings();
        $siteSeo = $this->globalSettings();
        $siteName = $identity['name'] ?? config('app.name', 'Atlas CMS');

        $rawTitle = $page->seo_title ?: $page->title;
        $title = "{$rawTitle} · {$siteName}";
        $description = $page->seo_description ?: $page->excerpt ?: "Conoce más sobre {$page->title} en {$siteName}.";
        $canonical = url('/' . ltrim($page->slug, '/'));
        $image = $siteSeo['og_image_default'] ?? null;

        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'WebPage',
            'name' => $page->title,
            'description' => $description,
            'url' => $canonical,
            'inLanguage' => app()->getLocale(),
            'isPartOf' => [
                '@type' => 'WebSite',
                'name' => $siteName,
                'url' => url('/'),
            ],
        ];

        return $this->buildPayload(
            title: $title,
            description: $description,
            canonical: $canonical,
            type: 'website',
            image: $image,
            schema: $schema
        );
    }

    /** Construye los metadatos y el esquema BlogPosting de una entrada. */
    public function forPost(Post $post): array
    {
        $identity = $this->identitySettings();
        $siteSeo = $this->globalSettings();
        $siteName = $identity['name'] ?? config('app.name', 'Atlas CMS');

        $rawTitle = $post->seo_title ?: $post->title;
        $title = "{$rawTitle} · {$siteName}";
        $description = $post->seo_description ?: $post->excerpt ?: Str::limit(strip_tags($post->content_html ?? ''), 160);
        $canonical = url('/blog/' . $post->slug);

        $image = $post->intro_image_url ?: ($siteSeo['og_image_default'] ?? null);
        if ($image && !Str::startsWith($image, ['http://', 'https://'])) {
            $image = url($image);
        }

        $authorName = $post->author?->name ?: $siteName;
        $publishedTime = $post->published_at?->toIso8601String() ?: $post->created_at?->toIso8601String();
        $modifiedTime = $post->updated_at?->toIso8601String() ?: $publishedTime;
        $section = $post->primaryCategory?->name ?? 'General';
        $tags = $post->tags->pluck('name')->all();

        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'BlogPosting',
            'mainEntityOfPage' => [
                '@type' => 'WebPage',
                '@id' => $canonical,
            ],
            'headline' => $post->title,
            'description' => $description,
            'image' => $image ? [$image] : [],
            'datePublished' => $publishedTime,
            'dateModified' => $modifiedTime,
            'author' => [
                '@type' => 'Person',
                'name' => $authorName,
            ],
            'publisher' => [
                '@type' => 'Organization',
                'name' => $siteName,
                'url' => url('/'),
            ],
            'articleSection' => $section,
            'keywords' => implode(', ', $tags),
        ];

        $extraOg = [
            'article:published_time' => $publishedTime,
            'article:modified_time' => $modifiedTime,
            'article:author' => $authorName,
            'article:section' => $section,
            'article:tag' => $tags,
        ];

        return $this->buildPayload(
            title: $title,
            description: $description,
            canonical: $canonical,
            type: 'article',
            image: $image,
            schema: $schema,
            extraOg: $extraOg
        );
    }

    /** Construye los metadatos del blog según la búsqueda o categoría activa. */
    public function forBlog(?string $category = null, ?string $search = null): array
    {
        $identity = $this->identitySettings();
        $siteSeo = $this->globalSettings();
        $siteName = $identity['name'] ?? config('app.name', 'Atlas CMS');

        if ($search) {
            $title = "Búsqueda: \"{$search}\" · Blog · {$siteName}";
            $description = "Resultados de búsqueda para \"{$search}\" en el blog de {$siteName}.";
        } elseif ($category) {
            $title = "Categoría: {$category} · Blog · {$siteName}";
            $description = "Explora todos los artículos y guías sobre {$category} en {$siteName}.";
        } else {
            $title = "Blog & Publicaciones · {$siteName}";
            $description = "Artículos técnicos, novedades, arquitectura de software y guías desarrolladas por {$siteName}.";
        }

        $canonical = url('/blog');
        $image = $siteSeo['og_image_default'] ?? null;

        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'CollectionPage',
            'name' => $title,
            'description' => $description,
            'url' => $canonical,
        ];

        return $this->buildPayload(
            title: $title,
            description: $description,
            canonical: $canonical,
            type: 'website',
            image: $image,
            schema: $schema
        );
    }

    /** Describe la colección de entradas de la categoría para buscadores. */
    public function forCategory(Category $category): array
    {
        $identity = $this->identitySettings();
        $siteSeo = $this->globalSettings();
        $siteName = $identity['name'] ?? config('app.name', 'Atlas CMS');

        $title = "{$category->name} · Categoría · {$siteName}";
        $description = $category->description ?: "Explora artículos y publicaciones organizados bajo la categoría {$category->name} en {$siteName}.";
        $canonical = url('/category/' . $category->slug);
        $image = $siteSeo['og_image_default'] ?? null;

        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'CollectionPage',
            'name' => "Categoría: {$category->name}",
            'description' => $description,
            'url' => $canonical,
        ];

        return $this->buildPayload(
            title: $title,
            description: $description,
            canonical: $canonical,
            type: 'website',
            image: $image,
            schema: $schema
        );
    }

    /** Describe la página pública de una etiqueta y su tema. */
    public function forTag(Tag $tag): array
    {
        $identity = $this->identitySettings();
        $siteSeo = $this->globalSettings();
        $siteName = $identity['name'] ?? config('app.name', 'Atlas CMS');

        $title = "#{$tag->name} · Etiqueta & Tecnología · {$siteName}";
        $description = $tag->description ?: "Explora proyectos, soluciones y artículos técnicos relacionados con la tecnología #{$tag->name} en {$siteName}.";
        $canonical = url('/tag/' . $tag->slug);
        $image = $siteSeo['og_image_default'] ?? null;

        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'CollectionPage',
            'name' => "Etiqueta #{$tag->name}",
            'description' => $description,
            'url' => $canonical,
            'about' => [
                '@type' => 'Thing',
                'name' => $tag->name,
                'description' => $tag->description,
            ],
        ];

        return $this->buildPayload(
            title: $title,
            description: $description,
            canonical: $canonical,
            type: 'website',
            image: $image,
            schema: $schema
        );
    }

    /** Describe el directorio público de etiquetas como una colección. */
    public function forTagsIndex(): array
    {
        $identity = $this->identitySettings();
        $siteSeo = $this->globalSettings();
        $siteName = $identity['name'] ?? config('app.name', 'Atlas CMS');

        $title = "Directorio de Etiquetas & Tecnologías · {$siteName}";
        $description = "Explora el índice transversal de tecnologías, librerías, marcos de trabajo y áreas de conocimiento de {$siteName}.";
        $canonical = url('/tags');
        $image = $siteSeo['og_image_default'] ?? null;

        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'CollectionPage',
            'name' => $title,
            'description' => $description,
            'url' => $canonical,
        ];

        return $this->buildPayload(
            title: $title,
            description: $description,
            canonical: $canonical,
            type: 'website',
            image: $image,
            schema: $schema
        );
    }

    /** Aplica los valores generales cuando no hay un constructor específico para el contenido. */
    public function forContent(string $title, ?string $description = null, ?string $canonical = null): array
    {
        $identity = $this->identitySettings();
        $siteSeo = $this->globalSettings();
        $siteName = $identity['name'] ?? config('app.name', 'Atlas CMS');

        $cleanTitle = Str::contains($title, $siteName) ? $title : "{$title} · {$siteName}";
        $cleanDesc = $description ?: ($siteSeo['description'] ?? "{$siteName} CMS content");
        $canonicalUrl = $canonical ?: url('/');
        $image = $siteSeo['og_image_default'] ?? null;

        return $this->buildPayload(
            title: $cleanTitle,
            description: $cleanDesc,
            canonical: $canonicalUrl,
            type: 'website',
            image: $image
        );
    }

    /** Unifica las etiquetas y aplica los filtros SEO registrados por las extensiones. */
    protected function buildPayload(
        string $title,
        string $description,
        string $canonical,
        string $type = 'website',
        ?string $image = null,
        ?array $schema = null,
        array $extraOg = []
    ): array {
        $identity = $this->identitySettings();
        $siteSeo = $this->globalSettings();
        $siteName = $identity['name'] ?? config('app.name', 'Atlas CMS');

        $twitterHandle = $siteSeo['twitter_handle'] ?? null;
        $twitterCard = $siteSeo['twitter_card_type'] ?? 'summary_large_image';
        $robots = $siteSeo['robots'] ?? 'index, follow';

        $og = array_merge([
            'title' => $title,
            'description' => $description,
            'url' => $canonical,
            'type' => $type,
            'site_name' => $siteName,
            'image' => $image,
        ], $extraOg);

        $twitter = [
            'card' => $twitterCard,
            'site' => $twitterHandle,
            'creator' => $twitterHandle,
            'title' => $title,
            'description' => $description,
            'image' => $image,
        ];

        $payload = [
            'title' => $title,
            'description' => $description,
            'canonical' => $canonical,
            'robots' => $robots,
            'site_name' => $siteName,
            'og' => $og,
            'twitter' => $twitter,
            'schema' => $schema,
            'verification' => [
                'google' => $siteSeo['google_site_verification'] ?? null,
                'bing' => $siteSeo['bing_site_verification'] ?? null,
            ],
        ];

        if ($this->hooks) {
            $payload = $this->hooks->applyFilters('seo.meta', $payload, $title, $description, $canonical);
        }

        return $payload;
    }
}
