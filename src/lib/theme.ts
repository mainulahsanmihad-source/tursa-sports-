import type {
  ActionButtonSystemSettings,
  ExtendedThemeColors,
  ThemeConfig,
  TypographySettings,
} from '../types.ts';
import {
  DEFAULT_EDITORIAL_PALETTE,
  DEFAULT_MINT_PALETTE,
  isLightColor,
  isValidCssColor,
  resolvePalette,
} from './colorPresets.ts';
import {
  buildActionButtonCss,
  DEFAULT_ACTION_BUTTON_SYSTEM,
  resolveActionButtonSystem,
} from './buttonSystem.ts';

export type ThemeMode = 'night' | 'day';

export const DEFAULT_TYPOGRAPHY: TypographySettings = {
  primaryHeadingFont: 'Cormorant Garamond',
  promoHeadingFont: 'Playfair Display',
  bodyFont: 'Montserrat',
  altSerifFont: 'Libre Baskerville',
  headingColor: '#E9E2D5',
  bodyColor: '#E9E2D5',
  mutedColor: '#AAA49A',
  editorialUppercaseEyebrows: true,
  desktop: {
    heroSizeRem: 4.5,
    sectionSizeRem: 2.5,
    bodySizePx: 14.5,
    headingWeight: 500,
    bodyWeight: 400,
    headingLineHeight: 1.04,
    bodyLineHeight: 1.65,
    headingLetterSpacingEm: -0.015,
    bodyLetterSpacingEm: 0.012,
  },
  mobile: {
    heroSizeRem: 2.5,
    sectionSizeRem: 1.85,
    bodySizePx: 14,
    headingWeight: 500,
    bodyWeight: 400,
    headingLineHeight: 1.08,
    bodyLineHeight: 1.6,
    headingLetterSpacingEm: -0.01,
    bodyLetterSpacingEm: 0.008,
  },
};

export const DEFAULT_LUXURY_THEME: ThemeConfig = {
  bgColor: '#0D0D0D',
  surfaceColor: '#171717',
  elevatedColor: '#202020',
  accentColor: '#B9A98B',
  accentHoverColor: '#E9E2D5',
  textColor: '#E9E2D5',
  mutedTextColor: '#AAA49A',
  displayFont: 'Cormorant Garamond',
  bodyFont: 'Montserrat',
  headingScale: 'normal',
  bodySize: 'md',
  borderRadius: 'sharp',
  buttonStyle: 'solid',
  sectionSpacing: 'normal',
  cardLayout: 'bordered',
  typography: DEFAULT_TYPOGRAPHY,
  palette: DEFAULT_EDITORIAL_PALETTE,
  actionButtons: DEFAULT_ACTION_BUTTON_SYSTEM,
};

export const FONT_STACKS: Record<string, string> = {
  'Cormorant Garamond': '"Cormorant Garamond", Georgia, "Times New Roman", serif',
  'Playfair Display': '"Playfair Display", Georgia, "Times New Roman", serif',
  'Libre Baskerville': '"Libre Baskerville", Georgia, "Times New Roman", serif',
  Montserrat: '"Montserrat", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  'Barlow Condensed': '"Barlow Condensed", "Montserrat", sans-serif',
  'Plus Jakarta Sans': '"Plus Jakarta Sans", "Montserrat", system-ui, sans-serif',
  'Space Grotesk': '"Space Grotesk", "Montserrat", system-ui, sans-serif',
  Oswald: '"Oswald", "Barlow Condensed", sans-serif',
  Inter: '"Inter", "Montserrat", system-ui, sans-serif',
  'DM Sans': '"DM Sans", "Montserrat", system-ui, sans-serif',
  System: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
};

const RADIUS_MAP: Record<ThemeConfig['borderRadius'], { card: string; btn: string }> = {
  sharp: { card: '0.1875rem', btn: '0.125rem' },
  rounded: { card: '0.5rem', btn: '0.25rem' },
  soft: { card: '0.875rem', btn: '0.5rem' },
};

const SPACING_MAP: Record<ThemeConfig['sectionSpacing'], string> = {
  compact: '2.75rem',
  normal: '4.25rem',
  spacious: '5.5rem',
};

const HEADING_SCALE_MAP: Record<ThemeConfig['headingScale'], string> = {
  compact: '0.92',
  normal: '1',
  bold: '1.1',
};

function safeCssColor(val: string | undefined, fallback: string): string {
  if (val && isValidCssColor(val)) return val.trim();
  return fallback;
}

