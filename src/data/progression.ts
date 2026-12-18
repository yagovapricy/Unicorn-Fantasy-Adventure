import {
  AchievementDef,
  MissionDef,
  PlayerProgress,
  PowerUpDef,
  PowerUpId,
  RunSummary,
} from '../types/game';
import { UNICORN_ROSTER } from './unicorns';

export const POWERUP_DEFS: PowerUpDef[] = [
  {
    id: 'shield',
    name: 'Aegis Shield',
    description: 'Absorbs one obstacle or dragon strike and emits a shockwave.',
    accentColor: '#38bdf8',
    baseDuration: 7,
    durationPerLevel: 1.5,
    upgradeCosts: [120, 240, 420, 680],
  },
  {
    id: 'magnet',
    name: 'Starlight Magnet',
    description: 'Draws Starlight Shards and Horn Orbs from across all three lanes.',
    accentColor: '#c084fc',
    baseDuration: 8,
    durationPerLevel: 1.5,
    upgradeCosts: [110, 220, 380, 620],
  },
  {
    id: 'surge',
    name: 'Winged Surge',
    description: 'Ignites supersonic astral flight, smashing through obstacles for bonus points.',
    accentColor: '#fbbf24',
    baseDuration: 4.5,
    durationPerLevel: 0.9,
    upgradeCosts: [150, 290, 480, 760],
  },
  {
    id: 'chrono',
    name: 'Chrono Veil',
    description: 'Slows hazard velocity and widens reaction windows during dragon sieges.',
    accentColor: '#34d399',
    baseDuration: 6,
    durationPerLevel: 1.2,
    upgradeCosts: [130, 260, 440, 700],
  },
];

export const MISSION_DEFS: MissionDef[] = [
  {
    id: 'm_shards_150',
    title: 'Starlight Gatherer',
    description: 'Collect 150 Starlight Shards across any fantasy realms.',
    metric: 'shards',
    target: 150,
    rewardShards: 120,
    rewardXp: 160,
  },
  {
    id: 'm_double_jumps_25',
    title: 'Skybound Acrobat',
    description: 'Execute 25 mid-air double jumps while galloping.',
    metric: 'doubleJumps',
    target: 25,
    rewardShards: 100,
    rewardXp: 140,
  },
  {
    id: 'm_portals_3',
    title: 'Rift Crosser',
    description: 'Pass through 3 shimmering Astral Portals.',
    metric: 'portals',
    target: 3,
    rewardShards: 180,
    rewardXp: 220,
  },
  {
    id: 'm_distance_2500',
    title: 'Enduring Stride',
    description: 'Cover 2,500 meters total across your expeditions.',
    metric: 'distance',
    target: 2500,
    rewardShards: 210,
    rewardXp: 260,
  },
  {
    id: 'm_dragons_2',
    title: 'Dragon Challenger',
    description: 'Repel or defeat 2 Realm Dragon Bosses using Horn Blast Orbs.',
    metric: 'dragons',
    target: 2,
    rewardShards: 320,
    rewardXp: 400,
  },
];

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    id: 'ach_first_run',
    title: 'First Stride',
    description: 'Complete your maiden expedition in any realm.',
    metric: 'runsCompleted',
    target: 1,
    rewardShards: 75,
    tier: 'Bronze',
  },
  {
    id: 'ach_shards_500',
    title: 'Luminous Treasury',
    description: 'Amass 500 lifetime Starlight Shards.',
    metric: 'totalShards',
    target: 500,
    rewardShards: 150,
    tier: 'Silver',
  },
  {
    id: 'ach_shards_2500',
    title: 'Astral Magnate',
    description: 'Amass 2,500 lifetime Starlight Shards.',
    metric: 'totalShards',
    target: 2500,
    rewardShards: 350,
    tier: 'Gold',
  },
  {
    id: 'ach_dist_1000',
    title: 'Horizon Chaser',
    description: 'Reach 1,000 meters in a single expedition.',
    metric: 'bestDistance',
    target: 1000,
    rewardShards: 140,
    tier: 'Silver',
  },
  {
    id: 'ach_dist_2000',
    title: 'Beyond the Rift',
    description: 'Reach 2,000 meters in a single expedition.',
    metric: 'bestDistance',
    target: 2000,
    rewardShards: 320,
    tier: 'Astral',
  },
  {
    id: 'ach_jumps_50',
    title: 'Cloud Dancer',
    description: 'Perform 50 double jumps across runs.',
    metric: 'totalDoubleJumps',
    target: 50,
    rewardShards: 120,
    tier: 'Bronze',
  },
  {
    id: 'ach_portals_5',
    title: 'Portal Walker',
    description: 'Traverse 5 dimensional warpgate portals.',
    metric: 'totalPortals',
    target: 5,
    rewardShards: 220,
    tier: 'Gold',
  },
  {
    id: 'ach_dragons_1',
    title: 'Wyrmbreaker',
    description: 'Defeat your first Dragon Boss encounter.',
    metric: 'dragonsDefeated',
    target: 1,
    rewardShards: 200,
    tier: 'Silver',
  },
  {
    id: 'ach_dragons_5',
    title: 'Scourge of Drakes',
    description: 'Defeat 5 Dragon Bosses across the realms.',
    metric: 'dragonsDefeated',
    target: 5,
    rewardShards: 480,
    tier: 'Astral',
  },
  {
    id: 'ach_unicorns_5',
    title: 'Sanctum Keeper',
    description: 'Unlock 5 mythic unicorns in your stable.',
    metric: 'unicornsUnlocked',
    target: 5,
    rewardShards: 250,
    tier: 'Gold',
  },
  {
    id: 'ach_worlds_5',
    title: 'Planar Voyager',
    description: 'Unlock all 5 fantasy realms.',
    metric: 'worldsUnlocked',
    target: 5,
    rewardShards: 450,
    tier: 'Astral',
  },
  {
    id: 'ach_voice_3',
    title: 'Bond of Whispering Light',
    description: 'Converse 3 times with your Unicorn Voice Companion.',
    metric: 'companionChats',
    target: 3,
    rewardShards: 120,
    tier: 'Bronze',
  },
];

