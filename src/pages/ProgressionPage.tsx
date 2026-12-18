import React from 'react';
import { CalendarCheck, Crown, Gift, Sparkles, TrendingUp } from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { xpRequiredForLevel } from '../data/progression';
import { PageId, PlayerProgress } from '../types/game';

interface ProgressionPageProps {
  progress: PlayerProgress;
  onNavigate: (page: PageId) => void;
  onClaimDailyReward: () => void;
}

function getRankTitle(level: number): string {
  if (level >= 10) return 'Sovereign of Aetheris';
  if (level >= 7) return 'Astral Archon';
  if (level >= 4) return 'Starlight Vanguard';
  if (level >= 2) return 'Sanctum Outrider';
  return 'Twilight Initiate';
}

export const ProgressionPage: React.FC<ProgressionPageProps> = ({
  progress,
  onNavigate,
  onClaimDailyReward,
}) => {
  const neededXp = xpRequiredForLevel(progress.level);
  const xpPct = Math.min(100, Math.round((progress.xp / neededXp) * 100));
  const today = new Date().toISOString().slice(0, 10);
  const dailyClaimed = progress.lastDailyClaimDate === today;
  const dailyReward = 100 + Math.min(5, progress.dailyStreak) * 25;

  return (
    <div className="min-h-screen flex flex-col bg-[#070913] text-slate-100 pb-24">
      <GameHeader
        currentPage="progression"
        pageTitle="Rewards & Progression"
        shards={progress.shards}
        level={progress.level}
        onNavigate={onNavigate}
      />

      <main className="flex-1 max-w-[1160px] w-full mx-auto px-5 md:px-8 py-6 space-y-6">
        {/* Top Row: Level Card & Daily Sanctum Gift */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0b1020] border border-white/10 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-cyan-300">Rider Standing</div>
                <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                  {getRankTitle(progress.level)}
                </h2>
              </div>
              <div className="text-right">
                <div className="font-mono-num text-2xl font-bold text-cyan-300">
                  Level {progress.level}
                </div>
                <div className="text-xs text-slate-400 font-mono-num">
                  {progress.xp} / {neededXp} XP
                </div>
              </div>
            </div>

            <div>
              <div className="h-2.5 rounded-full bg-white/8 overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-400 mt-2">
                <span>Leveling up unlocks higher-tier mythic unicorns in the Stable.</span>
                <span className="font-mono-num">{xpPct}%</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 p-6 rounded-2xl bg-[#0b1020] border border-amber-400/25 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                  <Gift className="w-3.5 h-3.5" />
                  Daily Sanctum Offering
                </div>
                <h3 className="font-display text-xl font-bold text-white mt-1">
                  +{dailyReward} Starlight Shards
                </h3>
              </div>
              <div className="text-xs font-mono-num text-slate-300">
                Streak: {progress.dailyStreak}d
              </div>
            </div>

            {dailyClaimed ? (
              <div className="inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs font-semibold text-emerald-300">
                <CalendarCheck className="w-4 h-4" />
                Today’s Offering Claimed
              </div>
            ) : (
              <button
                type="button"
                onClick={onClaimDailyReward}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Claim Daily Shards
              </button>
            )}
          </div>
        </div>

        {/* Lifetime Records Grid */}
        <section className="p-6 rounded-2xl bg-[#0b1020] border border-white/10">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-cyan-300" />
            <h3 className="font-display text-lg font-semibold text-white">
              Lifetime Expedition Telemetry
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              ['Best Distance', `${progress.stats.bestDistance.toLocaleString()} m`],
              ['Highest Score', progress.stats.bestScore.toLocaleString()],
              ['Total Distance', `${progress.stats.totalDistance.toLocaleString()} m`],
              ['Shards Collected', progress.stats.totalShardsEarned.toLocaleString()],
              ['Expeditions Flown', progress.stats.runsCompleted.toLocaleString()],
              ['Realm Victories', progress.stats.victories.toLocaleString()],
              ['Portals Traversed', progress.stats.totalPortalsEntered.toLocaleString()],
              ['Dragons Defeated', progress.stats.dragonsDefeated.toLocaleString()],
            ].map(([label, val]) => (
              <div key={label} className="p-4 rounded-xl bg-white/4 border border-white/8">
                <div className="text-xs text-slate-400">{label}</div>
                <div className="font-mono-num text-xl font-bold text-white mt-1">{val}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Unlock Roadmap */}
        <section className="p-6 rounded-2xl bg-[#0b1020] border border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Crown className="w-5 h-5 text-amber-300" />
            <div>
              <div className="text-sm font-semibold text-white">
                Unicorn Roster Progress: {progress.unlockedUnicornIds.length} / 18 Awakened
              </div>
              <div className="text-xs text-slate-400">
                Realms Unlocked: {progress.unlockedWorldIds.length} / 5
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('selection')}
              className="px-4 py-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-xs font-medium text-white cursor-pointer"
            >
              Visit Unicorn Stable
            </button>
            <button
              type="button"
              onClick={() => onNavigate('worlds')}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Explore Realms
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
