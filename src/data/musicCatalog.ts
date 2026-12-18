import { MusicCategory, MusicTrack, PageId } from '../types/game';

export const MUSIC_CATEGORIES: { id: MusicCategory; label: string; shortDesc: string }[] = [
  { id: 'magical-fantasy', label: 'Magical Fantasy', shortDesc: 'Celesta, crystal harp & luminous shimmer' },
  { id: 'adventure', label: 'Adventure', shortDesc: 'Energetic plucked strings & soaring horn' },
  { id: 'epic-cinematic', label: 'Epic Cinematic', shortDesc: 'Orchestral brass, choir pads & timpani' },
  { id: 'chill-dreamy', label: 'Chill Dreamy', shortDesc: 'Warm electric chimes & floating sub-pad' },
  { id: 'dark-mystery', label: 'Dark Mystery', shortDesc: 'Phrygian echoes & abyssal crystal resonance' },
];

const PAGE_TRACK_TITLES: Record<PageId, Record<MusicCategory, { title: string; bpm: number; root: number; mood: string }>> = {
  menu: {
    'magical-fantasy': { title: 'Sanctuary of First Light', bpm: 78, root: 60, mood: 'Luminous & Serene' },
    adventure: { title: 'Banner of the Astral Herd', bpm: 114, root: 62, mood: 'Uplifting & Heroic' },
    'epic-cinematic': { title: 'Overture of Five Realms', bpm: 92, root: 57, mood: 'Grand & Sweeping' },
    'chill-dreamy': { title: 'Moonlit Pasture Drift', bpm: 68, root: 65, mood: 'Soft & Floating' },
    'dark-mystery': { title: 'Whispers Beyond the Gate', bpm: 74, root: 55, mood: 'Enigmatic & Deep' },
  },
  selection: {
    'magical-fantasy': { title: 'Stardust Stable Echoes', bpm: 84, root: 64, mood: 'Delicate & Radiant' },
    adventure: { title: 'Choosing the Vanguard', bpm: 112, root: 60, mood: 'Bold & Determined' },
    'epic-cinematic': { title: 'Lineage of Eighteen Crowns', bpm: 96, root: 59, mood: 'Regal & Majestic' },
    'chill-dreamy': { title: 'Silver Mane Reverie', bpm: 72, root: 67, mood: 'Calm & Reflective' },
    'dark-mystery': { title: 'Oath of the Obsidian Steed', bpm: 78, root: 52, mood: 'Shadowed & Noble' },
  },
  customization: {
    'magical-fantasy': { title: 'Prism Forge Melody', bpm: 82, root: 65, mood: 'Sparkling & Intricate' },
    adventure: { title: 'Weaving the Starlight Coat', bpm: 108, root: 67, mood: 'Spirited & Crafty' },
    'epic-cinematic': { title: 'Armor of the Equinox', bpm: 94, root: 60, mood: 'Proud & Resonant' },
    'chill-dreamy': { title: 'Iridescent Atelier', bpm: 70, root: 62, mood: 'Weightless & Warm' },
    'dark-mystery': { title: 'Alchemist of Eclipse', bpm: 76, root: 57, mood: 'Arcane & Subtle' },
  },
  worlds: {
    'magical-fantasy': { title: 'Atlas of Hidden Glades', bpm: 86, root: 62, mood: 'Wondrous & Vast' },
    adventure: { title: 'Horizons Uncharted', bpm: 118, root: 64, mood: 'Expansive & Eager' },
    'epic-cinematic': { title: 'Citadels in the Mist', bpm: 98, root: 55, mood: 'Monumental & Awe' },
    'chill-dreamy': { title: 'Drifting Above the Ruins', bpm: 72, root: 69, mood: 'Atmospheric & Airy' },
    'dark-mystery': { title: 'Ashen Spire Calling', bpm: 80, root: 53, mood: 'Foreboding & Intense' },
  },
  gameplay: {
    'magical-fantasy': { title: 'Starbridge Gallop', bpm: 124, root: 64, mood: 'Swift & Enchanted' },
    adventure: { title: 'Tempest Hoofbeats', bpm: 134, root: 62, mood: 'Adrenaline & Joy' },
    'epic-cinematic': { title: 'Clash Above the Spire', bpm: 128, root: 57, mood: 'Fierce & Triumphant' },
    'chill-dreamy': { title: 'Aurora Glide Run', bpm: 108, root: 65, mood: 'Flow-State & Smooth' },
    'dark-mystery': { title: 'Shadow Wyrm Pursuit', bpm: 126, root: 52, mood: 'Tense & Electric' },
  },
  missions: {
    'magical-fantasy': { title: 'Scrolls of Silverwood', bpm: 80, root: 60, mood: 'Focused & Bright' },
    adventure: { title: 'Call to the Questboard', bpm: 115, root: 65, mood: 'Ready & Active' },
    'epic-cinematic': { title: 'Trials of the Astral Guard', bpm: 95, root: 58, mood: 'Solemn & Driven' },
    'chill-dreamy': { title: 'Lanterns at the Outpost', bpm: 74, root: 64, mood: 'Cozy & Steady' },
    'dark-mystery': { title: 'Riddles in the Rift', bpm: 78, root: 54, mood: 'Cryptic & Intriguing' },
  },
  powerups: {
    'magical-fantasy': { title: 'Chime of the Aegis Rune', bpm: 88, root: 67, mood: 'Arcane & Pure' },
    adventure: { title: 'Surge of Winged Light', bpm: 120, root: 60, mood: 'Charged & Crisp' },
    'epic-cinematic': { title: 'Relics of the Sovereign', bpm: 100, root: 62, mood: 'Potent & Elevated' },
    'chill-dreamy': { title: 'Chrono Veil Suspension', bpm: 66, root: 69, mood: 'Suspended & Clear' },
    'dark-mystery': { title: 'Forbidden Core Resonance', bpm: 82, root: 55, mood: 'Deep & Magnetic' },
  },
  achievements: {
    'magical-fantasy': { title: 'Constellation of Deeds', bpm: 84, root: 65, mood: 'Celebratory & Soft' },
    adventure: { title: 'Trophies of the Skyroad', bpm: 116, root: 67, mood: 'Victorious & Bright' },
    'epic-cinematic': { title: 'Hall of Immortal Strides', bpm: 94, root: 60, mood: 'Honorific & Grand' },
    'chill-dreamy': { title: 'Reflections by Starlight', bpm: 70, root: 64, mood: 'Peaceful & Proud' },
    'dark-mystery': { title: 'Vault of Ancient Honors', bpm: 76, root: 57, mood: 'Timeless & Storied' },
  },
  progression: {
    'magical-fantasy': { title: 'Bloom of the Astral Tree', bpm: 82, root: 62, mood: 'Growing & Warm' },
    adventure: { title: 'Ascending the Crest', bpm: 114, root: 64, mood: 'Forward & Confident' },
    'epic-cinematic': { title: 'Crown of Ascension', bpm: 96, root: 59, mood: 'Heroic & Climactic' },
    'chill-dreamy': { title: 'Evening Hearth Sanctuary', bpm: 68, root: 65, mood: 'Restorative & Calm' },
    'dark-mystery': { title: 'Echoes of Past Journeys', bpm: 74, root: 53, mood: 'Nostalgic & Deep' },
  },
  settings: {
    'magical-fantasy': { title: 'Crystal Tuning Fork', bpm: 76, root: 60, mood: 'Balanced & Clear' },
    adventure: { title: 'Calibrating the Compass', bpm: 102, root: 62, mood: 'Crisp & Ready' },
    'epic-cinematic': { title: 'Chamber of Harmonics', bpm: 88, root: 57, mood: 'Spacious & Rich' },
    'chill-dreamy': { title: 'Quiet Nimbus', bpm: 64, root: 67, mood: 'Minimal & Soothing' },
    'dark-mystery': { title: 'Obsidian Metronome', bpm: 72, root: 52, mood: 'Centered & Low' },
  },
};

