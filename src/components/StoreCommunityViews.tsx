import { useState } from 'react';
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Gift,
  MapPin,
  Phone,
  Star,
  Upload,
} from 'lucide-react';
import type {
  GiftBoxDesign,
  Product,
  Review,
  SiteSettings,
  SizeType,
} from '../types.ts';
import { api } from '../lib/api.ts';
import { formatBDT, isSafeEmbedSrc, isSafeHttpUrl } from '../lib/pricing.ts';
import { ProductCard } from './ProductCard.tsx';

export function GiftBoxCollectionView({
  giftBoxes,
  products,
  settings,
  onOpenProduct,
  onQuickAdd,
  onShopAll,
}: {
  giftBoxes: GiftBoxDesign[];
  products: Product[];
  settings: SiteSettings;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (product: Product, size: SizeType) => void;
  onShopAll: () => void;
}) {
  const activeBoxes = [...giftBoxes].filter((b) => b.active).sort((a, b) => a.order - b.order);
  const eligibleProducts = products.filter((p) => p.active && p.giftBoxEligible !== false).slice(0, 8);

  return (
    <div className="animate-tursa-enter mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-12 lg:px-10">
      <div className="border-b border-white/[0.08] pb-7">
        <p
          className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em]"
          style={{ color: 'var(--tursa-accent)' }}
        >
          <Gift className="h-3.5 w-3.5" />
          <span>Gift Box Collection</span>
        </p>
        <h1 className="font-display mt-1.5 text-4xl font-medium text-[#F6F2E9] sm:text-5xl">
          Matchday Gift Packaging
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#9C9890]">
          Turn any football jersey into an unforgettable gift. Pick your presentation box design and add a recipient name and personal note directly on any product page or inside your cart.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {activeBoxes.map((box) => (
          <article
            key={box.id}
            className="flex flex-col overflow-hidden tursa-card-radius border border-white/[0.08] bg-[var(--tursa-surface)]"
          >
            {box.imageUrl && isSafeHttpUrl(box.imageUrl) ? (
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#0E100E]">
                <img
                  src={box.imageUrl}
                  alt={box.name}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex aspect-[16/10] w-full items-center justify-center bg-gradient-to-br from-[#161B16] to-[#0B0D0B]">
                <Gift className="h-10 w-10" style={{ color: 'var(--tursa-accent)' }} />
              </div>
            )}
            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-2xl font-medium text-[#F6F2E9]">{box.name}</h2>
                  <span
                    className="font-mono text-base font-bold tabular-nums"
                    style={{ color: 'var(--tursa-accent)' }}
                  >
                    {formatBDT(box.priceBDT)}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#A8AEA9]">{box.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs">
                <span className={box.stock > 0 ? 'text-[#C8CFCB]' : 'text-red-400'}>
                  {box.stock > 0 ? `${box.stock} boxes available` : 'Temporarily sold out'}
                </span>
                <button
                  type="button"
                  onClick={onShopAll}
                  className="inline-flex min-h-[36px] items-center gap-1 font-semibold hover:underline"
                  style={{ color: 'var(--tursa-accent)' }}
                >
                  <span>Pick Jersey</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
        {activeBoxes.length === 0 && (
          <p className="col-span-full py-10 text-center text-sm text-[#9C9890]">
            Standard gift box packaging ({formatBDT(settings.giftBoxFeeBDT)}) is available at checkout.
          </p>
        )}
      </div>

      {eligibleProducts.length > 0 && (
        <section className="mt-14 border-t border-white/[0.08] pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-3xl font-medium text-[#F6F2E9]">
              Gift-Box Eligible Jerseys
            </h2>
            <button
              type="button"
              onClick={onShopAll}
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--tursa-accent)' }}
            >
              View All Kits →
            </button>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {eligibleProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                cardLayout={settings.theme?.cardLayout}
                onOpenProduct={onOpenProduct}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function ReviewsView({
  reviews,
  onRefresh,
}: {
  reviews: Review[];
  onRefresh: () => Promise<void>;
}) {
  const approvedReviews = reviews.filter((r) => r.approved || r.status === 'approved');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [rating, setRating] = useState(5);
  const [scope, setScope] = useState<Review['scope']>('store');
  const [comment, setComment] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const avg =
    approvedReviews.length > 0
      ? (approvedReviews.reduce((s, r) => s + r.rating, 0) / approvedReviews.length).toFixed(1)
      : '5.0';

  return (
    <div className="animate-tursa-enter mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-12 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-7">
        <div>
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.18em]"
            style={{ color: 'var(--tursa-accent)' }}
          >
            Supporter Voices
          </p>
          <h1 className="font-display mt-1 text-4xl font-medium text-[#F6F2E9] sm:text-5xl">
            Customer Reviews
          </h1>
          <p className="mt-2 text-sm text-[#9C9890]">
            Verified feedback from football supporters, university captains, and wholesale buyers across Bangladesh.
          </p>
        </div>
        <div className="rounded-lg border border-white/[0.1] bg-[var(--tursa-surface)] px-5 py-3 text-right">
          <p className="font-mono text-2xl font-bold tabular-nums" style={{ color: 'var(--tursa-accent)' }}>
            {avg} ★
          </p>
          <p className="text-[11px] text-[#9C9890]">{approvedReviews.length} approved reviews</p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
          {approvedReviews.map((rev) => (
            <article
              key={rev.id}
              className="flex flex-col justify-between rounded-lg border border-white/[0.08] bg-[var(--tursa-surface)] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-0.5" style={{ color: 'var(--tursa-accent)' }}>
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <span className="text-[10px] uppercase tracking-wider text-[#7D847F]">
                    {rev.scope}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#D8DDD9]">“{rev.comment}”</p>
                {(rev.customerPhotoUrl || rev.screenshotUrl) && (
                  <div className="mt-3 flex gap-2">
                    {rev.customerPhotoUrl && isSafeHttpUrl(rev.customerPhotoUrl) && (
                      <img
                        src={rev.customerPhotoUrl}
                        alt="Customer photo"
                        className="h-20 w-20 rounded object-cover"
                      />
                    )}
                    {rev.screenshotUrl && isSafeHttpUrl(rev.screenshotUrl) && (
                      <img
                        src={rev.screenshotUrl}
                        alt="Review screenshot"
                        className="h-20 w-20 rounded object-cover"
                      />
                    )}
                  </div>
                )}
              </div>
              <div className="mt-4 border-t border-white/[0.06] pt-3 text-xs">
                <span className="font-semibold text-[#F6F2E9]">{rev.customerName}</span>
                <span className="text-[#8E9590]"> · {rev.location}</span>
              </div>
            </article>
          ))}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setStatusMsg('');
            try {
              const res = await api.submitReview({
                scope,
                customerName: name,
                location: location || 'Dhaka',
                rating,
                comment,
                customerPhotoUrl: photoUrl || undefined,
              });
              setStatusMsg(res.message);
              setName('');
              setLocation('');
              setComment('');
              setPhotoUrl('');
              await onRefresh();
            } catch (err) {
              setStatusMsg(err instanceof Error ? err.message : 'Could not submit review.');
            }
          }}
          className="h-fit space-y-3 rounded-lg border border-white/[0.08] bg-[var(--tursa-surface)] p-5 lg:col-span-4"
        >
          <h2 className="font-display text-2xl font-medium text-[#F6F2E9]">Share Your Feedback</h2>
          <input
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name *"
            className="h-11 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-base text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none sm:text-sm"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City or Campus"
            className="h-11 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-base text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none sm:text-sm"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              aria-label="Star rating"
              className="h-11 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-sm text-[#F6F2E9]"
            >
              <option value={5}>5 Stars</option>
              <option value={4}>4 Stars</option>
              <option value={3}>3 Stars</option>
              <option value={2}>2 Stars</option>
              <option value={1}>1 Star</option>
            </select>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as Review['scope'])}
              aria-label="Order category"
              className="h-11 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-sm text-[#F6F2E9]"
            >
              <option value="store">Overall Store</option>
              <option value="product">Jersey Quality</option>
              <option value="custom">Custom Team</option>
              <option value="wholesale">Wholesale</option>
            </select>
          </div>
          <textarea
            required
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell other supporters about fabric quality, fit, and delivery..."
            className="w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 py-2.5 text-base text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none sm:text-sm"
          />
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border border-dashed border-white/[0.16] px-3 py-2 text-xs text-[#A8AEA9]">
            <Upload className="h-4 w-4 shrink-0" />
            <span>{uploading ? 'Uploading...' : photoUrl ? 'Photo attached ✓' : 'Attach photo (optional)'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setUploading(true);
                try {
                  const res = await api.uploadImage(f, false);
                  setPhotoUrl(res.url);
                } catch {
                  setStatusMsg('Photo upload failed.');
                } finally {
                  setUploading(false);
                }
              }}
            />
          </label>
          <button
            type="submit"
            data-tursa-btn="submit"
            className="tursa-btn-gold h-11 w-full text-xs font-semibold uppercase tracking-[0.1em]"
          >
            Submit Review
          </button>
          {statusMsg && (
            <p className="text-xs" style={{ color: 'var(--tursa-accent)' }}>
              {statusMsg}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

export function LocationView({ settings }: { settings: SiteSettings }) {
  const mapCfg = settings.mapConfig;
  const address = mapCfg?.fullAddress || settings.shopAddress;
  const hours = mapCfg?.openingHours || settings.shopHours;
  const phone = mapCfg?.phone || settings.shopPhone;
  const landmark = mapCfg?.landmark || settings.shopLandmark;
  const hasEmbed = Boolean(mapCfg?.embedUrl && isSafeEmbedSrc(mapCfg.embedUrl));

  return (
    <div className="animate-tursa-enter mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-12 lg:px-10">
      <div className="border-b border-white/[0.08] pb-7">
        <p
          className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em]"
          style={{ color: 'var(--tursa-accent)' }}
        >
          <MapPin className="h-3.5 w-3.5" />
          <span>Visit Flagship Studio</span>
        </p>
        <h1 className="font-display mt-1.5 text-4xl font-medium text-[#F6F2E9] sm:text-5xl">
          {mapCfg?.storeName || settings.shopName}
        </h1>
        <p className="mt-2 max-w-xl text-sm text-[#9C9890]">
          Check fabric quality in person, try on Player Edition vs BD Premium fits, or pick up your online order directly.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="space-y-4 rounded-lg border border-white/[0.08] bg-[var(--tursa-surface)] p-6">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--tursa-accent)' }} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9C9890]">Address</p>
                <p className="mt-1 text-sm text-[#F6F2E9]">{address}</p>
                {landmark && <p className="mt-1 text-xs text-[#9C9890]">Landmark: {landmark}</p>}
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-white/[0.06] pt-4">
              <Clock className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--tursa-accent)' }} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9C9890]">Opening Hours</p>
                <p className="mt-1 text-sm text-[#F6F2E9]">{hours}</p>
                {mapCfg?.holidays && (
                  <p className="mt-1 text-xs text-[#9C9890]">Closed: {mapCfg.holidays}</p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-white/[0.06] pt-4">
              <Phone className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--tursa-accent)' }} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9C9890]">Phone</p>
                <a
                  href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                  className="mt-1 inline-block font-mono text-sm font-medium text-[#F6F2E9] hover:underline"
                >
                  {phone}
                </a>
                <p className="mt-1 text-xs text-[#9C9890]">
                  Feel free to call us anytime if you need assistance.
                </p>
              </div>
            </div>

            {isSafeHttpUrl(mapCfg?.mapsUrl) && (
              <a
                href={mapCfg.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="tursa-btn-gold flex h-12 w-full items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.08em]"
              >
                <span>Open Directions in Google Maps</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>

          {mapCfg?.photos && mapCfg.photos.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              {mapCfg.photos.filter(isSafeHttpUrl).map((url, idx) => (
                <img
                  key={idx}
                  src={url}
                  alt={`Studio photo ${idx + 1}`}
                  className="aspect-[4/3] w-full rounded-lg border border-white/[0.08] object-cover"
                />
              ))}
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[var(--tursa-surface)] lg:col-span-7">
          {hasEmbed ? (
            <iframe
              src={mapCfg.embedUrl}
              title="TURSA SPORTS Location Map"
              className="h-[360px] w-full border-0 lg:h-full lg:min-h-[460px]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          ) : (
            <div className="flex h-[320px] flex-col items-center justify-center p-8 text-center lg:h-full">
              <MapPin className="h-10 w-10" style={{ color: 'var(--tursa-accent)' }} />
              <p className="mt-3 text-base font-semibold text-[#F6F2E9]">{address}</p>
              <p className="mt-1 text-xs text-[#9C9890]">
                Add a Google Maps embed URL in Seller Dashboard → Google Maps to display an interactive map here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
