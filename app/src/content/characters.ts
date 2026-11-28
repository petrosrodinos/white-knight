import type { CharacterId } from './ids';

/** Display metadata for the roster (spec §10). Visual loadouts live in content/loadouts.ts. */
export interface CharacterInfo {
  id: CharacterId;
  name: string;
  alias?: string;
  description: string;
  portrait: string;
}

const portrait = (id: CharacterId) => `/assets/images/portraits/${id}.webp`;

export const CHARACTERS: Record<CharacterId, CharacterInfo> = {
  'white-knight': { id: 'white-knight', name: 'White Knight', description: 'The heroine. Steadfast, balanced in attack and defence, her golden hair streaming beneath her helm.', portrait: portrait('white-knight') },
  'bronze-knight': { id: 'bronze-knight', name: 'Bronze Knight', alias: 'Brown Feather', description: 'A loyal ally with flame-red hair who joins after the Wizard Tower.', portrait: portrait('bronze-knight') },
  'mysterious-knight': { id: 'mysterious-knight', name: 'Mysterious Knight', description: 'Once a foe wielding dark magic, now a sworn ally.', portrait: portrait('mysterious-knight') },
  'green-chestnut': { id: 'green-chestnut', name: 'Green Chestnut', alias: 'The Green Knight', description: 'A swift knight with a curved blade and a brave heart.', portrait: portrait('green-chestnut') },
  'black-knight': { id: 'black-knight', name: 'Black Knight', alias: 'Cordova Boss', description: 'The main antagonist. Heavy blows and iron will.', portrait: portrait('black-knight') },
  'saracen-leader-1': { id: 'saracen-leader-1', name: 'Saracen Leader', alias: 'The Crimson Emir', description: 'A commander clad in crimson and gold.', portrait: portrait('saracen-leader-1') },
  'saracen-leader-2': { id: 'saracen-leader-2', name: 'Saracen Leader', alias: 'The Indigo Vizier', description: 'A cunning commander in indigo and silver.', portrait: portrait('saracen-leader-2') },
  'pink-paladin': { id: 'pink-paladin', name: 'Pink Paladin', description: 'Graceful and quick — and in mounted duels she rides a griffon.', portrait: portrait('pink-paladin') },
  'red-paladin': { id: 'red-paladin', name: 'Red Paladin', description: 'Tournament fighter, relentless attacker.', portrait: portrait('red-paladin') },
  'blue-paladin': { id: 'blue-paladin', name: 'Blue Paladin', alias: 'Oliver', description: 'Tournament fighter, a stalwart defender.', portrait: portrait('blue-paladin') },
  'deer-paladin': { id: 'deer-paladin', name: 'Deer Paladin', alias: 'Renault', description: 'Tournament fighter in spring green, crowned with antlers.', portrait: portrait('deer-paladin') },
  'orange-paladin': { id: 'orange-paladin', name: 'Orange Paladin', description: 'Tournament fighter, fiery and bold.', portrait: portrait('orange-paladin') },
  'yellow-paladin': { id: 'yellow-paladin', name: 'Yellow Paladin', description: 'Tournament fighter, patient and precise.', portrait: portrait('yellow-paladin') },
  'emperor-knight': { id: 'emperor-knight', name: 'Emperor Knight', description: 'Unlocked by achieving a high score. Imperial might.', portrait: portrait('emperor-knight') },
  charlemagne: { id: 'charlemagne', name: 'Emperor Charlemagne', alias: 'King of the Franks', description: 'Every blow lands harder (+1 damage).', portrait: portrait('charlemagne') },
  'emperor-leo': { id: 'emperor-leo', name: 'Emperor Leo', description: 'Emperor of the East. Devastating on horseback (+1 mounted damage).', portrait: portrait('emperor-leo') },
  'bulgar-prince': { id: 'bulgar-prince', name: 'Bulgar Prince', description: 'A fur-cloaked prince of the steppe with a heavy axe.', portrait: portrait('bulgar-prince') },
  'byzantine-general': { id: 'byzantine-general', name: 'Byzantine General', alias: 'Strategos', description: 'A veteran commander with a long spear. Hits hardest of all (+2 damage).', portrait: portrait('byzantine-general') },
};
