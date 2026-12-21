import type {
  ActionButtonSystemSettings,
  ButtonColorKey,
  ButtonStyleConfig,
  GradientDirection,
  HoverAnimation,
  ShadowIntensity,
  ThemeConfig,
} from '../types.ts';

export const ACTION_BUTTON_KEYS: ButtonColorKey[] = [
  'shopNow',
  'buyNow',
  'orderNow',
  'addToCart',
  'offerClaim',
  'whatsapp',
  'contact',
  'login',
  'save',
  'edit',
  'delete',
  'publish',
  'update',
  'submit',
];

export type ButtonSemanticGroup = 'primary' | 'secondary' | 'destructive' | 'external';

export const ACTION_BUTTON_META: Record<
  ButtonColorKey,
  { label: string; sample: string; group: ButtonSemanticGroup }
> = {
  shopNow: { label: 'Shop Now', sample: 'Shop Now', group: 'primary' },
  buyNow: { label: 'Buy Now', sample: 'Buy Now', group: 'primary' },
  orderNow: { label: 'Order Now', sample: 'Order Now', group: 'primary' },
  addToCart: { label: 'Add to Cart', sample: 'Add to Cart', group: 'primary' },
  offerClaim: { label: 'Claim Offer', sample: 'Claim Offer', group: 'primary' },
  whatsapp: { label: 'WhatsApp', sample: 'WhatsApp Us', group: 'external' },
  contact: { label: 'Contact', sample: 'Contact Us', group: 'secondary' },
  login: { label: 'Login', sample: 'Sign In', group: 'secondary' },
  save: { label: 'Save', sample: 'Save Changes', group: 'primary' },
  edit: { label: 'Edit', sample: 'Edit', group: 'secondary' },
  delete: { label: 'Delete', sample: 'Delete', group: 'destructive' },
  publish: { label: 'Publish', sample: 'Publish', group: 'primary' },
  update: { label: 'Update', sample: 'Update', group: 'primary' },
  submit: { label: 'Submit', sample: 'Submit Order', group: 'primary' },
  dashboardAction: { label: 'Dashboard Action', sample: 'Manage', group: 'secondary' },
};

export const GRADIENT_DIRECTION_OPTIONS: { value: GradientDirection; label: string }[] = [
  { value: '135deg', label: 'Diagonal (135°)' },
  { value: '90deg', label: 'Horizontal (90°)' },
  { value: '180deg', label: 'Vertical (180°)' },
  { value: '45deg', label: 'Reverse Diagonal (45°)' },
  { value: '160deg', label: 'Subtle Sweep (160°)' },
];

export const DEFAULT_EDITORIAL_IVORY_BUTTON: ButtonStyleConfig = {
  useGradient: false,
  gradientStart: '#E9E2D5',
  gradientMid: '#E9E2D5',
  gradientEnd: '#D8CDBA',
  gradientDirection: '135deg',
  bg: '#E9E2D5',
  text: '#111111',
  border: '#E9E2D5',
  hoverGradientStart: '#DFD6C5',
  hoverGradientEnd: '#CFC3AF',
  hoverBg: '#D8CDBA',
  hoverText: '#111111',
  activeBg: '#B9A98B',
  disabledBg: '#4A4640',
  focusColor: '#B9A98B',
  radiusPx: 2,
  heightPx: 44,
  widthMode: 'auto',
  fontSizePx: 11,
  fontWeight: 600,
  letterSpacingPx: 1.6,
  uppercase: true,
  shadowIntensity: 'none',
  hoverAnimation: 'none',
  transitionMs: 200,
};

export const DEFAULT_CHAMPAGNE_GOLD_BUTTON: ButtonStyleConfig = {
  ...DEFAULT_EDITORIAL_IVORY_BUTTON,
};

export const DEFAULT_SECONDARY_BUTTON: Partial<ButtonStyleConfig> = {
  useGradient: false,
  bg: '#171717',
  text: '#E9E2D5',
  border: '#38342F',
  hoverBg: '#202020',
  hoverText: '#E9E2D5',
  activeBg: '#2A2723',
  disabledBg: '#1E1D1B',
  focusColor: '#B9A98B',
  shadowIntensity: 'none',
  hoverAnimation: 'none',
};

