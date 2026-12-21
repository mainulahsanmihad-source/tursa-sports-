import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Monitor,
  MousePointerClick,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type {
  ActionButtonSystemSettings,
  ButtonColorKey,
  ButtonStyleConfig,
  ButtonWidthMode,
  GradientDirection,
  HoverAnimation,
  ShadowIntensity,
  SiteSettings,
} from '../../types.ts';
import { api } from '../../lib/api.ts';
import {
  ACTION_BUTTON_KEYS,
  ACTION_BUTTON_META,
  buildGradient,
  buildHoverGradient,
  cloneActionButtonSystem,
  DEFAULT_ACTION_BUTTON_SYSTEM,
  DEFAULT_CHAMPAGNE_GOLD_BUTTON,
  DEFAULT_DESTRUCTIVE_BUTTON,
  DEFAULT_SECONDARY_BUTTON,
  DEFAULT_WHATSAPP_BUTTON,
  GRADIENT_DIRECTION_OPTIONS,
  resolveActionButtonSystem,
  resolveButtonStyle,
  shadowForIntensity,
} from '../../lib/buttonSystem.ts';
import { isValidCssColor, toHexInputValue } from '../../lib/colorPresets.ts';
import { applyThemeToDocument } from '../../lib/theme.ts';
import { btnPrimaryCls, btnSecondaryCls, cardCls, ToggleRow } from './ui.tsx';

interface Props {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}

type TargetSelection = 'global' | ButtonColorKey;

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const valid = isValidCssColor(value);
  return (
    <div className="border border-white/[0.1] bg-[#0B0D0B] p-2.5 rounded-[8px] space-y-1.5">
      <span className="block text-[10.5px] uppercase tracking-[0.08em] text-[#C8CFCB] truncate">
        {label}
      </span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={toHexInputValue(value, '#B08D57')}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-9 shrink-0 cursor-pointer rounded border border-white/[0.2] bg-transparent p-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`min-w-0 flex-1 rounded border bg-[#121412] px-2 py-1.5 text-xs text-[#F6F2E9] focus:outline-none ${
            valid ? 'border-white/[0.15] focus:border-[#D8BB83]' : 'border-red-500/70'
          }`}
          placeholder="#B08D57"
        />
      </div>
      {!valid && <span className="text-[10px] text-red-400">Enter a valid HEX or rgb()/rgba() colour.</span>}
    </div>
  );
}

