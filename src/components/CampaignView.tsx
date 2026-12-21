import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock, Share2 } from 'lucide-react';
import type { Campaign, Offer, Product, SizeType } from '../types.ts';
import { formatCountdown, formatOfferDiscountLabel } from '../lib/pricing.ts';
import { trackEvent } from '../lib/tracking.ts';
import { KitArtwork } from './KitArtwork.tsx';
import { ProductCard } from './ProductCard.tsx';

interface CampaignViewProps {
  campaign: Campaign;
  products: Product[];
  offers: Offer[];
  onBack: () => void;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (product: Product, size: SizeType) => void;
  onClaimOffer: (offerId: string) => void;
}

export function CampaignView({
  campaign,
  products,
  offers,
  onBack,
  onOpenProduct,
  onQuickAdd,
  onClaimOffer,
}: CampaignViewProps) {
  const [nowMs, setNowMs] = useState(Date.now());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    trackEvent({ type: 'campaign_view', label: campaign.title, campaignId: campaign.id });
  }, [campaign.id, campaign.title]);

  const linkedOffer = offers.find((o) => o.id === campaign.linkedOfferId);
  const targetedProducts =
    campaign.productIds.length > 0
      ? products.filter((p) => campaign.productIds.includes(p.id))
      : products.slice(0, 8);
  const countdown = campaign.endsAt ? formatCountdown(campaign.endsAt, nowMs) : null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="animate-tursa-enter">
      <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#0A0B0A]">
        {campaign.bannerUrl && (
          <div className="absolute inset-0">
            <KitArtwork
              src={campaign.bannerUrl}
              alt={campaign.title}
              className="h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0A] via-[#0A0B0A]/65 to-[#0A0B0A]/40" />
          </div>
        )}

        <div className="relative mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <button
            type="button"
            onClick={onBack}
            className="mb-6 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#C8CFCB] hover:text-[#F6F2E9]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </button>

          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A8E6C1]">
            Featured Campaign
          </p>
          <h1 className="font-display mt-2 max-w-3xl text-5xl font-medium leading-[0.95] text-[#F6F2E9] sm:text-6xl">
            {campaign.title}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#D8DDD9]">{campaign.subtitle}</p>
          {campaign.description && (
            <p className="mt-3 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-[#A8AEA9]">
              {campaign.description}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-4">
            {linkedOffer && (
              <button
                type="button"
                onClick={() => {
                  trackEvent({
                    type: 'campaign_click',
                    label: `${campaign.title} → ${linkedOffer.title}`,
                    campaignId: campaign.id,
                  });
                  onClaimOffer(linkedOffer.id);
                }}
                data-tursa-btn="offerClaim"
                className="tursa-btn-gold inline-flex h-11 items-center gap-2 px-6 text-xs font-semibold uppercase tracking-[0.08em]"
              >
                <span>
                  Claim {linkedOffer.title} ({formatOfferDiscountLabel(linkedOffer)})
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex h-11 items-center gap-2 rounded-sm border border-white/[0.2] bg-[#0A0B0A]/60 px-4 text-xs font-semibold text-[#F6F2E9] hover:border-[#A8E6C1]"
            >
              <Share2 className="h-4 w-4" />
              <span>{copied ? 'Campaign Link Copied' : 'Share Campaign'}</span>
            </button>

            {countdown && !countdown.expired && (
              <div className="inline-flex items-center gap-2 font-mono text-xs text-[#F6F2E9]">
                <Clock className="h-4 w-4 text-[#A8E6C1]" />
                <span className="tabular-nums">
                  Ends in {countdown.days}d {countdown.hours}h {countdown.minutes}m {countdown.seconds}s
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10">
        <h2 className="font-display text-3xl font-medium text-[#F6F2E9]">
          Campaign Lineup ({targetedProducts.length})
        </h2>
        <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {targetedProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOpenProduct={onOpenProduct}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