export function resolveTypography(theme?: ThemeConfig | null): TypographySettings {
  const incoming = theme?.typography;
  if (!incoming) {
    return {
      ...DEFAULT_TYPOGRAPHY,
      desktop: { ...DEFAULT_TYPOGRAPHY.desktop },
      mobile: { ...DEFAULT_TYPOGRAPHY.mobile },
    };
  }
  return {
    ...DEFAULT_TYPOGRAPHY,
    ...incoming,
    desktop: {
      ...DEFAULT_TYPOGRAPHY.desktop,
      ...(incoming.desktop || {}),
    },
    mobile: {
      ...DEFAULT_TYPOGRAPHY.mobile,
      ...(incoming.mobile || {}),
    },
  };
}

function buildDynamicThemeCss(palette: ExtendedThemeColors): string {
  const g = palette.global;
  const s = palette.sections;
  const p = palette.productOffer;
  const f = palette.forms;
  const d = palette.dashboard;

  const isLight = isLightColor(g.mainBg);
  const rules: string[] = [];

  // Only override hardcoded palette defaults globally when user switches away from the default mint palette
  const isCustomPalette = palette.presetId && palette.presetId !== 'tursa-mint';

  // Section hooks (always active when seller configures sections)
  rules.push(
    `[data-tursa-section="announcement"] { background-color: ${safeCssColor(s.promoBannerBg, g.secondaryBg)} !important; color: ${safeCssColor(s.promoBannerText, g.accent)} !important; }`,
    `[data-tursa-section="header"] { background-color: ${safeCssColor(s.navBg, g.navBg)} !important; color: ${safeCssColor(s.navText, g.mainText)} !important; border-color: ${safeCssColor(g.border, 'rgba(246,242,233,0.14)')} !important; }`,
    `[data-tursa-section="footer"] { background-color: ${safeCssColor(s.footerBg, g.footerBg)} !important; color: ${safeCssColor(s.footerText, g.mainText)} !important; border-color: ${safeCssColor(g.border, 'rgba(246,242,233,0.14)')} !important; }`,
    `[data-tursa-section="hero"] { background-color: ${safeCssColor(s.heroBg, g.mainBg)} !important; color: ${safeCssColor(s.heroText, g.headingText)} !important; }`,
    `[data-tursa-section="offers"] { background-color: ${safeCssColor(s.offerSectionBg, g.secondaryBg)} !important; color: ${safeCssColor(s.offerSectionText, g.headingText)} !important; }`,
    `[data-tursa-section="categories"] { background-color: ${safeCssColor(s.categoriesBg, g.mainBg)} !important; }`,
    `[data-tursa-section="giftbox"] { background-color: ${safeCssColor(s.giftBoxBg, g.secondaryBg)} !important; }`,
    `[data-tursa-section="custom"] { background-color: ${safeCssColor(s.customJerseyBg, g.mainBg)} !important; }`,
    `[data-tursa-section="wholesale"] { background-color: ${safeCssColor(s.wholesaleBg, g.secondaryBg)} !important; }`,
    `[data-tursa-section="reviews"] { background-color: ${safeCssColor(s.reviewsBg, g.mainBg)} !important; }`,
    `[data-tursa-section="about"] { background-color: ${safeCssColor(s.aboutBg, g.secondaryBg)} !important; }`,
    `[data-tursa-section="trust"] { background-color: ${safeCssColor(s.trustBg, g.secondaryBg)} !important; }`,
    `[data-tursa-section="contact"] { background-color: ${safeCssColor(s.contactBg, g.mainBg)} !important; }`,
    `[data-tursa-card="product"] { background-color: ${safeCssColor(s.jerseyCardsBg, g.cardBg)} !important; border-color: ${safeCssColor(g.border, 'rgba(246,242,233,0.14)')} !important; }`,
    `[data-tursa-card="product-other"] { background-color: ${safeCssColor(s.otherProductsBg, g.cardBg)} !important; border-color: ${safeCssColor(g.border, 'rgba(246,242,233,0.14)')} !important; }`,
    `[data-tursa-card="offer"] { background-color: ${safeCssColor(p.offerCardBg, g.cardBg)} !important; border-color: ${safeCssColor(g.border, 'rgba(246,242,233,0.14)')} !important; }`,
    `[data-tursa-card="giftbox"] { background-color: ${safeCssColor(p.giftBoxCardBg, g.cardBg)} !important; }`,
    `[data-tursa-countdown] { background-color: ${safeCssColor(p.countdownBg, s.countdownBg)} !important; color: ${safeCssColor(p.countdownText, s.countdownText)} !important; }`,
    `[data-tursa-product-name] { color: ${safeCssColor(p.productName, g.headingText)} !important; }`,
    `[data-tursa-product-desc] { color: ${safeCssColor(p.productDesc, g.secondaryText)} !important; }`,
    `[data-tursa-price-original] { color: ${safeCssColor(p.originalPrice, g.secondaryText)} !important; }`,
    `[data-tursa-price-discounted] { color: ${safeCssColor(p.discountedPrice, g.accent)} !important; }`,
    `[data-tursa-badge="discount"] { background-color: ${safeCssColor(p.discountBadgeBg, g.primaryBrand)} !important; color: ${safeCssColor(p.discountBadgeText, '#0A0A0A')} !important; }`,
    `[data-tursa-badge="new"] { background-color: ${safeCssColor(p.newArrivalBadgeBg, g.cardBg)} !important; color: ${safeCssColor(p.newArrivalBadgeText, g.headingText)} !important; }`,
    `[data-tursa-badge="out-of-stock"] { background-color: ${safeCssColor(p.outOfStockBadgeBg, '#450A0A')} !important; color: ${safeCssColor(p.outOfStockBadgeText, '#FECACA')} !important; }`,
    `[data-tursa-size-btn="idle"] { background-color: ${safeCssColor(p.sizeButtonBg, g.cardBg)} !important; border-color: ${safeCssColor(p.variantSelectorBorder, g.border)} !important; color: ${safeCssColor(g.mainText, '#F6F2E9')} !important; }`,
    `[data-tursa-size-btn="active"] { background-color: ${safeCssColor(p.sizeButtonActiveBg, g.primaryBrand)} !important; border-color: ${safeCssColor(p.sizeButtonActiveBg, g.primaryBrand)} !important; color: ${safeCssColor(p.sizeButtonActiveText, '#0A0A0A')} !important; }`,
    `[data-tursa-modal] { background-color: ${safeCssColor(f.modalBg, g.secondaryBg)} !important; border-color: ${safeCssColor(f.border, g.border)} !important; }`,
    `[data-tursa-alert="success"] { background-color: ${safeCssColor(f.successBg, 'rgba(16,185,129,0.14)')} !important; color: ${safeCssColor(f.successText, '#A7F3D0')} !important; }`,
    `[data-tursa-alert="error"] { background-color: ${safeCssColor(f.errorBg, 'rgba(239,68,68,0.14)')} !important; color: ${safeCssColor(f.errorText, '#FECACA')} !important; }`,
    `[data-tursa-admin-sidebar] { background-color: ${safeCssColor(d.sidebarBg, g.secondaryBg)} !important; color: ${safeCssColor(d.sidebarText, g.mainText)} !important; }`,
    `[data-tursa-admin-nav="active"] { background-color: ${safeCssColor(d.activeMenuBg, 'rgba(255,255,255,0.08)')} !important; color: ${safeCssColor(d.activeMenuText, g.accent)} !important; }`,
    `[data-tursa-admin-header] { background-color: ${safeCssColor(d.headerBg, g.navBg)} !important; }`,
    `[data-tursa-admin-card] { background-color: ${safeCssColor(d.cardBg, g.cardBg)} !important; }`,
    `[data-tursa-admin-stat] { background-color: ${safeCssColor(d.statsCardBg, g.cardBg)} !important; }`,
    `[data-tursa-admin-table] thead { background-color: ${safeCssColor(d.tableHeaderBg, g.cardBg)} !important; }`,
    `[data-tursa-admin-table] { background-color: ${safeCssColor(d.tableBg, g.cardBg)} !important; }`,
    `[data-tursa-admin-badge] { background-color: ${safeCssColor(d.statusBadgeBg, g.cardBg)} !important; color: ${safeCssColor(d.statusBadgeText, g.accent)} !important; }`,
  );

  // Form inputs (skip color inputs!)
  rules.push(
    `input:not([type="color"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select { background-color: ${safeCssColor(f.inputBg, g.cardBg)}; color: ${safeCssColor(f.inputText, g.mainText)}; border-color: ${safeCssColor(f.border, g.border)}; accent-color: ${safeCssColor(f.checkboxAccent, g.primaryBrand)}; }`,
    `input:not([type="color"])::placeholder, textarea::placeholder { color: ${safeCssColor(f.placeholder, g.secondaryText)}; }`,
    `input:not([type="color"]):focus, textarea:focus, select:focus { border-color: ${safeCssColor(f.focusBorder, g.accent)}; outline-color: ${safeCssColor(f.focusBorder, g.accent)}; }`,
    `select option { background-color: ${safeCssColor(f.dropdownBg, g.cardBg)}; color: ${safeCssColor(f.dropdownText, g.mainText)}; }`,
    `input[type="checkbox"], input[type="radio"] { accent-color: ${safeCssColor(f.checkboxAccent, g.primaryBrand)}; }`,
  );

  // Ensure legacy mint & editorial hex utilities harmonize with active theme/day-night palette
  const primaryHex = safeCssColor(g.primaryBrand, '#E9E2D5');
  const secondaryHex = safeCssColor(g.secondaryBrand, '#B9A98B');
  const accentHex = safeCssColor(g.accent, '#B9A98B');
  const bgHex = safeCssColor(g.mainBg, '#0D0D0D');
  const surfHex = safeCssColor(g.secondaryBg, '#171717');
  const cardHex = safeCssColor(g.cardBg, '#202020');
  const textHex = safeCssColor(g.mainText, '#E9E2D5');
  const headHex = safeCssColor(g.headingText, '#E9E2D5');
  const mutedHex = safeCssColor(g.secondaryText, '#AAA49A');
  const borderHex = safeCssColor(g.border, '#38342F');
  const accentFg = isLightColor(primaryHex) ? '#111111' : '#F5F1E8';

  if (isCustomPalette || g.accent.toUpperCase() !== '#A8E6C1' || g.mainBg.toUpperCase() !== '#0A0A0A') {
    rules.push(
      `body { background-color: ${bgHex} !important; color: ${textHex} !important; }`,
      `.bg-\\[\\#0A0A0A\\], .bg-\\[\\#0D0F0D\\], .bg-\\[\\#0B0B0A\\], .bg-\\[\\#080807\\], .bg-\\[\\#080908\\], .bg-\\[\\#0E100E\\] { background-color: ${bgHex} !important; }`,
      `.bg-\\[\\#121210\\], .bg-\\[\\#111311\\], .bg-\\[\\#101210\\], .bg-\\[\\#0F110F\\], .bg-\\[\\#121412\\] { background-color: ${surfHex} !important; }`,
      `.bg-\\[\\#141412\\], .bg-\\[\\#131614\\], .bg-\\[\\#161816\\], .bg-\\[\\#191816\\], .bg-\\[\\#181A18\\] { background-color: ${cardHex} !important; }`,
      `.text-\\[\\#A8E6C1\\] { color: ${accentHex} !important; }`,
      `.text-\\[\\#50C878\\] { color: ${secondaryHex} !important; }`,
      `.bg-\\[\\#A8E6C1\\] { background-color: ${primaryHex} !important; }`,
      `.bg-\\[\\#A8E6C1\\].text-\\[\\#0A0A0A\\], .bg-\\[\\#A8E6C1\\].text-\\[\\#0D0F0D\\], .bg-\\[\\#A8E6C1\\].text-\\[\\#0A0B0A\\], .bg-\\[\\#A8E6C1\\].text-black { color: ${accentFg} !important; }`,
      `.border-\\[\\#A8E6C1\\], .border-\\[\\#A8E6C1\\]\\/30, .border-\\[\\#A8E6C1\\]\\/35, .border-\\[\\#A8E6C1\\]\\/40, .border-\\[\\#A8E6C1\\]\\/50 { border-color: ${accentHex} !important; }`,
      `.bg-\\[\\#50C878\\] { background-color: ${secondaryHex} !important; }`,
      `.text-\\[\\#FAF8F3\\], .text-\\[\\#F6F2E9\\], .text-\\[\\#F5F2EC\\], .text-\\[\\#D8DDD9\\] { color: ${isLight ? headHex : textHex} !important; }`,
      `.text-\\[\\#9C9890\\], .text-\\[\\#A39E93\\], .text-\\[\\#8A857C\\], .text-\\[\\#A8AEA9\\], .text-\\[\\#C8CFCB\\] { color: ${mutedHex} !important; }`,
      `.border-\\[\\#F6F2E9\\]\\/10, .border-\\[\\#F6F2E9\\]\\/12, .border-\\[\\#F6F2E9\\]\\/15, .border-\\[\\#F6F2E9\\]\\/20, .border-white\\/10, .border-white\\/\\[0\\.06\\], .border-white\\/\\[0\\.07\\], .border-white\\/\\[0\\.08\\], .border-white\\/\\[0\\.1\\], .border-white\\/\\[0\\.12\\], .border-white\\/\\[0\\.14\\] { border-color: ${borderHex} !important; }`,
    );

    if (isLight) {
      const footerIsLight = isLightColor(safeCssColor(s.footerBg, g.footerBg));
      rules.push(
        // Harmonize editorial obsidian classes cleanly into Warm Ivory Day Mode
        `.bg-\\[\\#0D0D0D\\], .bg-\\[\\#0C0E0C\\], .bg-\\[\\#0E0E0C\\] { background-color: ${bgHex} !important; }`,
        `.bg-\\[\\#171717\\], .bg-\\[\\#141714\\], .bg-\\[\\#121512\\] { background-color: ${surfHex} !important; }`,
        `.bg-\\[\\#202020\\], .bg-\\[\\#202020\\]\\/60 { background-color: ${cardHex} !important; }`,
        `.bg-\\[\\#E9E2D5\\] { background-color: ${primaryHex} !important; color: ${accentFg} !important; }`,
        `.text-\\[\\#E9E2D5\\], .text-\\[\\#DCE0DC\\], .text-\\[\\#E4E7E4\\], .text-\\[\\#D5DAD6\\] { color: ${textHex} !important; }`,
        `.text-\\[\\#AAA49A\\], .text-\\[\\#7B827D\\], .text-\\[\\#747B76\\], .text-\\[\\#7D847F\\], .text-\\[\\#68706A\\] { color: ${mutedHex} !important; }`,
        `.text-\\[\\#B9A98B\\] { color: ${accentHex} !important; }`,
        `.border-\\[\\#38342F\\] { border-color: ${borderHex} !important; }`,
        `.bg-\\[\\#B9A98B\\] { background-color: ${accentHex} !important; }`,
        `.bg-black\\/80, .bg-black\\/60, .bg-\\[\\#0A0A0A\\]\\/95, .bg-\\[\\#0A0A0A\\]\\/90 { background-color: rgba(245, 241, 232, 0.94) !important; }`,
        `.text-white { color: ${headHex}; }`,
        `.border-white\\/15, .border-white\\/20 { border-color: ${borderHex} !important; }`,
        `.hover\\:bg-white\\/\\[0\\.06\\]:hover, .hover\\:bg-white\\/\\[0\\.05\\]:hover { background-color: rgba(22, 20, 18, 0.06) !important; }`,
        `.hover\\:text-\\[\\#E9E2D5\\]:hover, .hover\\:text-\\[\\#FAF8F3\\]:hover { color: ${headHex} !important; }`,
        `.bg-\\[\\#713C42\\]\\/20 { background-color: rgba(113, 60, 66, 0.1) !important; }`,
        // Footer readability based on actual footer surface lightness
        footerIsLight
          ? `[data-tursa-section="footer"] .text-\\[\\#FAF8F3\\], [data-tursa-section="footer"] .text-\\[\\#F6F2E9\\], [data-tursa-section="footer"] .text-\\[\\#E9E2D5\\] { color: ${headHex} !important; }`
          : `[data-tursa-section="footer"] .text-\\[\\#FAF8F3\\], [data-tursa-section="footer"] .text-\\[\\#F6F2E9\\], [data-tursa-section="footer"] .text-\\[\\#E9E2D5\\] { color: #F5F1E8 !important; }`,
        footerIsLight
          ? `[data-tursa-section="footer"] .text-\\[\\#9C9890\\], [data-tursa-section="footer"] .text-\\[\\#AAA49A\\] { color: ${mutedHex} !important; }`
          : `[data-tursa-section="footer"] .text-\\[\\#9C9890\\], [data-tursa-section="footer"] .text-\\[\\#AAA49A\\] { color: #A1A1AA !important; }`,
        footerIsLight
          ? `[data-tursa-section="footer"] .text-white { color: ${headHex}; }`
          : `[data-tursa-section="footer"] .text-white, [data-tursa-btn] .text-white { color: #FFFFFF; }`,
        // Protect dark photo overlays so ivory text on photography stays sharp in Day mode
        `[data-tursa-overlay="dark"], [data-tursa-overlay="dark"] h2, [data-tursa-overlay="dark"] h3, [data-tursa-overlay="dark"] p, [data-tursa-overlay="dark"] span, [data-tursa-overlay="dark"] svg { color: #E9E2D5 !important; }`,
        `[data-tursa-overlay="dark"] .text-\\[\\#B9A98B\\], [data-tursa-overlay="dark"] [data-tursa-overlay-accent] { color: #D8BB83 !important; }`,
        `[data-tursa-overlay="dark"].bg-\\[\\#0D0D0D\\]\\/80, [data-tursa-overlay="dark"] .bg-\\[\\#0D0D0D\\]\\/80, [data-tursa-overlay="dark"].bg-\\[\\#0D0D0D\\]\\/85, [data-tursa-overlay="dark"] .bg-\\[\\#0D0D0D\\]\\/85, [data-tursa-overlay="dark"].bg-\\[\\#0D0D0D\\]\\/90, [data-tursa-overlay="dark"] .bg-\\[\\#0D0D0D\\]\\/90, [data-tursa-overlay="dark"].bg-\\[\\#0D0D0D\\]\\/75, [data-tursa-overlay="dark"] .bg-\\[\\#0D0D0D\\]\\/75 { background-color: rgba(13, 13, 13, 0.78) !important; border-color: rgba(233, 226, 213, 0.24) !important; }`,
        `[data-tursa-overlay="dark"] .bg-\\[\\#713C42\\] { background-color: #713C42 !important; color: #E9E2D5 !important; }`,
        `[data-tursa-overlay="dark"].bg-\\[\\#0D0D0D\\]\\/70 { background-color: rgba(13, 13, 13, 0.68) !important; }`,
      );
    }
  }

  return rules.join('\n');
}

