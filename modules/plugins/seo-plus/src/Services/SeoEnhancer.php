<?php

namespace Modules\Plugins\SeoPlus\Services;

use App\Models\Plugin;

/** Completa los metadatos del CMS con la configuración de SEO Plus. */
class SeoEnhancer
{
    /** Aplica la marca al título y completa los datos para redes y buscadores. */
    public function enhance(array $payload, string $title, ?string $description = null, ?string $canonical = null): array
    {
        $plugin = Plugin::query()->where('slug', 'seo-plus')->first();
        $settings = $plugin?->settings ?? [];

        $appendSuffix = (bool) ($settings['append_brand_suffix'] ?? true);
        $defaultOgImage = $settings['default_og_image'] ?? null;
        $appName = $payload['site_name'] ?? config('app.name', 'Atlas CMS');

        $currentTitle = $payload['title'] ?? $title;
        $enhancedTitle = $appendSuffix ? $this->withBrandSuffix($currentTitle, $appName) : $currentTitle;
        $payload['title'] = $enhancedTitle;

        // Actualiza los títulos heredados del constructor base y respeta los personalizados.
        foreach (['og', 'twitter'] as $channel) {
            if (in_array($payload[$channel]['title'] ?? null, [$title, $currentTitle], true)) {
                $payload[$channel]['title'] = $enhancedTitle;
            }
        }

        // OpenGraph: preserve specialized type ('article', etc.) and attributes if already present
        $payload['og'] = array_merge([
            'title' => $enhancedTitle,
            'description' => $description ?: "{$appName} content",
            'type' => 'website',
            'url' => $canonical ?: url()->current(),
            'site_name' => $appName,
        ], $payload['og'] ?? []);

        if ($defaultOgImage && empty($payload['og']['image'])) {
            $payload['og']['image'] = $defaultOgImage;
        }

        // Twitter Cards: preserve specialized twitter card and creator
        $payload['twitter'] = array_merge([
            'card' => ! empty($payload['og']['image']) ? 'summary_large_image' : 'summary',
            'title' => $enhancedTitle,
            'description' => $description ?: "{$appName} content",
            'image' => $payload['og']['image'] ?? null,
        ], $payload['twitter'] ?? []);

        // Schema.org JSON-LD: preserve rich schemas (e.g. BlogPosting, Article)
        if (empty($payload['schema'])) {
            $payload['schema'] = [
                '@context' => 'https://schema.org',
                '@type' => 'WebPage',
                'name' => $title,
                'description' => $description ?: "{$appName} content",
                'url' => $canonical ?: url()->current(),
                'isPartOf' => [
                    '@type' => 'WebSite',
                    'name' => $appName,
                    'url' => url('/'),
                ],
            ];
        }

        return $payload;
    }

    /** Sustituye el separador del CMS si el título ya termina con la marca. */
    private function withBrandSuffix(string $title, string $brand): string
    {
        if ($brand === '' || $title === $brand || str_ends_with($title, " | {$brand}")) {
            return $title;
        }

        $baseSuffix = " · {$brand}";
        $title = str_ends_with($title, $baseSuffix)
            ? substr($title, 0, -strlen($baseSuffix))
            : $title;

        return "{$title} | {$brand}";
    }
}
