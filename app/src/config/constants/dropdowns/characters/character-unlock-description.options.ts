import type { CharacterId } from '@/content/ids';

/** How each fighter is unlocked (contracts §3). */
export const CharacterUnlockDescriptionOptions: Record<CharacterId, string> = {
  'white-knight': 'Available from the start',
  'green-chestnut': 'Available from the start',
  'orange-paladin': 'Available from the start',
  'yellow-paladin': 'Available from the start',
  'black-knight': 'Unlock: complete Mission 3',
  'mysterious-knight': 'Unlock: complete Mission 4',
  'bronze-knight': 'Unlock: complete Mission 4',
  'blue-paladin': 'Unlock: complete Mission 6',
  'deer-paladin': 'Unlock: complete Mission 6',
  'red-paladin': 'Unlock: complete Mission 6',
  'bulgar-prince': 'Unlock: complete Mission 11',
  'pink-paladin': 'Unlock: complete Mission 12',
  'byzantine-general': 'Unlock: complete Mission 12',
  'emperor-leo': 'Unlock: complete Mission 13',
  'emperor-knight': 'Reach 60,000 points',
  charlemagne: 'Unlock: complete the campaign',
  'saracen-leader-1': 'Unlock: complete the campaign',
  'saracen-leader-2': 'Unlock: complete the campaign',
};

export function getCharacterUnlockDescription(id: CharacterId): string {
  return CharacterUnlockDescriptionOptions[id];
}