export const DEFAULT_WHATSAPP_BUTTON: Partial<ButtonStyleConfig> = {
  useGradient: false,
  gradientStart: '#1D4E3E',
  gradientMid: '#1D4E3E',
  gradientEnd: '#153A2E',
  gradientDirection: '135deg',
  bg: '#1D4E3E',
  text: '#E9E2D5',
  border: '#2E6B56',
  hoverGradientStart: '#235E4B',
  hoverGradientEnd: '#1D4E3E',
  hoverBg: '#235E4B',
  hoverText: '#FFFFFF',
  activeBg: '#153A2E',
  disabledBg: '#2A3B35',
  focusColor: '#B9A98B',
  shadowIntensity: 'none',
  hoverAnimation: 'none',
};

export const DEFAULT_DESTRUCTIVE_BUTTON: Partial<ButtonStyleConfig> = {
  useGradient: false,
  bg: '#713C42',
  text: '#E9E2D5',
  border: '#8E4E56',
  hoverBg: '#83464D',
  hoverText: '#FFFFFF',
  activeBg: '#5C3035',
  disabledBg: '#3D272A',
  focusColor: '#B9A98B',
  shadowIntensity: 'none',
  hoverAnimation: 'none',
};

export const DEFAULT_ACTION_BUTTON_SYSTEM: ActionButtonSystemSettings = {
  globalPrimary: { ...DEFAULT_EDITORIAL_IVORY_BUTTON },
  applyGlobalToAllPrimary: true,
  overrides: {
    whatsapp: { ...DEFAULT_WHATSAPP_BUTTON },
    contact: { ...DEFAULT_SECONDARY_BUTTON },
    login: { ...DEFAULT_SECONDARY_BUTTON },
    edit: { ...DEFAULT_SECONDARY_BUTTON },
    delete: { ...DEFAULT_DESTRUCTIVE_BUTTON },
    dashboardAction: { ...DEFAULT_SECONDARY_BUTTON },
  },
};

export function cloneActionButtonSystem(
  sys: ActionButtonSystemSettings,
): ActionButtonSystemSettings {
  const overrides: ActionButtonSystemSettings['overrides'] = {};
  for (const key of Object.keys(sys.overrides || {}) as ButtonColorKey[]) {
    if (sys.overrides[key]) overrides[key] = { ...sys.overrides[key] };
  }
  return {
    globalPrimary: { ...sys.globalPrimary },
    applyGlobalToAllPrimary: Boolean(sys.applyGlobalToAllPrimary),
    overrides,
    updatedAt: sys.updatedAt,
  };
}

export function resolveActionButtonSystem(
  theme?: ThemeConfig | null,
): ActionButtonSystemSettings {
  const base = cloneActionButtonSystem(DEFAULT_ACTION_BUTTON_SYSTEM);
  const incoming = theme?.actionButtons;
  if (!incoming) return base;
  const overrides: ActionButtonSystemSettings['overrides'] = { ...base.overrides };
  if (incoming.overrides && typeof incoming.overrides === 'object') {
    for (const key of Object.keys(incoming.overrides) as ButtonColorKey[]) {
      const ov = incoming.overrides[key];
      if (ov && typeof ov === 'object') {
        overrides[key] = { ...(base.overrides[key] || {}), ...ov };
      }
    }
  }
  return {
    globalPrimary: { ...base.globalPrimary, ...(incoming.globalPrimary || {}) },
    applyGlobalToAllPrimary:
      incoming.applyGlobalToAllPrimary !== undefined
        ? Boolean(incoming.applyGlobalToAllPrimary)
        : base.applyGlobalToAllPrimary,
    overrides,
    updatedAt: incoming.updatedAt,
  };
}

export function resolveButtonStyle(
  sys: ActionButtonSystemSettings,
  key: ButtonColorKey,
): ButtonStyleConfig {
  const meta = ACTION_BUTTON_META[key];
  const ov = sys.overrides?.[key] || {};
  if (sys.applyGlobalToAllPrimary && meta?.group === 'primary') {
    return { ...sys.globalPrimary };
  }
  const semanticBase =
    meta?.group === 'destructive'
      ? DEFAULT_DESTRUCTIVE_BUTTON
      : meta?.group === 'external'
        ? DEFAULT_WHATSAPP_BUTTON
        : meta?.group === 'secondary'
          ? DEFAULT_SECONDARY_BUTTON
          : {};
  return {
    ...sys.globalPrimary,
    ...semanticBase,
    ...ov,
  };
}

