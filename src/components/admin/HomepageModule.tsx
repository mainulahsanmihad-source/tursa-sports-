import { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import type {
  HeroSlide,
  HomepageFeatureCard,
  HomepageSection,
  HomepageSectionType,
  SiteSettings,
} from '../../types.ts';
import { api } from '../../lib/api.ts';
import { INITIAL_FEATURE_CARDS } from '../../data/seed.ts';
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

interface HomepageModuleProps {
  heroSlides: HeroSlide[];
  sections: HomepageSection[];
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}

const SECTION_TYPES: { value: HomepageSectionType; label: string }[] = [
  { value: 'hero', label: 'Hero Slideshow' },
  { value: 'categories', label: 'Featured Categories' },
  { value: 'best_sellers', label: 'Best Sellers' },
  { value: 'latest_arrivals', label: 'Latest Arrivals' },
  { value: 'special_editions', label: 'Special Editions' },
  { value: 'campaigns', label: 'Campaigns & Posters' },
  { value: 'offers', label: 'Live Offers' },
  { value: 'history', label: 'Jersey History' },
  { value: 'custom_jersey', label: 'Custom Jersey Promo' },
  { value: 'wholesale', label: 'Wholesale Promo' },
  { value: 'social_feed', label: 'Social Feed' },
  { value: 'reviews', label: 'Customer Reviews' },
  { value: 'brand_story', label: 'Brand Story' },
  { value: 'location', label: 'Store Location & Map' },
  { value: 'custom_banner', label: 'Custom Promo Banner' },
];

export function HomepageModule({
  heroSlides,
  sections,
  settings,
  onRefresh,
  notify,
}: HomepageModuleProps) {
  const [editingSlide, setEditingSlide] = useState<Partial<HeroSlide> | null>(null);
  const [localSections, setLocalSections] = useState<HomepageSection[]>(sections);
  const [slideshow, setSlideshow] = useState(settings.slideshow);
  const [featureCards, setFeatureCards] = useState<HomepageFeatureCard[]>(() =>
    Array.isArray(settings.featureCards) && settings.featureCards.length > 0
      ? settings.featureCards
      : INITIAL_FEATURE_CARDS,
  );
  const [busy, setBusy] = useState(false);

  const saveFeatureCards = async () => {
    setBusy(true);
    try {
      await api.saveSettings({ featureCards });
      await onRefresh();
      notify('Homepage feature cards saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save feature cards.', true);
    } finally {
      setBusy(false);
    }
  };

  const saveSlideshow = async () => {
    setBusy(true);
    try {
      await api.saveSettings({ slideshow });
      await onRefresh();
      notify('Slideshow settings saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlide) return;
    setBusy(true);
    try {
      await api.saveHeroSlide(editingSlide);
      setEditingSlide(null);
      await onRefresh();
      notify('Hero banner saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save banner.', true);
    } finally {
      setBusy(false);
    }
  };

  const moveSlide = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= heroSlides.length) return;
    const a = heroSlides[idx];
    const b = heroSlides[target];
    try {
      await api.saveHeroSlide({ ...a, order: b.order });
      await api.saveHeroSlide({ ...b, order: a.order });
      await onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Reorder failed.', true);
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...localSections];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setLocalSections(next.map((s, i) => ({ ...s, order: i + 1 })));
  };

  const saveSections = async () => {
    setBusy(true);
    try {
      const res = await api.saveHomepageSections(localSections);
      setLocalSections(res.homepageSections);
      await onRefresh();
      notify('Homepage section order & visibility published.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save sections.', true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Slideshow Behavior */}
      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Hero Slideshow Settings</h3>
            <p className="text-xs text-[#9C9890]">
              Storefront flow: Announcement → Header → Hero Slider → Trust Strip → Goal Rush Offer Banner → 4 Visual Feature Cards → Shop Catalog → Footer.
            </p>
          </div>
          <button type="button" onClick={saveSlideshow} disabled={busy} className={btnPrimaryCls}>
            Save Slideshow
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <ToggleRow
            label="Auto-Play"
            checked={slideshow.autoPlay}
            onChange={(v) => setSlideshow({ ...slideshow, autoPlay: v })}
          />
          <ToggleRow
            label="Show Arrows"
            checked={slideshow.showArrows}
            onChange={(v) => setSlideshow({ ...slideshow, showArrows: v })}
          />
          <ToggleRow
            label="Show Indicators"
            checked={slideshow.showIndicators}
            onChange={(v) => setSlideshow({ ...slideshow, showIndicators: v })}
          />
          <ToggleRow
            label="Auto-Include Active Offers"
            description="Show live scheduled offers inside the hero slideshow"
            checked={slideshow.showActiveOffersInHero !== false}
            onChange={(v) => setSlideshow({ ...slideshow, showActiveOffersInHero: v })}
          />
          <Field label="Interval (ms)">
            <input
              type="number"
              min={2500}
              max={15000}
              step={500}
              value={slideshow.intervalMs}
              onChange={(e) => setSlideshow({ ...slideshow, intervalMs: Number(e.target.value) })}
              className={inputCls}
            />
          </Field>
        </div>
      </div>

      {/* Hero Banners List */}
      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Hero Banners ({heroSlides.length})</h3>
            <p className="text-xs text-[#9C9890]">Desktop & mobile banners, optional videos, scheduling, and countdowns.</p>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditingSlide({
                eyebrow: 'NEW DROP',
                title: '',
                subtitle: '',
                desktopImageUrl: '',
                mobileImageUrl: '',
                ctaLabel: 'Shop Now',
                ctaDestination: '#/shop',
                enabled: true,
                clickableBanner: false,
                transitionEffect: 'fade',
                order: heroSlides.length + 1,
              })
            }
            className={btnPrimaryCls}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Banner</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {heroSlides.map((s, idx) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center gap-3 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3"
            >
              {s.desktopImageUrl && (
                <img src={s.desktopImageUrl} alt={s.title} className="h-12 w-20 rounded object-cover" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#F6F2E9]">{s.title}</p>
                <p className="truncate text-xs text-[#9C9890]">
                  {s.ctaLabel} → {s.ctaDestination} · {s.transitionEffect}
                  {!s.enabled ? ' · HIDDEN' : ''}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => moveSlide(idx, -1)} className={btnSecondaryCls} aria-label="Move up">
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => moveSlide(idx, 1)} className={btnSecondaryCls} aria-label="Move down">
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => setEditingSlide(s)} className={btnSecondaryCls}>
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await api.deleteHeroSlide(s.id);
                    await onRefresh();
                    notify('Hero banner removed.');
                  }}
                  className={btnDangerCls}
                  aria-label="Delete banner"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {editingSlide && (
          <form onSubmit={handleSaveSlide} className="mt-5 space-y-4 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-5">
            <h4 className="text-sm font-semibold text-[#A8E6C1]">
              {editingSlide.id ? 'Edit Hero Banner' : 'New Hero Banner'}
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Eyebrow">
                <input
                  type="text"
                  value={editingSlide.eyebrow || ''}
                  onChange={(e) => setEditingSlide({ ...editingSlide, eyebrow: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Heading *">
                <input
                  required
                  type="text"
                  value={editingSlide.title || ''}
                  onChange={(e) => setEditingSlide({ ...editingSlide, title: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="CTA Button Label">
                <input
                  type="text"
                  value={editingSlide.ctaLabel || ''}
                  onChange={(e) => setEditingSlide({ ...editingSlide, ctaLabel: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="CTA Destination" hint="e.g. #/shop, #/offers, #/campaign/heritage-vault, or https://...">
                <input
                  type="text"
                  value={editingSlide.ctaDestination || ''}
                  onChange={(e) => setEditingSlide({ ...editingSlide, ctaDestination: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Desktop Banner Image">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingSlide.desktopImageUrl || ''}
                    onChange={(e) => setEditingSlide({ ...editingSlide, desktopImageUrl: e.target.value })}
                    className={inputCls}
                  />
                  <MediaUploader
                    label="Upload"
                    onUploaded={(url) => setEditingSlide({ ...editingSlide, desktopImageUrl: url })}
                    onError={(m) => notify(m, true)}
                  />
                </div>
              </Field>
              <Field label="Mobile Banner Image (Optional)">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingSlide.mobileImageUrl || ''}
                    onChange={(e) => setEditingSlide({ ...editingSlide, mobileImageUrl: e.target.value })}
                    className={inputCls}
                  />
                  <MediaUploader
                    label="Upload"
                    onUploaded={(url) => setEditingSlide({ ...editingSlide, mobileImageUrl: url })}
                    onError={(m) => notify(m, true)}
                  />
                </div>
              </Field>
              <Field label="Banner Video URL (Optional MP4/WebM)">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingSlide.videoUrl || ''}
                    onChange={(e) => setEditingSlide({ ...editingSlide, videoUrl: e.target.value })}
                    className={inputCls}
                  />
                  <MediaUploader
                    label="Video"
                    allowVideo
                    onUploaded={(url) => setEditingSlide({ ...editingSlide, videoUrl: url })}
                    onError={(m) => notify(m, true)}
                  />
                </div>
              </Field>
              <Field label="Transition Effect">
                <select
                  value={editingSlide.transitionEffect || 'fade'}
                  onChange={(e) =>
                    setEditingSlide({ ...editingSlide, transitionEffect: e.target.value as HeroSlide['transitionEffect'] })
                  }
                  className={inputCls}
                >
                  <option value="fade">Fade</option>
                  <option value="slide">Slide</option>
                  <option value="zoom">Zoom</option>
                </select>
              </Field>
              <Field label="Countdown End (Optional ISO / Date)">
                <input
                  type="datetime-local"
                  value={editingSlide.countdownEnd ? editingSlide.countdownEnd.slice(0, 16) : ''}
                  onChange={(e) =>
                    setEditingSlide({
                      ...editingSlide,
                      countdownEnd: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                    })
                  }
                  className={inputCls}
                />
              </Field>
              <Field label="Schedule Start / End (Optional)">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={editingSlide.scheduledStart ? editingSlide.scheduledStart.slice(0, 10) : ''}
                    onChange={(e) =>
                      setEditingSlide({
                        ...editingSlide,
                        scheduledStart: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                      })
                    }
                    className={inputCls}
                  />
                  <input
                    type="date"
                    value={editingSlide.scheduledEnd ? editingSlide.scheduledEnd.slice(0, 10) : ''}
                    onChange={(e) =>
                      setEditingSlide({
                        ...editingSlide,
                        scheduledEnd: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                      })
                    }
                    className={inputCls}
                  />
                </div>
              </Field>
              <Field label="Featured Callout Label">
                <input
                  type="text"
                  value={editingSlide.featuredLabel || ''}
                  onChange={(e) => setEditingSlide({ ...editingSlide, featuredLabel: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Featured Price Label">
                <input
                  type="text"
                  value={editingSlide.featuredPriceText || ''}
                  onChange={(e) => setEditingSlide({ ...editingSlide, featuredPriceText: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>
            <Field label="Subtitle">
              <textarea
                rows={2}
                value={editingSlide.subtitle || ''}
                onChange={(e) => setEditingSlide({ ...editingSlide, subtitle: e.target.value })}
                className={textareaCls}
              />
            </Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ToggleRow
                label="Slide Enabled"
                checked={editingSlide.enabled !== false}
                onChange={(v) => setEditingSlide({ ...editingSlide, enabled: v })}
              />
              <ToggleRow
                label="Make Full Banner Clickable"
                checked={Boolean(editingSlide.clickableBanner)}
                onChange={(v) => setEditingSlide({ ...editingSlide, clickableBanner: v })}
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={busy} className={btnPrimaryCls}>Save Banner</button>
              <button type="button" onClick={() => setEditingSlide(null)} className={btnSecondaryCls}>Cancel</button>
            </div>
          </form>
        )}
      </div>

      {/* Homepage Sections Editor */}
      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Homepage Sections</h3>
            <p className="text-xs text-[#9C9890]">Add custom promo banners, edit titles, hide/show, and reorder sections live.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                setLocalSections((prev) => [
                  ...prev,
                  {
                    id: `sec-custom-${Date.now()}`,
                    type: 'custom_banner',
                    eyebrow: 'PROMO',
                    title: 'New Promotional Banner',
                    bodyText: 'Edit this banner copy and destination directly from the dashboard.',
                    ctaLabel: 'Explore Now',
                    ctaDestination: '#/shop',
                    enabled: true,
                    order: prev.length + 1,
                  },
                ])
              }
              className={btnSecondaryCls}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Custom Section</span>
            </button>
            <button type="button" onClick={saveSections} disabled={busy} className={btnPrimaryCls}>
              Publish Section Layout
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {localSections.map((sec, idx) => (
            <div
              key={sec.id}
              className="space-y-2 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-6 font-mono text-xs text-[#747B76]">#{idx + 1}</span>
                <select
                  value={sec.type}
                  onChange={(e) =>
                    setLocalSections((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, type: e.target.value as HomepageSectionType } : x)),
                    )
                  }
                  className="h-8 rounded border border-white/[0.12] bg-[#121412] px-2 text-xs text-[#D8DDD9]"
                >
                  {SECTION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={sec.title}
                  onChange={(e) =>
                    setLocalSections((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)),
                    )
                  }
                  className="h-8 min-w-[160px] flex-1 rounded border border-white/[0.12] bg-[#121412] px-2.5 text-xs text-[#F6F2E9]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setLocalSections((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, enabled: !x.enabled } : x)),
                    )
                  }
                  className={btnSecondaryCls}
                  title={sec.enabled ? 'Hide section' : 'Show section'}
                >
                  {sec.enabled ? <Eye className="h-3.5 w-3.5 text-[#A8E6C1]" /> : <EyeOff className="h-3.5 w-3.5 text-[#747B76]" />}
                </button>
                <button type="button" onClick={() => moveSection(idx, -1)} className={btnSecondaryCls} aria-label="Move up">
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => moveSection(idx, 1)} className={btnSecondaryCls} aria-label="Move down">
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLocalSections((prev) => prev.filter((_, i) => i !== idx))}
                  className={btnDangerCls}
                  aria-label="Remove section"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              {sec.type === 'custom_banner' && (
                <div className="grid grid-cols-1 gap-2 pl-8 sm:grid-cols-4">
                  <input
                    placeholder="Banner body text"
                    value={sec.bodyText || ''}
                    onChange={(e) =>
                      setLocalSections((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, bodyText: e.target.value } : x)),
                      )
                    }
                    className="h-8 rounded border border-white/[0.1] bg-[#121412] px-2 text-xs text-[#D8DDD9] sm:col-span-2"
                  />
                  <input
                    placeholder="CTA Label"
                    value={sec.ctaLabel || ''}
                    onChange={(e) =>
                      setLocalSections((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, ctaLabel: e.target.value } : x)),
                      )
                    }
                    className="h-8 rounded border border-white/[0.1] bg-[#121412] px-2 text-xs text-[#D8DDD9]"
                  />
                  <input
                    placeholder="#/shop"
                    value={sec.ctaDestination || ''}
                    onChange={(e) =>
                      setLocalSections((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, ctaDestination: e.target.value } : x)),
                      )
                    }
                    className="h-8 rounded border border-white/[0.1] bg-[#121412] px-2 text-xs text-[#D8DDD9]"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Homepage 4 Editorial Feature Cards */}
      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">
              Homepage Feature Cards (4)
            </h3>
            <p className="text-xs text-[#9C9890]">
              Upload imagery and edit headings, descriptions, and destinations for Jersey History, Special Edition, Custom Jersey, and Gift Box.
            </p>
          </div>
          <button type="button" onClick={saveFeatureCards} disabled={busy} className={btnPrimaryCls}>
            Save Feature Cards
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {featureCards.map((card, idx) => (
            <div
              key={card.id}
              className="space-y-3 rounded-md border border-[#38342F] bg-[#171717] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B9A98B]">
                  Card {idx + 1}
                </span>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#AAA49A]">
                  <input
                    type="checkbox"
                    checked={card.enabled}
                    onChange={(e) =>
                      setFeatureCards((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, enabled: e.target.checked } : c)),
                      )
                    }
                  />
                  <span>Visible</span>
                </label>
              </div>
              <Field label="Heading">
                <input
                  type="text"
                  value={card.title}
                  onChange={(e) =>
                    setFeatureCards((prev) =>
                      prev.map((c, i) => (i === idx ? { ...c, title: e.target.value } : c)),
                    )
                  }
                  className={inputCls}
                />
              </Field>
              <Field label="Description">
                <input
                  type="text"
                  value={card.subtitle}
                  onChange={(e) =>
                    setFeatureCards((prev) =>
                      prev.map((c, i) => (i === idx ? { ...c, subtitle: e.target.value } : c)),
                    )
                  }
                  className={inputCls}
                />
              </Field>
              <Field label="Destination Route">
                <input
                  type="text"
                  value={card.destination}
                  placeholder="#/history"
                  onChange={(e) =>
                    setFeatureCards((prev) =>
                      prev.map((c, i) => (i === idx ? { ...c, destination: e.target.value } : c)),
                    )
                  }
                  className={inputCls}
                />
              </Field>
              <Field label="Card Image URL">
                <div className="space-y-2">
                  <input
                    type="text"
                    value={card.imageUrl}
                    onChange={(e) =>
                      setFeatureCards((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, imageUrl: e.target.value } : c)),
                      )
                    }
                    className={inputCls}
                  />
                  <MediaUploader
                    label="Upload Card Image"
                    onUploaded={(url) =>
                      setFeatureCards((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, imageUrl: url } : c)),
                      )
                    }
                    onError={(msg) => notify(msg, true)}
                  />
                </div>
              </Field>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
