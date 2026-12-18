export type PageId =
  | 'menu'
  | 'selection'
  | 'customization'
  | 'worlds'
  | 'gameplay'
  | 'missions'
  | 'powerups'
  | 'achievements'
  | 'progression'
  | 'settings';

export type MusicCategory =
  | 'magical-fantasy'
  | 'adventure'
  | 'epic-cinematic'
  | 'chill-dreamy'
  | 'dark-mystery';

export interface MusicTrack {
  id: string;
  pageId: PageId;
  category: MusicCategory;
  categoryLabel: string;
  title: string;
  bpm: number;
  rootMidi: number;
  scaleIntervals: number[];
  progression: number[];
  durationLabel: string;
  mood: string;
}

export type HornStyle = 'spiral-crystal' | 'starforged-gold' | 'obsidian-prism' | 'nebula-opal';
export type CoatFinish = 'velvet-fur' | 'pearlescent' | 'obsidian-satin' | 'celestial-sheen';
export type AuraStyle = 'starlight' | 'aurora' | 'ember' | 'void-spark' | 'frost-petal';

export interface UnicornAppearance {
  coatColor: string;
  coatSecondaryColor: string;
  coatFinish: CoatFinish;
  maneColor: string;
  maneTipColor: string;
  hornColor: string;
  hornGlowColor: string;
  hornStyle: HornStyle;
  eyeColor: string;
  hoofColor: string;
  hasWings: boolean;
  wingColor: string;
  auraColor: string;
  auraStyle: AuraStyle;
}

export interface UnicornStats {
  speed: number; // 1-10
  jump: number; // 1-10
  magic: number; // 1-10
  vitality: number; // 1-10
}

export interface UnicornPreset {
  id: string;
  name: string;
  title: string;
  element: string;
  lore: string;
  unlockCost: number; // 0 = starter
  requiredLevel: number;
  appearance: UnicornAppearance;
  stats: UnicornStats;
  voiceTone: string;
}

export type WorldId =
  | 'silverwood'
  | 'glacier'
  | 'astral-ruins'
  | 'obsidian-spire'
  | 'celestial-rift';

export interface WorldConfig {
  id: WorldId;
  name: string;
  subtitle: string;
  description: string;
  imagePath: string;
  difficulty: 'Initiate' | 'Adept' | 'Heroic' | 'Mythic' | 'Ascendant';
  difficultyMultiplier: number;
  unlockCost: number;
  targetDistance: number;
  dragonName: string;
  dragonTitle: string;
  skyTopColor: string;
  skyHorizonColor: string;
  fogColor: string;
  fogDensity: number;
  keyLightColor: string;
  hemiSkyColor: string;
  hemiGroundColor: string;
  trackColor: string;
  trackAccentColor: string;
  crystalColor: string;
  portalColor: string;
  dragonColor: string;
  dragonEmissiveColor: string;
}

export type PowerUpId = 'shield' | 'magnet' | 'surge' | 'chrono';

export interface PowerUpDef {
  id: PowerUpId;
  name: string;
  description: string;
  accentColor: string;
  baseDuration: number;
  durationPerLevel: number;
  upgradeCosts: number[]; // levels 2,3,4,5
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  metric: 'shards' | 'distance' | 'doubleJumps' | 'portals' | 'dragons' | 'runs';
  target: number;
  rewardShards: number;
  rewardXp: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  metric:
    | 'totalShards'
    | 'bestDistance'
    | 'totalDoubleJumps'
    | 'totalPortals'
    | 'dragonsDefeated'
    | 'unicornsUnlocked'
    | 'worldsUnlocked'
    | 'runsCompleted'
    | 'companionChats';
  target: number;
  rewardShards: number;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Astral';
}

export type GraphicsQuality = 'high' | 'balanced' | 'performance';

export interface SettingsConfig {
  graphicsQuality: GraphicsQuality;
  reducedMotion: boolean;
  cameraShake: boolean;
  sfxVolume: number; // 0..1
  musicVolume: number; // 0..1
  musicMuted: boolean;
  sfxMuted: boolean;
  autoPlayMusic: boolean;
  ttsEnabled: boolean;
  preferredMusicCategoryByPage: Partial<Record<PageId, string>>; // trackId
}

export interface LifetimeStats {
  totalShardsEarned: number;
  bestDistance: number;
  bestScore: number;
  totalDistance: number;
  totalDoubleJumps: number;
  totalPortalsEntered: number;
  dragonsDefeated: number;
  runsCompleted: number;
  victories: number;
  companionChats: number;
}

export interface PlayerProgress {
  shards: number;
  xp: number;
  level: number;
  dailyStreak: number;
  lastDailyClaimDate: string | null;
  selectedUnicornId: string;
  unlockedUnicornIds: string[];
  customizations: Record<string, UnicornAppearance>;
  selectedWorldId: WorldId;
  unlockedWorldIds: WorldId[];
  powerUpLevels: Record<PowerUpId, number>;
  missionProgress: Record<string, number>;
  claimedMissionIds: string[];
  unlockedAchievementIds: string[];
  claimedAchievementIds: string[];
  stats: LifetimeStats;
  settings: SettingsConfig;
}

export interface RunSummary {
  worldId: WorldId;
  victory: boolean;
  score: number;
  distance: number;
  shardsCollected: number;
  doubleJumps: number;
  portalsEntered: number;
  dragonsDefeated: number;
  maxCombo: number;
  durationSeconds: number;
}

export interface LiveGameStateContext {
  currentPage: PageId;
  unicornName: string;
  unicornElement: string;
  worldName: string;
  playerLevel: number;
  shards: number;
  isPlaying: boolean;
  runScore?: number;
  runDistance?: number;
  runHealth?: number;
  maxHealth?: number;
  bossActive?: boolean;
  bossName?: string;
}
