import { useState } from 'react';
import { Megaphone, Plus, Trash2 } from 'lucide-react';
import type {
  Campaign,
  Category,
  Offer,
  OfferType,
  Product,
  Review,
  SiteSettings,
  SocialEmbedItem,
} from '../../types.ts';
import { api } from '../../lib/api.ts';
import { formatBDT, formatOfferDiscountLabel } from '../../lib/pricing.ts';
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

export function OfferManagerModule({
  offers,
  products,
  categories,
  onRefresh,
  notify,
  onCreateOfferAd,
}: {
  offers: Offer[];
  products: Product[];
  categories: Category[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
  onCreateOfferAd?: (offer: Offer) => void;
}) {
  const [editing, setEditing] = useState<Partial<Offer> | null>(null);

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Offers Engine ({offers.length})</h3>
          <p className="text-xs text-[#9C9890]">
            No promo codes. Automatic % or fixed discounts, max caps, scheduling, and strict non-stacking enforced server-side.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              type: 'custom_promo',
              title: '',
              subtitle: '',
              discountType: 'percent',
              discountPercent: 10,
              flatDiscountBDT: 0,
              minQty: 1,
              active: true,
              countdownEnabled: true,
              displayInHero: true,
              badgeLabel: 'Special',
              eligibility: 'Valid on retail orders only. Does not apply to wholesale.',
              endsAt: new Date(Date.now() + 86_400_000 * 14).toISOString(),
            })
          }
          className={btnPrimaryCls}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Offer</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api.saveOffer(editing);
              setEditing(null);
              await onRefresh();
              notify('Offer saved.');
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Save failed.', true);
            }
          }}
          className="mb-5 space-y-3 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Offer Name *">
              <input required value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Offer Type">
              <select value={editing.type || 'custom_promo'} onChange={(e) => setEditing({ ...editing, type: e.target.value as OfferType })} className={inputCls}>
                <option value="custom_promo">Custom Automatic Offer</option>
                <option value="goal_rush_60">60 Second Goal Rush</option>
                <option value="couple_goal_15">Couple Goal</option>
                <option value="all_kit_10">All Kit Collection</option>
                <option value="guess_player">Guess the Player</option>
                <option value="barca_score">Match Score Prediction</option>
                <option value="ewu_student">EWU Student Special</option>
                <option value="match_special">Match-Based Special</option>
              </select>
            </Field>
            <Field label="Badge Label">
              <input value={editing.badgeLabel || ''} onChange={(e) => setEditing({ ...editing, badgeLabel: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Discount Type">
              <select value={editing.discountType || 'percent'} onChange={(e) => setEditing({ ...editing, discountType: e.target.value as 'percent' | 'fixed' })} className={inputCls}>
                <option value="percent">Percentage (%)</option>
                <option value="fixed">Fixed Amount (৳)</option>
              </select>
            </Field>
            {editing.discountType === 'fixed' ? (
              <Field label="Fixed Discount (৳)">
                <input type="number" min={0} value={editing.flatDiscountBDT ?? 0} onChange={(e) => setEditing({ ...editing, flatDiscountBDT: Number(e.target.value) })} className={inputCls} />
              </Field>
            ) : (
              <Field label="Discount Percent (%)">
                <input type="number" min={0} max={60} value={editing.discountPercent ?? 0} onChange={(e) => setEditing({ ...editing, discountPercent: Number(e.target.value) })} className={inputCls} />
              </Field>
            )}
            <Field label="Max Discount Cap (৳)">
              <input type="number" min={0} value={editing.maxDiscountBDT || ''} onChange={(e) => setEditing({ ...editing, maxDiscountBDT: Number(e.target.value) || undefined })} placeholder="Optional" className={inputCls} />
            </Field>
            <Field label="Minimum Qty">
              <input type="number" min={1} value={editing.minQty ?? 1} onChange={(e) => setEditing({ ...editing, minQty: Number(e.target.value) })} className={inputCls} />
            </Field>
            <Field label="Min Order Value (৳)">
              <input type="number" min={0} value={editing.minOrderValueBDT || ''} onChange={(e) => setEditing({ ...editing, minOrderValueBDT: Number(e.target.value) || undefined })} placeholder="Optional" className={inputCls} />
            </Field>
            <Field label="Usage Limit (Orders)">
              <input type="number" min={0} value={editing.usageLimit || ''} onChange={(e) => setEditing({ ...editing, usageLimit: Number(e.target.value) || undefined })} placeholder="Unlimited" className={inputCls} />
            </Field>
            <Field label="Tie-break Priority">
              <input type="number" value={editing.priority ?? 0} onChange={(e) => setEditing({ ...editing, priority: Number(e.target.value) || 0 })} placeholder="0" className={inputCls} />
            </Field>
            <Field label="Start Date (Optional)">
              <input type="date" value={editing.startsAt ? editing.startsAt.slice(0, 10) : ''} onChange={(e) => setEditing({ ...editing, startsAt: e.target.value ? new Date(e.target.value).toISOString() : undefined })} className={inputCls} />
            </Field>
            <Field label="Expiry Date *">
              <input type="date" value={editing.endsAt ? editing.endsAt.slice(0, 10) : ''} onChange={(e) => setEditing({ ...editing, endsAt: e.target.value ? new Date(e.target.value).toISOString() : editing.endsAt })} className={inputCls} />
            </Field>
          </div>
          <Field label="Subtitle">
            <input value={editing.subtitle || ''} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} className={inputCls} />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Offer Banner Image">
              <div className="flex gap-2">
                <input value={editing.bannerUrl || ''} onChange={(e) => setEditing({ ...editing, bannerUrl: e.target.value })} className={inputCls} />
                <MediaUploader label="Upload" onUploaded={(url) => setEditing({ ...editing, bannerUrl: url })} onError={(m) => notify(m, true)} />
              </div>
            </Field>
            <Field label="Target Categories (optional)">
              <select
                multiple
                value={editing.targetCategoryIds || []}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    targetCategoryIds: Array.from(e.target.selectedOptions).map((o) => o.value),
                  })
                }
                className="h-20 w-full rounded-md border border-white/[0.12] bg-[#0B0D0B] p-2 text-xs text-[#F6F2E9]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Target Specific Products (optional, leave empty for all)">
            <select
              multiple
              value={editing.targetProductIds || []}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  targetProductIds: Array.from(e.target.selectedOptions).map((o) => o.value),
                })
              }
              className="h-20 w-full rounded-md border border-white/[0.12] bg-[#0B0D0B] p-2 text-xs text-[#F6F2E9]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.clubOrNation} — {p.name}</option>
              ))}
            </select>
          </Field>
          {editing.type === 'guess_player' && (
            <Field label="Expected Answer (server-only secret, never sent publicly)">
              <input value={editing.expectedAnswer || ''} onChange={(e) => setEditing({ ...editing, expectedAnswer: e.target.value })} className={inputCls} />
            </Field>
          )}
          {editing.type === 'barca_score' && (
            <Field label="Match Fixture">
              <input value={editing.matchFixture || ''} onChange={(e) => setEditing({ ...editing, matchFixture: e.target.value })} className={inputCls} />
            </Field>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="SEO Title">
              <input value={editing.seoTitle || ''} onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })} className={inputCls} />
            </Field>
            <Field label="SEO Meta Description">
              <input value={editing.seoDescription || ''} onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <ToggleRow label="Active" checked={editing.active !== false} onChange={(v) => setEditing({ ...editing, active: v })} />
            <ToggleRow label="Show in Hero Slider" checked={editing.displayInHero !== false} onChange={(v) => setEditing({ ...editing, displayInHero: v })} />
            <ToggleRow label="Show Countdown Timer" checked={editing.countdownEnabled !== false} onChange={(v) => setEditing({ ...editing, countdownEnabled: v })} />
            <ToggleRow label="Bonus Free Gift Box" checked={Boolean(editing.bonusGiftBox)} onChange={(v) => setEditing({ ...editing, bonusGiftBox: v })} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className={btnPrimaryCls}>Save Offer</button>
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryCls}>Cancel</button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {offers.map((o) => {
          const isExpired = Boolean(o.endsAt && new Date(o.endsAt).getTime() <= Date.now());
          const canPromote = o.active && !isExpired;
          return (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3.5">
              <div>
                <p className="text-sm font-semibold text-[#F6F2E9]">
                  {o.title}{' '}
                  <span className="ml-2 font-mono text-xs text-[#A8E6C1]">{formatOfferDiscountLabel(o)}</span>
                  {isExpired && (
                    <span className="ml-2 rounded border border-red-500/40 bg-red-950/40 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-red-300">
                      Expired
                    </span>
                  )}
                  {!isExpired && !o.active && (
                    <span className="ml-2 rounded border border-amber-500/40 bg-amber-950/40 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-300">
                      Paused
                    </span>
                  )}
                </p>
                <p className="text-xs text-[#9C9890]">
                  {isExpired ? 'Expired' : o.active ? 'Active' : 'Paused'} · min {o.minQty} pc · Ends {o.endsAt.slice(0, 10)} · {o.claimsCount || 0} orders ({formatBDT(o.revenueBDT || 0)})
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {onCreateOfferAd && (
                  <button
                    type="button"
                    disabled={!canPromote}
                    onClick={() => onCreateOfferAd(o)}
                    className={btnSecondaryCls}
                    title={
                      isExpired
                        ? 'Expired offers cannot be advertised'
                        : !o.active
                          ? 'Activate this offer before creating an ad'
                          : 'Create Meta ad from this offer'
                    }
                  >
                    <Megaphone className="h-3.5 w-3.5 text-[#A8E6C1]" />
                    <span>{isExpired ? 'Expired' : 'Promote Offer'}</span>
                  </button>
                )}
                <button type="button" onClick={() => setEditing(o)} className={btnSecondaryCls}>Edit</button>
                <button
                  type="button"
                  onClick={async () => {
                    await api.deleteOffer(o.id);
                    await onRefresh();
                    notify('Offer removed.');
                  }}
                  className={btnDangerCls}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CampaignManagerModule({
  campaigns,
  products,
  offers,
  onRefresh,
  notify,
}: {
  campaigns: Campaign[];
  products: Product[];
  offers: Offer[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<Campaign> | null>(null);

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Marketing Campaigns ({campaigns.length})</h3>
          <p className="text-xs text-[#9C9890]">Each campaign automatically generates its own landing page at #/campaign/slug.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: '',
              slug: '',
              subtitle: '',
              description: '',
              productIds: [],
              active: true,
              featuredOnHome: true,
            })
          }
          className={btnPrimaryCls}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Campaign</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api.saveCampaign(editing);
              setEditing(null);
              await onRefresh();
              notify('Campaign saved.');
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Save failed.', true);
            }
          }}
          className="mb-5 space-y-3 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Title *">
              <input required value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Landing Page Slug">
              <input value={editing.slug || ''} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} placeholder="auto-generated" className={inputCls} />
            </Field>
            <Field label="Desktop Banner">
              <div className="flex gap-2">
                <input value={editing.bannerUrl || ''} onChange={(e) => setEditing({ ...editing, bannerUrl: e.target.value })} className={inputCls} />
                <MediaUploader label="Upload" onUploaded={(url) => setEditing({ ...editing, bannerUrl: url })} onError={(m) => notify(m, true)} />
              </div>
            </Field>
            <Field label="Linked Offer">
              <select value={editing.linkedOfferId || ''} onChange={(e) => setEditing({ ...editing, linkedOfferId: e.target.value || undefined })} className={inputCls}>
                <option value="">None</option>
                {offers.map((o) => (
                  <option key={o.id} value={o.id}>{o.title}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Subtitle">
            <input value={editing.subtitle || ''} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Description">
            <textarea rows={2} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={textareaCls} />
          </Field>
          <Field label="Included Products">
            <select
              multiple
              value={editing.productIds || []}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  productIds: Array.from(e.target.selectedOptions).map((o) => o.value),
                })
              }
              className="h-24 w-full rounded-md border border-white/[0.12] bg-[#0B0D0B] p-2 text-xs text-[#F6F2E9]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.clubOrNation} — {p.name}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <ToggleRow label="Active" checked={editing.active !== false} onChange={(v) => setEditing({ ...editing, active: v })} />
            <ToggleRow label="Feature on Homepage" checked={editing.featuredOnHome !== false} onChange={(v) => setEditing({ ...editing, featuredOnHome: v })} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className={btnPrimaryCls}>Save Campaign</button>
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryCls}>Cancel</button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {campaigns.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3.5">
            <div>
              <p className="text-sm font-semibold text-[#F6F2E9]">{c.title}</p>
              <p className="font-mono text-[11px] text-[#9C9890]">
                #/campaign/{c.slug} · Views: {c.viewsCount} · Clicks: {c.clicksCount} · Orders: {c.ordersCount}
              </p>
            </div>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => setEditing(c)} className={btnSecondaryCls}>Edit</button>
              <button
                type="button"
                onClick={async () => {
                  await api.deleteCampaign(c.id);
                  await onRefresh();
                  notify('Campaign removed.');
                }}
                className={btnDangerCls}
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

