import { create } from 'zustand';
import type { GameAction } from '@/api/types';

/**
 * Touch "tap the battlefield" mode: the Move order button arms an action; the next tap on the
 * playfield aims it there (sets the cursor) and fires it. Read by the canvas touch handler.
 */
interface TapOrderState {
  armed: GameAction | null;
  arm: (action: GameAction | null) => void;
}

export const useTapOrderStore = create<TapOrderState>((set) => ({
  armed: null,
  arm: (armed) => set({ armed }),
}));
