import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { siteConfig } from '../../config/site';

export async function getStaticPaths() {
  return [{ params: { lang: 'en' } }, { params: { lang: 'pt-BR' } }];
}

export async function GET(context: APIContext) {
  const { lang } = context.params as { lang: 'en' | 'pt-BR' };
  const isEn = lang === 'en';
  const posts = await getCollection('blog');
  const enPosts = isEn ? await getCollection('blogEn') : [];

  const items = posts
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())
    .map((post) => {
      const enPost = isEn ? enPosts.find((p) => p.slug === post.slug) : undefined;
      const title = enPost?.data.title ?? (isEn ? post.data.titleEn || post.data.title : post.data.title);
      const description =
        enPost?.data.description ?? (isEn ? post.data.descriptionEn || post.data.description : post.data.description);
      const url = `${siteConfig.url}/${lang}/blog/${post.slug}`;
      return {
        title,
        description,
        pubDate: post.data.pubDate,
        link: url,
        categories: post.data.tags ?? [],
      };
    });

  return rss({
    title: isEn ? `${siteConfig.title} — Blog` : `${siteConfig.title} — Blog`,
    description: siteConfig.description,
    site: siteConfig.url,
    items,
    customData: `<language>${isEn ? 'en' : 'pt-BR'}</language>`,
  });
}
