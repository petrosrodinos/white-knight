// Shared game vocabulary — must match docs/contracts.md section 3.

export const MISSION_IDS = [
  'm01',
  'm02',
  'm03',
  'm04',
  'm05',
  'm06',
  'm07',
  'm08',
  'm09',
  'm10',
  'm11',
  'm12',
  'm13',
  'm14',
  'm15',
] as const;
export type MissionId = (typeof MISSION_IDS)[number];

export const TRAINING_GROUNDS_MISSION_ID: MissionId = 'm07';
export const FIRST_MISSION_ID: MissionId = 'm01';

export const CHARACTER_IDS = [
  'white-knight',
  'bronze-knight',
  'mysterious-knight',
  'green-chestnut',
  'black-knight',
  'saracen-leader-1',
  'saracen-leader-2',
  'pink-paladin',
  'red-paladin',
  'blue-paladin',
  'deer-paladin',
  'orange-paladin',
  'yellow-paladin',
  'emperor-knight',
  'emperor-leo',
  'bulgar-prince',
  'byzantine-general',
  'charlemagne',
] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];

/** Fighters every account owns from registration (client feedback 2026-11-28). */
export const STARTER_CHARACTER_IDS: readonly CharacterId[] = [
  'white-knight',
  'green-chestnut',
  'orange-paladin',
  'yellow-paladin',
];
export const EMPEROR_KNIGHT_CHARACTER_ID: CharacterId = 'emperor-knight';

export const ENEMY_TYPES = [
  'infantry',
  'spearman',
  'archer',
  'cavalry',
  'bandit',
  'viking',
  'balkan-soldier',
  'wolf',
  'boar',
  'ghost',
  'zombie',
  'servant',
  'pirate',
  'commander',
  'boss',
] as const;
export type EnemyType = (typeof ENEMY_TYPES)[number];

export const DIFFICULTIES = ['squire', 'knight', 'champion'] as const;
export type DifficultyId = (typeof DIFFICULTIES)[number];

/** Story: campaign with a growing lives pool. Unlimited: any stage, 3 lives, separate leaderboard. */
export const GAME_MODES = ['story', 'unlimited'] as const;
export type GameModeId = (typeof GAME_MODES)[number];

export const STORY_START_LIVES = 5;
export const UNLIMITED_LIVES = 3;

/**
 * Lives a run starts with. Story: 5, +1 for every story stage before this one (Training Grounds is
 * optional and does not count). Each stage starts with a fresh pool, so a defeat retries the stage
 * with the same lives. Unlimited and Training Grounds: 3.
 */
export const startLivesFor = (
  missionId: MissionId,
  mode: GameModeId,
): number => {
  if (mode === 'unlimited' || missionId === TRAINING_GROUNDS_MISSION_ID)
    return UNLIMITED_LIVES;
  const storyIndex = MISSION_IDS.filter(
    (id) => id !== TRAINING_GROUNDS_MISSION_ID,
  ).indexOf(missionId);
  return STORY_START_LIVES + Math.max(0, storyIndex);
};

export const MISSION_RANKS = ['S', 'A', 'B', 'C', 'D'] as const;
export type MissionRankId = (typeof MISSION_RANKS)[number];

export const UNLOCK_SOURCES = {
  REGISTRATION: 'registration',
  MISSION: 'mission',
  SCORE_THRESHOLD: 'score_threshold',
} as const;

export const isMissionId = (value: unknown): value is MissionId =>
  typeof value === 'string' &&
  (MISSION_IDS as readonly string[]).includes(value);

export const missionIndex = (missionId: MissionId): number =>
  MISSION_IDS.indexOf(missionId);

export const nextMissionId = (missionId: MissionId): MissionId | null =>
  MISSION_IDS[missionIndex(missionId) + 1] ?? null;
