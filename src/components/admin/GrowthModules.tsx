import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Gift,
  Link2,
  Megaphone,
  Plus,
  Send,
  Share2,
  Trash2,
  Unlink,
} from 'lucide-react';
import type {
  AdCampaign,
  AdObjective,
  BlogPost,
  GiftBoxDesign,
  MetaConnectionStatus,
  Offer,
  Product,
  SocialPost,
} from '../../types.ts';
import { api } from '../../lib/api.ts';
import { formatBDT, isSafeHttpUrl } from '../../lib/pricing.ts';
import {
  btnDangerCls,
  btnPrimaryCls,
  btnSecondaryCls,
  cardCls,
  Field,
  inputCls,
  MediaUploader,
  textareaCls,
  ToggleRow,
} from './ui.tsx';

export function GiftBoxManagerModule({
  giftBoxes,
  onRefresh,
  notify,
}: {
  giftBoxes: GiftBoxDesign[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<GiftBoxDesign> | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await api.saveGiftBox(editing);
      setEditing(null);
      await onRefresh();
      notify('Gift box design saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display flex items-center gap-2 text-2xl font-medium text-[#F6F2E9]">
            <Gift className="h-5 w-5 text-[#A8E6C1]" />
            <span>Gift Box Manager ({giftBoxes.length})</span>
          </h3>
          <p className="text-xs text-[#9C9890]">
            Create multiple gift box designs with photos, separate fees, and stock counts. Stock decrements automatically on confirmed orders and restores on restocked cancellations.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              name: '',
              description: '',
              priceBDT: 150,
              stock: 50,
              imageUrl: '',
              active: true,
              order: giftBoxes.length + 1,
            })
          }
          className={btnPrimaryCls}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Gift Box</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="mb-5 grid grid-cols-1 gap-3 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-5 sm:grid-cols-2"
        >
          <Field label="Design Name *">
            <input
              required
              value={editing.name || ''}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder="e.g. Matte Black Collector Box"
              className={inputCls}
            />
          </Field>
          <Field label="Price (৳) *">
            <input
              required
              type="number"
              min={0}
              value={editing.priceBDT ?? 0}
              onChange={(e) => setEditing({ ...editing, priceBDT: Number(e.target.value) })}
              className={inputCls}
            />
          </Field>
          <Field label="Available Stock *">
            <input
              required
              type="number"
              min={0}
              value={editing.stock ?? 0}
              onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
              className={inputCls}
            />
          </Field>
          <Field label="Display Order">
            <input
              type="number"
              value={editing.order ?? 1}
              onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
              className={inputCls}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description">
              <input
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="Magnetic lid, tissue wrap, ribbon and message card"
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Packaging Type">
            <input
              value={editing.packagingType || ''}
              onChange={(e) => setEditing({ ...editing, packagingType: e.target.value })}
              placeholder="e.g. Magnetic Rigid Box"
              className={inputCls}
            />
          </Field>
          <Field label="Box Size / Dimensions">
            <input
              value={editing.boxSize || ''}
              onChange={(e) => setEditing({ ...editing, boxSize: e.target.value })}
              placeholder="e.g. 30 × 24 × 5 cm"
              className={inputCls}
            />
          </Field>
          <Field
            label="Assigned Product IDs (optional)"
            hint="Comma-separated product IDs. Leave blank to allow on all eligible products."
          >
            <input
              value={(editing.assignedProductIds || []).join(', ')}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  assignedProductIds: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder="e.g. barca-home-2526, real-madrid-home-2526"
              className={inputCls}
            />
          </Field>
          <Field
            label="Assigned Category IDs (optional)"
            hint="Comma-separated category IDs. Leave blank for all categories."
          >
            <input
              value={(editing.assignedCategoryIds || []).join(', ')}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  assignedCategoryIds: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder="e.g. cat-club, cat-retro"
              className={inputCls}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Design Photo">
              <div className="flex flex-wrap gap-2">
                <input
                  value={editing.imageUrl || ''}
                  onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                  placeholder="https://... or upload image"
                  className={`${inputCls} flex-1`}
                />
                <MediaUploader
                  label="Upload Photo"
                  onUploaded={(url) => setEditing({ ...editing, imageUrl: url })}
                  onError={(m) => notify(m, true)}
                />
              </div>
            </Field>
          </div>
          <ToggleRow
            label="Active & selectable at checkout"
            checked={editing.active !== false}
            onChange={(v) => setEditing({ ...editing, active: v })}
          />
          <div className="flex items-end gap-2">
            <button type="submit" disabled={busy} className={btnPrimaryCls}>
              Save Gift Box
            </button>
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryCls}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {giftBoxes.map((box) => (
          <div key={box.id} className="flex flex-col justify-between rounded-md border border-white/[0.08] bg-[#0D0F0D] p-4">
            <div>
              {box.imageUrl && isSafeHttpUrl(box.imageUrl) && (
                <img
                  src={box.imageUrl}
                  alt={box.name}
                  className="mb-3 h-32 w-full rounded object-cover"
                />
              )}
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-[#F6F2E9]">{box.name}</p>
                <span className="font-mono text-xs font-semibold text-[#A8E6C1]">
                  {formatBDT(box.priceBDT)}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#9C9890]">{box.description}</p>
              <p className="mt-2 font-mono text-[11px] text-[#747B76]">
                Stock:{' '}
                <span className={box.stock <= 5 ? 'text-amber-400' : 'text-[#D8DDD9]'}>
                  {box.stock}
                </span>{' '}
                · {box.active ? 'Active' : 'Hidden'} · Order #{box.order}
              </p>
            </div>
            <div className="mt-4 flex gap-1.5">
              <button type="button" onClick={() => setEditing(box)} className={btnSecondaryCls}>
                Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api.deleteGiftBox(box.id);
                  await onRefresh();
                  notify('Gift box deleted.');
                }}
                className={btnDangerCls}
                aria-label="Delete gift box"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        {giftBoxes.length === 0 && (
          <p className="col-span-full py-6 text-center text-xs text-[#747B76]">
            No gift box designs created yet.
          </p>
        )}
      </div>
    </div>
  );
}

