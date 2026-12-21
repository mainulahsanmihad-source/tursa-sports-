import { ArrowLeft, Mail, MapPin, Phone } from 'lucide-react';
import type { InfoPage, SiteSettings } from '../types.ts';

interface InfoPageViewProps {
  page: InfoPage;
  allPages: InfoPage[];
  settings: SiteSettings;
  onBack: () => void;
  onOpenPage: (slug: string) => void;
}

export function InfoPageView({
  page,
  allPages,
  settings,
  onBack,
  onOpenPage,
}: InfoPageViewProps) {
  const paragraphs = page.content.split('\n\n').filter(Boolean);

  return (
    <div className="animate-tursa-enter mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-10">
      <button
        type="button"
        onClick={onBack}
        className="mb-8 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#9C9890] hover:text-[#F6F2E9]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Store</span>
      </button>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9C9890]">
            Information
          </p>
          <nav className="mt-4 flex flex-col gap-1">
            {allPages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onOpenPage(p.slug)}
                className={`rounded px-3 py-2 text-left text-sm transition-colors ${
                  p.slug === page.slug
                    ? 'bg-[#A8E6C1]/12 font-semibold text-[#A8E6C1]'
                    : 'text-[#9C9890] hover:bg-white/[0.04] hover:text-[#F6F2E9]'
                }`}
              >
                {p.title}
              </button>
            ))}
          </nav>
        </aside>

        <article className="lg:col-span-9">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A8E6C1]">
            {page.sectionGroup}
          </p>
          <h1 className="font-display mt-2 text-4xl font-medium text-[#F6F2E9] sm:text-5xl">
            {page.title}
          </h1>

          <div className="mt-8 space-y-5 border-t border-white/[0.08] pt-8 text-[15px] leading-relaxed text-[#CFD5D0]">
            {paragraphs.map((block, idx) => (
              <p key={idx} className="whitespace-pre-line">
                {block}
              </p>
            ))}
          </div>

          {page.slug === 'contact' && (
            <div className="mt-10 grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-8 sm:grid-cols-3">
              <div className="rounded-lg border border-white/[0.08] bg-[#131614] p-4">
                <MapPin className="h-4 w-4 text-[#A8E6C1]" />
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-[#9C9890]">Studio</p>
                <p className="mt-1 text-sm text-[#F6F2E9]">{settings.mapConfig.fullAddress}</p>
              </div>
              <div className="rounded-lg border border-white/[0.08] bg-[#131614] p-4">
                <Phone className="h-4 w-4 text-[#A8E6C1]" />
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-[#9C9890]">Phone</p>
                <p className="mt-1 font-mono text-sm text-[#F6F2E9]">{settings.mapConfig.phone}</p>
              </div>
              <div className="rounded-lg border border-white/[0.08] bg-[#131614] p-4">
                <Mail className="h-4 w-4 text-[#A8E6C1]" />
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-[#9C9890]">Email</p>
                <p className="mt-1 text-sm text-[#F6F2E9]">{settings.supportEmail || 'hello@tursasports.com'}</p>
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
