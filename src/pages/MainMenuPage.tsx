import React, { useEffect } from 'react';
import {
  Award,
  Compass,
  Crown,
  Flame,
  Palette,
  Play,
  Settings,
  Shield,
  Sparkles,
  Target,
} from 'lucide-react';
import { ShowcaseCanvas } from '../three/ShowcaseCanvas';
import { PageId, PlayerProgress, UnicornPreset, WorldConfig } from '../types/game';

interface MainMenuPageProps {
  progress: PlayerProgress;
  activeUnicorn: UnicornPreset;
  activeWorld: WorldConfig;
  onNavigate: (page: PageId) => void;
}

const HUB_DESTINATIONS: {
  id: PageId;
  label: string;
  sub: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'selection', label: 'Unicorn Stable', sub: '18 Mythic Steeds', icon: Crown },
  { id: 'customization', label: 'Prism Studio', sub: 'Coat, Horn & Wings', icon: Palette },
  { id: 'worlds', label: 'Fantasy Realms', sub: '5 Dynamic Worlds', icon: Compass },
  { id: 'missions', label: 'Missions', sub: 'Quests & XP', icon: Target },
  { id: 'powerups', label: 'Power-Up Armory', sub: 'Upgrade Relics', icon: Flame },
  { id: 'achievements', label: 'Achievements', sub: '12 Milestones', icon: Award },
  { id: 'progression', label: 'Progression', sub: 'Daily Sanctum', icon: Shield },
  { id: 'settings', label: 'Settings', sub: 'Audio & Graphics', icon: Settings },
];

export const MainMenuPage: React.FC<MainMenuPageProps> = ({
  progress,
  activeUnicorn,
  activeWorld,
  onNavigate,
}) => {
  const appearance = progress.customizations[activeUnicorn.id] || activeUnicorn.appearance;

  // Enter / Space launches gameplay directly from Title Screen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (e.code === 'Enter') {
        e.preventDefault();
        onNavigate('gameplay');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onNavigate]);

  return (
    <div className="relative w-full h-full min-h-screen overflow-hidden bg-[#070913]">
      {/* Live 3D Twilight Unicorn Sanctuary Viewport */}
      <div className="absolute inset-0 z-0">
        <ShowcaseCanvas
          appearance={appearance}
          world={activeWorld}
          mode="menu"
          reducedMotion={progress.settings.reducedMotion}
        />
      </div>

      {/* Measured contrast scrim on right/bottom for crisp WCAG AA legibility */}
      <div
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'linear-gradient(95deg, rgba(7,9,19,0.12) 0%, rgba(7,9,19,0.45) 48%, rgba(7,9,19,0.9) 100%)',
        }}
      />

      {/* Foreground Title Shell */}
      <div className="relative z-20 h-full min-h-screen flex flex-col justify-between px-6 md:px-12 pt-6 pb-24 pointer-events-none">
        {/* Minimal Top Readout */}
        <div className="flex items-center justify-between pointer-events-auto">
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <span className="font-semibold text-slate-100">{activeUnicorn.name}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>{activeWorld.name}</span>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-200">
            <span className="inline-flex items-center gap-1.5 font-mono-num font-semibold text-cyan-300">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              {progress.shards.toLocaleString()} Shards
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono-num">Level {progress.level}</span>
          </div>
        </div>

        {/* Center-Right Hero Lockup + Hub Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto py-6">
          {/* Left 5 columns remain calm negative space framing the live 3D Unicorn */}
          <div className="hidden lg:block lg:col-span-5" />

          {/* Right 7 columns: Bespoke SVG Title Lockup, Start CTA & Hub Navigation */}
          <div className="lg:col-span-7 flex flex-col items-start max-w-2xl lg:ml-auto pointer-events-auto">
            {/* Bespoke Inline SVG Title Lockup */}
            <svg
              viewBox="0 0 540 116"
              className="w-full max-w-[500px] h-auto mb-3 drop-shadow-[0_6px_24px_rgba(34,211,238,0.22)]"
              role="img"
              aria-label="Aetheris: Unicorn Odyssey"
            >
              <defs>
                <linearGradient id="aetherTitleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f8fafc" />
                  <stop offset="52%" stopColor="#67e8f9" />
                  <stop offset="100%" stopColor="#c084fc" />
                </linearGradient>
              </defs>
              <path
                d="M12 22 L28 6 L44 22 L28 38 Z"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2"
              />
              <circle cx="28" cy="22" r="4" fill="#67e8f9" />
              <text
                x="56"
                y="56"
                fill="url(#aetherTitleGrad)"
                fontFamily="Cinzel, Georgia, serif"
                fontSize="50"
                fontWeight="700"
                letterSpacing="4"
              >
                AETHERIS
              </text>
              <line x1="56" y1="70" x2="360" y2="70" stroke="rgba(103,232,249,0.35)" strokeWidth="1.2" />
              <text
                x="56"
                y="96"
                fill="#cbd5e1"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontSize="16"
                fontWeight="500"
                letterSpacing="5.5"
              >
                UNICORN ODYSSEY
              </text>
            </svg>

            <p className="text-sm md:text-base text-slate-300 leading-relaxed mb-6 max-w-xl">
              Gallop across five fractured realms, awaken eighteen mythic unicorns, and shatter
              dragon sieges with starlight horn surges.
            </p>

            {/* Primary Play CTA */}
            <div className="flex flex-wrap items-center gap-4 mb-6">
              <button
                type="button"
                onClick={() => onNavigate('gameplay')}
                className="inline-flex items-center gap-3 px-7 py-3.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm tracking-wide transition-colors shadow-[0_0_28px_rgba(34,211,238,0.35)] cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Enter {activeWorld.name}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('selection')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#0d1326]/90 hover:bg-[#141d38] border border-white/15 text-slate-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Switch Unicorn ({progress.unlockedUnicornIds.length}/18)
              </button>
            </div>

            {/* 8 Hub Destination Cards */}
            <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {HUB_DESTINATIONS.map((dest) => {
                const Icon = dest.icon;
                return (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => onNavigate(dest.id)}
                    className="group text-left p-3 rounded-xl bg-[#0b1020]/90 hover:bg-[#121a33] border border-white/10 hover:border-cyan-400/50 transition-all cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-cyan-300 mb-2 group-hover:scale-110 transition-transform" />
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {dest.label}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {dest.sub}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Single Flat Control-Hint Line */}
            <p className="mt-4 text-xs text-slate-400">
              A/D or Arrows Switch Lanes · Space Jump & Double-Jump · Shift Horn Surge · Enter Play
            </p>
          </div>
        </div>

        <div className="h-4" />
      </div>
    </div>
  );
};