export function ReviewManagerModule({
  reviews,
  products,
  onRefresh,
  notify,
}: {
  reviews: Review[];
  products: Product[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Partial<Review>>({
    customerName: '',
    location: 'Dhaka',
    rating: 5,
    scope: 'store',
    comment: '',
    status: 'approved',
    featured: true,
  });

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Review Management ({reviews.length})</h3>
          <p className="text-xs text-[#9C9890]">Add verified reviews, attach photos/screenshots, approve, reject, or feature testimonials.</p>
        </div>
        <button type="button" onClick={() => setCreating((v) => !v)} className={btnPrimaryCls}>
          <Plus className="h-3.5 w-3.5" />
          <span>Add Review</span>
        </button>
      </div>

      {creating && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api.createReviewAdmin(draft);
              setCreating(false);
              setDraft({ customerName: '', location: 'Dhaka', rating: 5, scope: 'store', comment: '', status: 'approved', featured: true });
              await onRefresh();
              notify('Review published.');
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Save failed.', true);
            }
          }}
          className="mb-5 grid grid-cols-1 gap-3 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-4 sm:grid-cols-2"
        >
          <Field label="Customer Name *">
            <input required value={draft.customerName || ''} onChange={(e) => setDraft({ ...draft, customerName: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Location">
            <input value={draft.location || ''} onChange={(e) => setDraft({ ...draft, location: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Scope">
            <select value={draft.scope || 'store'} onChange={(e) => setDraft({ ...draft, scope: e.target.value as Review['scope'] })} className={inputCls}>
              <option value="store">Store</option>
              <option value="product">Product</option>
              <option value="custom">Custom Teamwear</option>
              <option value="wholesale">Wholesale</option>
            </select>
          </Field>
          <Field label="Linked Product">
            <select value={draft.productId || ''} onChange={(e) => setDraft({ ...draft, productId: e.target.value || undefined })} className={inputCls}>
              <option value="">None</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.clubOrNation} {p.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Customer Photo">
            <div className="flex gap-2">
              <input value={draft.customerPhotoUrl || ''} onChange={(e) => setDraft({ ...draft, customerPhotoUrl: e.target.value })} className={inputCls} />
              <MediaUploader label="Upload" onUploaded={(url) => setDraft({ ...draft, customerPhotoUrl: url })} onError={(m) => notify(m, true)} />
            </div>
          </Field>
          <Field label="Review Screenshot">
            <div className="flex gap-2">
              <input value={draft.screenshotUrl || ''} onChange={(e) => setDraft({ ...draft, screenshotUrl: e.target.value })} className={inputCls} />
              <MediaUploader label="Upload" onUploaded={(url) => setDraft({ ...draft, screenshotUrl: url })} onError={(m) => notify(m, true)} />
            </div>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Feedback *">
              <textarea required rows={2} value={draft.comment || ''} onChange={(e) => setDraft({ ...draft, comment: e.target.value })} className={textareaCls} />
            </Field>
          </div>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className={btnPrimaryCls}>Publish Review</button>
            <button type="button" onClick={() => setCreating(false)} className={btnSecondaryCls}>Cancel</button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {reviews.map((r) => (
          <div key={r.id} className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3.5">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#F6F2E9]">
                {r.customerName} <span className="font-normal text-[#9C9890]">· {r.location} · {r.rating}★</span>
                <span className="ml-2 font-mono text-[10px] uppercase text-[#A8E6C1]">
                  {r.status || (r.approved ? 'approved' : 'pending')}
                </span>
              </p>
              <p className="mt-1 text-xs text-[#D8DDD9]">“{r.comment}”</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  await api.updateReviewApproval(r.id, { status: 'approved', approved: true });
                  await onRefresh();
                  notify('Review approved.');
                }}
                className={btnSecondaryCls}
              >
                Approve
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api.updateReviewApproval(r.id, { status: 'rejected', approved: false });
                  await onRefresh();
                  notify('Review rejected.');
                }}
                className={btnSecondaryCls}
              >
                Reject
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api.updateReviewApproval(r.id, { featured: !r.featured });
                  await onRefresh();
                }}
                className={btnSecondaryCls}
              >
                {r.featured ? 'Unfeature' : 'Feature'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api.deleteReview(r.id);
                  await onRefresh();
                  notify('Review deleted.');
                }}
                className={btnDangerCls}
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

export function SocialManagerModule({
  settings,
  onRefresh,
  notify,
}: {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [social, setSocial] = useState(settings.socialConfig);

  const addEmbed = () => {
    const next: SocialEmbedItem = {
      id: `soc-${Date.now()}`,
      platform: 'instagram',
      title: 'New Social Showcase',
      url: social.instagramUrl || 'https://instagram.com/tursasports',
      enabled: true,
    };
    setSocial({ ...social, embeds: [...social.embeds, next] });
  };

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Social Media Manager</h3>
          <p className="text-xs text-[#9C9890]">Official profile links, sharing toggles, and safe homepage embed cards.</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await api.saveSettings({ socialConfig: social });
            await onRefresh();
            notify('Social media settings saved.');
          }}
          className={btnPrimaryCls}
        >
          Save Social Settings
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Facebook Page URL">
          <input value={social.facebookUrl} onChange={(e) => setSocial({ ...social, facebookUrl: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Instagram URL">
          <input value={social.instagramUrl} onChange={(e) => setSocial({ ...social, instagramUrl: e.target.value })} className={inputCls} />
        </Field>
        <Field label="TikTok URL">
          <input value={social.tiktokUrl} onChange={(e) => setSocial({ ...social, tiktokUrl: e.target.value })} className={inputCls} />
        </Field>
        <Field label="YouTube Channel URL">
          <input value={social.youtubeUrl} onChange={(e) => setSocial({ ...social, youtubeUrl: e.target.value })} className={inputCls} />
        </Field>
      </div>

      <div className="mt-4">
        <ToggleRow
          label="Enable Share Buttons on Product Pages"
          checked={social.enableShareButtons}
          onChange={(v) => setSocial({ ...social, enableShareButtons: v })}
        />
      </div>

      <div className="mt-6 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A8AEA9]">Homepage Social Feed Cards</h4>
          <button type="button" onClick={addEmbed} className={btnSecondaryCls}>
            <Plus className="h-3.5 w-3.5" /> Add Post Card
          </button>
        </div>

        {social.embeds.map((item, idx) => (
          <div key={item.id} className="grid grid-cols-1 gap-2 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3 sm:grid-cols-5">
            <select
              value={item.platform}
              onChange={(e) =>
                setSocial({
                  ...social,
                  embeds: social.embeds.map((x, i) => (i === idx ? { ...x, platform: e.target.value as SocialEmbedItem['platform'] } : x)),
                })
              }
              className="h-9 rounded border border-white/[0.12] bg-[#121412] px-2 text-xs text-[#F6F2E9]"
            >
              <option value="instagram">Instagram</option>
              <option value="tiktok">TikTok</option>
              <option value="youtube">YouTube</option>
              <option value="facebook">Facebook</option>
            </select>
            <input
              value={item.title}
              onChange={(e) =>
                setSocial({
                  ...social,
                  embeds: social.embeds.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)),
                })
              }
              placeholder="Title"
              className="h-9 rounded border border-white/[0.12] bg-[#121412] px-2 text-xs text-[#F6F2E9]"
            />
            <input
              value={item.url}
              onChange={(e) =>
                setSocial({
                  ...social,
                  embeds: social.embeds.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)),
                })
              }
              placeholder="Post URL"
              className="h-9 rounded border border-white/[0.12] bg-[#121412] px-2 text-xs text-[#F6F2E9]"
            />
            <input
              value={item.thumbnailUrl || ''}
              onChange={(e) =>
                setSocial({
                  ...social,
                  embeds: social.embeds.map((x, i) => (i === idx ? { ...x, thumbnailUrl: e.target.value } : x)),
                })
              }
              placeholder="Thumbnail URL"
              className="h-9 rounded border border-white/[0.12] bg-[#121412] px-2 text-xs text-[#F6F2E9]"
            />
            <button
              type="button"
              onClick={() => setSocial({ ...social, embeds: social.embeds.filter((_, i) => i !== idx) })}
              className={btnDangerCls}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
