import React from 'react';
import { RotateCcw, Wind } from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { ShowcaseCanvas } from '../three/ShowcaseCanvas';
import {
  CoatFinish,
  HornStyle,
  PageId,
  PlayerProgress,
  UnicornAppearance,
  UnicornPreset,
  WorldConfig,
} from '../types/game';

interface UnicornCustomizationPageProps {
  progress: PlayerProgress;
  activeUnicorn: UnicornPreset;
  activeWorld: WorldConfig;
  onNavigate: (page: PageId) => void;
  onUpdateCustomization: (unicornId: string, appearance: UnicornAppearance) => void;
  onResetCustomization: (unicornId: string) => void;
}

const COAT_SWATCHES = [
  '#f1f5f9',
  '#312e81',
  '#18181b',
  '#fef3c7',
  '#e0f2fe',
  '#451a03',
  '#0f766e',
  '#64748b',
  '#fdf4ff',
];

const MANE_SWATCHES = [
  '#38bdf8',
  '#c084fc',
  '#f59e0b',
  '#10b981',
  '#f472b6',
  '#ef4444',
  '#2dd4bf',
  '#e2e8f0',
  '#6366f1',
];

const HORN_STYLES: { id: HornStyle; label: string }[] = [
  { id: 'spiral-crystal', label: 'Spiral Crystal' },
  { id: 'starforged-gold', label: 'Starforged Gold' },
  { id: 'obsidian-prism', label: 'Obsidian Prism' },
  { id: 'nebula-opal', label: 'Nebula Opal' },
];

const COAT_FINISHES: { id: CoatFinish; label: string }[] = [
  { id: 'velvet-fur', label: 'Velvet Fur' },
  { id: 'pearlescent', label: 'Pearlescent' },
  { id: 'obsidian-satin', label: 'Obsidian Satin' },
  { id: 'celestial-sheen', label: 'Celestial Sheen' },
];

export const UnicornCustomizationPage: React.FC<UnicornCustomizationPageProps> = ({
  progress,
  activeUnicorn,
  activeWorld,
  onNavigate,
  onUpdateCustomization,
  onResetCustomization,
}) => {
  const appearance = progress.customizations[activeUnicorn.id] || activeUnicorn.appearance;

  const patch = (partial: Partial<UnicornAppearance>) => {
    onUpdateCustomization(activeUnicorn.id, { ...appearance, ...partial });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070913] text-slate-100 pb-20">
      <GameHeader
        currentPage="customization"
        pageTitle={`Prism Studio · ${activeUnicorn.name}`}
        shards={progress.shards}
        level={progress.level}
        onNavigate={onNavigate}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 md:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Live 3D Studio Viewport */}
        <section className="lg:col-span-7 rounded-2xl bg-[#060914] border border-white/10 overflow-hidden relative min-h-[420px]">
          <ShowcaseCanvas
            appearance={appearance}
            world={activeWorld}
            mode="inspect"
            reducedMotion={progress.settings.reducedMotion}
          />
          <div className="pointer-events-none absolute top-4 left-4 bg-[#070913]/85 px-3.5 py-2 rounded-lg border border-white/10">
            <div className="text-xs font-semibold text-white">{activeUnicorn.name}</div>
            <div className="text-[11px] text-slate-400">Drag anywhere to rotate · Changes save automatically</div>
          </div>
        </section>

        {/* Customization Controls */}
        <section className="lg:col-span-5 p-5 rounded-2xl bg-[#0b1020] border border-white/10 flex flex-col gap-5 overflow-y-auto max-h-[680px]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Appearance Forge</h2>
              <p className="text-xs text-slate-400">Customize fur texture, mane gradient, horn glow, and wings</p>
            </div>
            <button
              type="button"
              onClick={() => onResetCustomization(activeUnicorn.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-xs text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          {/* Coat Finish */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">Coat Fur Finish</div>
            <div className="grid grid-cols-2 gap-2">
              {COAT_FINISHES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => patch({ coatFinish: f.id })}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    appearance.coatFinish === f.id
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-white/4 border-white/8 text-slate-300 hover:bg-white/8'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Coat Color */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">Primary Fur Color</div>
            <div className="flex flex-wrap gap-2">
              {COAT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Set coat color ${hex}`}
                  onClick={() => patch({ coatColor: hex })}
                  className={`w-8 h-8 rounded-lg border-2 transition-transform cursor-pointer ${
                    appearance.coatColor.toLowerCase() === hex.toLowerCase()
                      ? 'border-cyan-400 scale-110'
                      : 'border-white/20 hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Mane & Tail Color */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">Flowing Mane & Tail</div>
            <div className="flex flex-wrap gap-2">
              {MANE_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Set mane color ${hex}`}
                  onClick={() => patch({ maneColor: hex })}
                  className={`w-8 h-8 rounded-lg border-2 transition-transform cursor-pointer ${
                    appearance.maneColor.toLowerCase() === hex.toLowerCase()
                      ? 'border-cyan-400 scale-110'
                      : 'border-white/20 hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Mane Tip & Aura Glow */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">Horn Glow & Aura Spark</div>
            <div className="flex flex-wrap gap-2">
              {MANE_SWATCHES.map((hex) => (
                <button
                  key={`glow-${hex}`}
                  type="button"
                  aria-label={`Set horn glow ${hex}`}
                  onClick={() =>
                    patch({
                      hornGlowColor: hex,
                      maneTipColor: hex,
                      auraColor: hex,
                      eyeColor: hex,
                    })
                  }
                  className={`w-8 h-8 rounded-lg border-2 transition-transform cursor-pointer ${
                    appearance.hornGlowColor.toLowerCase() === hex.toLowerCase()
                      ? 'border-white scale-110'
                      : 'border-white/20 hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Horn Style */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">Horn Material</div>
            <div className="grid grid-cols-2 gap-2">
              {HORN_STYLES.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => patch({ hornStyle: h.id })}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    appearance.hornStyle === h.id
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-white/4 border-white/8 text-slate-300 hover:bg-white/8'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          {/* Wings Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/4 border border-white/10">
            <div className="flex items-center gap-2.5">
              <Wind className="w-4 h-4 text-cyan-300" />
              <div>
                <div className="text-xs font-semibold text-slate-100">Feathered Pegasus Wings</div>
                <div className="text-[11px] text-slate-400">Spread during double-jumps and surges</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => patch({ hasWings: !appearance.hasWings })}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                appearance.hasWings
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-white/10 text-slate-300 hover:bg-white/15'
              }`}
            >
              {appearance.hasWings ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
