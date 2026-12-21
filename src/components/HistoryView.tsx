import { ArrowRight } from 'lucide-react';
import type { Product } from '../types.ts';
import { formatBDT } from '../lib/pricing.ts';
import { KitArtwork } from './KitArtwork.tsx';

interface HistoryViewProps {
  products: Product[];
  onOpenProduct: (slug: string) => void;
}

export function HistoryView({ products, onOpenProduct }: HistoryViewProps) {
  const archive = products
    .filter((p) => p.isHistoryItem || p.category === 'Retro')
    .sort((a, b) => Number(a.historyEra || 9999) - Number(b.historyEra || 9999));

  return (
    <div className="animate-tursa-enter mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="border-b border-white/[0.08] pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A8E6C1]">
          Archive Editorial
        </p>
        <h1 className="font-display mt-1 text-5xl font-medium text-[#F6F2E9] sm:text-6xl">
          Jersey History Collection
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#9C9890]">
          The shirts that shaped football memory across eras—rebuilt with structured heritage
          collars, woven crests, and substantial knit weight.
        </p>
      </div>

      <div className="mt-10 space-y-8">
        {archive.map((item, idx) => (
          <article
            key={item.id}
            className="grid grid-cols-1 items-center gap-8 rounded-lg border border-white/[0.08] bg-[#131614] p-6 md:grid-cols-12 md:p-8"
          >
            <div
              className={`aspect-[4/3] overflow-hidden rounded-md bg-[#0E100E] md:col-span-5 ${
                idx % 2 === 1 ? 'md:order-2' : ''
              }`}
            >
              <KitArtwork
                src={item.images[0]}
                svgVisual={item.svgVisual}
                alt={`${item.clubOrNation} ${item.name}`}
              />
            </div>

            <div className="md:col-span-7">
              <span className="font-mono text-2xl font-bold text-[#A8E6C1]">
                {item.historyEra || item.season}
              </span>
              <h2 className="font-display mt-1 text-4xl font-medium text-[#F6F2E9]">
                {item.clubOrNation} — {item.name}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#C8CFCB]">
                {item.historyStory || item.description}
              </p>
              <p className="mt-3 text-xs text-[#8C938E]">{item.fabricNotes}</p>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <span className="font-mono text-xl font-semibold tabular-nums text-[#F6F2E9]">
                  {formatBDT(item.basePriceBDT)}
                </span>
                <button
                  type="button"
                  data-tursa-btn="shopNow"
                  onClick={() => onOpenProduct(item.slug)}
                  className="tursa-btn-gold inline-flex h-10 items-center gap-2 px-5 text-xs font-semibold uppercase tracking-[0.08em]"
                >
                  <span>View Archive Kit</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
