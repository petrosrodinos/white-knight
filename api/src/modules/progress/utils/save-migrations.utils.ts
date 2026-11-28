import type { Prisma } from 'generated/prisma';
import {
  isMissionId,
  STARTER_CHARACTER_IDS,
  UNLOCK_SOURCES,
} from '@/shared/constants/game.constants';
import { CURRENT_SAVE_VERSION } from '../config/save.config';
import { getMission } from '../config/missions.catalog';

/**
 * Migration from version N to N+1, keyed by N. Each runs inside a transaction for one user.
 * Example for a future v2: `1: async (tx, userId) => { ...reshape rows...; }`.
 */
export type SaveMigration = (
  tx: Prisma.TransactionClient,
  userId: string,
) => Promise<void>;

/**
 * v1 → v2 (roster rework, client feedback 2026-11-28): grant the new starter fighters, and the
 * fighters that completed missions now unlock (Bulgar Prince, Byzantine General, Emperor Leo, …).
 * Nothing already owned is ever revoked.
 */
export const grantRosterV2: SaveMigration = async (tx, userId) => {
  const completed = await tx.missionProgress.findMany({
    where: { user_id: userId, completions: { gt: 0 } },
    select: { mission_id: true },
  });
  const fromMissions = completed
    .map((row) => row.mission_id)
    .filter(isMissionId)
    .flatMap((id) => getMission(id).unlocksCharacters);
  const data = [
    ...STARTER_CHARACTER_IDS.map((character_id) => ({
      user_id: userId,
      character_id,
      source: UNLOCK_SOURCES.REGISTRATION,
    })),
    ...fromMissions.map((character_id) => ({
      user_id: userId,
      character_id,
      source: UNLOCK_SOURCES.MISSION,
    })),
  ];
  await tx.unlockedCharacter.createMany({ data, skipDuplicates: true });
};

export const SAVE_MIGRATIONS: Record<number, SaveMigration> = {
  1: grantRosterV2,
};

/** Returns the ordered migrations needed to bring `fromVersion` up to CURRENT_SAVE_VERSION. */
export function pendingMigrations(
  fromVersion: number,
  migrations: Record<number, SaveMigration> = SAVE_MIGRATIONS,
  target: number = CURRENT_SAVE_VERSION,
): SaveMigration[] {
  const steps: SaveMigration[] = [];
  for (let version = fromVersion; version < target; version++) {
    const step = migrations[version];
    if (!step) throw new Error(`Missing save migration from v${version}`);
    steps.push(step);
  }
  return steps;
}