const STORAGE_KEY = 'aetheris_unicorn_odyssey_save_v1';

export function xpRequiredForLevel(level: number): number {
  return 180 + (level - 1) * 120;
}

export function createInitialProgress(): PlayerProgress {
  const starterCustomizations: PlayerProgress['customizations'] = {};
  for (const u of UNICORN_ROSTER) {
    starterCustomizations[u.id] = { ...u.appearance };
  }
  return {
    shards: 220,
    xp: 0,
    level: 1,
    dailyStreak: 1,
    lastDailyClaimDate: null,
    selectedUnicornId: 'lumina-dawn',
    unlockedUnicornIds: ['lumina-dawn'],
    customizations: starterCustomizations,
    selectedWorldId: 'silverwood',
    unlockedWorldIds: ['silverwood'],
    powerUpLevels: {
      shield: 1,
      magnet: 1,
      surge: 1,
      chrono: 1,
    },
    missionProgress: {},
    claimedMissionIds: [],
    unlockedAchievementIds: [],
    claimedAchievementIds: [],
    stats: {
      totalShardsEarned: 220,
      bestDistance: 0,
      bestScore: 0,
      totalDistance: 0,
      totalDoubleJumps: 0,
      totalPortalsEntered: 0,
      dragonsDefeated: 0,
      runsCompleted: 0,
      victories: 0,
      companionChats: 0,
    },
    settings: {
      graphicsQuality: 'high',
      reducedMotion: false,
      cameraShake: true,
      sfxVolume: 0.75,
      musicVolume: 0.55,
      musicMuted: false,
      sfxMuted: false,
      autoPlayMusic: true,
      ttsEnabled: true,
      preferredMusicCategoryByPage: {},
    },
  };
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const base = createInitialProgress();
    return {
      ...base,
      ...parsed,
      customizations: { ...base.customizations, ...(parsed.customizations || {}) },
      powerUpLevels: { ...base.powerUpLevels, ...(parsed.powerUpLevels || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetProgressStorage(): PlayerProgress {
  const fresh = createInitialProgress();
  saveProgress(fresh);
  return fresh;
}

export function getAchievementMetricValue(
  p: PlayerProgress,
  metric: AchievementDef['metric']
): number {
  switch (metric) {
    case 'totalShards':
      return p.stats.totalShardsEarned;
    case 'bestDistance':
      return p.stats.bestDistance;
    case 'totalDoubleJumps':
      return p.stats.totalDoubleJumps;
    case 'totalPortals':
      return p.stats.totalPortalsEntered;
    case 'dragonsDefeated':
      return p.stats.dragonsDefeated;
    case 'unicornsUnlocked':
      return p.unlockedUnicornIds.length;
    case 'worldsUnlocked':
      return p.unlockedWorldIds.length;
    case 'runsCompleted':
      return p.stats.runsCompleted;
    case 'companionChats':
      return p.stats.companionChats;
  }
}

export function evaluateAchievements(p: PlayerProgress): PlayerProgress {
  const unlocked = new Set(p.unlockedAchievementIds);
  for (const ach of ACHIEVEMENT_DEFS) {
    if (getAchievementMetricValue(p, ach.metric) >= ach.target) {
      unlocked.add(ach.id);
    }
  }
  return { ...p, unlockedAchievementIds: Array.from(unlocked) };
}

export function applyRunSummary(p: PlayerProgress, summary: RunSummary): PlayerProgress {
  const xpGain =
    Math.round(summary.distance * 0.14) +
    summary.shardsCollected * 2 +
    summary.dragonsDefeated * 90 +
    (summary.victory ? 150 : 0);

  let nextXp = p.xp + xpGain;
  let nextLevel = p.level;
  while (nextXp >= xpRequiredForLevel(nextLevel)) {
    nextXp -= xpRequiredForLevel(nextLevel);
    nextLevel += 1;
  }

  const nextMissionProgress = { ...p.missionProgress };
  for (const m of MISSION_DEFS) {
    const prev = nextMissionProgress[m.id] || 0;
    let delta = 0;
    if (m.metric === 'shards') delta = summary.shardsCollected;
    if (m.metric === 'distance') delta = Math.round(summary.distance);
    if (m.metric === 'doubleJumps') delta = summary.doubleJumps;
    if (m.metric === 'portals') delta = summary.portalsEntered;
    if (m.metric === 'dragons') delta = summary.dragonsDefeated;
    if (m.metric === 'runs') delta = 1;
    nextMissionProgress[m.id] = Math.min(m.target, prev + delta);
  }

  const updated: PlayerProgress = {
    ...p,
    shards: p.shards + summary.shardsCollected,
    xp: nextXp,
    level: nextLevel,
    missionProgress: nextMissionProgress,
    stats: {
      ...p.stats,
      totalShardsEarned: p.stats.totalShardsEarned + summary.shardsCollected,
      bestDistance: Math.max(p.stats.bestDistance, Math.round(summary.distance)),
      bestScore: Math.max(p.stats.bestScore, summary.score),
      totalDistance: p.stats.totalDistance + Math.round(summary.distance),
      totalDoubleJumps: p.stats.totalDoubleJumps + summary.doubleJumps,
      totalPortalsEntered: p.stats.totalPortalsEntered + summary.portalsEntered,
      dragonsDefeated: p.stats.dragonsDefeated + summary.dragonsDefeated,
      runsCompleted: p.stats.runsCompleted + 1,
      victories: p.stats.victories + (summary.victory ? 1 : 0),
    },
  };

  return evaluateAchievements(updated);
}

export function getPowerUpDuration(id: PowerUpId, level: number): number {
  const def = POWERUP_DEFS.find((d) => d.id === id);
  if (!def) return 6;
  return def.baseDuration + (level - 1) * def.durationPerLevel;
}
