import React, { useState } from 'react';
import { Monitor, Music2, RotateCcw, ShieldCheck, Volume2 } from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { GraphicsQuality, PageId, PlayerProgress, SettingsConfig } from '../types/game';

interface SettingsPageProps {
  progress: PlayerProgress;
  onNavigate: (page: PageId) => void;
  onUpdateSettings: (patch: Partial<SettingsConfig>) => void;
  onResetSave: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  progress,
  onNavigate,
  onUpdateSettings,
  onResetSave,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const s = progress.settings;

  return (
    <div className="min-h-screen flex flex-col bg-[#070913] text-slate-100 pb-24">
      <GameHeader
        currentPage="settings"
        pageTitle="Settings · Audio, Graphics & Controls"
        shards={progress.shards}
        level={progress.level}
        onNavigate={onNavigate}
      />

      <main className="flex-1 max-w-[1000px] w-full mx-auto px-5 md:px-8 py-6 space-y-5">
        {/* Global Music & Audio Settings */}
        <section className="p-6 rounded-2xl bg-[#0b1020] border border-white/10 space-y-5">
          <div className="flex items-center gap-2.5">
            <Music2 className="w-4 h-4 text-cyan-300" />
            <h2 className="font-display text-lg font-semibold text-white">
              Global Music & Sound Settings
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-slate-300">Music Volume</span>
                <span className="font-mono-num text-cyan-300">
                  {s.musicMuted ? 'Muted' : `${Math.round(s.musicVolume * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={s.musicVolume}
                onChange={(e) =>
                  onUpdateSettings({ musicVolume: parseFloat(e.target.value), musicMuted: false })
                }
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-slate-300">Sound Effects Volume</span>
                <span className="font-mono-num text-cyan-300">
                  {s.sfxMuted ? 'Muted' : `${Math.round(s.sfxVolume * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={s.sfxVolume}
                onChange={(e) =>
                  onUpdateSettings({ sfxVolume: parseFloat(e.target.value), sfxMuted: false })
                }
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <button
              type="button"
              onClick={() => onUpdateSettings({ musicMuted: !s.musicMuted })}
              className={`px-4 py-2.5 rounded-xl border text-xs font-medium cursor-pointer ${
                s.musicMuted
                  ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                  : 'bg-white/5 border-white/10 text-slate-200'
              }`}
            >
              Music: {s.musicMuted ? 'Muted' : 'Active'}
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ autoPlayMusic: !s.autoPlayMusic })}
              className={`px-4 py-2.5 rounded-xl border text-xs font-medium cursor-pointer ${
                s.autoPlayMusic
                  ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              Page Music Auto-Switch: {s.autoPlayMusic ? 'On' : 'Manual'}
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ ttsEnabled: !s.ttsEnabled })}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-medium cursor-pointer ${
                s.ttsEnabled
                  ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              Companion Voice TTS: {s.ttsEnabled ? 'On' : 'Off'}
            </button>
          </div>
        </section>

        {/* Graphics & Comfort */}
        <section className="p-6 rounded-2xl bg-[#0b1020] border border-white/10 space-y-4">
          <div className="flex items-center gap-2.5">
            <Monitor className="w-4 h-4 text-cyan-300" />
            <h2 className="font-display text-lg font-semibold text-white">
              3D Graphics & Accessibility
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {(['high', 'balanced', 'performance'] as GraphicsQuality[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onUpdateSettings({ graphicsQuality: q })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                  s.graphicsQuality === q
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                    : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/8'
                }`}
              >
                {q}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => onUpdateSettings({ cameraShake: !s.cameraShake })}
              className={`px-4 py-2.5 rounded-xl border text-xs font-medium cursor-pointer ${
                s.cameraShake
                  ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              Impact Camera Shake: {s.cameraShake ? 'Enabled' : 'Disabled'}
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ reducedMotion: !s.reducedMotion })}
              className={`px-4 py-2.5 rounded-xl border text-xs font-medium cursor-pointer ${
                s.reducedMotion
                  ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              Reduced Motion: {s.reducedMotion ? 'On' : 'Off'}
            </button>
          </div>
        </section>

        {/* Controls Reference & Save Data */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="p-6 rounded-2xl bg-[#0b1020] border border-white/10">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="w-4 h-4 text-cyan-300" />
              <h3 className="font-display text-base font-semibold text-white">
                Controls Guide
              </h3>
            </div>
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex justify-between">
                <span>Switch Lanes</span>
                <span className="font-mono-num text-cyan-300">A / D or ← / → or Swipe</span>
              </li>
              <li className="flex justify-between">
                <span>Jump & Double-Jump</span>
                <span className="font-mono-num text-cyan-300">Space / W / ↑ or Tap</span>
              </li>
              <li className="flex justify-between">
                <span>Horn Surge (100% Charge)</span>
                <span className="font-mono-num text-cyan-300">Shift or E</span>
              </li>
              <li className="flex justify-between">
                <span>Pause / Resume</span>
                <span className="font-mono-num text-cyan-300">Esc or P</span>
              </li>
            </ul>
          </div>

          <div className="p-6 rounded-2xl bg-[#0b1020] border border-rose-500/20 flex flex-col justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Save Progress Management
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                All unlocked unicorns, customizations, realm progress, and music preferences are stored locally in your browser.
              </p>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-semibold text-rose-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Save Data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="py-2.5 px-4 rounded-xl bg-white/8 text-slate-200 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
