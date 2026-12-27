import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { InfoPage, RouteView, SiteSettings } from '../types.ts';
import { buildWhatsappUrl, isSafeHttpUrl } from '../lib/pricing.ts';

interface FooterProps {
  settings: SiteSettings;
  infoPages: InfoPage[];
  onNavigate: (view: RouteView, slug?: string) => void;
}

export function Footer({ settings, infoPages, onNavigate }: FooterProps) {
  const waHref = buildWhatsappUrl(
    settings.whatsappConfig?.number || settings.whatsappNumber,
    settings.whatsappConfig?.welcomeMessage || 'Hello TURSA SPORTS! I have a question about a jersey order.',
  );

  const footerPages = infoPages.filter((p) => p.published && p.showInFooter);
  const social = settings.socialConfig;
  const socialLinks = [
    { label: 'Facebook', url: social?.facebookUrl || settings.facebookUrl },
    { label: 'Instagram', url: social?.instagramUrl || settings.instagramUrl },
    { label: 'TikTok', url: social?.tiktokUrl },
    { label: 'YouTube', url: social?.youtubeUrl },
  ].filter((s) => isSafeHttpUrl(s.url));

  return (
    <footer
      data-tursa-section="footer"
      className="border-t border-[#38342F] bg-[#0D0D0D] text-[#AAA49A] md:pb-0"
      style={{ paddingBottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 md:py-16 lg:px-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <div className="font-display text-2xl font-medium uppercase tracking-[0.22em] text-[#E9E2D5]">
              {settings.brandName}
            </div>
            <p className="tursa-eyebrow mt-2 text-[10px] text-[#B9A98B]">
              {settings.slogan}
            </p>
            <p className="mt-4 max-w-sm text-[13px] leading-[1.7] text-[#AAA49A]">
              {settings.footerTagline ||
                'Affordable, match-grade football jerseys, heritage retro kits, customized university teamwear, and reliable wholesale supply across Bangladesh.'}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 tursa-btn-radius border border-white/[0.14] bg-[#121210] px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#F6F2E9] transition-colors hover:border-[var(--tursa-accent)]"
              >
                <MessageCircle className="h-3.5 w-3.5" style={{ color: 'var(--tursa-accent)' }} />
                <span>WhatsApp Business</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#9C9890]" />
              </a>
            </div>
            {socialLinks.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-4 text-[11px] uppercase tracking-[0.14em]">
                {socialLinks.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#9C9890] transition-colors hover:text-[#FAF8F3]"
                  >
                    {s.label} ↗
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#FAF8F3]">
              Storefront
            </h3>
            <ul className="mt-4 space-y-2.5 text-[13px]">
              <li>
                <button type="button" onClick={() => onNavigate('shop')} className="hover:text-[#FAF8F3]">
                  All Jerseys
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('offers')} className="hover:text-[#FAF8F3]">
                  Matchday Offers
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('history')} className="hover:text-[#FAF8F3]">
                  Jersey History
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('track')} className="hover:text-[#FAF8F3]">
                  Track Order
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('custom')} className="hover:text-[#FAF8F3]">
                  Custom Jerseys
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('wholesale')} className="hover:text-[#FAF8F3]">
                  Wholesale Supply
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#FAF8F3]">
              Information
            </h3>
            <ul className="mt-4 space-y-2.5 text-[13px]">
              {footerPages.slice(0, 7).map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate('page', p.slug)}
                    className="text-left hover:text-[#FAF8F3]"
                  >
                    {p.title}
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => onNavigate('admin')} className="hover:text-[#FAF8F3]">
                  Seller Dashboard
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#FAF8F3]">
              Flagship Studio
            </h3>
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--tursa-accent)' }} />
                <div>
                  <p className="font-medium text-[#F6F2E9]">{settings.mapConfig?.storeName || settings.shopName}</p>
                  <p>{settings.mapConfig?.fullAddress || settings.shopAddress}</p>
                  <p className="mt-1 text-xs text-[#7B827D]">{settings.mapConfig?.openingHours || settings.shopHours}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--tursa-accent)' }} />
                <div>
                  <a
                    href={`tel:${(settings.mapConfig?.phone || settings.shopPhone || '').replace(/[^\d+]/g, '')}`}
                    className="font-mono text-xs text-[#D5DAD6] hover:text-[#FAF8F3] hover:underline"
                  >
                    {settings.mapConfig?.phone || settings.shopPhone}
                  </a>
                  <p className="mt-0.5 text-xs text-[#AAA49A]">
                    Feel free to call us anytime if you need assistance.
                  </p>
                </div>
              </div>
              {settings.supportEmail && (
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0" style={{ color: 'var(--tursa-accent)' }} />
                  <span className="text-xs text-[#D5DAD6]">{settings.supportEmail}</span>
                </div>
              )}
              {isSafeHttpUrl(settings.mapConfig?.mapsUrl) && (
                <a
                  href={settings.mapConfig.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold hover:underline"
                  style={{ color: 'var(--tursa-accent)' }}
                >
                  <span>Open in Google Maps</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#38342F] pt-6 text-xs text-[#AAA49A] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {settings.brandName}. All rights reserved.</p>
          <p>{settings.footerBottomNote || 'Inside Dhaka & Nationwide Cash-on-Delivery'}</p>
        </div>
      </div>
    </footer>
  );
}
