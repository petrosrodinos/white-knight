import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

/**
 * HUD primitives for the in-game overlay (the lead composes the actual HUD).
 * All are pointer-events: none by default so they never steal clicks from the canvas;
 * opt back in with `interactive`.
 */

export interface HudLayerProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

/**
 * Full-screen overlay positioned over the canvas, with a top band of 20% viewport height
 * (spec §5 Screen Layout). Place HudCorner children inside.
 */
export function HudLayer({ className, children, ...rest }: HudLayerProps) {
  return (
    <div className={cn('pointer-events-none absolute inset-0 z-10 select-none', className)} {...rest}>
      {children}
    </div>
  );
}

export type HudPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right' | 'center';

const L = 'left-[max(1rem,env(safe-area-inset-left))] short:left-[max(0.5rem,env(safe-area-inset-left))]';
const R = 'right-[max(1rem,env(safe-area-inset-right))] short:right-[max(0.5rem,env(safe-area-inset-right))]';
const T = 'top-[max(0.75rem,env(safe-area-inset-top))] short:top-[max(0.25rem,env(safe-area-inset-top))]';
const B = 'bottom-[max(1rem,env(safe-area-inset-bottom))]';
const posClass: Record<HudPosition, string> = {
  'top-left': `${L} ${T} items-start text-left`,
  'top-center': `left-1/2 ${T} -translate-x-1/2 items-center text-center`,
  'top-right': `${R} ${T} items-end text-right`,
  'bottom-left': `${B} ${L} items-start text-left`,
  'bottom-center': `${B} left-1/2 -translate-x-1/2 items-center text-center`,
  'bottom-right': `${B} ${R} items-end text-right`,
  center: 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 items-center text-center',
};

export interface HudCornerProps extends HTMLAttributes<HTMLDivElement> {
  position: HudPosition;
  /** Re-enable pointer events (e.g. a pause button). */
  interactive?: boolean;
  /** Draw a subtle dark scrim behind the group for legibility on bright skies. */
  scrim?: boolean;
}

/** Anchors a vertical stack of HUD elements to a screen corner / edge. */
export function HudCorner({ position, interactive, scrim, className, ...rest }: HudCornerProps) {
  return (
    <div
      className={cn(
        'absolute flex max-w-[34vw] flex-col gap-1.5 short:gap-1',
        posClass[position],
        interactive && 'pointer-events-auto',
        scrim && 'rounded-[6px] bg-[radial-gradient(closest-side,rgb(5_4_3/0.55),transparent)] px-4 py-2 short:px-2 short:py-1',
        className,
      )}
      {...rest}
    />
  );
}

export interface HudStatProps {
  label?: ReactNode;
  value: ReactNode;
  icon?: ReactNode;
  /** Emphasise (larger numeral) — e.g. the kill counter in the top centre. */
  large?: boolean;
  className?: string;
}

/** Icon + numeral (+ optional label) e.g. lives ×3, enemies 12, kills 37. */
export function HudStat({ label, value, icon, large, className }: HudStatProps) {
  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      {icon && <span className="text-parchment-100 drop-shadow-[0_1px_1px_#000]">{icon}</span>}
      <div className="flex flex-col leading-none">
        {label && <span className="wk-hud-label">{label}</span>}
        <span className={cn('wk-hud-numeral', large ? 'text-4xl' : 'text-xl')}>{value}</span>
      </div>
    </div>
  );
}

/** Player / unit name in HUD styling. */
export function HudName({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('wk-hud-text text-lg short:text-base', className)}>{children}</span>;
}

/** Small caps label in HUD styling (e.g. "Mission III · Stage 2/3"). */
export function HudLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('wk-hud-label', className)}>{children}</span>;
}

/** Big centred announcement ("Round 2", "Victory") — slams in. */
export function HudBanner({ children, sub, className }: { children: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex animate-slam-in flex-col items-center gap-2', className)} role="status" aria-live="assertive">
      <span className="wk-gilded text-5xl font-black md:text-6xl short:!text-4xl">{children}</span>
      {sub && <span className="wk-hud-label text-sm short:text-xs">{sub}</span>}
    </div>
  );
}
