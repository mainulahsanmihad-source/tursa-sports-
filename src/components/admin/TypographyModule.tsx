import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Monitor,
  RotateCcw,
  Save,
  Smartphone,
  Type,
} from 'lucide-react';
import type {
  AltSerifFont,
  EditorialBodyFont,
  EditorialHeadingFont,
  EditorialPromoFont,
  SiteSettings,
  TypographySettings,
  TypographyViewportScale,
} from '../../types.ts';
import { api } from '../../lib/api.ts';
import {
  applyThemeToDocument,
  DEFAULT_TYPOGRAPHY,
  FONT_STACKS,
  resolveTypography,
} from '../../lib/theme.ts';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  cardCls,
  Field,
  inputCls,
  ToggleRow,
} from './ui.tsx';

const HEADING_FONT_OPTIONS: EditorialHeadingFont[] = [
  'Cormorant Garamond',
  'Playfair Display',
  'Libre Baskerville',
  'Barlow Condensed',
  'Plus Jakarta Sans',
  'Space Grotesk',
  'Oswald',
];

const PROMO_FONT_OPTIONS: EditorialPromoFont[] = [
  'Playfair Display',
  'Cormorant Garamond',
  'Libre Baskerville',
  'Montserrat',
  'Plus Jakarta Sans',
];

const BODY_FONT_OPTIONS: EditorialBodyFont[] = [
  'Montserrat',
  'Plus Jakarta Sans',
  'Inter',
  'DM Sans',
  'System',
];

const ALT_SERIF_OPTIONS: AltSerifFont[] = [
  'Libre Baskerville',
  'Cormorant Garamond',
  'Playfair Display',
];

const PALETTE_PRESETS = [
  {
    name: 'Noir & Champagne',
    headingColor: '#FAF8F3',
    bodyColor: '#F6F2E9',
    mutedColor: '#9C9890',
    accent: '#C5A96A',
    bg: '#0A0A0A',
  },
  {
    name: 'Soft Ivory Atelier',
    headingColor: '#FFFFFF',
    bodyColor: '#EDE8DC',
    mutedColor: '#A7A196',
    accent: '#D4BC82',
    bg: '#100F0D',
  },
  {
    name: 'Monochrome Silver',
    headingColor: '#F8F7F4',
    bodyColor: '#E4E2DD',
    mutedColor: '#9A9893',
    accent: '#C8C5BE',
    bg: '#0B0B0B',
  },
];