function deriveDayPalette(base: ExtendedThemeColors): ExtendedThemeColors {
  const mainBg = '#F5F1E8';
  const secondaryBg = '#ECE5D8';
  const cardBg = '#FCF9F2';
  const mainText = '#161412';
  const headingText = '#161412';
  const secondaryText = '#665E52';
  const accent = '#8F754B';
  const border = '#D6CCBC';

  return {
    ...base,
    presetId: 'tursa-editorial-day',
    global: {
      ...base.global,
      primaryBrand: mainText,
      secondaryBrand: accent,
      accent,
      mainBg,
      secondaryBg,
      cardBg,
      navBg: mainBg,
      footerBg: secondaryBg,
      mainText,
      secondaryText,
      headingText,
      border,
    },
    sections: {
      ...base.sections,
      promoBannerBg: secondaryBg,
      promoBannerText: '#5C4B30',
      navBg: mainBg,
      navText: mainText,
      heroBg: mainBg,
      heroText: headingText,
      offerSectionBg: cardBg,
      offerSectionText: headingText,
      countdownBg: mainBg,
      countdownText: headingText,
      jerseyCardsBg: cardBg,
      otherProductsBg: cardBg,
      categoriesBg: mainBg,
      giftBoxBg: secondaryBg,
      customJerseyBg: mainBg,
      wholesaleBg: secondaryBg,
      reviewsBg: mainBg,
      aboutBg: secondaryBg,
      trustBg: secondaryBg,
      contactBg: mainBg,
      footerBg: secondaryBg,
      footerText: mainText,
    },
    productOffer: {
      ...base.productOffer,
      productName: headingText,
      productDesc: secondaryText,
      originalPrice: secondaryText,
      discountedPrice: '#713C42',
      discountBadgeBg: '#713C42',
      discountBadgeText: '#F5F1E8',
      newArrivalBadgeBg: '#161412',
      newArrivalBadgeText: '#F5F1E8',
      offerCardBg: cardBg,
      giftBoxCardBg: cardBg,
      countdownBg: mainBg,
      countdownText: headingText,
      sizeButtonBg: cardBg,
      sizeButtonActiveBg: mainText,
      sizeButtonActiveText: '#F5F1E8',
      variantSelectorBorder: border,
    },
    forms: {
      ...base.forms,
      inputBg: cardBg,
      inputText: mainText,
      placeholder: '#7C7365',
      border,
      focusBorder: accent,
      dropdownBg: cardBg,
      dropdownText: mainText,
      modalBg: mainBg,
      checkboxAccent: mainText,
      successBg: 'rgba(22, 101, 52, 0.1)',
      successText: '#166534',
      errorBg: 'rgba(113, 60, 66, 0.12)',
      errorText: '#713C42',
    },
    dashboard: {
      ...base.dashboard,
      sidebarBg: secondaryBg,
      sidebarText: mainText,
      activeMenuBg: 'rgba(22, 20, 18, 0.08)',
      activeMenuText: '#6F5834',
      headerBg: mainBg,
      cardBg,
      statsCardBg: cardBg,
      tableHeaderBg: secondaryBg,
      tableBg: cardBg,
      statusBadgeBg: secondaryBg,
      statusBadgeText: '#6F5834',
    },
  };
}

