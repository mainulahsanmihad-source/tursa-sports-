import type { ThemeConfig, TypographySettings } from '../types.ts';

export const DEFAULT_TYPOGRAPHY: TypographySettings = {
  primaryHeadingFont: 'Cormorant Garamond',
  promoHeadingFont: 'Playfair Display',
  bodyFont: 'Montserrat',
  altSerifFont: 'Libre Baskerville',
  headingColor: '#FAF8F3',
  bodyColor: '#F6F2E9',
  mutedColor: '#9C9890',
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
  bgColor: '#0A0A0A',
  surfaceColor: '#121210',
  elevatedColor: '#191816',
  accentColor: '#A8E6C1',
  accentHoverColor: '#50C878',
  textColor: '#F6F2E9',
  mutedTextColor: '#9C9890',
  displayFont: 'Cormorant Garamond',
  bodyFont: 'Montserrat',
  headingScale: 'normal',
  bodySize: 'md',
  borderRadius: 'sharp',
  buttonStyle: 'solid',
  sectionSpacing: 'normal',
  cardLayout: 'bordered',
  typography: DEFAULT_TYPOGRAPHY,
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

export function applyThemeToDocument(theme: ThemeConfig, overrideTypography?: TypographySettings) {
  if (typeof document === 'undefined' || !theme) return;
  const root = document.documentElement;
  const typo = overrideTypography || resolveTypography(theme);

  root.style.setProperty('--tursa-bg', theme.bgColor || DEFAULT_LUXURY_THEME.bgColor);
  root.style.setProperty('--tursa-surface', theme.surfaceColor || DEFAULT_LUXURY_THEME.surfaceColor);
  root.style.setProperty('--tursa-elevated', theme.elevatedColor || DEFAULT_LUXURY_THEME.elevatedColor);
  root.style.setProperty('--tursa-accent', theme.accentColor || DEFAULT_LUXURY_THEME.accentColor);
  root.style.setProperty('--tursa-accent-secondary', theme.accentHoverColor || DEFAULT_LUXURY_THEME.accentHoverColor);
  root.style.setProperty('--tursa-accent-hover', theme.accentHoverColor || DEFAULT_LUXURY_THEME.accentHoverColor);
  root.style.setProperty('--tursa-text', typo.bodyColor || theme.textColor || DEFAULT_LUXURY_THEME.textColor);
  root.style.setProperty('--tursa-heading-color', typo.headingColor || theme.textColor || '#FAF8F3');
  root.style.setProperty('--tursa-muted', typo.mutedColor || theme.mutedTextColor || DEFAULT_LUXURY_THEME.mutedTextColor);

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