export function BlogManagerModule({
  blogPosts,
  onRefresh,
  notify,
}: {
  blogPosts: BlogPost[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<BlogPost> | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await api.saveBlogPost(editing);
      setEditing(null);
      await onRefresh();
      notify('Article saved and sitemap updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">
            Blog &amp; Jersey Guides CMS ({blogPosts.length})
          </h3>
          <p className="text-xs text-[#9C9890]">
            Published articles appear at <span className="font-mono text-[#D8DDD9]">#/blog/slug</span> and are included automatically in <span className="font-mono text-[#D8DDD9]">/sitemap.xml</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: '',
              slug: '',
              excerpt: '',
              content: '',
              category: 'Buying Guide',
              author: 'TURSA SPORTS Editorial',
              keywords: '',
              seoTitle: '',
              seoDescription: '',
              coverImageUrl: '',
              featured: false,
              published: true,
              publishedAt: new Date().toISOString(),
            })
          }
          className={btnPrimaryCls}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Article</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="mb-5 space-y-3 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Headline *">
              <input
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Slug" hint="Auto-generated if empty">
              <input
                value={editing.slug || ''}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Category">
              <input
                value={editing.category || ''}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                placeholder="Buying Guide / Care / History"
                className={inputCls}
              />
            </Field>
            <Field label="Author">
              <input
                value={editing.author || ''}
                onChange={(e) => setEditing({ ...editing, author: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Publish Date">
              <input
                type="date"
                value={editing.publishedAt ? editing.publishedAt.slice(0, 10) : ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    publishedAt: e.target.value ? new Date(e.target.value).toISOString() : new Date().toISOString(),
                  })
                }
                className={inputCls}
              />
            </Field>
            <Field label="Keywords">
              <input
                value={editing.keywords || ''}
                onChange={(e) => setEditing({ ...editing, keywords: e.target.value })}
                placeholder="football jersey dhaka, sizing"
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Excerpt *">
            <textarea
              required
              rows={2}
              value={editing.excerpt || ''}
              onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
              className={textareaCls}
            />
          </Field>
          <Field label="Article Body *" hint="Separate paragraphs with blank lines. Prefix headings with ## ">
            <textarea
              required
              rows={7}
              value={editing.content || ''}
              onChange={(e) => setEditing({ ...editing, content: e.target.value })}
              className={textareaCls}
            />
          </Field>
          <Field label="Cover Image">
            <div className="flex flex-wrap gap-2">
              <input
                value={editing.coverImageUrl || ''}
                onChange={(e) => setEditing({ ...editing, coverImageUrl: e.target.value })}
                className={`${inputCls} flex-1`}
              />
              <MediaUploader
                label="Upload Cover"
                onUploaded={(url) => setEditing({ ...editing, coverImageUrl: url })}
                onError={(m) => notify(m, true)}
              />
            </div>
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="SEO Title">
              <input
                value={editing.seoTitle || ''}
                onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="SEO Meta Description">
              <input
                value={editing.seoDescription || ''}
                onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                className={inputCls}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <ToggleRow
              label="Published"
              checked={editing.published !== false}
              onChange={(v) => setEditing({ ...editing, published: v })}
            />
            <ToggleRow
              label="Featured Guide"
              checked={Boolean(editing.featured)}
              onChange={(v) => setEditing({ ...editing, featured: v })}
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={btnPrimaryCls}>
              Save Article
            </button>
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryCls}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {blogPosts.map((post) => (
          <div key={post.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3.5">
            <div className="min-w-0 max-w-2xl">
              <p className="text-sm font-semibold text-[#F6F2E9]">
                {post.title}{' '}
                <span className="ml-2 font-mono text-[10px] uppercase text-[#A8E6C1]">
                  {post.published ? 'Published' : 'Draft'}
                </span>
              </p>
              <p className="font-mono text-[11px] text-[#747B76]">
                #/blog/{post.slug} · {post.category} · {post.publishedAt.slice(0, 10)}
              </p>
              <p className="mt-1 line-clamp-1 text-xs text-[#9C9890]">{post.excerpt}</p>
            </div>
            <div className="flex gap-1.5">
              <a
                href={`#/blog/${encodeURIComponent(post.slug)}`}
                target="_blank"
                rel="noreferrer"
                className={btnSecondaryCls}
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button type="button" onClick={() => setEditing(post)} className={btnSecondaryCls}>
                Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api.deleteBlogPost(post.id);
                  await onRefresh();
                  notify('Article deleted.');
                }}
                className={btnDangerCls}
                aria-label="Delete article"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MetaConnectionModule({
  metaStatus,
  onRefresh,
  notify,
}: {
  metaStatus: MetaConnectionStatus;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);

  const handleConnect = async () => {
    setBusy(true);
    try {
      const { authUrl } = await api.getMetaOAuthStartUrl();
      if (authUrl && isSafeHttpUrl(authUrl)) {
        const anchor = document.createElement('a');
        anchor.href = authUrl;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        notify('Opened official Meta OAuth authorization window.');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Meta OAuth start failed.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    setBusy(true);
    try {
      await api.disconnectMeta();
      await onRefresh();
      notify('Disconnected Meta OAuth token from server.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not disconnect.', true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className={cardCls}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-display flex items-center gap-2 text-2xl font-medium text-[#F6F2E9]">
              <Link2 className="h-5 w-5 text-[#A8E6C1]" />
              <span>Meta Business &amp; Ads API ({metaStatus.apiVersion})</span>
            </h3>
            <p className="mt-1 text-xs text-[#9C9890]">
              All OAuth tokens and secrets remain strictly server-side. No access token is ever stored in browser memory or localStorage.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {metaStatus.oauthConnected ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleDisconnect}
                className={btnDangerCls}
              >
                <Unlink className="h-3.5 w-3.5" />
                <span>Disconnect Meta</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={busy || !metaStatus.appConfigured}
                onClick={handleConnect}
                className={btnPrimaryCls}
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Connect with Meta OAuth</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'App Credentials', ok: metaStatus.appConfigured, value: metaStatus.appConfigured ? 'Configured' : 'Missing' },
            { label: 'OAuth Token', ok: metaStatus.oauthConnected, value: metaStatus.oauthConnected ? 'Connected' : 'Not connected' },
            { label: 'Ad Account ID', ok: Boolean(metaStatus.adAccountId), value: metaStatus.adAccountId || 'Not set' },
            { label: 'Page / IG ID', ok: Boolean(metaStatus.pageId || metaStatus.instagramAccountId), value: metaStatus.pageId || metaStatus.instagramAccountId || 'Not set' },
          ].map((item) => (
            <div key={item.label} className="rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider text-[#8E9590]">{item.label}</span>
                {item.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-[#A8E6C1]" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-400" />
                )}
              </div>
              <p className="mt-1.5 font-mono text-xs text-[#F6F2E9] break-all">{item.value}</p>
            </div>
          ))}
        </div>

        {metaStatus.missingEnvKeys.length > 0 && (
          <div className="mt-5 rounded-md border border-amber-500/30 bg-amber-950/20 p-4 text-xs">
            <p className="font-semibold text-amber-300">
              Required server environment variables for live Meta Ads publishing &amp; Insights:
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {metaStatus.missingEnvKeys.map((key) => (
                <code
                  key={key}
                  className="rounded border border-amber-500/30 bg-[#0B0D0B] px-2 py-1 font-mono text-[11px] text-amber-200"
                >
                  {key}
                </code>
              ))}
            </div>
            <p className="mt-2 text-[#C8CFCB]">
              Until these keys are configured in your server environment, campaign drafts are stored safely inside the dashboard and marked <span className="font-mono text-[#F6F2E9]">ready_for_meta</span> without fabricating any live published status or fake ad metrics.
            </p>
          </div>
        )}
      </div>

      <div className={cardCls}>
        <h4 className="text-sm font-semibold text-[#F6F2E9]">Real Meta Insights Summary</h4>
        {metaStatus.insights ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Spend', `${metaStatus.insights.currency} ${metaStatus.insights.spend.toFixed(2)}`],
              ['Impressions', String(metaStatus.insights.impressions)],
              ['Reach', String(metaStatus.insights.reach)],
              ['Clicks', String(metaStatus.insights.clicks)],
              ['CTR', `${metaStatus.insights.ctr.toFixed(2)}%`],
              ['CPC', `${metaStatus.insights.currency} ${metaStatus.insights.cpc.toFixed(2)}`],
              ['Purchases', String(metaStatus.insights.purchases)],
              ['ROAS', `${metaStatus.insights.roas.toFixed(2)}x`],
            ].map(([label, val]) => (
              <div key={label} className="rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3">
                <p className="text-[11px] text-[#8E9590]">{label}</p>
                <p className="mt-1 font-mono text-lg font-semibold text-[#A8E6C1]">{val}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-[#9C9890]">
            {metaStatus.insightsError ||
              'Connect your Meta Ad Account above to load real spend, reach, clicks, and ROAS directly from Graph API.'}
          </p>
        )}
      </div>
    </div>
  );
}

export function MetaAdvertisingModule({
  adCampaigns,
  metaStatus,
  products,
  offers,
  initialDraft,
  onClearDraft,
  onRefresh,
  notify,
}: {
  adCampaigns: AdCampaign[];
  metaStatus: MetaConnectionStatus;
  products: Product[];
  offers: Offer[];
  initialDraft?: Partial<AdCampaign> | null;
  onClearDraft?: () => void;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<AdCampaign> | null>(null);
  const [busy, setBusy] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);

  useEffect(() => {
    if (initialDraft) {
      setEditing(initialDraft);
      onClearDraft?.();
    }
  }, [initialDraft, onClearDraft]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await api.saveAdCampaign(editing);
      setEditing(null);
      await onRefresh();
      notify('Ad campaign draft saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', true);
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async (id: string) => {
    if (!window.confirm('Approve submitting this campaign to Meta Ads Manager in PAUSED state?')) {
      return;
    }
    setPublishingId(id);
    try {
      const res = await api.publishAdCampaign(id, true);
      await onRefresh();
      notify(res.message, !res.published);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Publish failed.', true);
    } finally {
      setPublishingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display flex items-center gap-2 text-2xl font-medium text-[#F6F2E9]">
              <Megaphone className="h-5 w-5 text-[#A8E6C1]" />
              <span>Meta Advertising Manager ({adCampaigns.length})</span>
            </h3>
            <p className="text-xs text-[#9C9890]">
              Create campaigns for products or offers. When Meta credentials are connected, campaigns publish directly to Graph API in <span className="font-mono text-[#D8DDD9]">PAUSED</span> mode for safety review.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditing({
                name: '',
                objective: 'SALES',
                sourceType: 'custom',
                headline: '',
                primaryText: '',
                description: 'Cash on Delivery across Bangladesh · TURSA SPORTS',
                ctaType: 'SHOP_NOW',
                destinationUrl: `${window.location.origin}/#/shop`,
                targetingRegions: ['BD'],
                ageMin: 18,
                ageMax: 35,
                placements: ['facebook_feed', 'instagram_feed', 'instagram_stories'],
                dailyBudgetBDT: 500,
                status: 'draft',
              })
            }
            className={btnPrimaryCls}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Ad Campaign</span>
          </button>
        </div>

        <div className="mb-4 rounded-md border border-white/[0.08] bg-[#0B0D0B] px-3.5 py-2.5 text-xs text-[#C8CFCB]">
          Meta API status:{' '}
          <span className={metaStatus.oauthConnected ? 'font-semibold text-[#A8E6C1]' : 'font-semibold text-amber-300'}>
            {metaStatus.oauthConnected ? 'Connected (Live Graph API Ready)' : 'Draft Mode (Missing Meta Credentials)'}
          </span>
        </div>

        {editing && (
          <form
            onSubmit={handleSave}
            className="mb-6 grid grid-cols-1 gap-5 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-5 lg:grid-cols-12"
          >
            <div className="space-y-3 lg:col-span-8">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Field label="Campaign Name *">
                  <input
                    required
                    value={editing.name || ''}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Objective">
                  <select
                    value={editing.objective || 'SALES'}
                    onChange={(e) => setEditing({ ...editing, objective: e.target.value as AdObjective })}
                    className={inputCls}
                  >
                    <option value="SALES">Sales / Conversions</option>
                    <option value="TRAFFIC">Website Traffic</option>
                    <option value="AWARENESS">Awareness</option>
                    <option value="LEADS">Leads / Messages</option>
                  </select>
                </Field>
                <Field label="Daily Budget (৳)">
                  <input
                    type="number"
                    min={100}
                    value={editing.dailyBudgetBDT ?? 500}
                    onChange={(e) => setEditing({ ...editing, dailyBudgetBDT: Number(e.target.value) })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Source Type">
                  <select
                    value={editing.sourceType || 'custom'}
                    onChange={(e) =>
                      setEditing({ ...editing, sourceType: e.target.value as AdCampaign['sourceType'] })
                    }
                    className={inputCls}
                  >
                    <option value="product">Product Promotion</option>
                    <option value="offer">Offer Promotion</option>
                    <option value="custom">Custom Creative</option>
                  </select>
                </Field>
                {editing.sourceType === 'product' && (
                  <Field label="Pick Product">
                    <select
                      value={editing.sourceId || ''}
                      onChange={(e) => {
                        const prod = products.find((p) => p.id === e.target.value);
                        setEditing({
                          ...editing,
                          sourceId: prod?.id,
                          productIds: prod ? [prod.id] : [],
                          name: editing.name || (prod ? `Promote: ${prod.clubOrNation} ${prod.name}` : ''),
                          headline: prod ? `${prod.clubOrNation} ${prod.name} — ${formatBDT(prod.basePriceBDT)}` : editing.headline,
                          mediaUrl: prod?.images[0] || editing.mediaUrl,
                          destinationUrl: prod
                            ? `${window.location.origin}/#/product/${encodeURIComponent(prod.slug)}`
                            : editing.destinationUrl,
                        });
                      }}
                      className={inputCls}
                    >
                      <option value="">Select jersey...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.clubOrNation} — {p.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
                {editing.sourceType === 'offer' && (
                  <Field label="Pick Offer">
                    <select
                      value={editing.sourceId || ''}
                      onChange={(e) => {
                        const off = offers.find((o) => o.id === e.target.value);
                        setEditing({
                          ...editing,
                          sourceId: off?.id,
                          offerId: off?.id,
                          name: editing.name || (off ? `Offer Ad: ${off.title}` : ''),
                          headline: off?.title || editing.headline,
                          primaryText: off?.subtitle || editing.primaryText,
                          mediaUrl: off?.bannerUrl || editing.mediaUrl,
                          destinationUrl: `${window.location.origin}/#/offers`,
                        });
                      }}
                      className={inputCls}
                    >
                      <option value="">Select offer...</option>
                      {offers.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.title}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
                <Field label="CTA Button">
                  <select
                    value={editing.ctaType || 'SHOP_NOW'}
                    onChange={(e) => setEditing({ ...editing, ctaType: e.target.value as AdCampaign['ctaType'] })}
                    className={inputCls}
                  >
                    <option value="SHOP_NOW">Shop Now</option>
                    <option value="ORDER_NOW">Order Now</option>
                    <option value="LEARN_MORE">Learn More</option>
                    <option value="SEND_MESSAGE">Send Message</option>
                  </select>
                </Field>
              </div>

              <Field label="Ad Headline *">
                <input
                  required
                  value={editing.headline || ''}
                  onChange={(e) => setEditing({ ...editing, headline: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Primary Text *">
                <textarea
                  required
                  rows={3}
                  value={editing.primaryText || ''}
                  onChange={(e) => setEditing({ ...editing, primaryText: e.target.value })}
                  className={textareaCls}
                />
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Destination URL *">
                  <input
                    required
                    value={editing.destinationUrl || ''}
                    onChange={(e) => setEditing({ ...editing, destinationUrl: e.target.value })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Targeting Regions (comma-separated)">
                  <input
                    value={(editing.targetingRegions || ['BD']).join(', ')}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        targetingRegions: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className={inputCls}
                  />
                </Field>
              </div>
              <Field label="Creative Media (Image or Video)">
                <div className="flex flex-wrap gap-2">
                  <input
                    value={editing.mediaUrl || ''}
                    onChange={(e) => setEditing({ ...editing, mediaUrl: e.target.value })}
                    className={`${inputCls} flex-1`}
                  />
                  <MediaUploader
                    label="Upload Creative"
                    allowVideo
                    onUploaded={(url) =>
                      setEditing({
                        ...editing,
                        mediaUrl: url,
                        mediaKind: /\.(mp4|webm)$/i.test(url) ? 'video' : 'image',
                      })
                    }
                    onError={(m) => notify(m, true)}
                  />
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label="Age Min">
                  <input
                    type="number"
                    min={13}
                    max={65}
                    value={editing.ageMin ?? 18}
                    onChange={(e) => setEditing({ ...editing, ageMin: Number(e.target.value) })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Age Max">
                  <input
                    type="number"
                    min={13}
                    max={65}
                    value={editing.ageMax ?? 35}
                    onChange={(e) => setEditing({ ...editing, ageMax: Number(e.target.value) })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Start Date">
                  <input
                    type="date"
                    value={editing.startDate ? editing.startDate.slice(0, 10) : ''}
                    onChange={(e) => setEditing({ ...editing, startDate: e.target.value || undefined })}
                    className={inputCls}
                  />
                </Field>
                <Field label="End Date">
                  <input
                    type="date"
                    value={editing.endDate ? editing.endDate.slice(0, 10) : ''}
                    onChange={(e) => setEditing({ ...editing, endDate: e.target.value || undefined })}
                    className={inputCls}
                  />
                </Field>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" disabled={busy} className={btnPrimaryCls}>
                  Save Campaign Draft
                </button>
                <button type="button" onClick={() => setEditing(null)} className={btnSecondaryCls}>
                  Cancel
                </button>
              </div>
            </div>

            {/* Live Ad Preview Card */}
            <div className="lg:col-span-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#9C9890]">
                Feed Ad Preview
              </p>
              <div className="overflow-hidden rounded-lg border border-white/[0.1] bg-[#141714]">
                <div className="p-3">
                  <p className="text-xs font-semibold text-[#F6F2E9]">TURSA SPORTS</p>
                  <p className="text-[10px] text-[#747B76]">Sponsored · {editing.objective || 'SALES'}</p>
                  <p className="mt-2 whitespace-pre-wrap text-xs text-[#D8DDD9]">
                    {editing.primaryText || 'Write primary ad copy to preview how supporters see this post.'}
                  </p>
                </div>
                {editing.mediaUrl && isSafeHttpUrl(editing.mediaUrl) ? (
                  editing.mediaKind === 'video' ? (
                    <video src={editing.mediaUrl} muted controls className="aspect-square w-full bg-black object-cover" />
                  ) : (
                    <img src={editing.mediaUrl} alt="Ad creative preview" className="aspect-square w-full object-cover" />
                  )
                ) : (
                  <div className="flex aspect-video items-center justify-center bg-[#0B0D0B] text-[11px] text-[#68706A]">
                    No creative attached yet
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] bg-[#101210] p-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#F6F2E9]">
                      {editing.headline || 'Your ad headline'}
                    </p>
                    <p className="truncate text-[10px] text-[#747B76]">{editing.description || 'tursasports.com'}</p>
                  </div>
                  <span className="shrink-0 rounded bg-[#A8E6C1] px-2.5 py-1 text-[10px] font-bold text-[#0A0B0A]">
                    {(editing.ctaType || 'SHOP_NOW').replace('_', ' ')}
                  </span>
                </div>
              </div>
            </div>
          </form>
        )}

        <div className="space-y-2.5">
          {adCampaigns.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3.5">
              <div className="min-w-0 max-w-2xl">
                <p className="text-sm font-semibold text-[#F6F2E9]">
                  {c.name}{' '}
                  <span className="ml-2 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#A8E6C1]">
                    {c.status.replace(/_/g, ' ')}
                  </span>
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[#9C9890]">
                  {c.objective} · {formatBDT(c.dailyBudgetBDT)}/day · {c.targetingRegions.join(', ')} · Ages {c.ageMin}-{c.ageMax}
                  {c.metaCampaignId ? ` · Meta ID: ${c.metaCampaignId}` : ''}
                </p>
                {c.lastError && <p className="mt-1 text-[11px] text-amber-300">{c.lastError}</p>}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={publishingId === c.id}
                  onClick={() => handlePublish(c.id)}
                  className={btnPrimaryCls}
                >
                  <Send className="h-3 w-3" />
                  <span>{publishingId === c.id ? 'Sending...' : 'Publish to Meta'}</span>
                </button>
                <button type="button" onClick={() => setEditing(c)} className={btnSecondaryCls}>
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await api.deleteAdCampaign(c.id);
                    await onRefresh();
                    notify('Ad campaign deleted.');
                  }}
                  className={btnDangerCls}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          {adCampaigns.length === 0 && (
            <p className="py-6 text-center text-xs text-[#747B76]">
              No ad campaigns yet. Click “New Ad Campaign” or use “Promote” on any product or offer.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function SocialContentPlannerModule({
  socialPosts,
  onRefresh,
  notify,
}: {
  socialPosts: SocialPost[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<SocialPost> | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await api.saveSocialPost(editing);
      setEditing(null);
      await onRefresh();
      notify('Organic social post saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display flex items-center gap-2 text-2xl font-medium text-[#F6F2E9]">
            <Share2 className="h-5 w-5 text-[#A8E6C1]" />
            <span>Organic Social Content Planner ({socialPosts.length})</span>
          </h3>
          <p className="text-xs text-[#9C9890]">
            Plan organic captions, reels, stories, hashtags, and publishing schedules for Facebook, Instagram, TikTok, YouTube, and WhatsApp. Kept separate from paid Meta Ads. Posts marked ready can be copied directly or published manually where platform API tokens are not connected.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              platform: 'instagram',
              format: 'post',
              title: '',
              caption: '',
              hashtags: '#TURSASports #FootballJerseyBD #Matchday',
              status: 'draft',
            })
          }
          className={btnPrimaryCls}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Post Plan</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="mb-5 space-y-3 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <Field label="Platform">
              <select
                value={editing.platform || 'instagram'}
                onChange={(e) => setEditing({ ...editing, platform: e.target.value as SocialPost['platform'] })}
                className={inputCls}
              >
                <option value="facebook">Facebook</option>
                <option value="instagram">Instagram</option>
                <option value="tiktok">TikTok</option>
                <option value="youtube">YouTube Shorts</option>
                <option value="whatsapp">WhatsApp Status</option>
              </select>
            </Field>
            <Field label="Format">
              <select
                value={editing.format || 'post'}
                onChange={(e) => setEditing({ ...editing, format: e.target.value as SocialPost['format'] })}
                className={inputCls}
              >
                <option value="post">Feed Post</option>
                <option value="reel">Reel</option>
                <option value="story">Story</option>
                <option value="short">Short Video</option>
              </select>
            </Field>
            <Field label="Schedule For">
              <input
                type="datetime-local"
                value={editing.scheduledFor ? editing.scheduledFor.slice(0, 16) : ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    scheduledFor: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                  })
                }
                className={inputCls}
              />
            </Field>
            <Field label="Status">
              <select
                value={editing.status || 'draft'}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as SocialPost['status'] })}
                className={inputCls}
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="ready_manual">Ready for Manual Post</option>
                <option value="published">Marked Published</option>
              </select>
            </Field>
          </div>
          <Field label="Internal Title *">
            <input
              required
              value={editing.title || ''}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Caption *">
            <textarea
              required
              rows={3}
              value={editing.caption || ''}
              onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
              className={textareaCls}
            />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Hashtags">
              <input
                value={editing.hashtags || ''}
                onChange={(e) => setEditing({ ...editing, hashtags: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Media (Photo or Video)">
              <div className="flex gap-2">
                <input
                  value={editing.mediaUrl || ''}
                  onChange={(e) => setEditing({ ...editing, mediaUrl: e.target.value })}
                  className={`${inputCls} flex-1`}
                />
                <MediaUploader
                  label="Upload"
                  allowVideo
                  onUploaded={(url) =>
                    setEditing({
                      ...editing,
                      mediaUrl: url,
                      mediaKind: /\.(mp4|webm)$/i.test(url) ? 'video' : 'image',
                    })
                  }
                  onError={(m) => notify(m, true)}
                />
              </div>
            </Field>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={btnPrimaryCls}>
              Save Post Plan
            </button>
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryCls}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {socialPosts.map((p) => (
          <div key={p.id} className="flex flex-col justify-between rounded-md border border-white/[0.08] bg-[#0D0F0D] p-4">
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono font-semibold uppercase text-[#A8E6C1]">
                  {p.platform} · {p.format}
                </span>
                <span className="rounded bg-white/[0.06] px-2 py-0.5 uppercase text-[#C8CFCB]">
                  {p.status.replace('_', ' ')}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#F6F2E9]">{p.title}</p>
              <p className="mt-1 whitespace-pre-wrap text-xs text-[#D8DDD9]">{p.caption}</p>
              {p.hashtags && <p className="mt-1.5 text-[11px] text-[#747B76]">{p.hashtags}</p>}
              {p.scheduledFor && (
                <p className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-[#9C9890]">
                  <CalendarClock className="h-3.5 w-3.5 text-[#A8E6C1]" />
                  {new Date(p.scheduledFor).toLocaleString()}
                </p>
              )}
            </div>
            <div className="mt-3 flex gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${p.caption}\n\n${p.hashtags}`);
                    notify('Caption & hashtags copied.');
                  } catch {
                    notify('Could not copy to clipboard.', true);
                  }
                }}
                className={btnSecondaryCls}
              >
                Copy Text
              </button>
              <button type="button" onClick={() => setEditing(p)} className={btnSecondaryCls}>
                Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api.deleteSocialPost(p.id);
                  await onRefresh();
                  notify('Post plan deleted.');
                }}
                className={btnDangerCls}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        {socialPosts.length === 0 && (
          <p className="col-span-full py-6 text-center text-xs text-[#747B76]">
            No organic social posts planned yet.
          </p>
        )}
      </div>
    </div>
  );
}
