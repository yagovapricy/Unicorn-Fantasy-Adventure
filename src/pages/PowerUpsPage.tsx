import React from 'react';
import { ArrowUpCircle, Clock, Flame, Magnet, Shield, Sparkles } from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { getPowerUpDuration, POWERUP_DEFS } from '../data/progression';
import { PageId, PlayerProgress, PowerUpDef, PowerUpId } from '../types/game';

interface PowerUpsPageProps {
  progress: PlayerProgress;
  onNavigate: (page: PageId) => void;
  onUpgradePowerUp: (def: PowerUpDef) => void;
}

const ICONS: Record<PowerUpId, React.FC<{ className?: string }>> = {
  shield: Shield,
  magnet: Magnet,
  surge: Flame,
  chrono: Clock,
};

export const PowerUpsPage: React.FC<PowerUpsPageProps> = ({
  progress,
  onNavigate,
  onUpgradePowerUp,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#070913] text-slate-100 pb-24">
      <GameHeader
        currentPage="powerups"
        pageTitle="Power-Up Armory · Relic Upgrades"
        shards={progress.shards}
        level={progress.level}
        onNavigate={onNavigate}
      />

      <main className="flex-1 max-w-[1160px] w-full mx-auto px-5 md:px-8 py-6">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-bold text-white">Sanctuary Relics</h2>
          <p className="text-sm text-slate-400 mt-1">
            Invest Starlight Shards to extend active relic durations during live 3D runs and Dragon Boss sieges.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {POWERUP_DEFS.map((def) => {
            const level = progress.powerUpLevels[def.id] || 1;
            const maxLevel = 5;
            const isMax = level >= maxLevel;
            const nextCost = isMax ? 0 : def.upgradeCosts[level - 1];
            const canAfford = progress.shards >= nextCost;
            const currentDur = getPowerUpDuration(def.id, level);
            const nextDur = isMax ? currentDur : getPowerUpDuration(def.id, level + 1);
            const Icon = ICONS[def.id];

            return (
              <div
                key={def.id}
                className="p-6 rounded-2xl bg-[#0b1020] border border-white/10 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center border border-white/15"
                        style={{ backgroundColor: `${def.accentColor}22`, color: def.accentColor }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white">{def.name}</h3>
                        <div className="text-xs text-slate-400 font-mono-num">
                          Level {level} / {maxLevel}
                        </div>
                      </div>
                    </div>

                    <div className="text-right font-mono-num">
                      <div className="text-sm font-bold text-cyan-300">{currentDur.toFixed(1)}s</div>
                      {!isMax && (
                        <div className="text-[11px] text-emerald-300">
                          Next: {nextDur.toFixed(1)}s
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed mt-4">
                    {def.description}
                  </p>

                  {/* Level pip bar */}
                  <div className="grid grid-cols-5 gap-1.5 mt-4">
                    {[1, 2, 3, 4, 5].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full ${
                          step <= level ? 'bg-cyan-400' : 'bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="pt-1">
                  {isMax ? (
                    <div className="py-2.5 text-center rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs font-semibold text-emerald-300">
                      Mastery Reached
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUpgradePowerUp(def)}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <ArrowUpCircle className="w-4 h-4" />
                      Upgrade to Level {level + 1} · {nextCost} Shards
                      <Sparkles className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