export function TypographySettingsModule({
  settings,
  onRefresh,
  notify,
}: {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [typo, setTypo] = useState<TypographySettings>(() =>
    resolveTypography(settings.theme),
  );
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewLive, setPreviewLive] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    setTypo(resolveTypography(settings.theme));
  }, [settings.theme]);

  const update = (patch: Partial<TypographySettings>) => {
    const next: TypographySettings = { ...typo, ...patch };
    setTypo(next);
    if (previewLive) applyThemeToDocument(settings.theme, next);
  };

  const updateScale = (
    target: 'desktop' | 'mobile',
    patch: Partial<TypographyViewportScale>,
  ) => {
    const next: TypographySettings = {
      ...typo,
      [target]: { ...typo[target], ...patch },
    };
    setTypo(next);
    if (previewLive) applyThemeToDocument(settings.theme, next);
  };

  const activeScale = typo[device];
  const hasDraft = Boolean(settings.typographyDraft);

  const handleToggleLivePreview = () => {
    const next = !previewLive;
    setPreviewLive(next);
    applyThemeToDocument(settings.theme, next ? typo : resolveTypography(settings.theme));
  };

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    try {
      await api.saveSettings({
        typographyDraft: { ...typo, updatedAt: new Date().toISOString() },
      });
      await onRefresh();
      notify('Typography draft saved (not yet published to visitors).');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save draft.', true);
    } finally {
      setSavingDraft(false);
    }
  };

  const handleLoadDraft = () => {
    if (!settings.typographyDraft) return;
    const loaded = resolveTypography({
      ...settings.theme,
      typography: settings.typographyDraft,
    });
    setTypo(loaded);
    if (previewLive) applyThemeToDocument(settings.theme, loaded);
    notify('Loaded saved typography draft into editor.');
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const publishedTypo: TypographySettings = {
        ...typo,
        updatedAt: new Date().toISOString(),
      };
      await api.saveSettings({
        theme: {
          ...settings.theme,
          displayFont: publishedTypo.primaryHeadingFont,
          bodyFont: publishedTypo.bodyFont,
          textColor: publishedTypo.bodyColor,
          mutedTextColor: publishedTypo.mutedColor,
          typography: publishedTypo,
        },
        typographyDraft: null,
      });
      applyThemeToDocument(
        {
          ...settings.theme,
          displayFont: publishedTypo.primaryHeadingFont,
          bodyFont: publishedTypo.bodyFont,
          textColor: publishedTypo.bodyColor,
          mutedTextColor: publishedTypo.mutedColor,
          typography: publishedTypo,
        },
        publishedTypo,
      );
      setPreviewLive(false);
      await onRefresh();
      notify('Typography published across the entire website.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Publish failed.', true);
    } finally {
      setPublishing(false);
    }
  };

  const handleResetDefault = () => {
    const def: TypographySettings = {
      ...DEFAULT_TYPOGRAPHY,
      desktop: { ...DEFAULT_TYPOGRAPHY.desktop },
      mobile: { ...DEFAULT_TYPOGRAPHY.mobile },
    };
    setTypo(def);
    if (previewLive) applyThemeToDocument(settings.theme, def);
    notify('Reset editor to default TURSA SPORTS luxury typography. Click Publish to apply live.');
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Type className="h-5 w-5 text-[#C5A96A]" />
              <h3 className="font-display text-2xl font-medium text-[#FAF8F3]">
                Typography Settings
              </h3>
            </div>
            <p className="max-w-2xl text-xs text-[#9C9890]">
              Control your luxury editorial font hierarchy, colors, weights, line heights, and
              letter spacing separately for desktop and mobile. Save drafts or preview before
              publishing.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleToggleLivePreview}
              className={`${btnSecondaryCls} min-h-[40px]`}
            >
              <Eye className="h-3.5 w-3.5 text-[#C5A96A]" />
              <span>{previewLive ? 'Exit Live Preview' : 'Preview Live'}</span>
            </button>
            <button
              type="button"
              onClick={handleResetDefault}
              className={`${btnSecondaryCls} min-h-[40px]`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Default</span>
            </button>
            <button
              type="button"
              disabled={savingDraft}
              onClick={handleSaveDraft}
              className={`${btnSecondaryCls} min-h-[40px]`}
            >
              <Save className="h-3.5 w-3.5" />
              <span>{savingDraft ? 'Saving...' : 'Save Draft'}</span>
            </button>
            <button
              type="button"
              disabled={publishing}
              onClick={handlePublish}
              className={`${btnPrimaryCls} min-h-[40px]`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{publishing ? 'Publishing...' : 'Publish Changes'}</span>
            </button>
          </div>
        </div>

        {hasDraft && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-[#C5A96A]/35 bg-[#C5A96A]/10 px-3.5 py-2.5 text-xs text-[#F6F2E9]">
            <span>
              You have an unpublished typography draft
              {settings.typographyDraft?.updatedAt
                ? ` saved ${settings.typographyDraft.updatedAt.slice(0, 16).replace('T', ' ')}`
                : ''}.
            </span>
            <button
              type="button"
              onClick={handleLoadDraft}
              className="font-semibold text-[#C5A96A] hover:underline"
            >
              Load Saved Draft
            </button>
          </div>
        )}
      </div>

      {/* Main Editor + Live Preview Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-6">
          {/* Font Family Selectors */}
          <div className={cardCls}>
            <h4 className="font-display text-lg font-medium text-[#FAF8F3]">Font Families</h4>
            <p className="mt-0.5 text-xs text-[#9C9890]">
              All editorial fonts are loaded with Google Fonts and tuned serif/sans fallbacks.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field
                label="Primary Heading Font (Hero)"
                hint="Default: Cormorant Garamond"
              >
                <select
                  value={typo.primaryHeadingFont}
                  onChange={(e) =>
                    update({ primaryHeadingFont: e.target.value as EditorialHeadingFont })
                  }
                  className={inputCls}
                >
                  {HEADING_FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Promotional & Section Font"
                hint="Default: Playfair Display"
              >
                <select
                  value={typo.promoHeadingFont}
                  onChange={(e) =>
                    update({ promoHeadingFont: e.target.value as EditorialPromoFont })
                  }
                  className={inputCls}
                >
                  {PROMO_FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Body, Nav & Product Font"
                hint="Default: Montserrat"
              >
                <select
                  value={typo.bodyFont}
                  onChange={(e) => update({ bodyFont: e.target.value as EditorialBodyFont })}
                  className={inputCls}
                >
                  {BODY_FONT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Alternative Serif Font"
                hint="Default: Libre Baskerville"
              >
                <select
                  value={typo.altSerifFont}
                  onChange={(e) => update({ altSerifFont: e.target.value as AltSerifFont })}
                  className={inputCls}
                >
                  {ALT_SERIF_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="mt-4">
              <ToggleRow
                label="Uppercase Editorial Eyebrows"
                description="Apply wide uppercase styling to hero eyebrows and collection labels."
                checked={typo.editorialUppercaseEyebrows}
                onChange={(v) => update({ editorialUppercaseEyebrows: v })}
              />
            </div>
          </div>

          {/* Colors */}
          <div className={cardCls}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-lg font-medium text-[#FAF8F3]">Text Color Palette</h4>
              <div className="flex flex-wrap gap-1.5">
                {PALETTE_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      update({
                        headingColor: preset.headingColor,
                        bodyColor: preset.bodyColor,
                        mutedColor: preset.mutedColor,
                      })
                    }
                    className="rounded border border-white/[0.12] bg-[#0B0B0A] px-2.5 py-1 text-[10.5px] font-medium text-[#D8D3C8] hover:border-[#C5A96A]"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {([
                ['headingColor', 'Heading Text'],
                ['bodyColor', 'Body Text'],
                ['mutedColor', 'Muted Text'],
              ] as const).map(([key, label]) => (
                <Field key={key} label={label}>
                  <div className="flex items-center gap-2 rounded-md border border-white/[0.12] bg-[#0B0B0A] px-2 py-1">
                    <input
                      type="color"
                      value={typo[key]}
                      onChange={(e) => update({ [key]: e.target.value })}
                      className="h-7 w-9 cursor-pointer bg-transparent"
                    />
                    <input
                      value={typo[key]}
                      onChange={(e) => update({ [key]: e.target.value })}
                      className="w-full bg-transparent font-mono text-xs text-[#F6F2E9] focus:outline-none"
                    />
                  </div>
                </Field>
              ))}
            </div>
          </div>

          {/* Separate Desktop & Mobile Scale Controls */}
          <div className={cardCls}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-lg font-medium text-[#FAF8F3]">
                Size, Weight & Spacing
              </h4>
              <div className="flex rounded-md border border-white/[0.12] bg-[#0B0B0A] p-0.5">
                <button
                  type="button"
                  onClick={() => setDevice('desktop')}
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${
                    device === 'desktop'
                      ? 'bg-[#C5A96A] text-[#0A0A0A]'
                      : 'text-[#9C9890] hover:text-[#FAF8F3]'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDevice('mobile')}
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${
                    device === 'mobile'
                      ? 'bg-[#C5A96A] text-[#0A0A0A]'
                      : 'text-[#9C9890] hover:text-[#FAF8F3]'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Mobile</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label={`Hero Headline Size (${activeScale.heroSizeRem} rem)`}>
                <input
                  type="range"
                  min={device === 'mobile' ? 1.8 : 2.5}
                  max={device === 'mobile' ? 3.5 : 6}
                  step={0.1}
                  value={activeScale.heroSizeRem}
                  onChange={(e) =>
                    updateScale(device, { heroSizeRem: Number(e.target.value) })
                  }
                  className="w-full accent-[#C5A96A]"
                />
              </Field>
              <Field label={`Section Heading Size (${activeScale.sectionSizeRem} rem)`}>
                <input
                  type="range"
                  min={device === 'mobile' ? 1.3 : 1.75}
                  max={device === 'mobile' ? 2.6 : 4}
                  step={0.05}
                  value={activeScale.sectionSizeRem}
                  onChange={(e) =>
                    updateScale(device, { sectionSizeRem: Number(e.target.value) })
                  }
                  className="w-full accent-[#C5A96A]"
                />
              </Field>
              <Field label={`Body Size (${activeScale.bodySizePx} px)`}>
                <input
                  type="range"
                  min={12.5}
                  max={18}
                  step={0.5}
                  value={activeScale.bodySizePx}
                  onChange={(e) =>
                    updateScale(device, { bodySizePx: Number(e.target.value) })
                  }
                  className="w-full accent-[#C5A96A]"
                />
              </Field>
              <Field label="Heading Weight">
                <select
                  value={activeScale.headingWeight}
                  onChange={(e) =>
                    updateScale(device, {
                      headingWeight: Number(e.target.value) as TypographyViewportScale['headingWeight'],
                    })
                  }
                  className={inputCls}
                >
                  <option value={400}>Regular (400)</option>
                  <option value={500}>Medium Editorial (500)</option>
                  <option value={600}>SemiBold (600)</option>
                  <option value={700}>Bold (700)</option>
                </select>
              </Field>
              <Field label="Body Weight">
                <select
                  value={activeScale.bodyWeight}
                  onChange={(e) =>
                    updateScale(device, {
                      bodyWeight: Number(e.target.value) as TypographyViewportScale['bodyWeight'],
                    })
                  }
                  className={inputCls}
                >
                  <option value={300}>Light (300)</option>
                  <option value={400}>Regular (400)</option>
                  <option value={500}>Medium (500)</option>
                  <option value={600}>SemiBold (600)</option>
                </select>
              </Field>
              <Field label={`Heading Line Height (${activeScale.headingLineHeight})`}>
                <input
                  type="range"
                  min={0.92}
                  max={1.4}
                  step={0.02}
                  value={activeScale.headingLineHeight}
                  onChange={(e) =>
                    updateScale(device, { headingLineHeight: Number(e.target.value) })
                  }
                  className="w-full accent-[#C5A96A]"
                />
              </Field>
              <Field label={`Body Line Height (${activeScale.bodyLineHeight})`}>
                <input
                  type="range"
                  min={1.35}
                  max={2}
                  step={0.05}
                  value={activeScale.bodyLineHeight}
                  onChange={(e) =>
                    updateScale(device, { bodyLineHeight: Number(e.target.value) })
                  }
                  className="w-full accent-[#C5A96A]"
                />
              </Field>
              <Field label={`Heading Letter Spacing (${activeScale.headingLetterSpacingEm} em)`}>
                <input
                  type="range"
                  min={-0.04}
                  max={0.14}
                  step={0.005}
                  value={activeScale.headingLetterSpacingEm}
                  onChange={(e) =>
                    updateScale(device, { headingLetterSpacingEm: Number(e.target.value) })
                  }
                  className="w-full accent-[#C5A96A]"
                />
              </Field>
              <Field label={`Body Letter Spacing (${activeScale.bodyLetterSpacingEm} em)`}>
                <input
                  type="range"
                  min={-0.01}
                  max={0.08}
                  step={0.002}
                  value={activeScale.bodyLetterSpacingEm}
                  onChange={(e) =>
                    updateScale(device, { bodyLetterSpacingEm: Number(e.target.value) })
                  }
                  className="w-full accent-[#C5A96A]"
                />
              </Field>
            </div>
          </div>
        </div>

        {/* Live Editorial Specimen Preview */}
        <div className="xl:col-span-6">
          <div className={`${cardCls} sticky top-24`}>
            <div className="mb-4 flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C5A96A]">
                Editorial Preview ({device === 'mobile' ? '375px Mobile' : 'Desktop'})
              </p>
              <span className="text-[11px] text-[#9C9890]">
                {typo.primaryHeadingFont} / {typo.bodyFont}
              </span>
            </div>

            <div
              className={`mx-auto overflow-hidden border border-white/[0.12] bg-[#0A0A0A] transition-all ${
                device === 'mobile' ? 'max-w-[375px]' : 'w-full'
              }`}
            >
              {/* Mock Editorial Header */}
              <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
                <span
                  className="text-sm uppercase tracking-[0.22em]"
                  style={{
                    fontFamily: FONT_STACKS[typo.promoHeadingFont],
                    color: typo.headingColor,
                    fontWeight: 500,
                  }}
                >
                  {settings.brandName || 'TURSA SPORTS'}
                </span>
                <span
                  className="text-[10px] uppercase tracking-[0.16em]"
                  style={{ fontFamily: FONT_STACKS[typo.bodyFont], color: typo.mutedColor }}
                >
                  Shop · Offers
                </span>
              </div>

              {/* Mock Hero Section */}
              <div className="space-y-4 px-5 py-8 sm:px-7">
                <p
                  className="text-[10px] font-medium tracking-[0.26em]"
                  style={{
                    fontFamily: FONT_STACKS[typo.bodyFont],
                    color: settings.theme.accentColor || '#C5A96A',
                    textTransform: typo.editorialUppercaseEyebrows ? 'uppercase' : 'none',
                  }}
                >
                  {settings.slogan || 'The Fabric of Football Allegiance'}
                </p>

                <h4
                  style={{
                    fontFamily: FONT_STACKS[typo.primaryHeadingFont],
                    color: typo.headingColor,
                    fontSize: `${activeScale.heroSizeRem}rem`,
                    fontWeight: activeScale.headingWeight,
                    lineHeight: activeScale.headingLineHeight,
                    letterSpacing: `${activeScale.headingLetterSpacingEm}em`,
                  }}
                >
                  Heritage Kits for the Modern Game.
                </h4>

                <p
                  style={{
                    fontFamily: FONT_STACKS[typo.bodyFont],
                    color: typo.mutedColor,
                    fontSize: `${activeScale.bodySizePx}px`,
                    fontWeight: activeScale.bodyWeight,
                    lineHeight: activeScale.bodyLineHeight,
                    letterSpacing: `${activeScale.bodyLetterSpacingEm}em`,
                  }}
                >
                  Tailored silhouettes, breathable matchday weaves, and curated collector
                  editions delivered across Bangladesh.
                </p>

                {/* Thin Hairline Countdown Specimen */}
                <div className="inline-flex border border-[#C5A96A]/45 bg-[#121210]">
                  {[
                    ['03', 'Days'],
                    ['14', 'Hrs'],
                    ['28', 'Min'],
                  ].map(([v, u], idx) => (
                    <div
                      key={u}
                      className={`px-3 py-1.5 text-center ${idx > 0 ? 'border-l border-white/[0.12]' : ''}`}
                    >
                      <span
                        className="block text-base tabular-nums leading-none"
                        style={{
                          fontFamily: FONT_STACKS[typo.promoHeadingFont],
                          color: typo.headingColor,
                        }}
                      >
                        {v}
                      </span>
                      <span className="mt-0.5 block text-[8.5px] uppercase tracking-[0.2em] text-[#C5A96A]">
                        {u}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-1">
                  <span
                    className="inline-block bg-[#C5A96A] px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0A0A0A]"
                    style={{ fontFamily: FONT_STACKS[typo.bodyFont] }}
                  >
                    Shop Now
                  </span>
                </div>
              </div>

              {/* Section Heading + Alt Serif Quote + Product Price Specimen */}
              <div className="space-y-4 border-t border-white/[0.08] bg-[#121210] px-5 py-6 sm:px-7">
                <h5
                  style={{
                    fontFamily: FONT_STACKS[typo.promoHeadingFont],
                    color: typo.headingColor,
                    fontSize: `${activeScale.sectionSizeRem}rem`,
                    fontWeight: activeScale.headingWeight,
                    lineHeight: 1.15,
                  }}
                >
                  Matchday Collection
                </h5>
                <blockquote
                  className="text-xs italic leading-relaxed"
                  style={{
                    fontFamily: FONT_STACKS[typo.altSerifFont],
                    color: typo.bodyColor,
                  }}
                >
                  &ldquo;An understated balance of European editorial poise and authentic football
                  craft.&rdquo;
                </blockquote>
                <div className="flex items-center justify-between border-t border-white/[0.08] pt-3.5">
                  <div>
                    <p
                      className="text-[10px] uppercase tracking-[0.16em]"
                      style={{ fontFamily: FONT_STACKS[typo.bodyFont], color: typo.mutedColor }}
                    >
                      Real Madrid · 2024/25
                    </p>
                    <p
                      className="text-sm font-medium"
                      style={{ fontFamily: FONT_STACKS[typo.bodyFont], color: typo.headingColor }}
                    >
                      Home Match Jersey
                    </p>
                  </div>
                  <span
                    className="text-sm font-medium tabular-nums"
                    style={{ fontFamily: FONT_STACKS[typo.bodyFont], color: typo.bodyColor }}
                  >
                    ৳1,150
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