export function ActionButtonModule({ settings, onRefresh, notify }: Props) {
  const published = useMemo(() => resolveActionButtonSystem(settings.theme), [settings.theme]);
  const [draft, setDraft] = useState<ActionButtonSystemSettings>(() =>
    cloneActionButtonSystem(settings.actionButtonsDraft || published),
  );
  const [selected, setSelected] = useState<TargetSelection>('global');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [livePreview, setLivePreview] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(cloneActionButtonSystem(settings.actionButtonsDraft || published));
  }, [settings.theme?.actionButtons, settings.actionButtonsDraft]);

  useEffect(() => {
    if (livePreview) {
      applyThemeToDocument(settings.theme, undefined, undefined, draft);
    } else {
      applyThemeToDocument(settings.theme);
    }
    return () => {
      applyThemeToDocument(settings.theme);
    };
  }, [livePreview, draft, settings.theme]);

  const activeStyle: ButtonStyleConfig = useMemo(() => {
    if (selected === 'global') return draft.globalPrimary;
    return resolveButtonStyle(draft, selected);
  }, [draft, selected]);

  const selectedMeta = selected === 'global' ? null : ACTION_BUTTON_META[selected];
  const isLockedToGlobal =
    selected !== 'global' &&
    draft.applyGlobalToAllPrimary &&
    selectedMeta?.group === 'primary';

  const updateActive = (patch: Partial<ButtonStyleConfig>) => {
    setDraft((prev) => {
      if (selected === 'global') {
        return {
          ...prev,
          globalPrimary: { ...prev.globalPrimary, ...patch },
        };
      }
      const nextOverrides = { ...(prev.overrides || {}) };
      nextOverrides[selected] = { ...(nextOverrides[selected] || {}), ...patch };
      return {
        ...prev,
        // If seller customizes an individual primary button, switch off global lock so override visibly applies
        applyGlobalToAllPrimary:
          ACTION_BUTTON_META[selected].group === 'primary'
            ? false
            : prev.applyGlobalToAllPrimary,
        overrides: nextOverrides,
      };
    });
  };

  const resetSelected = () => {
    setDraft((prev) => {
      if (selected === 'global') {
        return { ...prev, globalPrimary: { ...DEFAULT_CHAMPAGNE_GOLD_BUTTON } };
      }
      const grp = ACTION_BUTTON_META[selected].group;
      const base =
        grp === 'destructive'
          ? { ...DEFAULT_DESTRUCTIVE_BUTTON }
          : grp === 'external'
            ? { ...DEFAULT_WHATSAPP_BUTTON }
            : grp === 'secondary'
              ? { ...DEFAULT_SECONDARY_BUTTON }
              : undefined;
      const nextOverrides = { ...(prev.overrides || {}) };
      if (base) nextOverrides[selected] = base;
      else delete nextOverrides[selected];
      return { ...prev, overrides: nextOverrides };
    });
    notify(`Reset ${selected === 'global' ? 'Global Primary Button' : ACTION_BUTTON_META[selected].label} to default.`);
  };

  const resetAll = () => {
    setDraft(cloneActionButtonSystem(DEFAULT_ACTION_BUTTON_SYSTEM));
    notify('Reset all action buttons to default Champagne Gold Gradient. Publish to apply live.');
  };

  const saveDraft = async () => {
    setSaving(true);
    try {
      await api.saveSettings({
        actionButtonsDraft: { ...draft, updatedAt: new Date().toISOString() },
      });
      await onRefresh();
      notify('Action button changes saved as draft.');
    } catch (err: any) {
      notify(err?.message || 'Failed to save button draft.', true);
    } finally {
      setSaving(false);
    }
  };

  const publishChanges = async () => {
    setSaving(true);
    try {
      const nextConfig: ActionButtonSystemSettings = {
        ...draft,
        updatedAt: new Date().toISOString(),
      };
      await api.saveSettings({
        theme: {
          ...settings.theme,
          actionButtons: nextConfig,
        },
        actionButtonsDraft: null,
      });
      await onRefresh();
      applyThemeToDocument({ ...settings.theme, actionButtons: nextConfig });
      notify('Champagne Gold button settings published across the entire website.');
    } catch (err: any) {
      notify(err?.message || 'Failed to publish button settings.', true);
    } finally {
      setSaving(false);
    }
  };

  const previewBaseStyle: React.CSSProperties = {
    background: buildGradient(activeStyle),
    color: activeStyle.text,
    border: `1px solid ${activeStyle.border}`,
    borderRadius: `${activeStyle.radiusPx}px`,
    minHeight: `${previewViewport === 'mobile' ? Math.max(44, activeStyle.heightPx) : activeStyle.heightPx}px`,
    fontSize: `${activeStyle.fontSizePx}px`,
    fontWeight: activeStyle.fontWeight,
    letterSpacing: `${activeStyle.letterSpacingPx}px`,
    textTransform: activeStyle.uppercase ? 'uppercase' : 'none',
    fontFamily: '"Montserrat", sans-serif',
    boxShadow: shadowForIntensity(activeStyle.shadowIntensity, false),
    width: activeStyle.widthMode === 'full' ? '100%' : 'auto',
    paddingLeft: activeStyle.widthMode === 'compact' ? 14 : 22,
    paddingRight: activeStyle.widthMode === 'compact' ? 14 : 22,
  };

  const previewSample =
    selected === 'global' ? 'Shop Now' : ACTION_BUTTON_META[selected].sample;

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className={`${cardCls} space-y-4`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D8BB83] mb-1">
              Website Appearance · Luxury Metallic Controls
            </p>
            <h2 className="font-display text-2xl text-[#FAF8F3] flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#D8BB83]" />
              <span>Action Button Customization</span>
            </h2>
            <p className="text-xs text-[#9C9890] mt-1 max-w-2xl">
              Customize Champagne Gold gradients, colours, border radius, sizing, typography, shadows, hover animations, and all 14 action buttons independently while preserving distinct secondary, WhatsApp, and destructive styling.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLivePreview((v) => !v)}
              className={btnSecondaryCls}
            >
              {livePreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{livePreview ? 'Stop Live Preview' : 'Preview Live'}</span>
            </button>
            <button
              type="button"
              data-tursa-btn="save"
              disabled={saving}
              onClick={saveDraft}
              className={btnSecondaryCls}
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Changes</span>
            </button>
            <button
              type="button"
              data-tursa-btn="publish"
              disabled={saving}
              onClick={publishChanges}
              className={btnPrimaryCls}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{saving ? 'Publishing…' : 'Publish Changes'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <ToggleRow
              label="Apply global primary style to all primary action buttons"
              description="Keeps secondary, WhatsApp, and destructive actions visually distinguishable."
              checked={draft.applyGlobalToAllPrimary}
              onChange={(val) => setDraft((prev) => ({ ...prev, applyGlobalToAllPrimary: val }))}
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={resetSelected}
              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.12em] text-[#9C9890] hover:text-[#D8BB83]"
            >
              <RotateCcw className="h-3 w-3" /> Reset Selected
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.12em] text-[#D8BB83]/85 hover:text-[#D8BB83]"
            >
              <RotateCcw className="h-3 w-3" /> Reset to Default
            </button>
          </div>
        </div>
      </div>

      {/* Selector Bar */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSelected('global')}
          className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors ${
            selected === 'global'
              ? 'border-[#C5A36B] bg-[#B08D57]/20 text-[#D8BB83]'
              : 'border-white/[0.1] bg-[#121412] text-[#A8AEA9] hover:text-[#F6F2E9]'
          }`}
        >
          <MousePointerClick className="h-3.5 w-3.5" />
          Global Primary
        </button>
        {ACTION_BUTTON_KEYS.map((key) => {
          const meta = ACTION_BUTTON_META[key];
          const active = selected === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelected(key)}
              className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-2 text-[11px] font-medium transition-colors ${
                active
                  ? 'border-[#C5A36B] bg-[#B08D57]/20 text-[#D8BB83]'
                  : 'border-white/[0.1] bg-[#121412] text-[#A8AEA9] hover:text-[#F6F2E9]'
              }`}
            >
              <span>{meta.label}</span>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  meta.group === 'primary'
                    ? 'bg-[#D8BB83]'
                    : meta.group === 'external'
                      ? 'bg-emerald-400'
                      : meta.group === 'destructive'
                        ? 'bg-red-400'
                        : 'bg-[#9C9890]'
                }`}
                title={meta.group}
              />
            </button>
          );
        })}
      </div>

      {/* Main Editor Grid */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px] items-start">
        <div className={`${cardCls} space-y-6`}>
          {isLockedToGlobal && (
            <div className="rounded-[8px] border border-[#C5A36B]/35 bg-[#B08D57]/10 px-3.5 py-2.5 text-xs text-[#EED9AE]">
              Currently inheriting from <strong>Global Primary</strong>. Editing any control below will automatically switch this button to an independent custom style.
            </div>
          )}

          {/* Colours Section */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg text-[#FAF8F3]">Colours &amp; Gradient</h3>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#D8DDD9]">
                <input
                  type="checkbox"
                  checked={activeStyle.useGradient}
                  onChange={(e) => updateActive({ useGradient: e.target.checked })}
                  className="h-4 w-4 accent-[#B08D57]"
                />
                <span>Use metallic gradient</span>
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activeStyle.useGradient && (
                <>
                  <ColorField
                    label="Gradient Start"
                    value={activeStyle.gradientStart}
                    onChange={(v) => updateActive({ gradientStart: v })}
                  />
                  <ColorField
                    label="Gradient Middle"
                    value={activeStyle.gradientMid}
                    onChange={(v) => updateActive({ gradientMid: v, bg: v })}
                  />
                  <ColorField
                    label="Gradient End"
                    value={activeStyle.gradientEnd}
                    onChange={(v) => updateActive({ gradientEnd: v })}
                  />
                </>
              )}
              <ColorField
                label="Main / Solid Colour"
                value={activeStyle.bg}
                onChange={(v) => updateActive({ bg: v })}
              />
              <ColorField
                label="Text Colour"
                value={activeStyle.text}
                onChange={(v) => updateActive({ text: v })}
              />
              <ColorField
                label="Border Colour"
                value={activeStyle.border}
                onChange={(v) => updateActive({ border: v })}
              />
              {activeStyle.useGradient ? (
                <>
                  <ColorField
                    label="Hover Gradient Start"
                    value={activeStyle.hoverGradientStart}
                    onChange={(v) => updateActive({ hoverGradientStart: v })}
                  />
                  <ColorField
                    label="Hover Gradient End"
                    value={activeStyle.hoverGradientEnd}
                    onChange={(v) => updateActive({ hoverGradientEnd: v, hoverBg: v })}
                  />
                </>
              ) : (
                <ColorField
                  label="Hover Background"
                  value={activeStyle.hoverBg}
                  onChange={(v) => updateActive({ hoverBg: v })}
                />
              )}
              <ColorField
                label="Hover Text"
                value={activeStyle.hoverText}
                onChange={(v) => updateActive({ hoverText: v })}
              />
              <ColorField
                label="Active / Click Colour"
                value={activeStyle.activeBg}
                onChange={(v) => updateActive({ activeBg: v })}
              />
              <ColorField
                label="Disabled Colour"
                value={activeStyle.disabledBg}
                onChange={(v) => updateActive({ disabledBg: v })}
              />
              <ColorField
                label="Focus Outline Colour"
                value={activeStyle.focusColor}
                onChange={(v) => updateActive({ focusColor: v })}
              />
            </div>
          </div>

          {/* Design Section */}
          <div className="space-y-3 border-t border-white/[0.08] pt-5">
            <h3 className="font-display text-lg text-[#FAF8F3]">Shape, Typography &amp; Motion</h3>
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5 rounded-[8px] border border-white/[0.1] bg-[#0B0D0B] p-3">
                <label className="text-[10.5px] uppercase tracking-[0.08em] text-[#C8CFCB]">
                  Gradient Direction
                </label>
                <select
                  value={activeStyle.gradientDirection}
                  onChange={(e) =>
                    updateActive({ gradientDirection: e.target.value as GradientDirection })
                  }
                  className="h-9 w-full rounded border border-white/[0.15] bg-[#121412] px-2 text-xs text-[#F6F2E9]"
                >
                  {GRADIENT_DIRECTION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 rounded-[8px] border border-white/[0.1] bg-[#0B0D0B] p-3">
                <div className="flex justify-between text-[10.5px] uppercase tracking-[0.08em] text-[#C8CFCB]">
                  <span>Border Radius</span>
                  <span className="text-[#D8BB83]">{activeStyle.radiusPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={28}
                  step={1}
                  value={activeStyle.radiusPx}
                  onChange={(e) => updateActive({ radiusPx: Number(e.target.value) })}
                  className="w-full accent-[#B08D57]"
                />
              </div>

              <div className="space-y-1.5 rounded-[8px] border border-white/[0.1] bg-[#0B0D0B] p-3">
                <div className="flex justify-between text-[10.5px] uppercase tracking-[0.08em] text-[#C8CFCB]">
                  <span>Button Height</span>
                  <span className="text-[#D8BB83]">{activeStyle.heightPx}px</span>
                </div>
                <input
                  type="range"
                  min={34}
                  max={56}
                  step={1}
                  value={activeStyle.heightPx}
                  onChange={(e) => updateActive({ heightPx: Number(e.target.value) })}
                  className="w-full accent-[#B08D57]"
                />
              </div>

              <div className="space-y-1.5 rounded-[8px] border border-white/[0.1] bg-[#0B0D0B] p-3">
                <label className="text-[10.5px] uppercase tracking-[0.08em] text-[#C8CFCB]">
                  Button Width
                </label>
                <select
                  value={activeStyle.widthMode}
                  onChange={(e) => updateActive({ widthMode: e.target.value as ButtonWidthMode })}
                  className="h-9 w-full rounded border border-white/[0.15] bg-[#121412] px-2 text-xs text-[#F6F2E9]"
                >
                  <option value="auto">Auto (Balanced)</option>
                  <option value="compact">Compact</option>
                  <option value="full">Full Width</option>
                </select>
              </div>

              <div className="space-y-1.5 rounded-[8px] border border-white/[0.1] bg-[#0B0D0B] p-3">
                <div className="flex justify-between text-[10.5px] uppercase tracking-[0.08em] text-[#C8CFCB]">
                  <span>Font Size</span>
                  <span className="text-[#D8BB83]">{activeStyle.fontSizePx}px</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={16}
                  step={0.5}
                  value={activeStyle.fontSizePx}
                  onChange={(e) => updateActive({ fontSizePx: Number(e.target.value) })}
                  className="w-full accent-[#B08D57]"
                />
              </div>

              <div className="space-y-1.5 rounded-[8px] border border-white/[0.1] bg-[#0B0D0B] p-3">
                <label className="text-[10.5px] uppercase tracking-[0.08em] text-[#C8CFCB]">
                  Font Weight
                </label>
                <select
                  value={activeStyle.fontWeight}
                  onChange={(e) =>
                    updateActive({ fontWeight: Number(e.target.value) as 500 | 600 | 700 })
                  }
                  className="h-9 w-full rounded border border-white/[0.15] bg-[#121412] px-2 text-xs text-[#F6F2E9]"
                >
                  <option value={500}>500 — Medium</option>
                  <option value={600}>600 — SemiBold (Default)</option>
                  <option value={700}>700 — Bold</option>
                </select>
              </div>

              <div className="space-y-1.5 rounded-[8px] border border-white/[0.1] bg-[#0B0D0B] p-3">
                <div className="flex justify-between text-[10.5px] uppercase tracking-[0.08em] text-[#C8CFCB]">
                  <span>Letter Spacing</span>
                  <span className="text-[#D8BB83]">{activeStyle.letterSpacingPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2.5}
                  step={0.1}
                  value={activeStyle.letterSpacingPx}
                  onChange={(e) => updateActive({ letterSpacingPx: Number(e.target.value) })}
                  className="w-full accent-[#B08D57]"
                />
              </div>

              <div className="space-y-1.5 rounded-[8px] border border-white/[0.1] bg-[#0B0D0B] p-3">
                <label className="text-[10.5px] uppercase tracking-[0.08em] text-[#C8CFCB]">
                  Shadow Intensity
                </label>
                <select
                  value={activeStyle.shadowIntensity}
                  onChange={(e) =>
                    updateActive({ shadowIntensity: e.target.value as ShadowIntensity })
                  }
                  className="h-9 w-full rounded border border-white/[0.15] bg-[#121412] px-2 text-xs text-[#F6F2E9]"
                >
                  <option value="none">None</option>
                  <option value="subtle">Subtle (Default)</option>
                  <option value="medium">Medium</option>
                  <option value="strong">Strong</option>
                </select>
              </div>

              <div className="space-y-1.5 rounded-[8px] border border-white/[0.1] bg-[#0B0D0B] p-3">
                <label className="text-[10.5px] uppercase tracking-[0.08em] text-[#C8CFCB]">
                  Hover Animation
                </label>
                <select
                  value={activeStyle.hoverAnimation}
                  onChange={(e) =>
                    updateActive({ hoverAnimation: e.target.value as HoverAnimation })
                  }
                  className="h-9 w-full rounded border border-white/[0.15] bg-[#121412] px-2 text-xs text-[#F6F2E9]"
                >
                  <option value="lift">Subtle Lift (Default)</option>
                  <option value="glow">Soft Edge Glow</option>
                  <option value="none">None</option>
                </select>
              </div>

              <div className="space-y-1.5 rounded-[8px] border border-white/[0.1] bg-[#0B0D0B] p-3">
                <div className="flex justify-between text-[10.5px] uppercase tracking-[0.08em] text-[#C8CFCB]">
                  <span>Transition Speed</span>
                  <span className="text-[#D8BB83]">{activeStyle.transitionMs}ms</span>
                </div>
                <input
                  type="range"
                  min={150}
                  max={450}
                  step={10}
                  value={activeStyle.transitionMs}
                  onChange={(e) => updateActive({ transitionMs: Number(e.target.value) })}
                  className="w-full accent-[#B08D57]"
                />
              </div>

              <div className="flex items-center rounded-[8px] border border-white/[0.1] bg-[#0B0D0B] p-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#D8DDD9]">
                  <input
                    type="checkbox"
                    checked={activeStyle.uppercase}
                    onChange={(e) => updateActive({ uppercase: e.target.checked })}
                    className="h-4 w-4 accent-[#B08D57]"
                  />
                  <span>Uppercase button labels</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Live Preview Panel */}
        <div className={`${cardCls} space-y-4 xl:sticky xl:top-20`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D8BB83]">
              Live State Preview
            </span>
            <div className="inline-flex overflow-hidden rounded-[6px] border border-white/[0.15]">
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] ${
                  previewViewport === 'desktop'
                    ? 'bg-[#B08D57] text-white'
                    : 'text-[#9C9890]'
                }`}
              >
                <Monitor className="h-3 w-3" /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('mobile')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] ${
                  previewViewport === 'mobile'
                    ? 'bg-[#B08D57] text-white'
                    : 'text-[#9C9890]'
                }`}
              >
                <Smartphone className="h-3 w-3" /> Mobile
              </button>
            </div>
          </div>

          <div
            className={`mx-auto space-y-3 rounded-[8px] border border-white/[0.1] bg-[#0A0A0A] p-4 ${
              previewViewport === 'mobile' ? 'max-w-[290px]' : 'w-full'
            }`}
          >
            <div>
              <span className="mb-1.5 block text-[10px] uppercase tracking-[0.12em] text-[#8C877F]">
                Normal State
              </span>
              <button
                type="button"
                style={previewBaseStyle}
                className="inline-flex items-center justify-center whitespace-nowrap"
              >
                {previewSample}
              </button>
            </div>

            <div>
              <span className="mb-1.5 block text-[10px] uppercase tracking-[0.12em] text-[#8C877F]">
                Hover State
              </span>
              <button
                type="button"
                style={{
                  ...previewBaseStyle,
                  background: buildHoverGradient(activeStyle),
                  color: activeStyle.hoverText,
                  boxShadow: shadowForIntensity(activeStyle.shadowIntensity, true),
                  transform: activeStyle.hoverAnimation === 'lift' ? 'translateY(-1px)' : 'none',
                }}
                className="inline-flex items-center justify-center whitespace-nowrap"
              >
                {previewSample}
              </button>
            </div>

            <div>
              <span className="mb-1.5 block text-[10px] uppercase tracking-[0.12em] text-[#8C877F]">
                Active / Pressed State
              </span>
              <button
                type="button"
                style={{
                  ...previewBaseStyle,
                  background: activeStyle.activeBg,
                  transform: 'translateY(1px) scale(0.99)',
                  boxShadow: '0 1px 4px rgba(0, 0, 0, 0.28)',
                }}
                className="inline-flex items-center justify-center whitespace-nowrap"
              >
                {previewSample}
              </button>
            </div>

            <div>
              <span className="mb-1.5 block text-[10px] uppercase tracking-[0.12em] text-[#8C877F]">
                Keyboard Focus State
              </span>
              <button
                type="button"
                style={{
                  ...previewBaseStyle,
                  outline: `2px solid ${activeStyle.focusColor}`,
                  outlineOffset: '2px',
                }}
                className="inline-flex items-center justify-center whitespace-nowrap"
              >
                {previewSample}
              </button>
            </div>

            <div>
              <span className="mb-1.5 block text-[10px] uppercase tracking-[0.12em] text-[#8C877F]">
                Disabled State
              </span>
              <button
                type="button"
                disabled
                style={{
                  ...previewBaseStyle,
                  background: activeStyle.disabledBg,
                  borderColor: activeStyle.disabledBg,
                  opacity: 0.55,
                  boxShadow: 'none',
                  cursor: 'not-allowed',
                }}
                className="inline-flex items-center justify-center whitespace-nowrap"
              >
                {previewSample}
              </button>
            </div>
          </div>

          <div className="space-y-2 border-t border-white/[0.08] pt-3">
            <span className="block text-[10px] uppercase tracking-[0.14em] text-[#8C877F]">
              Semantic Hierarchy Check
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                style={{
                  background: buildGradient(resolveButtonStyle(draft, 'buyNow')),
                  color: resolveButtonStyle(draft, 'buyNow').text,
                  border: `1px solid ${resolveButtonStyle(draft, 'buyNow').border}`,
                  borderRadius: `${resolveButtonStyle(draft, 'buyNow').radiusPx}px`,
                }}
                className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.06em]"
              >
                Buy Now
              </button>
              <button
                type="button"
                style={{
                  background: buildGradient(resolveButtonStyle(draft, 'contact')),
                  color: resolveButtonStyle(draft, 'contact').text,
                  border: `1px solid ${resolveButtonStyle(draft, 'contact').border}`,
                  borderRadius: `${resolveButtonStyle(draft, 'contact').radiusPx}px`,
                }}
                className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.06em]"
              >
                Contact
              </button>
              <button
                type="button"
                style={{
                  background: buildGradient(resolveButtonStyle(draft, 'whatsapp')),
                  color: resolveButtonStyle(draft, 'whatsapp').text,
                  border: `1px solid ${resolveButtonStyle(draft, 'whatsapp').border}`,
                  borderRadius: `${resolveButtonStyle(draft, 'whatsapp').radiusPx}px`,
                }}
                className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.06em]"
              >
                WhatsApp
              </button>
              <button
                type="button"
                style={{
                  background: buildGradient(resolveButtonStyle(draft, 'delete')),
                  color: resolveButtonStyle(draft, 'delete').text,
                  border: `1px solid ${resolveButtonStyle(draft, 'delete').border}`,
                  borderRadius: `${resolveButtonStyle(draft, 'delete').radiusPx}px`,
                }}
                className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.06em]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