function deriveDayActionButtons(base: ActionButtonSystemSettings): ActionButtonSystemSettings {
  const primaryPatch = {
    useGradient: false,
    bg: '#161412',
    text: '#F5F1E8',
    border: '#161412',
    hoverBg: '#2C2824',
    hoverText: '#F5F1E8',
    activeBg: '#0D0D0D',
    disabledBg: '#D6CCBC',
    focusColor: '#8F754B',
  };
  const secondaryPatch = {
    useGradient: false,
    bg: '#FCF9F2',
    text: '#161412',
    border: '#D6CCBC',
    hoverBg: '#ECE5D8',
    hoverText: '#161412',
    activeBg: '#DFD6C5',
    disabledBg: '#ECE5D8',
    focusColor: '#8F754B',
  };
  const updatedOverrides = { ...base.overrides };
  for (const key of ['shopNow', 'buyNow', 'orderNow', 'addToCart', 'offerClaim', 'save', 'publish', 'update', 'submit'] as const) {
    updatedOverrides[key] = { ...(updatedOverrides[key] || {}), ...primaryPatch };
  }
  for (const key of ['contact', 'login', 'edit', 'dashboardAction'] as const) {
    updatedOverrides[key] = { ...(updatedOverrides[key] || {}), ...secondaryPatch };
  }
  return {
    ...base,
    globalPrimary: { ...base.globalPrimary, ...primaryPatch },
    overrides: updatedOverrides,
  };
}

