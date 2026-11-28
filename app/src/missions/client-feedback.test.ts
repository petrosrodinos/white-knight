import { describe, expect, it } from 'vitest';
import type { BakedModel } from '@/render/models/model-library';
import { humanoidMask } from '@/render/actors/pose';
import { CHARACTER_ARCHETYPES } from '@/content/fighters';
import { loadoutFor } from '@/content/loadouts';
import { CHARACTER_IDS, startLivesFor } from '@/content/ids';
import { isAlive } from '@/core/sim/fighter';
import type { DuelEngine } from '@/engines/duel/duel-engine';
import type { QuestEngine } from '@/engines/quest/quest-engine';
import { MISSION_CONFIGS } from './configs';
import { createEngine } from './create-engine';

/** Rules added from the client feedback of 2026-11-28 (docs/client-feedback-2026-11-28.md). */
describe('lives by mode', () => {
  it('story starts at 5 and gains one per story stage; unlimited and training get 3', () => {
    expect(startLivesFor('m01', 'story')).toBe(5);
    expect(startLivesFor('m02', 'story')).toBe(6);
    expect(startLivesFor('m03', 'story')).toBe(7);
    expect(startLivesFor('m08', 'story')).toBe(11);
    expect(startLivesFor('m15', 'story')).toBe(18);
    expect(startLivesFor('m07', 'story')).toBe(3);
    expect(startLivesFor('m03', 'unlimited')).toBe(3);
  });

  it('engines start with the pool of the chosen mode', () => {
    expect(createEngine('m03', { playerName: 'T', seed: 1 }).hud().lives).toBe(7);
    expect(createEngine('m03', { mode: 'unlimited', playerName: 'T', seed: 1 }).hud().lives).toBe(3);
  });

  it('a duel spends a life and restarts the deciding round instead of ending', () => {
    const e = createEngine('m15', { playerName: 'T', seed: 3 }) as DuelEngine;
    const start = e.hud().lives;
    // Skip to the final round, then knock the player out.
    e.duel.roundIndex = 2;
    for (let i = 0; i < 120; i++) e.step(1 / 60);
    e.duel.player.hp = 0;
    e.duel.player.action = 'dead';
    for (let i = 0; i < 10; i++) e.step(1 / 60);
    expect(e.status).toBe('playing');
    expect(e.duel.result).toBeNull();
    expect(e.hud().lives).toBe(start - 1);
    expect(isAlive(e.duel.player)).toBe(true);
    expect(e.duel.player.hp).toBe(e.duel.player.maxHp);
  });
});

describe('Stage 14 partner swap', () => {
  it('swaps control to Green Chestnut when the White Knight falls, without spending a life', () => {
    const e = createEngine('m14', { playerName: 'T', seed: 5 }) as QuestEngine;
    for (let i = 0; i < 30; i++) e.step(1 / 60);
    const wk = e.world.player!;
    const lives = e.hud().lives;
    wk.hp = 0;
    wk.action = 'dead';
    for (let i = 0; i < 5; i++) e.step(1 / 60);
    expect(e.status).toBe('playing');
    expect(e.world.player?.name).toBe('Green Chestnut');
    expect(e.hud().lives).toBe(lives);
  });
});

describe('roster', () => {
  it('has 18 selectable fighters, each with an archetype', () => {
    expect(CHARACTER_IDS).toHaveLength(18);
    for (const id of CHARACTER_IDS) expect(CHARACTER_ARCHETYPES[id]).toBeDefined();
  });

  it('applies the +1 / +2 damage bonuses', () => {
    expect(CHARACTER_ARCHETYPES.charlemagne.stats.damageMult).toBeCloseTo(1.15);
    expect(CHARACTER_ARCHETYPES['byzantine-general'].stats.damageMult).toBeCloseTo(1.3);
    expect(CHARACTER_ARCHETYPES['emperor-leo'].stats.mountedDamageMult).toBeCloseTo(1.15);
    expect(CHARACTER_ARCHETYPES['white-knight'].stats.damageMult).toBe(1);
  });

  it('dresses the female knights and the griffon rider', () => {
    expect(loadoutFor('white-knight')).toMatchObject({ body: 'female', hair: ['Flowing'] });
    expect(loadoutFor('bronze-knight')).toMatchObject({ body: 'female', hair: ['Flowing'] });
    expect(loadoutFor('pink-paladin').steed).toBe('griffon');
  });
});

describe('mission changes', () => {
  it('Stage 6 happens at sea with pirates; Stage 12 is Green Chestnut with orange vs purple', () => {
    const m06 = MISSION_CONFIGS.m06;
    if (m06.engine !== 'quest') throw new Error('quest');
    const ground = m06.config.slides.filter((s) => s.kind === 'ground');
    expect(ground.every((s) => s.kind === 'ground' && s.env === 'open-sea' && s.ground === 'wood')).toBe(true);
    expect(JSON.stringify(ground)).toContain('pirate');

    const m12 = MISSION_CONFIGS.m12;
    if (m12.engine !== 'open-field') throw new Error('open-field');
    expect(m12.config.player.character).toBe('green-chestnut');
    expect(m12.config.armies?.ally?.primary).toBe('#c56a2d');
    expect(JSON.stringify(m12.config.enemyCommanders)).not.toContain('saracen');
  });
});

describe('female body parts', () => {
  const groups = ['Base_Head', 'Base_Head_Female', 'Base_Torso', 'Base_Torso_Female', 'Armor_Plate_Chest', 'Armor_Plate_Chest_Female', 'Hair_Short', 'Hair_Flowing', 'Hair_Tail', 'Helm_Great'];
  const model = { id: 'humanoid', parts: groups.map((group) => ({ group })), clips: {}, anchorNames: [] } as unknown as BakedModel;
  const shown = (skin: string, helmet: boolean) => {
    const mask = humanoidMask(model, skin, helmet);
    return groups.filter((_, i) => mask[i] === 1);
  };

  it('swaps in the female head, torso and breastplate with flowing hair (helm off) or a tail (helm on)', () => {
    expect(shown('white-knight', false)).toEqual(['Base_Head_Female', 'Base_Torso_Female', 'Armor_Plate_Chest_Female', 'Hair_Flowing']);
    expect(shown('white-knight', true)).toEqual(['Base_Head_Female', 'Base_Torso_Female', 'Armor_Plate_Chest_Female', 'Hair_Tail', 'Helm_Great']);
  });

  it('keeps male parts for everyone else', () => {
    expect(shown('red-paladin', true)).toEqual(['Base_Head', 'Base_Torso', 'Armor_Plate_Chest', 'Helm_Great']);
  });
});
