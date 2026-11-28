import { useSyncExternalStore } from 'react';

/** Chromium's install event (not in lib.dom). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallPlatform = 'ios-safari' | 'ios-other' | 'android' | 'desktop';

const DISMISS_KEY = 'wk.install-nudge-dismissed';

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
let started = false;
const listeners = new Set<() => void>();
let version = 0;
const emit = () => {
  version++;
  listeners.forEach((l) => l());
};

/** True when running as an installed app (home-screen launch / standalone window). */
export function isStandalone(): boolean {
  try {
    return (
      (navigator as Navigator & { standalone?: boolean }).standalone === true ||
      window.matchMedia('(display-mode: fullscreen), (display-mode: standalone), (display-mode: minimal-ui)').matches
    );
  } catch {
    return false;
  }
}

/** Which install instructions apply. iPadOS reports as a Mac, so check for touch points. */
export function detectInstallPlatform(): InstallPlatform {
  const ua = navigator.userAgent;
  const iOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (iOS) return /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua) ? 'ios-other' : 'ios-safari';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

/** Phone-sized screens, where the "get the app" nudge after login is shown. */
export function isMobileViewport(): boolean {
  try {
    return window.matchMedia('(pointer: coarse) and (max-width: 900px), (max-width: 640px)').matches;
  } catch {
    return false;
  }
}

/** Listen for the browser's install signals as early as possible (called once from the app root). */
export function startInstallCapture(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  installed = isStandalone();
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferred = null;
    emit();
  });
}

export function installNudgeDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissInstallNudge(): void {
  try {
    localStorage.setItem(DISMISS_KEY, '1');
  } catch {
    /* private mode */
  }
}

/** Whether a "get the app" nudge is worth showing right now. */
export function shouldNudgeInstall(): boolean {
  return !installed && !isStandalone() && isMobileViewport() && !installNudgeDismissed();
}

export interface InstallApp {
  /** Already running as an installed app. */
  installed: boolean;
  /** The browser offered a native one-tap install (Chromium). */
  canPromptInstall: boolean;
  platform: InstallPlatform;
  /** Shows the native install dialog; resolves true if accepted. */
  promptInstall: () => Promise<boolean>;
}

async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const ev = deferred;
  deferred = null;
  emit();
  try {
    await ev.prompt();
    const { outcome } = await ev.userChoice;
    if (outcome === 'accepted') {
      installed = true;
      emit();
    }
    return outcome === 'accepted';
  } catch {
    return false;
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Install state + actions for the PWA. */
export function useInstallApp(): InstallApp {
  useSyncExternalStore(subscribe, () => version, () => 0);
  return { installed: installed || isStandalone(), canPromptInstall: !!deferred, platform: detectInstallPlatform(), promptInstall };
}
