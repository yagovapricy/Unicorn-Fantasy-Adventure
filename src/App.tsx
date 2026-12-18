import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/MusicEngine';
import { MusicBar } from './components/MusicBar';
import { VoiceCompanion } from './components/VoiceCompanion';
import { DEFAULT_CATEGORY_FOR_PAGE, getTracksForPage } from './data/musicCatalog';
import {
  applyRunSummary,
  evaluateAchievements,
  loadProgress,
  resetProgressStorage,
  saveProgress,
  xpRequiredForLevel,
} from './data/progression';
import { UNICORN_ROSTER } from './data/unicorns';
import { WORLDS } from './data/worlds';
import { AchievementsPage } from './pages/AchievementsPage';
import { GameplayPage } from './pages/GameplayPage';
import { MainMenuPage } from './pages/MainMenuPage';
import { MissionsPage } from './pages/MissionsPage';
import { PowerUpsPage } from './pages/PowerUpsPage';
import { ProgressionPage } from './pages/ProgressionPage';
import { SettingsPage } from './pages/SettingsPage';
import { UnicornCustomizationPage } from './pages/UnicornCustomizationPage';
import { UnicornSelectionPage } from './pages/UnicornSelectionPage';
import { WorldSelectionPage } from './pages/WorldSelectionPage';
import {
  AchievementDef,
  LiveGameStateContext,
  MissionDef,
  MusicTrack,
  PageId,
  PlayerProgress,
  PowerUpDef,
  RunSummary,
  SettingsConfig,
  UnicornAppearance,
  UnicornPreset,
  WorldConfig,
  WorldId,
} from './types/game';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [currentPage, setCurrentPage] = useState<PageId>('menu');
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [liveTelemetry, setLiveTelemetry] = useState<Partial<LiveGameStateContext>>({});

  // Persist progress automatically whenever it updates
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Keep Web Audio volumes synced
  useEffect(() => {
    soundEngine.setVolumes(
      progress.settings.musicVolume,
      progress.settings.sfxVolume,
      progress.settings.musicMuted,
      progress.settings.sfxMuted
    );
  }, [
    progress.settings.musicVolume,
    progress.settings.sfxVolume,
    progress.settings.musicMuted,
    progress.settings.sfxMuted,
  ]);

  const activeUnicorn = useMemo(
    () => UNICORN_ROSTER.find((u) => u.id === progress.selectedUnicornId) || UNICORN_ROSTER[0],
    [progress.selectedUnicornId]
  );

  const activeWorld = useMemo(
    () => WORLDS.find((w) => w.id === progress.selectedWorldId) || WORLDS[0],
    [progress.selectedWorldId]
  );

  const pageTracks = useMemo(() => getTracksForPage(currentPage), [currentPage]);

  const activeTrack = useMemo(() => {
    const preferredId = progress.settings.preferredMusicCategoryByPage[currentPage];
    if (preferredId) {
      const found = pageTracks.find((t) => t.id === preferredId);
      if (found) return found;
    }
    const defaultCat = DEFAULT_CATEGORY_FOR_PAGE[currentPage];
    return pageTracks.find((t) => t.category === defaultCat) || pageTracks[0];
  }, [currentPage, pageTracks, progress.settings.preferredMusicCategoryByPage]);

  const activeTrackRef = useRef(activeTrack);
  activeTrackRef.current = activeTrack;
  const autoPlayRef = useRef(progress.settings.autoPlayMusic);
  autoPlayRef.current = progress.settings.autoPlayMusic;

  // Respect browser autoplay: unlock audio strictly after first user gesture
  useEffect(() => {
    if (audioUnlocked) return;
    const onFirstGesture = () => {
      soundEngine.unlockFromGesture();
      setAudioUnlocked(true);
      if (autoPlayRef.current) {
        void soundEngine.playTrack(activeTrackRef.current, true);
        setMusicPlaying(true);
      }
    };
    window.addEventListener('pointerdown', onFirstGesture, { once: true });
    window.addEventListener('keydown', onFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, [audioUnlocked]);

  // Smoothly crossfade music when navigating pages or switching tracks
  useEffect(() => {
    if (!audioUnlocked) return;
    if (musicPlaying || progress.settings.autoPlayMusic) {
      void soundEngine.playTrack(activeTrack);
      if (progress.settings.autoPlayMusic && !musicPlaying) {
        setMusicPlaying(true);
      }
    }
  }, [activeTrack, audioUnlocked]);

  const handleNavigate = useCallback((page: PageId) => {
    soundEngine.playSfx('click');
    setCurrentPage(page);
    if (page !== 'gameplay') {
      setLiveTelemetry({});
    }
  }, []);

  const handleTogglePlay = () => {
    soundEngine.unlockFromGesture();
    setAudioUnlocked(true);
    if (musicPlaying) {
      soundEngine.pause();
      setMusicPlaying(false);
    } else {
      void soundEngine.playTrack(activeTrack, true);
      setMusicPlaying(true);
    }
  };

  const handleSelectTrack = (track: MusicTrack) => {
    soundEngine.unlockFromGesture();
    setAudioUnlocked(true);
    setProgress((p) => ({
      ...p,
      settings: {
        ...p.settings,
        preferredMusicCategoryByPage: {
          ...p.settings.preferredMusicCategoryByPage,
          [currentPage]: track.id,
        },
      },
    }));
    void soundEngine.playTrack(track, true);
    setMusicPlaying(true);
  };

  const handlePrevTrack = () => {
    const idx = pageTracks.findIndex((t) => t.id === activeTrack.id);
    const prev = pageTracks[(idx - 1 + pageTracks.length) % pageTracks.length];
    handleSelectTrack(prev);
  };

  const handleNextTrack = () => {
    const idx = pageTracks.findIndex((t) => t.id === activeTrack.id);
    const next = pageTracks[(idx + 1) % pageTracks.length];
    handleSelectTrack(next);
  };

  const handleUpdateSettings = (patch: Partial<SettingsConfig>) => {
    setProgress((p) => ({
      ...p,
      settings: { ...p.settings, ...patch },
    }));
  };

  const handleSelectUnicorn = (id: string) => {
    soundEngine.playSfx('click');
    setProgress((p) => ({ ...p, selectedUnicornId: id }));
  };

  const handleUnlockUnicorn = (preset: UnicornPreset) => {
    setProgress((p) => {
      if (
        p.unlockedUnicornIds.includes(preset.id) ||
        p.shards < preset.unlockCost ||
        p.level < preset.requiredLevel
      ) {
        return p;
      }
      soundEngine.playSfx('powerup');
      return evaluateAchievements({
        ...p,
        shards: p.shards - preset.unlockCost,
        unlockedUnicornIds: [...p.unlockedUnicornIds, preset.id],
        selectedUnicornId: preset.id,
      });
    });
  };

  const handleUpdateCustomization = (unicornId: string, appearance: UnicornAppearance) => {
    setProgress((p) => ({
      ...p,
      customizations: {
        ...p.customizations,
        [unicornId]: appearance,
      },
    }));
  };

  const handleResetCustomization = (unicornId: string) => {
    const preset = UNICORN_ROSTER.find((u) => u.id === unicornId);
    if (!preset) return;
    soundEngine.playSfx('click');
    handleUpdateCustomization(unicornId, { ...preset.appearance });
  };

  const handleSelectWorld = (id: WorldId) => {
    soundEngine.playSfx('click');
    setProgress((p) => ({ ...p, selectedWorldId: id }));
  };

  const handleUnlockWorld = (world: WorldConfig) => {
    setProgress((p) => {
      if (p.unlockedWorldIds.includes(world.id) || p.shards < world.unlockCost) {
        return p;
      }
      soundEngine.playSfx('portal');
      return evaluateAchievements({
        ...p,
        shards: p.shards - world.unlockCost,
        unlockedWorldIds: [...p.unlockedWorldIds, world.id],
        selectedWorldId: world.id,
      });
    });
  };

  const handleCompleteRun = useCallback((summary: RunSummary) => {
    setProgress((p) => applyRunSummary(p, summary));
  }, []);

  const handleClaimMission = (mission: MissionDef) => {
    setProgress((p) => {
      if (p.claimedMissionIds.includes(mission.id)) return p;
      const val = p.missionProgress[mission.id] || 0;
      if (val < mission.target) return p;
      soundEngine.playSfx('powerup');
      let nextXp = p.xp + mission.rewardXp;
      let nextLevel = p.level;
      while (nextXp >= xpRequiredForLevel(nextLevel)) {
        nextXp -= xpRequiredForLevel(nextLevel);
        nextLevel += 1;
      }
      return evaluateAchievements({
        ...p,
        shards: p.shards + mission.rewardShards,
        xp: nextXp,
        level: nextLevel,
        claimedMissionIds: [...p.claimedMissionIds, mission.id],
        stats: {
          ...p.stats,
          totalShardsEarned: p.stats.totalShardsEarned + mission.rewardShards,
        },
      });
    });
  };

  const handleUpgradePowerUp = (def: PowerUpDef) => {
    setProgress((p) => {
      const curLv = p.powerUpLevels[def.id] || 1;
      if (curLv >= 5) return p;
      const cost = def.upgradeCosts[curLv - 1];
      if (p.shards < cost) return p;
      soundEngine.playSfx('powerup');
      return {
        ...p,
        shards: p.shards - cost,
        powerUpLevels: {
          ...p.powerUpLevels,
          [def.id]: curLv + 1,
        },
      };
    });
  };

  const handleClaimAchievement = (ach: AchievementDef) => {
    setProgress((p) => {
      if (p.claimedAchievementIds.includes(ach.id)) return p;
      soundEngine.playSfx('victory');
      return {
        ...p,
        shards: p.shards + ach.rewardShards,
        claimedAchievementIds: [...p.claimedAchievementIds, ach.id],
        stats: {
          ...p.stats,
          totalShardsEarned: p.stats.totalShardsEarned + ach.rewardShards,
        },
      };
    });
  };

  const handleClaimDailyReward = () => {
    const today = new Date().toISOString().slice(0, 10);
    setProgress((p) => {
      if (p.lastDailyClaimDate === today) return p;
      const reward = 100 + Math.min(5, p.dailyStreak) * 25;
      soundEngine.playSfx('powerup');
      return evaluateAchievements({
        ...p,
        shards: p.shards + reward,
        dailyStreak: p.dailyStreak + 1,
        lastDailyClaimDate: today,
        stats: {
          ...p.stats,
          totalShardsEarned: p.stats.totalShardsEarned + reward,
        },
      });
    });
  };

  const handleResetSave = () => {
    soundEngine.playSfx('click');
    const fresh = resetProgressStorage();
    setProgress(fresh);
  };

  const handleCompanionChatCount = useCallback(() => {
    setProgress((p) =>
      evaluateAchievements({
        ...p,
        stats: {
          ...p.stats,
          companionChats: p.stats.companionChats + 1,
        },
      })
    );
  }, []);

  const companionGameState: LiveGameStateContext = {
    currentPage,
    unicornName: activeUnicorn.name,
    unicornElement: activeUnicorn.element,
    worldName: activeWorld.name,
    playerLevel: progress.level,
    shards: progress.shards,
    isPlaying: currentPage === 'gameplay',
    ...liveTelemetry,
  };

  return (
    <div className="min-h-screen w-full bg-[#070913] text-slate-100 relative">
      {currentPage === 'menu' && (
        <MainMenuPage
          progress={progress}
          activeUnicorn={activeUnicorn}
          activeWorld={activeWorld}
          onNavigate={handleNavigate}
        />
      )}

      {currentPage === 'selection' && (
        <UnicornSelectionPage
          progress={progress}
          activeWorld={activeWorld}
          onNavigate={handleNavigate}
          onSelectUnicorn={handleSelectUnicorn}
          onUnlockUnicorn={handleUnlockUnicorn}
        />
      )}

      {currentPage === 'customization' && (
        <UnicornCustomizationPage
          progress={progress}
          activeUnicorn={activeUnicorn}
          activeWorld={activeWorld}
          onNavigate={handleNavigate}
          onUpdateCustomization={handleUpdateCustomization}
          onResetCustomization={handleResetCustomization}
        />
      )}

      {currentPage === 'worlds' && (
        <WorldSelectionPage
          progress={progress}
          onNavigate={handleNavigate}
          onSelectWorld={handleSelectWorld}
          onUnlockWorld={handleUnlockWorld}
        />
      )}

      {currentPage === 'gameplay' && (
        <GameplayPage
          progress={progress}
          activeUnicorn={activeUnicorn}
          activeWorld={activeWorld}
          onNavigate={handleNavigate}
          onCompleteRun={handleCompleteRun}
          onLiveTelemetry={setLiveTelemetry}
        />
      )}

      {currentPage === 'missions' && (
        <MissionsPage
          progress={progress}
          onNavigate={handleNavigate}
          onClaimMission={handleClaimMission}
        />
      )}

      {currentPage === 'powerups' && (
        <PowerUpsPage
          progress={progress}
          onNavigate={handleNavigate}
          onUpgradePowerUp={handleUpgradePowerUp}
        />
      )}

      {currentPage === 'achievements' && (
        <AchievementsPage
          progress={progress}
          onNavigate={handleNavigate}
          onClaimAchievement={handleClaimAchievement}
        />
      )}

      {currentPage === 'progression' && (
        <ProgressionPage
          progress={progress}
          onNavigate={handleNavigate}
          onClaimDailyReward={handleClaimDailyReward}
        />
      )}

      {currentPage === 'settings' && (
        <SettingsPage
          progress={progress}
          onNavigate={handleNavigate}
          onUpdateSettings={handleUpdateSettings}
          onResetSave={handleResetSave}
        />
      )}

      {/* Persistent 5-Track-Per-Page Music Controller */}
      <MusicBar
        currentPage={currentPage}
        pageTracks={pageTracks}
        activeTrack={activeTrack}
        isPlaying={musicPlaying}
        volume={progress.settings.musicVolume}
        muted={progress.settings.musicMuted}
        onTogglePlay={handleTogglePlay}
        onSelectTrack={handleSelectTrack}
        onPrev={handlePrevTrack}
        onNext={handleNextTrack}
        onVolumeChange={(v) => handleUpdateSettings({ musicVolume: v, musicMuted: false })}
        onToggleMute={() =>
          handleUpdateSettings({ musicMuted: !progress.settings.musicMuted })
        }
      />

      {/* Persistent AI Unicorn Voice Companion (Mic OFF by default) */}
      <VoiceCompanion
        gameState={companionGameState}
        ttsEnabled={progress.settings.ttsEnabled}
        onInteractionCounted={handleCompanionChatCount}
      />
    </div>
  );
}
