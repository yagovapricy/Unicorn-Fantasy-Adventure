import React, { useCallback, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flame,
  Heart,
  Home,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  GameplayCanvas,
  GameplayHudSnapshot,
  GameplayInputBridge,
} from '../three/GameplayCanvas';
import {
  LiveGameStateContext,
  PageId,
  PlayerProgress,
  PowerUpId,
  RunSummary,
  UnicornPreset,
  WorldConfig,
} from '../types/game';

interface GameplayPageProps {
  progress: PlayerProgress;
  activeUnicorn: UnicornPreset;
  activeWorld: WorldConfig;
  onNavigate: (page: PageId) => void;
  onCompleteRun: (summary: RunSummary) => void;
  onLiveTelemetry?: (ctx: Partial<LiveGameStateContext>) => void;
}

const POWERUP_LABELS: Record<PowerUpId, string> = {
  shield: 'Aegis Shield',
  magnet: 'Star Magnet',
  surge: 'Winged Surge',
  chrono: 'Chrono Veil',
};

export const GameplayPage: React.FC<GameplayPageProps> = ({
  progress,
  activeUnicorn,
  activeWorld,
  onNavigate,
  onCompleteRun,
  onLiveTelemetry,
}) => {
  const appearance = progress.customizations[activeUnicorn.id] || activeUnicorn.appearance;

  const [paused, setPaused] = useState(false);
  const [runKey, setRunKey] = useState(1);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [hud, setHud] = useState<GameplayHudSnapshot>({
    score: 0,
    distance: 0,
    targetDistance: activeWorld.targetDistance,
    shardsCollected: 0,
    health: 3,
    maxHealth: 3,
    combo: 1,
    hornEnergy: 40,
    activePowerUps: {},
    bossActive: false,
    bossName: `${activeWorld.dragonName}, ${activeWorld.dragonTitle}`,
    bossHp: 3,
    bossMaxHp: 3,
    bannerText: null,
  });

  const inputBridgeRef = useRef<GameplayInputBridge | null>(null);

  const handleHudUpdate = useCallback(
    (snapshot: GameplayHudSnapshot) => {
      setHud(snapshot);
      if (onLiveTelemetry) {
        onLiveTelemetry({
          isPlaying: true,
          runScore: snapshot.score,
          runDistance: snapshot.distance,
          runHealth: snapshot.health,
          maxHealth: snapshot.maxHealth,
          bossActive: snapshot.bossActive,
          bossName: snapshot.bossName,
        });
      }
    },
    [onLiveTelemetry]
  );

  const handleRunEnd = useCallback(
    (summary: RunSummary) => {
      setRunSummary(summary);
      onCompleteRun(summary);
    },
    [onCompleteRun]
  );

  const handleRestart = () => {
    setRunSummary(null);
    setPaused(false);
    setRunKey((k) => k + 1);
  };

  const distancePct = Math.min(100, Math.round((hud.distance / hud.targetDistance) * 100));

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#060914] select-none">
      {/* 60fps 3D Gameplay Viewport */}
      <GameplayCanvas
        appearance={appearance}
        stats={activeUnicorn.stats}
        world={activeWorld}
        powerUpLevels={progress.powerUpLevels}
        graphicsQuality={progress.settings.graphicsQuality}
        cameraShakeEnabled={progress.settings.cameraShake}
        reducedMotion={progress.settings.reducedMotion}
        paused={paused || runSummary !== null}
        runKey={runKey}
        onHudUpdate={handleHudUpdate}
        onRunEnd={handleRunEnd}
        onPauseToggle={() => {
          if (!runSummary) setPaused((p) => !p);
        }}
        inputBridgeRef={inputBridgeRef}
      />

      {/* Low-Occlusion Perimeter HUD (pointer-events-none wrapper, NO backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 md:p-6 pb-20">
        {/* Top Row: Health / Distance Progress / Score & Pause */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          {/* Top-Left: Health Hearts & Horn Surge Meter */}
          <div className="flex flex-col gap-2 bg-[#070b17]/88 border border-white/12 rounded-xl px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              {Array.from({ length: hud.maxHealth }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`w-4 h-4 ${
                    idx < hud.health
                      ? 'text-rose-400 fill-rose-400'
                      : 'text-slate-600'
                  }`}
                />
              ))}
              <span className="ml-2 text-xs font-medium text-slate-300">
                {activeUnicorn.name}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <div className="w-28 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{ width: `${hud.hornEnergy}%` }}
                />
              </div>
              <span className="text-[11px] font-mono-num text-amber-200">
                {hud.hornEnergy >= 100 ? 'SHIFT SURGE!' : `${hud.hornEnergy}%`}
              </span>
            </div>
          </div>

          {/* Top-Center: Realm Distance Bar & Dragon Boss HP */}
          <div className="flex flex-col items-center gap-2">
            <div className="bg-[#070b17]/88 border border-white/12 rounded-xl px-4 py-2 min-w-[220px]">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300 font-medium">{activeWorld.name}</span>
                <span className="font-mono-num text-cyan-300">
                  {hud.distance}m / {hud.targetDistance}m
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all"
                  style={{ width: `${distancePct}%` }}
                />
              </div>
            </div>

            {hud.bossActive && (
              <div className="bg-rose-950/92 border border-rose-400/50 rounded-xl px-4 py-2 min-w-[260px]">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-rose-200">
                    <Flame className="w-3.5 h-3.5 text-orange-400" />
                    {hud.bossName}
                  </span>
                  <span className="font-mono-num text-rose-200">
                    {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/50 overflow-hidden">
                  <div
                    className="h-full bg-orange-400 transition-all"
                    style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }}
                  />
                </div>
                <div className="text-[11px] text-rose-200/85 mt-1">
                  Collect golden Horn Orbs to strike the Dragon!
                </div>
              </div>
            )}
          </div>

          {/* Top-Right: Score, Shards, Combo & Pause */}
          <div className="flex items-center gap-2.5 pointer-events-auto">
            <div className="bg-[#070b17]/88 border border-white/12 rounded-xl px-4 py-2 text-right">
              <div className="font-mono-num text-lg font-bold text-white leading-tight">
                {hud.score.toLocaleString()}
              </div>
              <div className="flex items-center justify-end gap-2 text-xs text-cyan-300 font-mono-num">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  +{hud.shardsCollected}
                </span>
                <span className="text-slate-500">·</span>
                <span className="text-amber-300">{hud.combo}x</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label="Pause game"
              className="p-3 rounded-xl bg-[#070b17]/90 hover:bg-slate-900 border border-white/15 text-slate-100 transition-colors cursor-pointer"
            >
              {paused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Center Event Banner (Transient) */}
        {hud.bannerText && !paused && !runSummary && (
          <div className="mx-auto px-5 py-2 rounded-xl bg-[#070b17]/90 border border-cyan-400/40 text-sm font-semibold text-cyan-200 shadow-lg">
            {hud.bannerText}
          </div>
        )}

        {/* Bottom Perimeter: Active Power-Ups + Touch Controls */}
        <div className="flex items-end justify-between gap-4">
          {/* Active Power-Up Timers */}
          <div className="flex flex-wrap gap-2">
            {(Object.entries(hud.activePowerUps) as [PowerUpId, number][])
              .filter(([, sec]) => sec > 0.1)
              .map(([id, sec]) => (
                <div
                  key={id}
                  className="px-3 py-1.5 rounded-lg bg-[#070b17]/90 border border-cyan-400/40 text-xs font-medium text-cyan-200 font-mono-num"
                >
                  {POWERUP_LABELS[id]} · {sec.toFixed(1)}s
                </div>
              ))}
          </div>

          {/* Mobile / Clickable Quick Controls */}
          <div className="flex md:hidden items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => inputBridgeRef.current?.moveLeft()}
              aria-label="Move left"
              className="w-12 h-12 rounded-xl bg-[#070b17]/90 border border-white/15 flex items-center justify-center text-white active:bg-cyan-500 active:text-slate-950"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => inputBridgeRef.current?.jump()}
              aria-label="Jump"
              className="w-14 h-12 rounded-xl bg-cyan-500 text-slate-950 font-semibold flex items-center justify-center active:bg-cyan-400"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => inputBridgeRef.current?.moveRight()}
              aria-label="Move right"
              className="w-12 h-12 rounded-xl bg-[#070b17]/90 border border-white/15 flex items-center justify-center text-white active:bg-cyan-500 active:text-slate-950"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Pause Modal */}
      {paused && !runSummary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0b1020] border border-white/15 p-6 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white mb-1">
              Expedition Paused
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              {activeWorld.name} · {hud.distance}m covered
            </p>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume Gallop
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-slate-100 font-medium text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restart Realm
              </button>
              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-white/4 hover:bg-white/10 border border-white/10 text-slate-300 font-medium text-sm cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Return to Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Game Over Modal */}
      {runSummary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#0b1020] border border-white/15 p-6 md:p-8 shadow-2xl">
            <div className="text-xs font-semibold tracking-wide text-cyan-300 mb-1">
              {runSummary.victory ? 'Sanctum Gate Reached' : 'Expedition Fallen'}
            </div>
            <h2 className="font-display text-3xl font-bold text-white mb-2">
              {runSummary.victory ? 'Realm Victory!' : 'Try Again, Champion'}
            </h2>
            <p className="text-sm text-slate-300 mb-6">
              {runSummary.victory
                ? `You guided ${activeUnicorn.name} safely through ${activeWorld.name}.`
                : `${activeUnicorn.name} fell at ${runSummary.distance}m, but your Starlight Shards and mission progress have been saved.`}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <div className="p-3 rounded-xl bg-white/5 border border-white/8">
                <div className="text-[11px] text-slate-400">Score</div>
                <div className="font-mono-num text-lg font-bold text-white">
                  {runSummary.score.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/8">
                <div className="text-[11px] text-slate-400">Distance</div>
                <div className="font-mono-num text-lg font-bold text-cyan-300">
                  {runSummary.distance}m
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/8">
                <div className="text-[11px] text-slate-400">Shards Earned</div>
                <div className="font-mono-num text-lg font-bold text-amber-300">
                  +{runSummary.shardsCollected}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/8">
                <div className="text-[11px] text-slate-400">Dragons Slain</div>
                <div className="font-mono-num text-lg font-bold text-rose-300">
                  {runSummary.dragonsDefeated}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleRestart}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Ride Again
              </button>
              <button
                type="button"
                onClick={() => onNavigate('worlds')}
                className="py-3 px-4 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-slate-100 font-medium text-sm cursor-pointer whitespace-nowrap"
              >
                Change Realm
              </button>
              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="py-3 px-4 rounded-xl bg-white/4 hover:bg-white/10 border border-white/10 text-slate-300 font-medium text-sm cursor-pointer whitespace-nowrap"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
