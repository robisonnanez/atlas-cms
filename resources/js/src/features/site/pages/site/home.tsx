import { ContentBlockRenderer } from '@/features/content';
import SiteLayout from '@/layouts/site-layout';
import type { AtlasBlock, AtlasLatestPostPreview, AtlasMediaAsset, AtlasMediaDirectory } from '@/features/content';

/** Presenta la portada, sus publicaciones y las posiciones del tema activo. */
export default function SiteHome({
    site,
    menu,
    hero,
    mediaLibrary,
    latestPosts,
    seo,
}: {
    site: { identity?: { name?: string; tagline?: string }; locale?: string };
    menu: Array<{ id: number; label: string; url: string }>;
    hero: null | { title: string; rendered_html: string; content_json?: AtlasBlock[] };
    mediaLibrary: { directories: AtlasMediaDirectory[]; assets: AtlasMediaAsset[] };
    latestPosts: AtlasLatestPostPreview[];
    seo?: any;
}) {
    return (
        <SiteLayout site={site} menu={menu} title={hero?.title ?? site.identity?.name ?? 'Atlas CMS'} seo={seo}>
            <section className="mx-auto max-w-6xl px-6 py-16">
                {hero?.content_json?.length ? <ContentBlockRenderer blocks={hero.content_json} mediaAssets={mediaLibrary.assets} latestPosts={latestPosts} /> : <PublishedHtml html={hero?.rendered_html ?? ''} />}
            </section>
        </SiteLayout>
    );
}
import { PublishedHtml } from '@/features/site/components/published-html';