function safeColor(val: string | undefined, fallback: string): string {
  const s = String(val || '').trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(s)) return s;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/i.test(s)) {
    return s;
  }
  return fallback;
}

export function shadowForIntensity(intensity: ShadowIntensity, hover = false): string {
  switch (intensity) {
    case 'none':
      return 'none';
    case 'subtle':
      return hover
        ? '0 6px 18px rgba(176, 141, 87, 0.24), 0 2px 6px rgba(0, 0, 0, 0.25)'
        : '0 2px 10px rgba(176, 141, 87, 0.16), 0 1px 3px rgba(0, 0, 0, 0.22)';
    case 'medium':
      return hover
        ? '0 8px 24px rgba(176, 141, 87, 0.34), 0 3px 8px rgba(0, 0, 0, 0.3)'
        : '0 4px 14px rgba(176, 141, 87, 0.22), 0 2px 5px rgba(0, 0, 0, 0.24)';
    case 'strong':
      return hover
        ? '0 10px 30px rgba(176, 141, 87, 0.42), 0 4px 10px rgba(0, 0, 0, 0.35)'
        : '0 6px 18px rgba(176, 141, 87, 0.3), 0 3px 7px rgba(0, 0, 0, 0.28)';
    default:
      return 'none';
  }
}

export function buildGradient(style: ButtonStyleConfig): string {
  const dir = style.gradientDirection || '135deg';
  if (!style.useGradient) return safeColor(style.bg, '#B08D57');
  return `linear-gradient(${dir}, ${safeColor(style.gradientStart, '#D8BB83')} 0%, ${safeColor(style.gradientMid, '#B08D57')} 50%, ${safeColor(style.gradientEnd, '#967442')} 100%)`;
}

export function buildHoverGradient(style: ButtonStyleConfig): string {
  const dir = style.gradientDirection || '135deg';
  if (!style.useGradient) return safeColor(style.hoverBg, '#A47E48');
  return `linear-gradient(${dir}, ${safeColor(style.hoverGradientStart, '#C5A36B')} 0%, ${safeColor(style.hoverGradientEnd, '#A47E48')} 100%)`;
}

function buildHoverTransform(anim: HoverAnimation): string {
  if (anim === 'lift') return 'translateY(-1px)';
  return 'none';
}

