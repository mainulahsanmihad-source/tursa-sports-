import type {
  ButtonColorConfig,
  ButtonColorKey,
  ExtendedThemeColors,
  ThemeConfig,
} from '../types.ts';

export interface ThemePresetDefinition {
  id: string;
  name: string;
  description: string;
  swatches: [string, string, string, string];
  isLight?: boolean;
  palette: ExtendedThemeColors;
}

export const BUTTON_COLOR_KEYS: ButtonColorKey[] = [
  'shopNow',
  'buyNow',
  'orderNow',
  'addToCart',
  'whatsapp',
  'contact',
  'offerClaim',
  'login',
  'save',
  'edit',
  'delete',
  'publish',
  'update',
  'submit',
  'dashboardAction',
];

export const BUTTON_COLOR_META: Record<ButtonColorKey, { label: string; sample: string; group: 'storefront' | 'dashboard' }> = {
  shopNow: { label: 'Shop Now', sample: 'Shop Now', group: 'storefront' },
  buyNow: { label: 'Buy Now', sample: 'Buy Now', group: 'storefront' },
  orderNow: { label: 'Order Now', sample: 'Order Now', group: 'storefront' },
  addToCart: { label: 'Add to Cart', sample: 'Add to Bag', group: 'storefront' },
  whatsapp: { label: 'WhatsApp', sample: 'Chat on WhatsApp', group: 'storefront' },
  contact: { label: 'Contact', sample: 'Contact Us', group: 'storefront' },
  offerClaim: { label: 'Offer Claim', sample: 'Claim Offer', group: 'storefront' },
  login: { label: 'Login', sample: 'Sign In', group: 'storefront' },
  save: { label: 'Save', sample: 'Save Changes', group: 'dashboard' },
  edit: { label: 'Edit', sample: 'Edit', group: 'dashboard' },
  delete: { label: 'Delete', sample: 'Delete', group: 'dashboard' },
  publish: { label: 'Publish', sample: 'Publish', group: 'dashboard' },
  update: { label: 'Update', sample: 'Update', group: 'dashboard' },
  submit: { label: 'Submit', sample: 'Submit', group: 'storefront' },
  dashboardAction: { label: 'Dashboard Action', sample: 'Manage', group: 'dashboard' },
};

function makeButtons(
  primaryBg: string,
  primaryText: string,
  primaryHoverBg: string,
  surfaceBg: string,
  surfaceText: string,
  borderColor: string,
  accent: string,
  dangerBg = '#7F1D1D',
  dangerHover = '#991B1B',
  radiusPx = 2,
): Record<ButtonColorKey, ButtonColorConfig> {
  const solidPrimary: ButtonColorConfig = {
    bg: primaryBg,
    text: primaryText,
    border: primaryBg,
    hoverBg: primaryHoverBg,
    hoverText: primaryText,
    activeBg: primaryHoverBg,
    disabledBg: 'rgba(128,128,128,0.28)',
    radiusPx,
  };
  const outlined: ButtonColorConfig = {
    bg: surfaceBg,
    text: surfaceText,
    border: borderColor,
    hoverBg: primaryHoverBg,
    hoverText: primaryText,
    activeBg: primaryBg,
    disabledBg: 'rgba(128,128,128,0.22)',
    radiusPx,
  };
  return {
    shopNow: { ...solidPrimary },
    buyNow: { ...solidPrimary },
    orderNow: { ...solidPrimary },
    addToCart: {
      bg: surfaceBg,
      text: surfaceText,
      border: accent,
      hoverBg: accent,
      hoverText: primaryText,
      activeBg: primaryHoverBg,
      disabledBg: 'rgba(128,128,128,0.22)',
      radiusPx,
    },
    whatsapp: {
      bg: '#16A34A',
      text: '#FFFFFF',
      border: '#16A34A',
      hoverBg: '#15803D',
      hoverText: '#FFFFFF',
      activeBg: '#166534',
      disabledBg: 'rgba(22,163,74,0.35)',
      radiusPx: Math.max(radiusPx, 2),
    },
    contact: { ...outlined },
    offerClaim: { ...solidPrimary },
    login: { ...outlined },
    save: { ...solidPrimary },
    edit: { ...outlined },
    delete: {
      bg: dangerBg,
      text: '#FEE2E2',
      border: dangerBg,
      hoverBg: dangerHover,
      hoverText: '#FFFFFF',
      activeBg: dangerHover,
      disabledBg: 'rgba(127,29,29,0.35)',
      radiusPx,
    },
    publish: { ...solidPrimary },
    update: { ...solidPrimary },
    submit: { ...solidPrimary },
    dashboardAction: {
      bg: surfaceBg,
      text: surfaceText,
      border: borderColor,
      hoverBg: accent,
      hoverText: primaryText,
      activeBg: primaryHoverBg,
      disabledBg: 'rgba(128,128,128,0.2)',
      radiusPx,
    },
  };
}