export function applyThemeToDocument(
  theme: ThemeConfig,
  overrideTypography?: TypographySettings,
  overridePalette?: ExtendedThemeColors,
  overrideButtons?: ActionButtonSystemSettings,
  mode: ThemeMode = 'night',
) {
  if (typeof document === 'undefined' || !theme) return;
  const root = document.documentElement;
  const typo = overrideTypography || resolveTypography(theme);
  const rawPalette = overridePalette || resolvePalette(theme);
  const rawButtons = overrideButtons || resolveActionButtonSystem(theme);
  const isDay = mode === 'day';
  const palette = isDay ? deriveDayPalette(rawPalette) : rawPalette;
  const actionButtons = isDay ? deriveDayActionButtons(rawButtons) : rawButtons;
  const g = palette.global;

  root.dataset.tursaMode = mode;
  root.classList.toggle('dark', !isDay);

  // Core CSS vars synced with active palette & Day/Night mode
  root.style.setProperty('--tursa-bg', g.mainBg || theme.bgColor || DEFAULT_LUXURY_THEME.bgColor);
  root.style.setProperty('--tursa-surface', g.secondaryBg || theme.surfaceColor || DEFAULT_LUXURY_THEME.surfaceColor);
  root.style.setProperty('--tursa-elevated', g.cardBg || theme.elevatedColor || DEFAULT_LUXURY_THEME.elevatedColor);
  root.style.setProperty('--tursa-accent', g.accent || g.primaryBrand || theme.accentColor || DEFAULT_LUXURY_THEME.accentColor);
  root.style.setProperty('--tursa-accent-secondary', g.secondaryBrand || theme.accentHoverColor || DEFAULT_LUXURY_THEME.accentHoverColor);
  root.style.setProperty('--tursa-accent-hover', g.secondaryBrand || theme.accentHoverColor || DEFAULT_LUXURY_THEME.accentHoverColor);
  root.style.setProperty('--tursa-text', g.mainText || typo.bodyColor || theme.textColor || DEFAULT_LUXURY_THEME.textColor);
  root.style.setProperty('--tursa-heading-color', g.headingText || typo.headingColor || theme.textColor || '#FAF8F3');
  root.style.setProperty('--tursa-muted', g.secondaryText || typo.mutedColor || theme.mutedTextColor || DEFAULT_LUXURY_THEME.mutedTextColor);
  root.style.setProperty('--tursa-border', g.border || 'rgba(246, 242, 233, 0.14)');
  root.style.setProperty('--tursa-nav-bg', g.navBg || g.mainBg);
  root.style.setProperty('--tursa-footer-bg', g.footerBg || g.mainBg);

  // Fonts: Hero (Cormorant Garamond), Promo/Brand/Section (Playfair Display), Body (Montserrat), Alt Serif (Libre Baskerville)
  root.style.setProperty(
    '--tursa-hero-font',
    FONT_STACKS[typo.primaryHeadingFont] || FONT_STACKS['Cormorant Garamond'],
  );
  root.style.setProperty(
    '--tursa-display-font',
    FONT_STACKS[typo.promoHeadingFont] || FONT_STACKS['Playfair Display'],
  );
  root.style.setProperty(
    '--tursa-promo-font',
    FONT_STACKS[typo.promoHeadingFont] || FONT_STACKS['Playfair Display'],
  );
  root.style.setProperty(
    '--tursa-body-font',
    FONT_STACKS[typo.bodyFont] || FONT_STACKS.Montserrat,
  );
  root.style.setProperty(
    '--tursa-alt-serif-font',
    FONT_STACKS[typo.altSerifFont] || FONT_STACKS['Libre Baskerville'],
  );

  // Separate desktop & mobile typography tokens (consumed cleanly by @media in src/index.css)
  root.style.setProperty('--tursa-hero-size-desktop', `${typo.desktop.heroSizeRem}rem`);
  root.style.setProperty('--tursa-section-size-desktop', `${typo.desktop.sectionSizeRem}rem`);
  root.style.setProperty('--tursa-body-size-desktop', `${typo.desktop.bodySizePx}px`);
  root.style.setProperty('--tursa-heading-weight-desktop', String(typo.desktop.headingWeight));
  root.style.setProperty('--tursa-body-weight-desktop', String(typo.desktop.bodyWeight));
  root.style.setProperty('--tursa-heading-lh-desktop', String(typo.desktop.headingLineHeight));
  root.style.setProperty('--tursa-body-lh-desktop', String(typo.desktop.bodyLineHeight));
  root.style.setProperty('--tursa-heading-ls-desktop', `${typo.desktop.headingLetterSpacingEm}em`);
  root.style.setProperty('--tursa-body-ls-desktop', `${typo.desktop.bodyLetterSpacingEm}em`);

  root.style.setProperty('--tursa-hero-size-mobile', `${typo.mobile.heroSizeRem}rem`);
  root.style.setProperty('--tursa-section-size-mobile', `${typo.mobile.sectionSizeRem}rem`);
  root.style.setProperty('--tursa-body-size-mobile', `${typo.mobile.bodySizePx}px`);
  root.style.setProperty('--tursa-heading-weight-mobile', String(typo.mobile.headingWeight));
  root.style.setProperty('--tursa-body-weight-mobile', String(typo.mobile.bodyWeight));
  root.style.setProperty('--tursa-heading-lh-mobile', String(typo.mobile.headingLineHeight));
  root.style.setProperty('--tursa-body-lh-mobile', String(typo.mobile.bodyLineHeight));
  root.style.setProperty('--tursa-heading-ls-mobile', `${typo.mobile.headingLetterSpacingEm}em`);
  root.style.setProperty('--tursa-body-ls-mobile', `${typo.mobile.bodyLetterSpacingEm}em`);

  root.style.setProperty(
    '--tursa-eyebrow-transform',
    typo.editorialUppercaseEyebrows ? 'uppercase' : 'none',
  );

  const rad = RADIUS_MAP[theme.borderRadius] || RADIUS_MAP.sharp;
  root.style.setProperty('--tursa-radius', rad.card);
  root.style.setProperty('--tursa-btn-radius', rad.btn);
  root.style.setProperty('--tursa-section-py', SPACING_MAP[theme.sectionSpacing] || SPACING_MAP.normal);
  root.style.setProperty('--tursa-body-size', `${typo.desktop.bodySizePx}px`);
  root.style.setProperty('--tursa-heading-scale', HEADING_SCALE_MAP[theme.headingScale] || '1');

  // Dynamic stylesheet for complete colour & section customization
  const styleId = 'tursa-dynamic-theme';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = buildDynamicThemeCss(palette);

  // Dedicated Champagne Gold Gradient Action Button System stylesheet
  const btnStyleId = 'tursa-action-buttons';
  let btnStyleEl = document.getElementById(btnStyleId) as HTMLStyleElement | null;
  if (!btnStyleEl) {
    btnStyleEl = document.createElement('style');
    btnStyleEl.id = btnStyleId;
    document.head.appendChild(btnStyleEl);
  }
  btnStyleEl.textContent = buildActionButtonCss(actionButtons);
}

export function applySeoMeta(title: string, description: string, ogImage?: string) {
  if (typeof document === 'undefined') return;
  if (title) document.title = title;
  const ensureMeta = (attr: 'name' | 'property', key: string, value: string) => {
    if (!value) return;
    let el = document.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', value);
  };
  ensureMeta('name', 'description', description);
  ensureMeta('property', 'og:title', title);
  ensureMeta('property', 'og:description', description);
  if (ogImage) ensureMeta('property', 'og:image', ogImage);
}

export function setJsonLdSchema(id: string, data: Record<string, unknown> | null) {
  if (typeof document === 'undefined') return;
  const domId = `tursa-jsonld-${id}`;
  const existing = document.getElementById(domId);
  if (!data) {
    if (existing) existing.remove();
    return;
  }
  const script = existing || document.createElement('script');
  script.id = domId;
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(data);
  if (!existing) document.head.appendChild(script);
}
