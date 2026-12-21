import { useEffect, useState } from 'react';
import { Clock, ShieldCheck, Timer, Zap } from 'lucide-react';
import type { Offer } from '../types.ts';
import {
  formatCountdown,
  formatOfferDiscountLabel,
  isOfferLive,
  isSafeHttpUrl,
} from '../lib/pricing.ts';

interface OffersViewProps {
  offers: Offer[];
  onClaimOffer: (offerId: string) => void;
}

export function OffersView({ offers, onClaimOffer }: OffersViewProps) {
  const [nowMs, setNowMs] = useState(Date.now());
  const [rushSeconds, setRushSeconds] = useState<number | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (rushSeconds === null || rushSeconds <= 0) return;
    const id = setInterval(() => {
      setRushSeconds((s) => (s && s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [rushSeconds]);

  return (
    <div className="animate-tursa-enter mx-auto max-w-[1400px] px-4 pb-24 pt-8 sm:px-6 sm:pb-12 sm:pt-12 lg:px-10">
      <div className="border-b border-white/[0.08] pb-6 sm:pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C5A96A]">
          Server-Verified Promotions
        </p>
        <h1 className="font-display mt-1 text-3xl font-medium text-[#F6F2E9] sm:text-5xl lg:text-6xl">
          Matchday Offers
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#9C9890]">
          All TURSA SPORTS offers work without promo codes. Simply pick an offer below and the
          server verifies eligibility and calculates your final discount securely at checkout.
          Wholesale orders are excluded from promotional discounts.
        </p>
      </div>

      {/* 60 Second Goal Rush Sprint Bar */}
      <div className="mt-6 flex flex-col justify-between gap-4 rounded-lg border border-[#C5A96A]/35 bg-[#C5A96A]/[0.06] p-4 sm:mt-8 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3">
          <Zap className="mt-0.5 h-6 w-6 shrink-0 text-[#C5A96A]" />
          <div className="min-w-0">
            <h2 className="font-display text-xl font-medium text-[#F6F2E9] sm:text-2xl">
              60 Second Goal Rush Sprint
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#C8CFCB] sm:text-sm">
              Start your 60-second sprint timer to unlock 12% off retail jerseys plus a waived gift box fee.
            </p>
          </div>
        </div>
        <div className="flex w-full shrink-0 flex-wrap items-center justify-between gap-3 sm:w-auto sm:justify-end">
          {rushSeconds !== null && (
            <span className="font-mono text-2xl font-bold tabular-nums text-[#C5A96A]">
              00:{String(rushSeconds).padStart(2, '0')}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setRushSeconds(60);
              const goalRush = offers.find((o) => o.type === 'goal_rush_60');
              if (goalRush) onClaimOffer(goalRush.id);
            }}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-[#C5A96A] px-5 text-sm font-semibold text-[#0A0B0A] transition-colors hover:bg-[#D4BC82] sm:flex-none"
          >
            <Timer className="h-4 w-4 shrink-0" />
            <span>{rushSeconds && rushSeconds > 0 ? 'Apply in Bag' : 'Start 60s Sprint'}</span>
          </button>
        </div>
      </div>

      {/* All Offer Cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
        {offers.map((offer) => {
          const live = isOfferLive(offer, nowMs);
          const cd = formatCountdown(offer.endsAt, nowMs);
          const hasBanner = Boolean(offer.bannerUrl && isSafeHttpUrl(offer.bannerUrl));
          return (
            <article
              key={offer.id}
              className="flex flex-col justify-between overflow-hidden rounded-lg border border-white/[0.08] bg-[#131614] transition-transform duration-200 hover:-translate-y-0.5 hover:border-white/[0.2]"
            >
              <div>
                {hasBanner && (
                  <button
                    type="button"
                    disabled={!live}
                    onClick={() => live && onClaimOffer(offer.id)}
                    aria-label={`Claim ${offer.title}`}
                    className="block aspect-[16/9] w-full overflow-hidden bg-[#0E100E] disabled:cursor-not-allowed"
                  >
                    <img
                      src={offer.bannerUrl}
                      alt={offer.title}
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                    />
                  </button>
                )}

                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9C9890]">
                      {offer.badgeLabel}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        live ? 'text-[#C5A96A]' : 'text-red-400'
                      }`}
                    >
                      {live ? 'Live Now' : 'Expired'}
                    </span>
                  </div>

                  <h2 className="font-display mt-2.5 text-2xl font-medium text-[#F6F2E9] sm:text-3xl">
                    {offer.title}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2">
                    <p className="font-mono text-lg font-semibold tabular-nums text-[#C5A96A] sm:text-xl">
                      {formatOfferDiscountLabel(offer)}
                    </p>
                    <span className="rounded border border-white/[0.1] bg-[#0E100E] px-2 py-0.5 font-mono text-[10px] font-medium text-[#C8CFCB]">
                      Min {offer.minQty} {offer.minQty === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#C8CFCB]">
                    {offer.subtitle}
                  </p>

                  {offer.matchFixture && (
                    <p className="mt-3 rounded border border-white/[0.08] bg-[#0E100E] px-3 py-2 text-xs text-[#D8DDD9]">
                      Fixture: {offer.matchFixture}
                    </p>
                  )}

                  {offer.interactivePrompt && (
                    <p className="mt-3 text-xs text-[#9C9890]">{offer.interactivePrompt}</p>
                  )}

                  <div className="mt-3.5 flex items-start gap-2 text-xs text-[#9C9890]">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C5A96A]" />
                    <span>{offer.eligibility}</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-white/[0.06] px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#9C9890]">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#C5A96A]" />
                    <span className="font-mono text-[12px] tabular-nums text-[#F6F2E9] sm:text-xs">
                      {cd.expired
                        ? 'Closed'
                        : `${cd.days}d : ${cd.hours}h : ${cd.minutes}m : ${cd.seconds}s`}
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  disabled={!live}
                  onClick={() => onClaimOffer(offer.id)}
                  className="mt-3.5 h-11 w-full rounded-md border border-white/[0.14] bg-[#0E100E] text-xs font-semibold text-[#F6F2E9] transition-colors hover:border-[#C5A96A] hover:bg-[#C5A96A] hover:text-[#0A0B0A] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {live ? 'Select Offer & Open Bag' : 'Offer Ended'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