const CATEGORY_MUSICAL_PROFILE: Record<
  MusicCategory,
  { scale: number[]; progression: number[]; duration: string }
> = {
  'magical-fantasy': { scale: [0, 2, 4, 7, 9, 11, 12], progression: [0, 5, 3, 4], duration: '2:45' },
  adventure: { scale: [0, 2, 4, 5, 7, 9, 10], progression: [0, 3, 4, 0], duration: '3:05' },
  'epic-cinematic': { scale: [0, 2, 3, 5, 7, 8, 10], progression: [0, 5, 6, 4], duration: '3:20' },
  'chill-dreamy': { scale: [0, 2, 4, 7, 9, 12, 14], progression: [0, 4, 2, 5], duration: '3:15' },
  'dark-mystery': { scale: [0, 1, 3, 5, 7, 8, 10], progression: [0, 1, 4, 0], duration: '2:55' },
};

export const MUSIC_CATALOG: MusicTrack[] = (Object.keys(PAGE_TRACK_TITLES) as PageId[]).flatMap(
  (pageId) =>
    MUSIC_CATEGORIES.map((cat) => {
      const meta = PAGE_TRACK_TITLES[pageId][cat.id];
      const profile = CATEGORY_MUSICAL_PROFILE[cat.id];
      return {
        id: `${pageId}__${cat.id}`,
        pageId,
        category: cat.id,
        categoryLabel: cat.label,
        title: meta.title,
        bpm: meta.bpm,
        rootMidi: meta.root,
        scaleIntervals: profile.scale,
        progression: profile.progression,
        durationLabel: profile.duration,
        mood: meta.mood,
      };
    })
);

export const DEFAULT_CATEGORY_FOR_PAGE: Record<PageId, MusicCategory> = {
  menu: 'magical-fantasy',
  selection: 'chill-dreamy',
  customization: 'magical-fantasy',
  worlds: 'epic-cinematic',
  gameplay: 'adventure',
  missions: 'adventure',
  powerups: 'magical-fantasy',
  achievements: 'epic-cinematic',
  progression: 'chill-dreamy',
  settings: 'chill-dreamy',
};

export function getTracksForPage(pageId: PageId): MusicTrack[] {
  return MUSIC_CATALOG.filter((t) => t.pageId === pageId);
}
