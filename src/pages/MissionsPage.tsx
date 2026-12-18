import React from 'react';
import { CheckCircle2, Sparkles, Target } from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { MISSION_DEFS } from '../data/progression';
import { MissionDef, PageId, PlayerProgress } from '../types/game';

interface MissionsPageProps {
  progress: PlayerProgress;
  onNavigate: (page: PageId) => void;
  onClaimMission: (mission: MissionDef) => void;
}

export const MissionsPage: React.FC<MissionsPageProps> = ({
  progress,
  onNavigate,
  onClaimMission,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#070913] text-slate-100 pb-24">
      <GameHeader
        currentPage="missions"
        pageTitle="Mission Board · Active Quests"
        shards={progress.shards}
        level={progress.level}
        onNavigate={onNavigate}
      />

      <main className="flex-1 max-w-[1160px] w-full mx-auto px-5 md:px-8 py-6">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-bold text-white">Realm Expeditions & Quests</h2>
          <p className="text-sm text-slate-400 mt-1">
            Progress updates automatically after every gallop. Claim Starlight Shards and XP when objectives complete.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MISSION_DEFS.map((m) => {
            const current = Math.min(m.target, progress.missionProgress[m.id] || 0);
            const pct = Math.round((current / m.target) * 100);
            const completed = current >= m.target;
            const claimed = progress.claimedMissionIds.includes(m.id);

            return (
              <div
                key={m.id}
                className="p-5 rounded-2xl bg-[#0b1020] border border-white/10 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Target className="w-4 h-4 text-cyan-300 shrink-0" />
                      <h3 className="text-base font-semibold text-white">{m.title}</h3>
                    </div>
                    <span className="font-mono-num text-xs text-slate-300">
                      {current} / {m.target}
                    </span>
                  </div>
                  <p className="text-sm text-slate-300 mt-2">{m.description}</p>
                </div>

                <div className="space-y-3">
                  <div className="h-2 rounded-full bg-white/8 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        completed ? 'bg-emerald-400' : 'bg-cyan-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="text-xs text-amber-300 font-mono-num">
                      Reward: +{m.rewardShards} Shards · +{m.rewardXp} XP
                    </div>

                    {claimed ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" />
                        Claimed
                      </span>
                    ) : completed ? (
                      <button
                        type="button"
                        onClick={() => onClaimMission(m)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-semibold cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Claim Reward
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate('gameplay')}
                        className="px-3.5 py-1.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
                      >
                        Track in Realm
                      </button>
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
