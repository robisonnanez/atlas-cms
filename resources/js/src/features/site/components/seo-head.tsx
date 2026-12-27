import { Head } from '@inertiajs/react';

export type SeoPayload = {
    title?: string;
    description?: string;
    canonical?: string;
    robots?: string;
    site_name?: string;
    og?: {
        title?: string;
        description?: string;
        url?: string;
        type?: string;
        site_name?: string;
        image?: string | null;
        'article:published_time'?: string;
        'article:modified_time'?: string;
        'article:author'?: string;
        'article:section'?: string;
        'article:tag'?: string[];
    };
    twitter?: {
        card?: string;
        site?: string | null;
        creator?: string | null;
        title?: string;
        description?: string;
        image?: string | null;
    };
    schema?: Record<string, unknown> | null;
    verification?: {
        google?: string | null;
        bing?: string | null;
    };
};

/** Publica el título, metadatos sociales y datos estructurados en la cabecera. */
export default function SeoHead({
    seo,
    site,
}: {
    seo?: SeoPayload;
    site?: { identity?: { name?: string; tagline?: string } };
}) {
    if (!seo) return null;

    const brand = site?.identity?.name ?? 'Atlas CMS';
    const title = seo.title ?? brand;
    const description = seo.description ?? site?.identity?.tagline ?? `${brand} CMS`;
    const canonical = seo.canonical ?? (typeof window !== 'undefined' ? window.location.href : '');
    const robots = seo.robots ?? 'index, follow';

    const og = seo.og ?? {};
    const ogTitle = og.title ?? title;
    const ogDesc = og.description ?? description;
    const ogUrl = og.url ?? canonical;
    const ogType = og.type ?? 'website';
    const ogImage = og.image ?? null;

    const twitter = seo.twitter ?? {};
    const twitterCard = twitter.card ?? 'summary_large_image';
    const twitterTitle = twitter.title ?? title;
    const twitterDesc = twitter.description ?? description;
    const twitterImage = twitter.image ?? ogImage;

    const verification = seo.verification ?? {};

    return (
        <Head>
            {/* Primary Meta Tags */}
            <title>{title}</title>
            <meta name="description" content={description} />
            {canonical ? <link rel="canonical" href={canonical} /> : null}
            <meta name="robots" content={robots} />

            {/* OpenGraph / Facebook / LinkedIn / WhatsApp */}
            <meta property="og:site_name" content={og.site_name ?? brand} />
            <meta property="og:title" content={ogTitle} />
            <meta property="og:description" content={ogDesc} />
            <meta property="og:type" content={ogType} />
            {ogUrl ? <meta property="og:url" content={ogUrl} /> : null}
            {ogImage ? <meta property="og:image" content={ogImage} /> : null}
            {ogImage ? <meta property="og:image:alt" content={ogTitle} /> : null}

            {/* OpenGraph Article specifics */}
            {ogType === 'article' && og['article:published_time'] && (
                <meta property="article:published_time" content={og['article:published_time']} />
            )}
            {ogType === 'article' && og['article:modified_time'] && (
                <meta property="article:modified_time" content={og['article:modified_time']} />
            )}
            {ogType === 'article' && og['article:author'] && (
                <meta property="article:author" content={og['article:author']} />
            )}
            {ogType === 'article' && og['article:section'] && (
                <meta property="article:section" content={og['article:section']} />
            )}
            {ogType === 'article' && Array.isArray(og['article:tag']) && og['article:tag'].map((tag, idx) => (
                <meta key={`og-tag-${idx}`} property="article:tag" content={tag} />
            ))}

            {/* Twitter / X Cards */}
            <meta name="twitter:card" content={twitterCard} />
            {twitter.site && <meta name="twitter:site" content={twitter.site} />}
            {twitter.creator && <meta name="twitter:creator" content={twitter.creator} />}
            <meta name="twitter:title" content={twitterTitle} />
            <meta name="twitter:description" content={twitterDesc} />
            {twitterImage && <meta name="twitter:image" content={twitterImage} />}

            {/* Search Engine Verification */}
            {verification.google && (
                <meta name="google-site-verification" content={verification.google} />
            )}
            {verification.bing && (
                <meta name="msvalidate.01" content={verification.bing} />
            )}

            {/* Schema.org JSON-LD Structured Data */}
            {seo.schema && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(seo.schema) }}
                />
            )}
        </Head>
    );
}