function makePresetPalette(opts: {
  presetId: string;
  isLight?: boolean;
  primaryBrand: string;
  secondaryBrand: string;
  accent: string;
  accentText: string;
  mainBg: string;
  secondaryBg: string;
  cardBg: string;
  elevatedBg: string;
  navBg: string;
  footerBg: string;
  mainText: string;
  secondaryText: string;
  headingText: string;
  border: string;
  badgeBg?: string;
  badgeText?: string;
}): ExtendedThemeColors {
  const light = Boolean(opts.isLight);
  const border = opts.border;
  const inputBg = light ? '#FFFFFF' : opts.elevatedBg;
  const successBg = light ? '#ECFDF5' : 'rgba(16, 185, 129, 0.14)';
  const successText = light ? '#065F46' : '#A7F3D0';
  const errorBg = light ? '#FEF2F2' : 'rgba(239, 68, 68, 0.14)';
  const errorText = light ? '#991B1B' : '#FECACA';

  return {
    presetId: opts.presetId,
    global: {
      primaryBrand: opts.primaryBrand,
      secondaryBrand: opts.secondaryBrand,
      accent: opts.accent,
      mainBg: opts.mainBg,
      secondaryBg: opts.secondaryBg,
      cardBg: opts.cardBg,
      navBg: opts.navBg,
      footerBg: opts.footerBg,
      mainText: opts.mainText,
      secondaryText: opts.secondaryText,
      headingText: opts.headingText,
      border,
    },
    buttons: makeButtons(
      opts.primaryBrand,
      opts.accentText,
      opts.secondaryBrand,
      opts.cardBg,
      opts.mainText,
      border,
      opts.accent,
      light ? '#B91C1C' : '#7F1D1D',
      light ? '#991B1B' : '#991B1B',
      2,
    ),
    sections: {
      heroBg: opts.mainBg,
      heroText: opts.headingText,
      navBg: opts.navBg,
      navText: opts.mainText,
      promoBannerBg: opts.secondaryBg,
      promoBannerText: opts.accent,
      offerSectionBg: opts.secondaryBg,
      offerSectionText: opts.headingText,
      countdownBg: opts.elevatedBg,
      countdownText: opts.accent,
      categoriesBg: opts.mainBg,
      jerseyCardsBg: opts.cardBg,
      otherProductsBg: opts.cardBg,
      giftBoxBg: opts.secondaryBg,
      customJerseyBg: opts.mainBg,
      wholesaleBg: opts.secondaryBg,
      reviewsBg: opts.mainBg,
      aboutBg: opts.secondaryBg,
      trustBg: opts.secondaryBg,
      contactBg: opts.mainBg,
      footerBg: opts.footerBg,
      footerText: opts.mainText,
    },
    productOffer: {
      productName: opts.headingText,
      productDesc: opts.secondaryText,
      originalPrice: opts.secondaryText,
      discountedPrice: opts.accent,
      discountBadgeBg: opts.badgeBg || opts.primaryBrand,
      discountBadgeText: opts.badgeText || opts.accentText,
      newArrivalBadgeBg: light ? '#111827' : '#262624',
      newArrivalBadgeText: light ? '#FFFFFF' : opts.headingText,
      outOfStockBadgeBg: light ? '#FEE2E2' : '#450A0A',
      outOfStockBadgeText: light ? '#991B1B' : '#FECACA',
      variantSelectorBg: opts.elevatedBg,
      variantSelectorBorder: border,
      sizeButtonBg: opts.cardBg,
      sizeButtonActiveBg: opts.primaryBrand,
      sizeButtonActiveText: opts.accentText,
      giftBoxCardBg: opts.elevatedBg,
      offerCardBg: opts.cardBg,
      countdownBg: opts.elevatedBg,
      countdownText: opts.accent,
    },
    forms: {
      inputBg,
      inputText: opts.mainText,
      placeholder: opts.secondaryText,
      border,
      focusBorder: opts.accent,
      dropdownBg: inputBg,
      dropdownText: opts.mainText,
      checkboxAccent: opts.primaryBrand,
      modalBg: opts.secondaryBg,
      successBg,
      successText,
      errorBg,
      errorText,
    },
    dashboard: {
      sidebarBg: opts.secondaryBg,
      sidebarText: opts.mainText,
      activeMenuBg: light ? 'rgba(17,24,39,0.08)' : 'rgba(255,255,255,0.08)',
      activeMenuText: opts.accent,
      headerBg: opts.navBg,
      cardBg: opts.cardBg,
      statsCardBg: opts.elevatedBg,
      tableHeaderBg: opts.elevatedBg,
      tableBg: opts.cardBg,
      actionButtonBg: opts.primaryBrand,
      actionButtonText: opts.accentText,
      statusBadgeBg: opts.elevatedBg,
      statusBadgeText: opts.accent,
    },
  };
}

