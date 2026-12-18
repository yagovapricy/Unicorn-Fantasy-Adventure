import React from 'react';
import { Award, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { ACHIEVEMENT_DEFS, getAchievementMetricValue } from '../data/progression';
import { AchievementDef, PageId, PlayerProgress } from '../types/game';

interface AchievementsPageProps {
  progress: PlayerProgress;
  onNavigate: (page: PageId) => void;
  onClaimAchievement: (ach: AchievementDef) => void;
}

const TIER_COLORS: Record<AchievementDef['tier'], string> = {
  Bronze: 'text-amber-300',
  Silver: 'text-slate-200',
  Gold: 'text-yellow-300',
  Astral: 'text-cyan-300',
};

export const AchievementsPage: React.FC<AchievementsPageProps> = ({
  progress,
  onNavigate,
  onClaimAchievement,
}) => {
  const unlockedCount = progress.unlockedAchievementIds.length;

  return (
    <div className="min-h-screen flex flex-col bg-[#070913] text-slate-100 pb-24">
      <GameHeader
        currentPage="achievements"
        pageTitle="Hall of Achievements"
        shards={progress.shards}
        level={progress.level}
        onNavigate={onNavigate}
      />

      <main className="flex-1 max-w-[1240px] w-full mx-auto px-5 md:px-8 py-6">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Mythic Milestones</h2>
            <p className="text-sm text-slate-400 mt-1">
              Celebrate feats across all 18 unicorns, 5 realms, and dragon boss encounters.
            </p>
          </div>
          <div className="text-sm font-mono-num text-cyan-300">
            {unlockedCount} / {ACHIEVEMENT_DEFS.length} Unlocked
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ACHIEVEMENT_DEFS.map((ach) => {
            const val = getAchievementMetricValue(progress, ach.metric);
            const current = Math.min(ach.target, val);
            const pct = Math.round((current / ach.target) * 100);
            const unlocked = progress.unlockedAchievementIds.includes(ach.id) || val >= ach.target;
            const claimed = progress.claimedAchievementIds.includes(ach.id);

            return (
              <div
                key={ach.id}
                className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 ${
                  unlocked
                    ? 'bg-[#0e152b] border-cyan-400/35'
                    : 'bg-[#0b1020] border-white/10'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`text-xs font-semibold ${TIER_COLORS[ach.tier]}`}>
                      {ach.tier} Tier
                    </span>
                    {unlocked ? (
                      <Award className="w-4 h-4 text-cyan-300" />
                    ) : (
                      <Lock className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-white">{ach.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed mt-1.5">
                    {ach.description}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="flex justify-between text-xs font-mono-num text-slate-400">
                    <span>Progress</span>
                    <span>
                      {current.toLocaleString()} / {ach.target.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                    <div
                      className={`h-full ${unlocked ? 'bg-cyan-400' : 'bg-slate-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-mono-num text-amber-300">
                      +{ach.rewardShards} Shards
                    </span>
                    {claimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Claimed
                      </span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => onClaimAchievement(ach)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Claim
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">Locked</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
