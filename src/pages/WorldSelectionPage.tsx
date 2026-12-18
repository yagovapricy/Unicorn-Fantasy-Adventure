import React from 'react';
import { Check, Lock, Play, ShieldAlert, Sparkles } from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { WORLDS } from '../data/worlds';
import { PageId, PlayerProgress, WorldConfig, WorldId } from '../types/game';

interface WorldSelectionPageProps {
  progress: PlayerProgress;
  onNavigate: (page: PageId) => void;
  onSelectWorld: (id: WorldId) => void;
  onUnlockWorld: (world: WorldConfig) => void;
}

export const WorldSelectionPage: React.FC<WorldSelectionPageProps> = ({
  progress,
  onNavigate,
  onSelectWorld,
  onUnlockWorld,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#070913] text-slate-100 pb-24">
      <GameHeader
        currentPage="worlds"
        pageTitle="Fantasy Realms · 5 Dynamic Worlds"
        shards={progress.shards}
        level={progress.level}
        onNavigate={onNavigate}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 md:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {WORLDS.map((world) => {
            const unlocked = progress.unlockedWorldIds.includes(world.id);
            const selected = progress.selectedWorldId === world.id;
            const canAfford = progress.shards >= world.unlockCost;

            return (
              <article
                key={world.id}
                className={`rounded-2xl overflow-hidden bg-[#0b1020] border transition-all flex flex-col ${
                  selected ? 'border-cyan-400' : 'border-white/10 hover:border-white/25'
                }`}
              >
                {/* 16:9 Generated World Key Art with fallback gradient */}
                <div
                  className="relative aspect-video w-full overflow-hidden bg-[#070b18]"
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${world.skyTopColor}, ${world.skyHorizonColor})`,
                  }}
                >
                  <img
                    src={world.imagePath}
                    alt={world.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(11,16,32,0.95) 0%, rgba(11,16,32,0.25) 55%, transparent 100%)',
                    }}
                  />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                    <div>
                      <div className="text-xs text-cyan-300 font-medium">
                        {world.difficulty} · {world.targetDistance}m Sanctum Gate
                      </div>
                      <h2 className="font-display text-xl font-bold text-white">
                        {world.name}
                      </h2>
                    </div>
                    {selected && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                        <Check className="w-3.5 h-3.5" />
                        Active
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-slate-400 mb-1.5">
                      {world.subtitle}
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {world.description}
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-xs text-amber-300">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Boss: {world.dragonName}, {world.dragonTitle}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-2">
                    {unlocked ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelectWorld(world.id)}
                          className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            selected
                              ? 'bg-white/10 text-slate-200'
                              : 'bg-white/8 hover:bg-white/15 text-white'
                          }`}
                        >
                          {selected ? 'Selected' : 'Select Realm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectWorld(world.id);
                            onNavigate('gameplay');
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Launch Expedition
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUnlockWorld(world)}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {canAfford ? (
                          <Sparkles className="w-3.5 h-3.5" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                        {canAfford
                          ? `Unlock Realm (${world.unlockCost} Shards)`
                          : `Need ${world.unlockCost} Shards`}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
};
