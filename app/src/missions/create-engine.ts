import { FIXED_DIFFICULTY, startLivesFor, type CharacterId, type GameMode, type MissionId } from '@/content/ids';
import type { GameEngine } from '@/core/engine/engine-types';
import { DuelEngine } from '@/engines/duel/duel-engine';
import { OpenFieldEngine } from '@/engines/open-field/open-field-engine';
import { QuestEngine } from '@/engines/quest/quest-engine';
import { MISSIONS_BY_ID } from './catalog';
import { MISSION_CONFIGS, trainingConfig, type MissionConfig } from './configs';

export interface CreateEngineOptions {
  /** Story (growing lives pool) or Unlimited (3 lives). Defaults to story. */
  mode?: GameMode;
  playerName: string;
  seed?: number;
  /** On-screen touch controls are in use (changes hint texts only). */
  touch?: boolean;
  training?: { player: CharacterId; opponent: CharacterId; mounted: boolean };
}

export function missionConfig(id: MissionId, training?: CreateEngineOptions['training']): MissionConfig {
  if (id === 'm07') {
    const t = training ?? { player: 'white-knight', opponent: 'red-paladin', mounted: false };
    return trainingConfig(t.player, t.opponent, t.mounted);
  }
  return MISSION_CONFIGS[id];
}

/** Instantiate the right engine for a mission. Engines validate their config on construction. */
export function createEngine(id: MissionId, opts: CreateEngineOptions): GameEngine {
  const meta = MISSIONS_BY_ID[id];
  const init = {
    difficulty: FIXED_DIFFICULTY,
    startLives: startLivesFor(id, opts.mode ?? 'story'),
    seed: opts.seed ?? (Date.now() & 0x7fffffff),
    missionLabel: `Mission ${meta.number} · ${meta.title}`,
    playerName: opts.playerName,
    touch: opts.touch ?? false,
  };
  const mc = missionConfig(id, opts.training);
  switch (mc.engine) {
    case 'duel':
      return new DuelEngine(mc.config, init);
    case 'quest':
      return new QuestEngine(mc.config, init);
    case 'open-field':
      return new OpenFieldEngine(mc.config, init);
  }
}