export const DEFAULT_EDITORIAL_PALETTE: ExtendedThemeColors = makePresetPalette({
  presetId: 'editorial-obsidian',
  primaryBrand: '#E9E2D5',
  secondaryBrand: '#B9A98B',
  accent: '#B9A98B',
  accentText: '#111111',
  mainBg: '#0D0D0D',
  secondaryBg: '#171717',
  cardBg: '#202020',
  elevatedBg: '#1A1917',
  navBg: '#0D0D0D',
  footerBg: '#0D0D0D',
  mainText: '#E9E2D5',
  secondaryText: '#AAA49A',
  headingText: '#E9E2D5',
  border: '#38342F',
  badgeBg: '#713C42',
  badgeText: '#E9E2D5',
});

export const DEFAULT_MINT_PALETTE: ExtendedThemeColors = makePresetPalette({
  presetId: 'tursa-mint',
  primaryBrand: '#A8E6C1',
  secondaryBrand: '#50C878',
  accent: '#A8E6C1',
  accentText: '#0A0A0A',
  mainBg: '#0A0A0A',
  secondaryBg: '#121210',
  cardBg: '#141412',
  elevatedBg: '#191816',
  navBg: '#0B0B0A',
  footerBg: '#080807',
  mainText: '#F6F2E9',
  secondaryText: '#9C9890',
  headingText: '#FAF8F3',
  border: 'rgba(246, 242, 233, 0.14)',
});

