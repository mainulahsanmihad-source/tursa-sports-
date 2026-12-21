import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, User } from 'lucide-react';
import type { BlogPost, SiteSettings } from '../types.ts';
import { applySeoMeta, setJsonLdSchema } from '../lib/theme.ts';
import { isSafeHttpUrl } from '../lib/pricing.ts';

interface BlogViewProps {
  posts: BlogPost[];
  activeSlug?: string;
  settings: SiteSettings;
  onOpenPost: (slug: string) => void;
  onBackToIndex: () => void;
  onShopNow: () => void;
}

export function BlogView({
  posts,
  activeSlug,
  settings,
  onOpenPost,
  onBackToIndex,
  onShopNow,
}: BlogViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const publishedPosts = useMemo(
    () =>
      [...posts]
        .filter((p) => p.published)
        .sort((a, b) => Date.parse(b.publishedAt || b.updatedAt) - Date.parse(a.publishedAt || a.updatedAt)),
    [posts],
  );

  const activePost = useMemo(
    () => (activeSlug ? publishedPosts.find((p) => p.slug === activeSlug) || null : null),
    [publishedPosts, activeSlug],
  );

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const p of publishedPosts) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [publishedPosts]);

  const filteredPosts = useMemo(
    () =>
      selectedCategory === 'All'
        ? publishedPosts
        : publishedPosts.filter((p) => p.category === selectedCategory),
    [publishedPosts, selectedCategory],
  );

  useEffect(() => {
    const brand = settings.brandName || 'TURSA SPORTS';
    if (activePost) {
      applySeoMeta(
        activePost.seoTitle || `${activePost.title} | ${brand}`,
        activePost.seoDescription || activePost.excerpt,
        activePost.coverImageUrl || settings.seoConfig?.ogImageUrl,
      );
      setJsonLdSchema('blog-article', {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: activePost.title,
        description: activePost.seoDescription || activePost.excerpt,
        author: { '@type': 'Person', name: activePost.author || brand },
        publisher: { '@type': 'Organization', name: brand },
        datePublished: activePost.publishedAt,
        dateModified: activePost.updatedAt || activePost.publishedAt,
        ...(activePost.coverImageUrl && isSafeHttpUrl(activePost.coverImageUrl)
          ? { image: [activePost.coverImageUrl] }
          : {}),
      });
    } else {
      applySeoMeta(
        `Jersey Guides & Football Journal | ${brand}`,
        'Sizing guides, care tips, retro jersey history, and matchday insights from TURSA SPORTS.',
        settings.seoConfig?.ogImageUrl,
      );
      setJsonLdSchema('blog-article', null);
    }
    return () => {
      setJsonLdSchema('blog-article', null);
    };
  }, [activePost, settings.brandName, settings.seoConfig?.ogImageUrl]);

  if (activePost) {
    const paragraphs = activePost.content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    const related = publishedPosts.filter((p) => p.id !== activePost.id).slice(0, 3);

    return (
      <article className="animate-tursa-enter mx-auto max-w-[920px] px-4 py-12 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBackToIndex}
          className="mb-8 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#9C9890] transition-colors hover:text-[#F6F2E9]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>All Guides</span>
        </button>

        <header className="space-y-4">
          <p
            className="text-xs font-semibold uppercase tracking-[0.18em]"
            style={{ color: 'var(--tursa-accent)' }}
          >
            {activePost.category || 'Journal'}
          </p>
          <h1 className="font-display text-4xl font-medium leading-[0.98] text-[#F6F2E9] sm:text-5xl">
            {activePost.title}
          </h1>
          <p className="text-base leading-relaxed text-[#B2B8B3]">{activePost.excerpt}</p>
          <div className="flex flex-wrap items-center gap-4 border-y border-white/[0.08] py-3 text-xs text-[#9C9890]">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              {activePost.author || settings.brandName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {new Date(activePost.publishedAt).toLocaleDateString('en-BD', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
          </div>
        </header>

        {activePost.coverImageUrl && isSafeHttpUrl(activePost.coverImageUrl) && (
          <div className="mt-8 aspect-[16/9] w-full overflow-hidden tursa-card-radius border border-white/[0.08] bg-[var(--tursa-surface)]">
            <img
              src={activePost.coverImageUrl}
              alt={activePost.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="mt-8 space-y-5 text-[15px] leading-[1.8] text-[#D8DDD9]">
          {paragraphs.map((para, idx) => {
            if (para.startsWith('## ')) {
              return (
                <h2 key={idx} className="font-display pt-3 text-3xl font-medium text-[#F6F2E9]">
                  {para.slice(3)}
                </h2>
              );
            }
            if (para.startsWith('### ')) {
              return (
                <h3 key={idx} className="pt-2 text-lg font-semibold text-[#F6F2E9]">
                  {para.slice(4)}
                </h3>
              );
            }
            return <p key={idx}>{para}</p>;
          })}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-white/[0.08] bg-[var(--tursa-surface)] p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--tursa-accent)' }}>
              {settings.brandName}
            </p>
            <h2 className="font-display mt-1 text-2xl font-medium text-[#F6F2E9]">
              Ready to pick your next matchday kit?
            </h2>
          </div>
          <button
            type="button"
            onClick={onShopNow}
            className="inline-flex h-11 items-center gap-2 tursa-btn-radius tursa-accent-bg px-6 text-xs font-semibold"
          >
            <span>Shop All Jerseys</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {related.length > 0 && (
          <section className="mt-14 border-t border-white/[0.08] pt-10">
            <h2 className="font-display text-2xl font-medium text-[#F6F2E9]">More Guides</h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {related.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenPost(item.slug)}
                  className="group rounded-lg border border-white/[0.08] bg-[var(--tursa-surface)] p-4 text-left transition-colors hover:border-[var(--tursa-accent)]"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--tursa-accent)' }}>
                    {item.category}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-sm font-semibold text-[#F6F2E9] group-hover:text-[var(--tursa-accent)]">
                    {item.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-[#9C9890]">{item.excerpt}</p>
                </button>
              ))}
            </div>
          </section>
        )}
      </article>
    );
  }

  return (
    <div className="animate-tursa-enter mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-8">
        <div>
          <p
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em]"
            style={{ color: 'var(--tursa-accent)' }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Jersey Guides &amp; Journal</span>
          </p>
          <h1 className="font-display mt-2 text-4xl font-medium text-[#F6F2E9] sm:text-5xl">
            Care, Sizing &amp; Football Culture
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#9C9890]">
            Practical buying guides for Bangladesh football supporters — Player Edition vs BD Premium, fabric care, gift boxing, and retro kit archives.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedCategory === cat
                  ? 'border-[#C5A36B] bg-[linear-gradient(135deg,#D8BB83_0%,#B08D57_50%,#967442_100%)] text-white shadow-sm'
                  : 'border-white/[0.12] bg-[var(--tursa-surface)] text-[#C8CFCB] hover:border-[var(--tursa-accent)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filteredPosts.length === 0 ? (
        <div className="py-16 text-center text-sm text-[#9C9890]">
          No guides published in this category yet.
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredPosts.map((post) => (
            <article
              key={post.id}
              onClick={() => onOpenPost(post.slug)}
              className="group flex cursor-pointer flex-col overflow-hidden tursa-card-radius border border-white/[0.08] bg-[var(--tursa-surface)] transition-colors hover:border-[var(--tursa-accent)]"
            >
              {post.coverImageUrl && isSafeHttpUrl(post.coverImageUrl) ? (
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#0E100E]">
                  <img
                    src={post.coverImageUrl}
                    alt={post.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              ) : (
                <div className="flex aspect-[16/10] w-full items-center justify-center bg-gradient-to-br from-[#161B16] to-[#0A0C0A]">
                  <span
                    className="font-display text-2xl font-medium uppercase tracking-[0.14em]"
                    style={{ color: 'var(--tursa-accent)' }}
                  >
                    {post.category || 'TURSA GUIDE'}
                  </span>
                </div>
              )}

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className="font-semibold uppercase tracking-[0.14em]"
                    style={{ color: 'var(--tursa-accent)' }}
                  >
                    {post.category}
                  </span>
                  <span className="text-[#747B76]">
                    {new Date(post.publishedAt).toLocaleDateString('en-BD', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <h2 className="font-display mt-2.5 text-2xl font-medium leading-tight text-[#F6F2E9] group-hover:text-[var(--tursa-accent)]">
                  {post.title}
                </h2>
                <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-[#A8AEA9]">
                  {post.excerpt}
                </p>
                <div
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: 'var(--tursa-accent)' }}
                >
                  <span>Read Guide</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
