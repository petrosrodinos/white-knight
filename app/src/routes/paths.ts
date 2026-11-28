import type { CharacterId, GameMode, MissionId } from '@/content/ids';

export const Paths = {
  title: '/',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  verifyEmail: '/verify-email',
  menu: '/menu',
  campaign: '/campaign',
  /** Mission select in Unlimited mode (every stage open, 3 lives). */
  campaignUnlimited: '/campaign?mode=unlimited',
  briefing: (id: MissionId) => `/campaign/${id}`,
  training: '/training',
  /** The game itself. Owned by pages/play. */
  play: (id: MissionId, mode: GameMode = 'story') => (mode === 'unlimited' ? `/play/${id}?mode=unlimited` : `/play/${id}`),
  playTraining: (player: CharacterId, opponent: CharacterId, mounted: boolean) =>
    `/play/m07?player=${player}&opponent=${opponent}&mounted=${mounted ? 1 : 0}`,
  leaderboard: '/leaderboard',
  profile: '/profile',
  settings: '/settings',
  /** Install the game as an app (PWA / Add to Home Screen). Public. */
  install: '/install',
  unsupported: '/unsupported',
  error: '/error',
  /** Dev-only design-system showcase (registered only when import.meta.env.DEV). */
  devUi: '/dev/ui',
} as const;
