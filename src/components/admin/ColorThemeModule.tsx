import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  LayoutTemplate,
  Monitor,
  MousePointerClick,
  Paintbrush,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  TextCursorInput,
  Undo2,
} from 'lucide-react';
import type {
  ButtonColorConfig,
  ButtonColorKey,
  DashboardColorTokens,
  ExtendedThemeColors,
  FormColorTokens,
  GlobalColorTokens,
  ProductOfferColorTokens,
  SectionColorTokens,
  SiteSettings,
} from '../../types.ts';
import { api } from '../../lib/api.ts';
import {
  BUTTON_COLOR_KEYS,
  BUTTON_COLOR_META,
  clonePalette,
  DEFAULT_MINT_PALETTE,
  getContrastRatio,
  isValidCssColor,
  paletteToThemeScalars,
  resolvePalette,
  THEME_PRESETS,
  toHexInputValue,
} from '../../lib/colorPresets.ts';
import { applyThemeToDocument } from '../../lib/theme.ts';
import { btnPrimaryCls, btnSecondaryCls, cardCls } from './ui.tsx';

type EditorTab =
  | 'presets'
  | 'global'
  | 'buttons'
  | 'sections'
  | 'productOffer'
  | 'forms'
  | 'dashboard';

interface Props {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}

const GLOBAL_LABELS: { key: keyof GlobalColorTokens; label: string; contrastAgainst?: keyof GlobalColorTokens }[] = [
  { key: 'primaryBrand', label: 'Primary Brand Colour' },
  { key: 'secondaryBrand', label: 'Secondary Brand Colour' },
  { key: 'accent', label: 'Accent Colour' },
  { key: 'mainBg', label: 'Main Background' },
  { key: 'secondaryBg', label: 'Secondary Background' },
  { key: 'cardBg', label: 'Card Background' },
  { key: 'navBg', label: 'Navigation Background' },
  { key: 'footerBg', label: 'Footer Background' },
  { key: 'mainText', label: 'Main Text Colour', contrastAgainst: 'mainBg' },
  { key: 'secondaryText', label: 'Secondary / Muted Text', contrastAgainst: 'mainBg' },
  { key: 'headingText', label: 'Heading Text Colour', contrastAgainst: 'mainBg' },
  { key: 'border', label: 'Border & Divider Colour' },
];

const SECTION_LABELS: { key: keyof SectionColorTokens; label: string }[] = [
  { key: 'heroBg', label: 'Hero Background' },
  { key: 'heroText', label: 'Hero Text' },
  { key: 'navBg', label: 'Navbar Background' },
  { key: 'navText', label: 'Navbar Text' },
  { key: 'promoBannerBg', label: 'Announcement / Promo Bar Bg' },
  { key: 'promoBannerText', label: 'Announcement / Promo Bar Text' },
  { key: 'offerSectionBg', label: 'Special Offers Section Bg' },
  { key: 'offerSectionText', label: 'Special Offers Section Text' },
  { key: 'countdownBg', label: 'Countdown Timer Bg' },
  { key: 'countdownText', label: 'Countdown Timer Text' },
  { key: 'categoriesBg', label: 'Categories Section Bg' },
  { key: 'jerseyCardsBg', label: 'Jersey Cards Bg' },
  { key: 'otherProductsBg', label: 'Other Products Card Bg' },
  { key: 'giftBoxBg', label: 'Gift Box Section Bg' },
  { key: 'customJerseyBg', label: 'Custom Jersey Section Bg' },
  { key: 'wholesaleBg', label: 'Wholesale Section Bg' },
  { key: 'reviewsBg', label: 'Customer Reviews Bg' },
  { key: 'aboutBg', label: 'About Us / Story Bg' },
  { key: 'trustBg', label: 'Trust / Guarantee Bg' },
  { key: 'contactBg', label: 'Contact Section Bg' },
  { key: 'footerBg', label: 'Footer Background' },
  { key: 'footerText', label: 'Footer Text' },
];

