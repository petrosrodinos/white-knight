import type { InstallPlatform } from '@/hooks/use-install-app';

/** Manual install instructions per platform (shown when no one-tap install is available). */
export const INSTALL_STEPS: Record<InstallPlatform, string[]> = {
  'ios-safari': [
    'Tap the Share button (the square with an arrow pointing up) in Safari’s toolbar — on iPad it is at the top right.',
    'Scroll down the share sheet and tap “Add to Home Screen”. If you do not see it, tap “Edit Actions” and add it.',
    'Keep the name “White Knight” and tap “Add” in the top right.',
    'Open White Knight from your home screen. It now launches full screen, without Safari’s bars.',
  ],
  'ios-other': [
    'Tap the Share button in your browser’s toolbar or menu.',
    'Choose “Add to Home Screen” and tap “Add”. If it is missing, open this page in Safari and repeat there.',
    'Open White Knight from your home screen to play full screen.',
  ],
  android: [
    'Open the browser menu (⋮) in Chrome.',
    'Tap “Install app” (or “Add to Home screen”) and confirm.',
    'Open White Knight from your home screen or app drawer.',
  ],
  desktop: [
    'Look for the install icon at the right end of the address bar, or open the browser menu.',
    'Choose “Install White Knight” (Chrome / Edge) and confirm.',
    'Launch it from your desktop, Start menu or dock like any other app.',
  ],
};

export const INSTALL_BENEFITS: string[] = [
  'Full-screen play — on iPhone this is the only way to hide Safari’s bars.',
  'One-tap launch from your home screen, with its own icon.',
  'Loads faster and opens the menus even on a shaky connection.',
  'Same account and progress as the browser version.',
];
