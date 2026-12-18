import React, { useMemo, useState } from 'react';
import { Check, Lock, Sparkles, Wind } from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { UNICORN_ROSTER } from '../data/unicorns';
import { ShowcaseCanvas } from '../three/ShowcaseCanvas';
import { PageId, PlayerProgress, UnicornPreset, WorldConfig } from '../types/game';

interface UnicornSelectionPageProps {
  progress: PlayerProgress;
  activeWorld: WorldConfig;
  onNavigate: (page: PageId) => void;
  onSelectUnicorn: (id: string) => void;
  onUnlockUnicorn: (preset: UnicornPreset) => void;
}

type FilterTab = 'all' | 'unlocked' | 'locked' | 'winged';

export const UnicornSelectionPage: React.FC<UnicornSelectionPageProps> = ({
  progress,
  activeWorld,
  onNavigate,
  onSelectUnicorn,
  onUnlockUnicorn,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [previewId, setPreviewId] = useState<string>(progress.selectedUnicornId);

  const previewPreset = useMemo(
    () => UNICORN_ROSTER.find((u) => u.id === previewId) || UNICORN_ROSTER[0],
    [previewId]
  );

  const filteredList = useMemo(() => {
    return UNICORN_ROSTER.filter((u) => {
      const unlocked = progress.unlockedUnicornIds.includes(u.id);
      if (filter === 'unlocked') return unlocked;
      if (filter === 'locked') return !unlocked;
      if (filter === 'winged') return u.appearance.hasWings;
      return true;
    });
  }, [filter, progress.unlockedUnicornIds]);

  const isUnlocked = progress.unlockedUnicornIds.includes(previewPreset.id);
  const isEquipped = progress.selectedUnicornId === previewPreset.id;
  const canAfford = progress.shards >= previewPreset.unlockCost;
  const meetsLevel = progress.level >= previewPreset.requiredLevel;
  const previewAppearance =
    progress.customizations[previewPreset.id] || previewPreset.appearance;

  return (
    <div className="min-h-screen flex flex-col bg-[#070913] text-slate-100 pb-20">
      <GameHeader
        currentPage="selection"
        pageTitle="Unicorn Stable · 18 Mythic Steeds"
        shards={progress.shards}
        level={progress.level}
        onNavigate={onNavigate}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 md:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Live 3D Inspection Studio + Stats */}
        <section className="lg:col-span-5 flex flex-col rounded-2xl bg-[#0b1020] border border-white/10 overflow-hidden">
          <div className="relative h-[340px] sm:h-[400px] w-full bg-[#060914]">
            <ShowcaseCanvas
              appearance={previewAppearance}
              world={activeWorld}
              mode="inspect"
              reducedMotion={progress.settings.reducedMotion}
            />
            <div className="pointer-events-none absolute top-4 left-4 text-xs text-slate-300 bg-[#070913]/85 px-3 py-1.5 rounded-lg border border-white/10">
              Drag to orbit 360°
            </div>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between gap-4 border-t border-white/10">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-bold text-white">
                  {previewPreset.name}
                </h2>
                {previewAppearance.hasWings && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300">
                    <Wind className="w-3.5 h-3.5" />
                    Winged
                  </span>
                )}
              </div>
              <p className="text-xs text-cyan-300 mt-0.5">
                {previewPreset.title} · {previewPreset.element}
              </p>
              <p className="text-sm text-slate-300 leading-relaxed mt-3">
                {previewPreset.lore}
              </p>

              {/* 4 Stat Bars */}
              <div className="grid grid-cols-2 gap-x-5 gap-y-2.5 mt-4">
                {(
                  [
                    ['Speed', previewPreset.stats.speed],
                    ['Jump Power', previewPreset.stats.jump],
                    ['Magic Surge', previewPreset.stats.magic],
                    ['Vitality', previewPreset.stats.vitality],
                  ] as const
                ).map(([label, val]) => (
                  <div key={label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">{label}</span>
                      <span className="font-mono-num text-slate-200">{val}/10</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-cyan-400 transition-all"
                        style={{ width: `${val * 10}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              {isUnlocked ? (
                <>
                  <button
                    type="button"
                    disabled={isEquipped}
                    onClick={() => onSelectUnicorn(previewPreset.id)}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      isEquipped
                        ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 cursor-default'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                    }`}
                  >
                    {isEquipped ? 'Currently Equipped' : 'Equip Unicorn'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isEquipped) onSelectUnicorn(previewPreset.id);
                      onNavigate('customization');
                    }}
                    className="py-2.5 px-4 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-sm font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Customize
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={!canAfford || !meetsLevel}
                  onClick={() => onUnlockUnicorn(previewPreset)}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  {!meetsLevel
                    ? `Requires Level ${previewPreset.requiredLevel}`
                    : canAfford
                    ? `Unlock for ${previewPreset.unlockCost} Shards`
                    : `Need ${previewPreset.unlockCost} Shards`}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right: 18-Unicorn Roster Grid */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0b1020] border border-white/10">
              {(
                [
                  ['all', `All (${UNICORN_ROSTER.length})`],
                  ['unlocked', `Unlocked (${progress.unlockedUnicornIds.length})`],
                  ['locked', 'Locked'],
                  ['winged', 'Winged'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    filter === key
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-400 font-mono-num">
              {progress.unlockedUnicornIds.length} / 18 Awakened
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 overflow-y-auto max-h-[640px] pr-1">
            {filteredList.map((u) => {
              const unlocked = progress.unlockedUnicornIds.includes(u.id);
              const equipped = progress.selectedUnicornId === u.id;
              const selected = previewPreset.id === u.id;
              const app = progress.customizations[u.id] || u.appearance;

              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setPreviewId(u.id)}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#121b36] border-cyan-400'
                      : 'bg-[#0b1020] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div
                      className="w-8 h-8 rounded-lg border border-white/15 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${app.coatColor} 0%, ${app.maneColor} 55%, ${app.hornGlowColor} 100%)`,
                      }}
                    />
                    {equipped ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                        <Check className="w-3.5 h-3.5" />
                        Equipped
                      </span>
                    ) : unlocked ? (
                      <span className="text-[11px] text-cyan-300 font-medium">Unlocked</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-300 font-mono-num">
                        <Lock className="w-3 h-3" />
                        {u.unlockCost}
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-semibold text-slate-100 truncate">{u.name}</div>
                  <div className="text-xs text-slate-400 truncate mt-0.5">{u.element}</div>
                  <div className="flex items-center gap-2 mt-2.5 text-[11px] text-slate-400 font-mono-num">
                    <span>SPD {u.stats.speed}</span>
                    <span>·</span>
                    <span>JMP {u.stats.jump}</span>
                    <span>·</span>
                    <span>MAG {u.stats.magic}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