const PRODUCT_OFFER_LABELS: { key: keyof ProductOfferColorTokens; label: string }[] = [
  { key: 'productName', label: 'Product Name Colour' },
  { key: 'productDesc', label: 'Product Description Colour' },
  { key: 'originalPrice', label: 'Original / Strikethrough Price' },
  { key: 'discountedPrice', label: 'Discounted / Active Price' },
  { key: 'discountBadgeBg', label: 'Discount Badge Bg' },
  { key: 'discountBadgeText', label: 'Discount Badge Text' },
  { key: 'newArrivalBadgeBg', label: 'New Arrival Badge Bg' },
  { key: 'newArrivalBadgeText', label: 'New Arrival Badge Text' },
  { key: 'outOfStockBadgeBg', label: 'Out-of-Stock Badge Bg' },
  { key: 'outOfStockBadgeText', label: 'Out-of-Stock Badge Text' },
  { key: 'variantSelectorBg', label: 'Variant Selector Bg' },
  { key: 'variantSelectorBorder', label: 'Variant Selector Border' },
  { key: 'sizeButtonBg', label: 'Size Button (Idle) Bg' },
  { key: 'sizeButtonActiveBg', label: 'Size Button (Selected) Bg' },
  { key: 'sizeButtonActiveText', label: 'Size Button (Selected) Text' },
  { key: 'giftBoxCardBg', label: 'Gift Box Card Bg' },
  { key: 'offerCardBg', label: 'Offer Card Bg' },
  { key: 'countdownBg', label: 'Offer Countdown Bg' },
  { key: 'countdownText', label: 'Offer Countdown Text' },
];

const FORM_LABELS: { key: keyof FormColorTokens; label: string }[] = [
  { key: 'inputBg', label: 'Input Field Bg' },
  { key: 'inputText', label: 'Input Text Colour' },
  { key: 'placeholder', label: 'Placeholder Text' },
  { key: 'border', label: 'Input Border' },
  { key: 'focusBorder', label: 'Focused Border' },
  { key: 'dropdownBg', label: 'Dropdown Option Bg' },
  { key: 'dropdownText', label: 'Dropdown Option Text' },
  { key: 'checkboxAccent', label: 'Checkbox / Radio Accent' },
  { key: 'modalBg', label: 'Modal / Drawer Bg' },
  { key: 'successBg', label: 'Success Banner Bg' },
  { key: 'successText', label: 'Success Banner Text' },
  { key: 'errorBg', label: 'Error Banner Bg' },
  { key: 'errorText', label: 'Error Banner Text' },
];

const DASHBOARD_LABELS: { key: keyof DashboardColorTokens; label: string }[] = [
  { key: 'sidebarBg', label: 'Sidebar Bg' },
  { key: 'sidebarText', label: 'Sidebar Text' },
  { key: 'activeMenuBg', label: 'Active Menu Bg' },
  { key: 'activeMenuText', label: 'Active Menu Text' },
  { key: 'headerBg', label: 'Dashboard Header Bg' },
  { key: 'cardBg', label: 'Panel Card Bg' },
  { key: 'statsCardBg', label: 'Metric / Stats Card Bg' },
  { key: 'tableHeaderBg', label: 'Table Header Bg' },
  { key: 'tableBg', label: 'Table Body Bg' },
  { key: 'actionButtonBg', label: 'Action Button Bg' },
  { key: 'actionButtonText', label: 'Action Button Text' },
  { key: 'statusBadgeBg', label: 'Status Badge Bg' },
  { key: 'statusBadgeText', label: 'Status Badge Text' },
];