export const THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: 'editorial-obsidian',
    name: 'Editorial Obsidian & Gold',
    description: 'Signature luxury black, charcoal, warm ivory, antique gold, and subtle burgundy accents.',
    swatches: ['#0D0D0D', '#202020', '#E9E2D5', '#B9A98B'],
    palette: DEFAULT_EDITORIAL_PALETTE,
  },
  {
    id: 'tursa-mint',
    name: 'Luxury Mint & Emerald',
    description: 'Black & charcoal editorial palette with mint & emerald highlights.',
    swatches: ['#0A0A0A', '#141412', '#A8E6C1', '#50C878'],
    palette: DEFAULT_MINT_PALETTE,
  },
  {
    id: 'classic-black-gold',
    name: 'Classic Black & Gold',
    description: 'Timeless obsidian canvas paired with champagne gold accents and warm ivory text.',
    swatches: ['#0B0B0A', '#161412', '#D4AF37', '#C5A96A'],
    palette: makePresetPalette({
      presetId: 'classic-black-gold',
      primaryBrand: '#D4AF37',
      secondaryBrand: '#C5A96A',
      accent: '#D4AF37',
      accentText: '#0B0B0A',
      mainBg: '#0B0B0A',
      secondaryBg: '#141210',
      cardBg: '#161412',
      elevatedBg: '#1F1B16',
      navBg: '#0A0908',
      footerBg: '#070606',
      mainText: '#F5EFE2',
      secondaryText: '#A39A8A',
      headingText: '#FFFDF7',
      border: 'rgba(212, 175, 55, 0.22)',
    }),
  },
  {
    id: 'luxury-black-white',
    name: 'Luxury Black & White',
    description: 'High-contrast monochrome fashion house styling in obsidian and crisp alabaster.',
    swatches: ['#090909', '#161616', '#FFFFFF', '#D4D4D4'],
    palette: makePresetPalette({
      presetId: 'luxury-black-white',
      primaryBrand: '#FFFFFF',
      secondaryBrand: '#D4D4D4',
      accent: '#F5F5F5',
      accentText: '#090909',
      mainBg: '#090909',
      secondaryBg: '#121212',
      cardBg: '#161616',
      elevatedBg: '#1F1F1F',
      navBg: '#090909',
      footerBg: '#050505',
      mainText: '#F5F5F5',
      secondaryText: '#9E9E9E',
      headingText: '#FFFFFF',
      border: 'rgba(255, 255, 255, 0.16)',
    }),
  },
  {
    id: 'premium-navy-white',
    name: 'Premium Navy & White',
    description: 'Deep midnight navy heritage aesthetic balanced by crisp white typography and sky accents.',
    swatches: ['#0A1220', '#121E33', '#F8FAFC', '#93C5FD'],
    palette: makePresetPalette({
      presetId: 'premium-navy-white',
      primaryBrand: '#F8FAFC',
      secondaryBrand: '#93C5FD',
      accent: '#BFDBFE',
      accentText: '#0A1220',
      mainBg: '#0A1220',
      secondaryBg: '#0F1B2D',
      cardBg: '#121E33',
      elevatedBg: '#182842',
      navBg: '#08101C',
      footerBg: '#060B14',
      mainText: '#F1F5F9',
      secondaryText: '#94A3B8',
      headingText: '#FFFFFF',
      border: 'rgba(191, 219, 254, 0.18)',
    }),
  },
  {
    id: 'royal-burgundy-cream',
    name: 'Royal Burgundy & Cream',
    description: 'Rich heritage wine tones paired with warm cream parchment and soft gold trim.',
    swatches: ['#18090C', '#240E13', '#F4EBD9', '#D9B97E'],
    palette: makePresetPalette({
      presetId: 'royal-burgundy-cream',
      primaryBrand: '#D9B97E',
      secondaryBrand: '#9F2B3E',
      accent: '#E8CFA0',
      accentText: '#1A0A0D',
      mainBg: '#18090C',
      secondaryBg: '#220D12',
      cardBg: '#281016',
      elevatedBg: '#33151C',
      navBg: '#14070A',
      footerBg: '#100507',
      mainText: '#F4EBD9',
      secondaryText: '#C2A8A8',
      headingText: '#FDF7EC',
      border: 'rgba(232, 207, 160, 0.2)',
    }),
  },
  {
    id: 'emerald-gold',
    name: 'Emerald & Gold',
    description: 'Refined British racing emerald paired with warm brushed gold details.',
    swatches: ['#071912', '#0D261C', '#10B981', '#D4AF37'],
    palette: makePresetPalette({
      presetId: 'emerald-gold',
      primaryBrand: '#D4AF37',
      secondaryBrand: '#10B981',
      accent: '#E2C25F',
      accentText: '#071912',
      mainBg: '#071912',
      secondaryBg: '#0B2219',
      cardBg: '#0F2B20',
      elevatedBg: '#15382A',
      navBg: '#06150F',
      footerBg: '#04100B',
      mainText: '#F3EFE4',
      secondaryText: '#9EB7AA',
      headingText: '#FAF7EE',
      border: 'rgba(212, 175, 55, 0.2)',
    }),
  },
  {
    id: 'minimalist-grey-white',
    name: 'Minimalist Grey & White',
    description: 'Clean daylight gallery theme in soft architectural grey, pure white, and charcoal ink.',
    swatches: ['#F6F6F4', '#FFFFFF', '#1F2937', '#4B5563'],
    isLight: true,
    palette: makePresetPalette({
      presetId: 'minimalist-grey-white',
      isLight: true,
      primaryBrand: '#18181B',
      secondaryBrand: '#3F3F46',
      accent: '#18181B',
      accentText: '#FFFFFF',
      mainBg: '#F5F5F3',
      secondaryBg: '#EBEBE7',
      cardBg: '#FFFFFF',
      elevatedBg: '#F1F1EE',
      navBg: '#FFFFFF',
      footerBg: '#18181B',
      mainText: '#1F2937',
      secondaryText: '#52525B',
      headingText: '#09090B',
      border: 'rgba(24, 24, 27, 0.14)',
      badgeBg: '#18181B',
      badgeText: '#FFFFFF',
    }),
  },
];

