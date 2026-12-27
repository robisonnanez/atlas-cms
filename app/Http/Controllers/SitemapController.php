<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Page;
use App\Models\Post;
use App\Models\Setting;
use App\Models\Tag;
use Illuminate\Http\Response;

/** Prepara las respuestas públicas de indexación del sitio. */
class SitemapController extends Controller
{
    /** Construye el sitemap con las URLs publicadas cuando la configuración lo permite. */
    public function sitemap(): Response
    {
        $siteSeo = Setting::query()->where('key', 'site.seo')->first()?->value ?? [];
        if (isset($siteSeo['sitemap_enabled']) && !$siteSeo['sitemap_enabled']) {
            abort(404, 'Sitemap is disabled.');
        }

        $pages = Page::query()
            ->published()
            ->where('slug', '!=', 'home')
            ->orderBy('updated_at', 'desc')
            ->get(['slug', 'updated_at']);

        $posts = Post::query()
            ->published()
            ->orderBy('updated_at', 'desc')
            ->get(['slug', 'updated_at']);

        $tags = Tag::query()
            ->whereHas('posts', fn ($q) => $q->published())
            ->orWhereHas('pages', fn ($q) => $q->published())
            ->orderBy('updated_at', 'desc')
            ->get(['slug', 'updated_at']);

        $categories = Category::query()
            ->whereHas('posts', fn ($q) => $q->published())
            ->orderBy('updated_at', 'desc')
            ->get(['slug', 'updated_at']);

        $latestDate = $posts->first()?->updated_at 
            ?: $pages->first()?->updated_at 
            ?: now();

        $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"' . "\n";
        $xml .= '        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"' . "\n";
        $xml .= '        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">' . "\n";

        // 1. Home
        $xml .= $this->formatUrl(url('/'), $latestDate->toIso8601String(), 'daily', '1.0');

        // 2. Blog Index
        $xml .= $this->formatUrl(url('/blog'), $latestDate->toIso8601String(), 'daily', '0.9');

        // 3. Pages
        foreach ($pages as $p) {
            $xml .= $this->formatUrl(
                url('/' . ltrim($p->slug, '/')),
                $p->updated_at?->toIso8601String() ?: now()->toIso8601String(),
                'weekly',
                '0.8'
            );
        }

        // 4. Posts
        foreach ($posts as $post) {
            $xml .= $this->formatUrl(
                url('/blog/' . $post->slug),
                $post->updated_at?->toIso8601String() ?: now()->toIso8601String(),
                'weekly',
                '0.8'
            );
        }

        // 5. Tags Index
        $xml .= $this->formatUrl(url('/tags'), $latestDate->toIso8601String(), 'weekly', '0.7');

        // 6. Tags
        foreach ($tags as $t) {
            $xml .= $this->formatUrl(
                url('/tag/' . $t->slug),
                $t->updated_at?->toIso8601String() ?: now()->toIso8601String(),
                'weekly',
                '0.6'
            );
        }

        // 7. Categories
        foreach ($categories as $cat) {
            $xml .= $this->formatUrl(
                url('/category/' . $cat->slug),
                $cat->updated_at?->toIso8601String() ?: now()->toIso8601String(),
                'weekly',
                '0.6'
            );
        }

        $xml .= '</urlset>';

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=utf-8',
        ]);
    }

    /** Entrega las directivas de rastreo obtenidas de la configuración SEO. */
    public function robots(): Response
    {
        $siteSeo = Setting::query()->where('key', 'site.seo')->first()?->value ?? [];
        $robotsSetting = $siteSeo['robots'] ?? 'index, follow';

        $isNoIndex = str_contains(strtolower($robotsSetting), 'noindex');

        $lines = [];
        $lines[] = 'User-agent: *';

        if ($isNoIndex) {
            $lines[] = 'Disallow: /';
        } else {
            $lines[] = 'Disallow: /admin/';
            $lines[] = 'Disallow: /login';
            $lines[] = 'Disallow: /register';
            $lines[] = 'Disallow: /forgot-password';
            $lines[] = 'Disallow: /reset-password';
            $lines[] = 'Disallow: /api/';
            $lines[] = 'Allow: /';
            $lines[] = '';
            $lines[] = 'Sitemap: ' . url('/sitemap.xml');
        }

        $text = implode("\n", $lines) . "\n";

        return response($text, 200, [
            'Content-Type' => 'text/plain; charset=utf-8',
        ]);
    }

    /** Formatea una entrada XML y escapa la dirección de la página. */
    protected function formatUrl(string $loc, string $lastmod, string $changefreq, string $priority): string
    {
        return "    <url>\n" .
            "        <loc>" . htmlspecialchars($loc, ENT_XML1, 'UTF-8') . "</loc>\n" .
            "        <lastmod>{$lastmod}</lastmod>\n" .
            "        <changefreq>{$changefreq}</changefreq>\n" .
            "        <priority>{$priority}</priority>\n" .
            "    </url>\n";
    }
}
