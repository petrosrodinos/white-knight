import type { GameAction } from '@/api/types';

/** Names of the on-screen touch buttons, used wherever the UI would otherwise show a key. */
export const TOUCH_LABEL: Record<GameAction, string> = {
  moveLeft: 'Stick ←',
  moveRight: 'Stick →',
  moveUp: 'Jump',
  moveDown: 'Stick ↓',
  dodge: 'Dodge',
  block: 'Block',
  shield: 'Shield',
  interact: 'Act',
  lightAttack: 'Strike',
  heavyAttack: 'Heavy',
  orderMove: 'Move',
  orderHold: 'Hold',
  orderRetreat: 'Retreat',
  orderCharge: 'Charge',
  cycleSelection: 'Tap a company',
};