function ColorTokenInput({
  label,
  value,
  onChange,
  contrastRatio,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  contrastRatio?: number | null;
}) {
  const valid = isValidCssColor(value);
  const lowContrast = contrastRatio !== undefined && contrastRatio !== null && contrastRatio < 4.5;

  return (
    <div className="border border-[#F6F2E9]/10 bg-[#0A0A0A]/60 p-3 rounded-[2px] flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] uppercase tracking-[0.08em] text-[#F6F2E9]/85 font-medium truncate">
          {label}
        </span>
        {contrastRatio !== undefined && contrastRatio !== null && (
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-[2px] inline-flex items-center gap-1 shrink-0 ${
              lowContrast
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
            }`}
            title="Contrast ratio against background (WCAG AA recommends 4.5:1)"
          >
            {lowContrast ? <AlertTriangle className="w-2.5 h-2.5" /> : <CheckCircle2 className="w-2.5 h-2.5" />}
            {contrastRatio}:1
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={toHexInputValue(value)}
          onChange={(e) => onChange(e.target.value)}
          className="w-9 h-8 rounded-[2px] cursor-pointer border border-[#F6F2E9]/20 bg-transparent shrink-0 p-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#A8E6C1 or rgba(...)"
          className={`flex-1 min-w-0 text-xs px-2.5 py-1.5 rounded-[2px] border bg-[#121210] text-[#F6F2E9] focus:outline-none ${
            valid ? 'border-[#F6F2E9]/15 focus:border-[#A8E6C1]' : 'border-red-500/70 focus:border-red-400'
          }`}
        />
      </div>
      {!valid && (
        <span className="text-[10px] text-red-400">
          Enter a valid HEX (#RGB / #RRGGBB) or rgb()/rgba() colour.
        </span>
      )}
    </div>
  );
}

export function ColorThemeModule({ settings, onRefresh, notify }: Props) {
  const publishedPalette = useMemo(() => resolvePalette(settings.theme), [settings.theme]);
  const [draft, setDraft] = useState<ExtendedThemeColors>(() =>
    clonePalette(settings.colorDraft || publishedPalette),
  );
  const [activeTab, setActiveTab] = useState<EditorTab>('presets');
  const [selectedButton, setSelectedButton] = useState<ButtonColorKey>('buyNow');
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [liveSitePreview, setLiveSitePreview] = useState(false);
  const [saving, setSaving] = useState(false);

  // Sync draft when server reloads settings and live preview isn't actively overriding
  useEffect(() => {
    setDraft(clonePalette(settings.colorDraft || publishedPalette));
  }, [settings.theme?.palette, settings.colorDraft]);

  // Apply live preview onto entire site when toggled ON, and cleanly restore on toggle OFF or unmount
  useEffect(() => {
    if (liveSitePreview) {
      applyThemeToDocument(settings.theme, undefined, draft);
    } else {
      applyThemeToDocument(settings.theme);
    }
    return () => {
      applyThemeToDocument(settings.theme);
    };
  }, [liveSitePreview, draft, settings.theme]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(publishedPalette),
    [draft, publishedPalette],
  );

  const hasServerDraft = Boolean(settings.colorDraft);

  const accessibilityIssues = useMemo(() => {
    const warnings: string[] = [];
    const mainRatio = getContrastRatio(draft.global.mainText, draft.global.mainBg);
    if (mainRatio !== null && mainRatio < 4.5) {
      warnings.push(`Main text vs main background contrast is ${mainRatio}:1 (recommended >= 4.5:1).`);
    }
    const headRatio = getContrastRatio(draft.global.headingText, draft.global.mainBg);
    if (headRatio !== null && headRatio < 3) {
      warnings.push(`Heading text vs main background contrast is ${headRatio}:1 (recommended >= 3.0:1).`);
    }
    const buyBtnRatio = getContrastRatio(draft.buttons.buyNow.text, draft.buttons.buyNow.bg);
    if (buyBtnRatio !== null && buyBtnRatio < 3.5) {
      warnings.push(`Buy Now button text contrast is ${buyBtnRatio}:1 (recommended >= 4.5:1).`);
    }
    const navRatio = getContrastRatio(draft.sections.navText, draft.sections.navBg);
    if (navRatio !== null && navRatio < 4.5) {
      warnings.push(`Navbar text vs navbar background contrast is ${navRatio}:1.`);
    }
    return warnings;
  }, [draft]);

  const applyPreset = (presetId: string) => {
    const found = THEME_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setDraft(clonePalette(found.palette));
    notify(`Loaded "${found.name}" preset. Preview live or click Publish Theme to save.`);
  };

  const resetSection = () => {
    const fallback = clonePalette(DEFAULT_MINT_PALETTE);
    setDraft((prev) => {
      if (activeTab === 'global') return { ...prev, global: fallback.global };
      if (activeTab === 'buttons') return { ...prev, buttons: fallback.buttons };
      if (activeTab === 'sections') return { ...prev, sections: fallback.sections };
      if (activeTab === 'productOffer') return { ...prev, productOffer: fallback.productOffer };
      if (activeTab === 'forms') return { ...prev, forms: fallback.forms };
      if (activeTab === 'dashboard') return { ...prev, dashboard: fallback.dashboard };
      return fallback;
    });
    notify(`Reset ${activeTab} colours to default Luxury Mint & Emerald.`);
  };

  const resetAllTheme = () => {
    setDraft(clonePalette(DEFAULT_MINT_PALETTE));
    notify('Reset full palette to Luxury Mint & Emerald. Click Publish Theme to apply permanently.');
  };

  const discardChanges = () => {
    setDraft(clonePalette(publishedPalette));
    setLiveSitePreview(false);
    applyThemeToDocument(settings.theme);
    notify('Discarded unpublished colour changes.');
  };

  const saveDraft = async () => {
    setSaving(true);
    try {
      await api.saveSettings({ colorDraft: draft });
      await onRefresh();
      notify('Colour draft saved privately. Customers still see your published theme.');
    } catch (err: any) {
      notify(err?.message || 'Failed to save colour draft.', true);
    } finally {
      setSaving(false);
    }
  };

  const loadDraft = () => {
    if (!settings.colorDraft) return;
    setDraft(clonePalette(settings.colorDraft));
    notify('Loaded saved colour draft into editor.');
  };

  const publishTheme = async () => {
    setSaving(true);
    try {
      const scalars = paletteToThemeScalars(draft);
      await api.saveSettings({
        theme: {
          ...settings.theme,
          ...scalars,
          palette: draft,
        },
        colorDraft: null,
      });
      await onRefresh();
      applyThemeToDocument({ ...settings.theme, ...scalars, palette: draft });
      notify('Theme published live across the storefront and Seller Dashboard.');
    } catch (err: any) {
      notify(err?.message || 'Failed to publish theme.', true);
    } finally {
      setSaving(false);
    }
  };

  const updateButton = (key: ButtonColorKey, patch: Partial<ButtonColorConfig>) => {
    setDraft((prev) => ({
      ...prev,
      buttons: {
        ...prev.buttons,
        [key]: { ...prev.buttons[key], ...patch },
      },
    }));
  };

  const activeBtnCfg = draft.buttons[selectedButton];
  const activeBtnRatio = getContrastRatio(activeBtnCfg.text, activeBtnCfg.bg);

  const tabs: { id: EditorTab; label: string; icon: any }[] = [
    { id: 'presets', label: 'Presets', icon: Sparkles },
    { id: 'global', label: 'Global Colors', icon: Paintbrush },
    { id: 'buttons', label: 'Buttons (14)', icon: MousePointerClick },
    { id: 'sections', label: 'Sections (22)', icon: LayoutTemplate },
    { id: 'productOffer', label: 'Products & Offers', icon: Tag },
    { id: 'forms', label: 'Forms & Alerts', icon: TextCursorInput },
    { id: 'dashboard', label: 'Seller Dashboard', icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className={`${cardCls} p-5 flex flex-col gap-4`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#A8E6C1] mb-1">
              Website Appearance · Global Theme Engine
            </p>
            <h2 className="font-display text-2xl text-[#FAF8F3]">
              Colour &amp; Theme Customization
            </h2>
            <p className="text-xs text-[#9C9890] mt-1 max-w-2xl">
              Control every storefront, button, section, product badge, form, modal, and Seller Dashboard colour with instant preview, draft saving, and one-click presets.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLiveSitePreview((v) => !v)}
              className={`${btnSecondaryCls} inline-flex items-center gap-1.5`}
            >
              {liveSitePreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {liveSitePreview ? 'Stop Live Preview' : 'Preview Live on Site'}
            </button>
            {hasServerDraft && (
              <button type="button" onClick={loadDraft} className={btnSecondaryCls}>
                Load Draft
              </button>
            )}
            <button
              type="button"
              onClick={saveDraft}
              disabled={saving}
              data-tursa-btn="save"
              className={`${btnSecondaryCls} inline-flex items-center gap-1.5`}
            >
              <Save className="w-3.5 h-3.5" /> Save Draft
            </button>
            <button
              type="button"
              onClick={publishTheme}
              disabled={saving}
              data-tursa-btn="update"
              className={`${btnPrimaryCls} inline-flex items-center gap-1.5`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> {saving ? 'Publishing…' : 'Publish Theme'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F6F2E9]/10">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="px-2 py-1 rounded-[2px] border border-[#F6F2E9]/15 bg-[#0A0A0A] text-[#F6F2E9]/85">
              Active preset: <strong className="text-[#A8E6C1]">{THEME_PRESETS.find((p) => p.id === draft.presetId)?.name || 'Custom'}</strong>
            </span>
            {hasUnsavedChanges && (
              <span className="px-2 py-1 rounded-[2px] border border-amber-500/35 bg-amber-500/10 text-amber-200">
                Unpublished changes
              </span>
            )}
            {liveSitePreview && (
              <span className="px-2 py-1 rounded-[2px] border border-emerald-500/35 bg-emerald-500/10 text-emerald-200">
                Live preview active (only visible to you)
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hasUnsavedChanges && (
              <button
                type="button"
                onClick={discardChanges}
                className="text-[11px] uppercase tracking-[0.12em] text-[#9C9890] hover:text-[#FAF8F3] inline-flex items-center gap-1 px-2 py-1"
              >
                <Undo2 className="w-3 h-3" /> Discard Changes
              </button>
            )}
            <button
              type="button"
              onClick={resetSection}
              className="text-[11px] uppercase tracking-[0.12em] text-[#9C9890] hover:text-[#A8E6C1] inline-flex items-center gap-1 px-2 py-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset Tab
            </button>
            <button
              type="button"
              onClick={resetAllTheme}
              className="text-[11px] uppercase tracking-[0.12em] text-red-300/80 hover:text-red-200 inline-flex items-center gap-1 px-2 py-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset Entire Theme
            </button>
          </div>
        </div>

        {accessibilityIssues.length > 0 && (
          <div className="border border-amber-500/30 bg-amber-500/10 rounded-[2px] p-3 text-xs text-amber-200 space-y-1">
            <div className="font-semibold flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Readability / Contrast Check ({accessibilityIssues.length})
            </div>
            {accessibilityIssues.map((issue, idx) => (
              <p key={idx} className="text-[11px] text-amber-100/90 pl-5">
                {issue}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Editor Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#F6F2E9]/10 pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-2 text-[11px] uppercase tracking-[0.12em] rounded-[2px] inline-flex items-center gap-1.5 border transition-colors ${
                active
                  ? 'border-[#A8E6C1]/60 bg-[#A8E6C1]/12 text-[#A8E6C1]'
                  : 'border-transparent bg-[#121210] text-[#9C9890] hover:text-[#FAF8F3]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      <div className="grid xl:grid-cols-[minmax(0,1fr)_390px] gap-6 items-start">
        {/* Left: Active Token Panel */}
        <div className={`${cardCls} p-5`}>
          {activeTab === 'presets' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-lg text-[#FAF8F3]">One-Click Luxury Theme Presets</h3>
                <p className="text-xs text-[#9C9890] mt-0.5">
                  Select a preset to populate all global, section, button, product, form, and dashboard tokens. You can fine-tune every colour afterward.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3.5">
                {THEME_PRESETS.map((preset) => {
                  const selected = draft.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={`text-left p-4 rounded-[2px] border transition-all ${
                        selected
                          ? 'border-[#A8E6C1] bg-[#A8E6C1]/10'
                          : 'border-[#F6F2E9]/12 bg-[#0A0A0A]/60 hover:border-[#F6F2E9]/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="text-sm font-medium text-[#FAF8F3]">{preset.name}</span>
                        {preset.isLight && (
                          <span className="text-[9px] uppercase tracking-[0.14em] px-1.5 py-0.5 border border-[#F6F2E9]/20 text-[#F6F2E9]/75">
                            Light
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mb-2.5">
                        {preset.swatches.map((hex, idx) => (
                          <span
                            key={idx}
                            className="w-7 h-5 rounded-[2px] border border-white/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-[#9C9890] leading-relaxed">{preset.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'global' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg text-[#FAF8F3]">Global Store Colours (12 Tokens)</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {GLOBAL_LABELS.map((item) => (
                  <ColorTokenInput
                    key={item.key}
                    label={item.label}
                    value={draft.global[item.key]}
                    contrastRatio={
                      item.contrastAgainst
                        ? getContrastRatio(draft.global[item.key], draft.global[item.contrastAgainst])
                        : undefined
                    }
                    onChange={(next) =>
                      setDraft((prev) => ({
                        ...prev,
                        presetId: 'custom',
                        global: { ...prev.global, [item.key]: next },
                      }))
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {activeTab === 'buttons' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-lg text-[#FAF8F3]">Independent Button Styling (14 Button Types)</h3>
                <p className="text-xs text-[#9C9890] mt-0.5">
                  Configure normal, hover, active, disabled, border, and corner radius colours independently for every button type.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BUTTON_COLOR_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedButton(key)}
                    className={`px-2.5 py-1.5 text-[11px] rounded-[2px] border transition-colors ${
                      selectedButton === key
                        ? 'border-[#A8E6C1] bg-[#A8E6C1]/12 text-[#A8E6C1]'
                        : 'border-[#F6F2E9]/12 bg-[#0A0A0A]/50 text-[#F6F2E9]/80 hover:border-[#F6F2E9]/30'
                    }`}
                  >
                    {BUTTON_COLOR_META[key].label}
                  </button>
                ))}
              </div>

              <div className="p-4 border border-[#F6F2E9]/12 bg-[#0A0A0A]/50 rounded-[2px] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.14em] text-[#9C9890]">
                    Editing: <strong className="text-[#FAF8F3]">{BUTTON_COLOR_META[selectedButton].label}</strong>
                  </div>
                  <p className="text-[11px] text-[#9C9890] mt-0.5">
                    Applies to <code className="text-[#A8E6C1]">{selectedButton}</code> actions across the website.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    style={{
                      backgroundColor: activeBtnCfg.bg,
                      color: activeBtnCfg.text,
                      borderColor: activeBtnCfg.border,
                      borderRadius: `${activeBtnCfg.radiusPx}px`,
                    }}
                    className="px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] font-semibold border"
                  >
                    {BUTTON_COLOR_META[selectedButton].sample}
                  </button>
                  <button
                    type="button"
                    style={{
                      backgroundColor: activeBtnCfg.hoverBg,
                      color: activeBtnCfg.hoverText,
                      borderColor: activeBtnCfg.border,
                      borderRadius: `${activeBtnCfg.radiusPx}px`,
                    }}
                    className="px-4 py-2.5 text-[11px] uppercase tracking-[0.16em] font-semibold border"
                  >
                    Hover State
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <ColorTokenInput
                  label="Background"
                  value={activeBtnCfg.bg}
                  onChange={(next) => updateButton(selectedButton, { bg: next })}
                />
                <ColorTokenInput
                  label="Text Colour"
                  value={activeBtnCfg.text}
                  contrastRatio={activeBtnRatio}
                  onChange={(next) => updateButton(selectedButton, { text: next })}
                />
                <ColorTokenInput
                  label="Border Colour"
                  value={activeBtnCfg.border}
                  onChange={(next) => updateButton(selectedButton, { border: next })}
                />
                <ColorTokenInput
                  label="Hover Background"
                  value={activeBtnCfg.hoverBg}
                  onChange={(next) => updateButton(selectedButton, { hoverBg: next })}
                />
                <ColorTokenInput
                  label="Hover Text"
                  value={activeBtnCfg.hoverText}
                  onChange={(next) => updateButton(selectedButton, { hoverText: next })}
                />
                <ColorTokenInput
                  label="Active / Click Bg"
                  value={activeBtnCfg.activeBg}
                  onChange={(next) => updateButton(selectedButton, { activeBg: next })}
                />
                <ColorTokenInput
                  label="Disabled Bg"
                  value={activeBtnCfg.disabledBg}
                  onChange={(next) => updateButton(selectedButton, { disabledBg: next })}
                />
                <div className="border border-[#F6F2E9]/10 bg-[#0A0A0A]/60 p-3 rounded-[2px] flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.08em] text-[#F6F2E9]/85">
                      Border Radius
                    </span>
                    <span className="text-xs text-[#A8E6C1]">{activeBtnCfg.radiusPx}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={24}
                    step={1}
                    value={activeBtnCfg.radiusPx}
                    onChange={(e) => updateButton(selectedButton, { radiusPx: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sections' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg text-[#FAF8F3]">Individual Section Colours</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {SECTION_LABELS.map((item) => (
                  <ColorTokenInput
                    key={item.key}
                    label={item.label}
                    value={draft.sections[item.key]}
                    onChange={(next) =>
                      setDraft((prev) => ({
                        ...prev,
                        sections: { ...prev.sections, [item.key]: next },
                      }))
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {activeTab === 'productOffer' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg text-[#FAF8F3]">Product, Badge, Gift Box &amp; Offer Colours</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {PRODUCT_OFFER_LABELS.map((item) => (
                  <ColorTokenInput
                    key={item.key}
                    label={item.label}
                    value={draft.productOffer[item.key]}
                    onChange={(next) =>
                      setDraft((prev) => ({
                        ...prev,
                        productOffer: { ...prev.productOffer, [item.key]: next },
                      }))
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {activeTab === 'forms' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg text-[#FAF8F3]">Forms, Inputs, Dropdowns, Modals &amp; Alerts</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {FORM_LABELS.map((item) => (
                  <ColorTokenInput
                    key={item.key}
                    label={item.label}
                    value={draft.forms[item.key]}
                    onChange={(next) =>
                      setDraft((prev) => ({
                        ...prev,
                        forms: { ...prev.forms, [item.key]: next },
                      }))
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg text-[#FAF8F3]">Seller Dashboard Theme Colours</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {DASHBOARD_LABELS.map((item) => (
                  <ColorTokenInput
                    key={item.key}
                    label={item.label}
                    value={draft.dashboard[item.key]}
                    onChange={(next) =>
                      setDraft((prev) => ({
                        ...prev,
                        dashboard: { ...prev.dashboard, [item.key]: next },
                      }))
                    }
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Sticky Live Preview Frame (Desktop & Mobile) */}
        <div className={`${cardCls} p-4 xl:sticky xl:top-20 space-y-3`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-[0.16em] text-[#A8E6C1] font-semibold">
              Live Specimen Preview
            </span>
            <div className="inline-flex border border-[#F6F2E9]/15 rounded-[2px] overflow-hidden">
              <button
                type="button"
                onClick={() => setPreviewMode('desktop')}
                className={`px-2 py-1 text-[10px] inline-flex items-center gap-1 ${
                  previewMode === 'desktop' ? 'bg-[#A8E6C1] text-[#0A0A0A]' : 'text-[#9C9890]'
                }`}
              >
                <Monitor className="w-3 h-3" /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('mobile')}
                className={`px-2 py-1 text-[10px] inline-flex items-center gap-1 ${
                  previewMode === 'mobile' ? 'bg-[#A8E6C1] text-[#0A0A0A]' : 'text-[#9C9890]'
                }`}
              >
                <Smartphone className="w-3 h-3" /> Mobile
              </button>
            </div>
          </div>

          <div
            className={`mx-auto border overflow-hidden transition-all rounded-[3px] ${
              previewMode === 'mobile' ? 'max-w-[290px]' : 'w-full'
            }`}
            style={{
              backgroundColor: draft.global.mainBg,
              borderColor: draft.global.border,
              color: draft.global.mainText,
            }}
          >
            {/* Announcement bar */}
            <div
              className="text-center py-1.5 px-2 text-[9px] uppercase tracking-[0.18em]"
              style={{
                backgroundColor: draft.sections.promoBannerBg,
                color: draft.sections.promoBannerText,
              }}
            >
              Matchday Offer · Up to 15% Off
            </div>

            {/* Navbar */}
            <div
              className="px-3 py-2 flex items-center justify-between border-b"
              style={{
                backgroundColor: draft.sections.navBg,
                color: draft.sections.navText,
                borderColor: draft.global.border,
              }}
            >
              <span className="font-display text-xs tracking-[0.16em]">TURSA</span>
              <span className="text-[9px] uppercase tracking-[0.12em] opacity-80">Shop · Offers · Bag</span>
            </div>

            {/* Hero */}
            <div
              className="px-3.5 py-4 space-y-2"
              style={{ backgroundColor: draft.sections.heroBg, color: draft.sections.heroText }}
            >
              <span
                className="inline-block text-[8px] uppercase tracking-[0.18em] px-1.5 py-0.5 font-semibold"
                style={{
                  backgroundColor: draft.productOffer.discountBadgeBg,
                  color: draft.productOffer.discountBadgeText,
                }}
              >
                15% Off Live
              </span>
              <div className="font-display text-lg leading-tight">
                The Fabric of Football Allegiance
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                <span
                  className="px-2.5 py-1 text-[9px] uppercase tracking-[0.14em] font-semibold border"
                  style={{
                    backgroundColor: draft.buttons.shopNow.bg,
                    color: draft.buttons.shopNow.text,
                    borderColor: draft.buttons.shopNow.border,
                    borderRadius: `${draft.buttons.shopNow.radiusPx}px`,
                  }}
                >
                  Shop Now
                </span>
                <span
                  className="px-2 py-1 text-[9px] uppercase tracking-[0.12em] font-medium"
                  style={{
                    backgroundColor: draft.productOffer.countdownBg,
                    color: draft.productOffer.countdownText,
                  }}
                >
                  04:19:52
                </span>
              </div>
            </div>

            {/* Product Card */}
            <div
              className="m-3 p-3 border space-y-2"
              style={{
                backgroundColor: draft.sections.jerseyCardsBg,
                borderColor: draft.global.border,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-medium" style={{ color: draft.productOffer.productName }}>
                    Barcelona Home 25/26
                  </div>
                  <div className="text-[10px]" style={{ color: draft.productOffer.productDesc }}>
                    Player Edition · Authentic Crest
                  </div>
                </div>
                <span
                  className="text-[8px] uppercase tracking-[0.12em] px-1.5 py-0.5"
                  style={{
                    backgroundColor: draft.productOffer.newArrivalBadgeBg,
                    color: draft.productOffer.newArrivalBadgeText,
                  }}
                >
                  New
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-xs font-semibold" style={{ color: draft.productOffer.discountedPrice }}>
                  ৳1,520
                </span>
                <span className="text-[10px] line-through" style={{ color: draft.productOffer.originalPrice }}>
                  ৳1,790
                </span>
              </div>

              <div className="flex gap-1">
                {['S', 'M', 'L', 'XL'].map((sz) => (
                  <span
                    key={sz}
                    className="px-2 py-0.5 text-[9px] border"
                    style={
                      sz === 'L'
                        ? {
                            backgroundColor: draft.productOffer.sizeButtonActiveBg,
                            color: draft.productOffer.sizeButtonActiveText,
                            borderColor: draft.productOffer.sizeButtonActiveBg,
                          }
                        : {
                            backgroundColor: draft.productOffer.sizeButtonBg,
                            color: draft.global.mainText,
                            borderColor: draft.productOffer.variantSelectorBorder,
                          }
                    }
                  >
                    {sz}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <span
                  className="text-center py-1.5 text-[9px] uppercase tracking-[0.12em] font-semibold border"
                  style={{
                    backgroundColor: draft.buttons.buyNow.bg,
                    color: draft.buttons.buyNow.text,
                    borderColor: draft.buttons.buyNow.border,
                    borderRadius: `${draft.buttons.buyNow.radiusPx}px`,
                  }}
                >
                  Buy Now
                </span>
                <span
                  className="text-center py-1.5 text-[9px] uppercase tracking-[0.12em] font-semibold border"
                  style={{
                    backgroundColor: draft.buttons.addToCart.bg,
                    color: draft.buttons.addToCart.text,
                    borderColor: draft.buttons.addToCart.border,
                    borderRadius: `${draft.buttons.addToCart.radiusPx}px`,
                  }}
                >
                  Add to Bag
                </span>
              </div>
            </div>

            {/* Form sample */}
            <div className="px-3 pb-3 space-y-1.5">
              <div
                className="px-2.5 py-1.5 text-[10px] border"
                style={{
                  backgroundColor: draft.forms.inputBg,
                  color: draft.forms.placeholder,
                  borderColor: draft.forms.border,
                }}
              >
                Enter full delivery address…
              </div>
              <div
                className="px-2 py-1 text-[9px]"
                style={{ backgroundColor: draft.forms.successBg, color: draft.forms.successText }}
              >
                Order quote verified — discount applied.
              </div>
            </div>

            {/* Footer */}
            <div
              className="px-3 py-2 text-[9px] flex items-center justify-between border-t"
              style={{
                backgroundColor: draft.sections.footerBg,
                color: draft.sections.footerText,
                borderColor: draft.global.border,
              }}
            >
              <span>TURSA SPORTS</span>
              <span className="opacity-70">Dhaka, Bangladesh</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