export function clonePalette(palette: ExtendedThemeColors): ExtendedThemeColors {
  return {
    presetId: palette.presetId,
    global: { ...palette.global },
    buttons: Object.fromEntries(
      BUTTON_COLOR_KEYS.map((key) => [key, { ...palette.buttons[key] }]),
    ) as Record<ButtonColorKey, ButtonColorConfig>,
    sections: { ...palette.sections },
    productOffer: { ...palette.productOffer },
    forms: { ...palette.forms },
    dashboard: { ...palette.dashboard },
  };
}

export function resolvePalette(theme?: ThemeConfig | null): ExtendedThemeColors {
  const base = clonePalette(DEFAULT_EDITORIAL_PALETTE);
  if (!theme) return base;

  const incoming = theme.palette;
  if (incoming) {
    return {
      presetId: incoming.presetId || base.presetId,
      global: { ...base.global, ...(incoming.global || {}) },
      buttons: Object.fromEntries(
        BUTTON_COLOR_KEYS.map((key) => [
          key,
          { ...base.buttons[key], ...(incoming.buttons?.[key] || {}) },
        ]),
      ) as Record<ButtonColorKey, ButtonColorConfig>,
      sections: { ...base.sections, ...(incoming.sections || {}) },
      productOffer: { ...base.productOffer, ...(incoming.productOffer || {}) },
      forms: { ...base.forms, ...(incoming.forms || {}) },
      dashboard: { ...base.dashboard, ...(incoming.dashboard || {}) },
    };
  }

  // Legacy ThemeConfig fallback without losing seller scalar overrides
  base.global.mainBg = theme.bgColor || base.global.mainBg;
  base.global.secondaryBg = theme.surfaceColor || base.global.secondaryBg;
  base.global.cardBg = theme.elevatedColor || base.global.cardBg;
  base.global.primaryBrand = theme.accentColor || base.global.primaryBrand;
  base.global.accent = theme.accentColor || base.global.accent;
  base.global.secondaryBrand = theme.accentHoverColor || base.global.secondaryBrand;
  base.global.mainText = theme.textColor || base.global.mainText;
  base.global.headingText = theme.textColor || base.global.headingText;
  base.global.secondaryText = theme.mutedTextColor || base.global.secondaryText;
  return base;
}

export function paletteToThemeScalars(palette: ExtendedThemeColors): Pick<
  ThemeConfig,
  'bgColor' | 'surfaceColor' | 'elevatedColor' | 'accentColor' | 'accentHoverColor' | 'textColor' | 'mutedTextColor'
> {
  return {
    bgColor: palette.global.mainBg,
    surfaceColor: palette.global.secondaryBg,
    elevatedColor: palette.global.cardBg,
    accentColor: palette.global.primaryBrand,
    accentHoverColor: palette.global.secondaryBrand,
    textColor: palette.global.mainText,
    mutedTextColor: palette.global.secondaryText,
  };
}

export function isValidCssColor(raw: string): boolean {
  const s = String(raw || '').trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(s)) return true;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/i.test(s)) {
    return true;
  }
  return false;
}

export function parseColorToRgb(raw: string): [number, number, number] | null {
  const s = String(raw || '').trim();
  const hex3 = s.match(/^#([0-9a-fA-F]{3})$/);
  if (hex3) {
    const [r, g, b] = hex3[1].split('').map((c) => parseInt(c + c, 16));
    return [r, g, b];
  }
  const hex6 = s.match(/^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/);
  if (hex6) {
    const n = hex6[1];
    return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
  }
  const rgb = s.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i);
  if (rgb) {
    return [
      Math.min(255, Number(rgb[1])),
      Math.min(255, Number(rgb[2])),
      Math.min(255, Number(rgb[3])),
    ];
  }
  return null;
}

export function toHexInputValue(raw: string, fallback = '#000000'): string {
  const rgb = parseColorToRgb(raw);
  if (!rgb) return fallback;
  return (
    '#' +
    rgb
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function relativeLuminance(rgb: [number, number, number]): number {
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const [r, g, b] = rgb.map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(fg: string, bg: string): number | null {
  const rgb1 = parseColorToRgb(fg);
  const rgb2 = parseColorToRgb(bg);
  if (!rgb1 || !rgb2) return null;
  const l1 = relativeLuminance(rgb1);
  const l2 = relativeLuminance(rgb2);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Number(((light + 0.05) / (dark + 0.05)).toFixed(2));
}

export function isLightColor(color: string): boolean {
  const rgb = parseColorToRgb(color);
  if (!rgb) return false;
  return relativeLuminance(rgb) > 0.55;
}