function buildSelectorCss(selector: string, st: ButtonStyleConfig, applyWidth = true): string {
  const bg = buildGradient(st);
  const hoverBg = buildHoverGradient(st);
  const text = safeColor(st.text, '#FFFFFF');
  const hoverText = safeColor(st.hoverText, '#FFFFFF');
  const border = safeColor(st.border, '#C5A36B');
  const activeBg = safeColor(st.activeBg, '#866535');
  const disabledBg = safeColor(st.disabledBg, '#9B8B70');
  const focusColor = safeColor(st.focusColor, '#D8BB83');
  const rad = Math.max(0, Math.min(32, Number(st.radiusPx) || 8));
  const ht = Math.max(32, Math.min(64, Number(st.heightPx) || 44));
  const fz = Math.max(10, Math.min(18, Number(st.fontSizePx) || 12));
  const fw = st.fontWeight || 600;
  const ls = Number.isFinite(Number(st.letterSpacingPx)) ? Number(st.letterSpacingPx) : 0.8;
  const ms = Math.max(120, Math.min(500, Number(st.transitionMs) || 250));
  const shadow = shadowForIntensity(st.shadowIntensity, false);
  const hoverShadow =
    st.hoverAnimation === 'glow'
      ? `0 0 0 1px ${border}, ${shadowForIntensity(st.shadowIntensity === 'none' ? 'medium' : st.shadowIntensity, true)}`
      : shadowForIntensity(st.shadowIntensity, true);
  const hoverTransform = buildHoverTransform(st.hoverAnimation);
  const widthRule =
    applyWidth && st.widthMode === 'full'
      ? 'width: 100%;'
      : applyWidth && st.widthMode === 'compact'
        ? 'padding-left: 14px; padding-right: 14px;'
        : '';

  return [
    `${selector} {`,
    `  background: ${bg} !important;`,
    `  color: ${text} !important;`,
    `  border: 1px solid ${border} !important;`,
    `  border-radius: ${rad}px !important;`,
    `  font-family: "Montserrat", var(--tursa-body-font), sans-serif !important;`,
    `  font-size: ${fz}px;`,
    `  font-weight: ${fw};`,
    `  letter-spacing: ${ls}px;`,
    `  text-transform: ${st.uppercase ? 'uppercase' : 'none'};`,
    `  min-height: ${ht}px;`,
    `  box-shadow: ${shadow};`,
    `  transition: background ${ms}ms ease, color ${ms}ms ease, border-color ${ms}ms ease, box-shadow ${ms}ms ease, transform ${ms}ms ease, opacity ${ms}ms ease;`,
    `  ${widthRule}`,
    `}`,
    `${selector}:hover:not(:disabled):not([aria-disabled="true"]) {`,
    `  background: ${hoverBg} !important;`,
    `  color: ${hoverText} !important;`,
    `  box-shadow: ${hoverShadow};`,
    `  transform: ${hoverTransform};`,
    `}`,
    `${selector}:active:not(:disabled):not([aria-disabled="true"]) {`,
    `  background: ${activeBg} !important;`,
    `  transform: translateY(1px) scale(0.99);`,
    `  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);`,
    `}`,
    `${selector}:focus-visible {`,
    `  outline: 2px solid ${focusColor} !important;`,
    `  outline-offset: 2px !important;`,
    `}`,
    `${selector}:disabled, ${selector}[aria-disabled="true"] {`,
    `  background: ${disabledBg} !important;`,
    `  border-color: ${disabledBg} !important;`,
    `  opacity: 0.55 !important;`,
    `  box-shadow: none !important;`,
    `  transform: none !important;`,
    `  cursor: not-allowed !important;`,
    `}`,
  ].join('\n');
}

export function buildActionButtonCss(sys: ActionButtonSystemSettings): string {
  const gp = sys.globalPrimary;
  const blocks: string[] = [
    `:root {`,
    `  --tursa-gold-start: ${safeColor(gp.gradientStart, '#D8BB83')};`,
    `  --tursa-gold-mid: ${safeColor(gp.gradientMid, '#B08D57')};`,
    `  --tursa-gold-end: ${safeColor(gp.gradientEnd, '#967442')};`,
    `  --tursa-gold-border: ${safeColor(gp.border, '#C5A36B')};`,
    `  --tursa-gold-text: ${safeColor(gp.text, '#FFFFFF')};`,
    `  --tursa-gold-hover-start: ${safeColor(gp.hoverGradientStart, '#C5A36B')};`,
    `  --tursa-gold-hover-end: ${safeColor(gp.hoverGradientEnd, '#A47E48')};`,
    `  --tursa-gold-active: ${safeColor(gp.activeBg, '#866535')};`,
    `  --tursa-gold-disabled: ${safeColor(gp.disabledBg, '#9B8B70')};`,
    `  --tursa-gold-focus: ${safeColor(gp.focusColor, '#D8BB83')};`,
    `  --tursa-gold-radius: ${Math.max(0, Math.min(32, Number(gp.radiusPx) || 8))}px;`,
    `  --tursa-btn-radius: ${Math.max(0, Math.min(32, Number(gp.radiusPx) || 8))}px;`,
    `}`,
    buildSelectorCss('.tursa-accent-bg, .tursa-btn-gold', gp, false),
  ];

  // Independent button selectors (14 buttons + dashboardAction)
  const allKeys: ButtonColorKey[] = [...ACTION_BUTTON_KEYS, 'dashboardAction'];
  for (const key of allKeys) {
    const st = resolveButtonStyle(sys, key);
    blocks.push(buildSelectorCss(`[data-tursa-btn="${key}"]`, st, false));
  }

  // Mobile touch-target enforcement for all action buttons
  blocks.push(
    `@media (max-width: 767px) {`,
    `  .tursa-accent-bg, .tursa-btn-gold, [data-tursa-btn] { min-height: max(44px, var(--tursa-btn-mobile-h, 44px)); }`,
    `}`,
  );

  return blocks.join('\n');
}
