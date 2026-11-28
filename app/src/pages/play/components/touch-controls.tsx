import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import type { GameAction } from '@/api/types';
import type { EngineKind } from '@/content/ids';
import type { HudSnapshot } from '@/core/engine/engine-types';
import { useHudStore } from '@/core/hud/hud-store';
import { input } from '@/core/input/input-manager';
import { useTapOrderStore } from '@/core/input/tap-order-store';
import { useTouchSettingsStore, getTouchSettings } from '@/stores/touch-settings-store';
import { cn } from '@/ui';

/** Base button diameter per size setting, before scaling to the screen. */
const SIZE = { small: 52, medium: 62, large: 74 } as const;
const MOVE_ACTIONS = ['moveLeft', 'moveRight', 'moveUp', 'moveDown'] as const;

type Tone = 'iron' | 'oxblood' | 'bronze' | 'forest' | 'azure';
const TONE: Record<Tone, string> = {
  iron: 'from-iron-500 to-iron-800 border-iron-300/60',
  oxblood: 'from-oxblood-400 to-oxblood-800 border-oxblood-300/60',
  bronze: 'from-bronze-400 to-bronze-700 border-bronze-200/60',
  forest: 'from-forest-400 to-forest-700 border-forest-300/60',
  azure: 'from-[#3d8fc4] to-[#1d4a6c] border-[#8fdcff]/60',
};

/** Capture so a sliding thumb keeps the control; never let a refused capture break the press. */
const capture = (el: Element, id: number) => {
  try {
    el.setPointerCapture?.(id);
  } catch {
    /* pointer already gone */
  }
};

const tick = (ms = 8) => {
  if (getTouchSettings().haptics) navigator.vibrate?.(ms);
};

/** Scale controls to the device: phones ≈ 1, tablets larger, tiny screens smaller. */
function useControlScale(): number {
  const read = () => Math.min(1.35, Math.max(0.8, Math.min(window.innerWidth, window.innerHeight) / 390));
  const [k, setK] = useState(read);
  useEffect(() => {
    const on = () => setK(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return k;
}

interface ButtonProps {
  label: ReactNode;
  sub?: string;
  ariaLabel: string;
  size: number;
  tone?: Tone;
  style?: CSSProperties;
  className?: string;
  active?: boolean;
  onDown: () => void;
  onUp?: () => void;
}

/** Round touch button. Pointer capture keeps it pressed while the thumb slides. */
function TouchButton({ label, sub, ariaLabel, size, tone = 'iron', style, className, active, onDown, onUp }: ButtonProps) {
  const [down, setDown] = useState(false);
  const press = (e: RPointerEvent) => {
    e.preventDefault();
    capture(e.currentTarget, e.pointerId);
    setDown(true);
    tick();
    onDown();
  };
  const release = () => {
    if (!down) return;
    setDown(false);
    onUp?.();
  };
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
      style={{ width: size, height: size, ...style }}
      className={cn(
        'pointer-events-auto absolute flex -translate-x-1/2 -translate-y-1/2 select-none flex-col items-center justify-center rounded-full border-2 bg-gradient-to-b font-display text-parchment-50 shadow-[0_4px_10px_rgb(0_0_0/0.6)] transition-transform duration-75 [touch-action:none] [-webkit-touch-callout:none]',
        TONE[tone],
        (down || active) && 'scale-90 brightness-125',
        className,
      )}
    >
      <span className="leading-none" style={{ fontSize: Math.max(10, size * 0.19) }}>
        {label}
      </span>
      {sub && <span className="mt-0.5 uppercase leading-none tracking-wider text-parchment-200" style={{ fontSize: Math.max(8, size * 0.13) }}>{sub}</span>}
    </button>
  );
}

/** Hold-while-pressed game action. */
function ActionButton({ action, ...rest }: Omit<ButtonProps, 'onDown' | 'onUp'> & { action: GameAction }) {
  useEffect(() => () => input.setVirtual(action, false), [action]);
  return <TouchButton {...rest} onDown={() => input.setVirtual(action, true)} onUp={() => input.setVirtual(action, false)} />;
}

/**
 * Floating stick: touching anywhere in the left zone centres the stick under the thumb, so players
 * never have to find a fixed spot. Horizontal = move; up = jump on foot (needs a firm push so a
 * diagonal thumb never jumps by accident); in flight both axes steer.
 */
function FloatingStick({ size, flight, mirrored, disabled }: { size: number; flight: boolean; mirrored: boolean; disabled: boolean }) {
  const base = size * 2;
  const r = base / 2;
  const pad = 16 + r;
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef<number | null>(null);
  const originRef = useRef({ x: 0, y: 0 });

  const apply = (dx: number, dy: number) => {
    const len = Math.hypot(dx, dy);
    const k = len > r ? r / len : 1;
    setKnob({ x: dx * k, y: dy * k });
    const tx = r * 0.28;
    const ty = flight ? r * 0.3 : r * 0.6;
    input.setVirtual('moveLeft', dx < -tx);
    input.setVirtual('moveRight', dx > tx);
    input.setVirtual('moveUp', dy < -ty);
    input.setVirtual('moveDown', flight && dy > ty);
  };
  const end = (e: RPointerEvent) => {
    if (active.current !== e.pointerId) return;
    active.current = null;
    setOrigin(null);
    apply(0, 0);
  };
  useEffect(() => () => MOVE_ACTIONS.forEach((a) => input.setVirtual(a, false)), []);
  useEffect(() => {
    if (disabled) MOVE_ACTIONS.forEach((a) => input.setVirtual(a, false));
  }, [disabled]);

  return (
    <div
      role="presentation"
      aria-label="Movement stick: touch and drag"
      className={cn('absolute bottom-0 top-[28%] w-[44%] [touch-action:none]', mirrored ? 'right-0' : 'left-0', disabled ? 'pointer-events-none' : 'pointer-events-auto')}
      onPointerDown={(e) => {
        if (active.current !== null) return;
        e.preventDefault();
        active.current = e.pointerId;
        capture(e.currentTarget, e.pointerId);
        const zone = e.currentTarget.getBoundingClientRect();
        // Keep the whole stick on screen even when the thumb lands near an edge.
        const x = Math.min(Math.max(e.clientX - zone.left, r + 4), zone.width - r - 4);
        const y = Math.min(Math.max(e.clientY - zone.top, r + 4), zone.height - r - 4);
        originRef.current = { x: zone.left + x, y: zone.top + y };
        setOrigin({ x, y });
        apply(e.clientX - originRef.current.x, e.clientY - originRef.current.y);
      }}
      onPointerMove={(e) => {
        if (active.current !== e.pointerId) return;
        apply(e.clientX - originRef.current.x, e.clientY - originRef.current.y);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div
        className={cn('absolute rounded-full border-2 border-iron-400/50 bg-night-900/45 transition-opacity', origin ? 'opacity-100' : 'opacity-70')}
        style={{
          width: base,
          height: base,
          left: origin ? origin.x - r : mirrored ? undefined : `calc(${pad - r}px + env(safe-area-inset-left))`,
          right: !origin && mirrored ? `calc(${pad - r}px + env(safe-area-inset-right))` : undefined,
          top: origin ? origin.y - r : undefined,
          bottom: origin ? undefined : `calc(${pad - r}px + env(safe-area-inset-bottom))`,
        }}
      >
        <div
          className="absolute left-1/2 top-1/2 rounded-full border-2 border-parchment-200/70 bg-gradient-to-b from-iron-400 to-iron-700 shadow-lg"
          style={{ width: size * 0.9, height: size * 0.9, transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
        />
        {!origin && (
          <span className="absolute inset-x-0 -bottom-4 text-center font-display text-[0.55rem] uppercase tracking-wider text-parchment-200">
            {flight ? 'Fly' : 'Move'}
          </span>
        )}
      </div>
    </div>
  );
}

const ORDER_LABEL: Record<string, string> = { advance: 'Follow', move: 'Move', hold: 'Hold', retreat: 'Retreat', charge: 'Charge' };

/** Open-field command bar: the selected company (tap to cycle) and the four orders. */
function CommandBar({ squads, size }: { squads: NonNullable<HudSnapshot['squads']>; size: number }) {
  const armed = useTapOrderStore((s) => s.armed);
  const arm = useTapOrderStore((s) => s.arm);
  useEffect(() => () => arm(null), [arm]);
  const sel = squads.find((s) => s.selected) ?? squads[0];
  const h = Math.round(size * 0.62);
  const btn = 'pointer-events-auto flex select-none items-center justify-center rounded-full border-2 bg-gradient-to-b px-2.5 font-display text-parchment-50 shadow-[0_3px_8px_rgb(0_0_0/0.6)] [touch-action:none] active:scale-95';
  const order = (action: GameAction) => (e: RPointerEvent) => {
    e.preventDefault();
    tick();
    arm(null);
    input.tapVirtual(action);
  };
  return (
    <div className="absolute left-1/2 top-[calc(env(safe-area-inset-top)+4.6rem)] flex -translate-x-1/2 flex-col items-center gap-1.5 short:top-[calc(env(safe-area-inset-top)+3.7rem)]">
      <button
        type="button"
        aria-label={`Selected company ${sel?.name ?? ''}. Tap for the next company.`}
        onPointerDown={order('cycleSelection')}
        className={cn(btn, TONE.bronze, 'h-8 gap-2 !rounded-[10px] text-[0.72rem]')}
      >
        <span>
          {sel?.name} <span className="tabular-nums text-parchment-200">{sel?.alive}/{sel?.total}</span>
        </span>
        <span className="text-[0.55rem] uppercase tracking-wider text-parchment-200">{sel ? ORDER_LABEL[sel.order] : ''} · next ›</span>
      </button>
      <div className="flex items-center gap-1.5 [&>*]:h-[var(--h)]" style={{ ['--h' as string]: `${h}px` }}>
        <button
          type="button"
          aria-pressed={armed === 'orderMove'}
          onPointerDown={(e) => {
            e.preventDefault();
            tick();
            arm(armed === 'orderMove' ? null : 'orderMove');
          }}
          className={cn(btn, TONE.iron, 'text-[0.72rem]', armed === 'orderMove' && 'ring-2 ring-bronze-200 brightness-125')}
        >
          Move
        </button>
        <button type="button" onPointerDown={order('orderHold')} className={cn(btn, TONE.iron, 'text-[0.72rem]')}>
          Hold
        </button>
        <button type="button" onPointerDown={order('orderRetreat')} className={cn(btn, TONE.iron, 'text-[0.72rem]')}>
          Retreat
        </button>
        <button type="button" onPointerDown={order('orderCharge')} className={cn(btn, TONE.oxblood, 'text-[0.72rem]')}>
          Charge
        </button>
      </div>
      {armed === 'orderMove' && (
        <div className="animate-pulse-soft rounded-full bg-night-950/70 px-3 py-0.5 font-display text-[0.7rem] text-bronze-100">Tap the battlefield where {sel?.name} should go</div>
      )}
    </div>
  );
}

/** First word of a control hint, for the context button ("Tag partner" → "Tag", "Swap to …" → "Swap"). */
const shortLabel = (label: string) => label.split(/\s+/)[0] ?? 'Act';

/**
 * On-screen controls for phones and tablets: a floating stick on one side, a thumb cluster of
 * actions on the other (Strike in the corner, the rest in an arc around it). Buttons for actions
 * the current fighter cannot use are hidden, so the layout follows `hud.controls`.
 */
export function TouchControls({ engineKind, flight }: { engineKind: EngineKind; flight: boolean }) {
  const touch = useTouchSettingsStore((s) => s.touch);
  const controls = useHudStore((s) => s.hud?.controls);
  const squads = useHudStore((s) => s.hud?.squads ?? null);
  const hp = useHudStore((s) => s.hud?.player.hp ?? 0);
  const armed = useTapOrderStore((s) => s.armed);
  const scale = useControlScale();
  const lastHp = useRef(hp);
  useEffect(() => {
    if (touch.haptics && hp < lastHp.current) navigator.vibrate?.(hp <= 0 ? 120 : 35);
    lastHp.current = hp;
  }, [hp, touch.haptics]);
  if (!touch.enabled) return null;

  const s = Math.round(SIZE[touch.size] * scale);
  const left = touch.leftHanded;
  const list = controls ?? [];
  const has = (a: GameAction) => list.some((c) => c.actions.includes(a));
  const flying = flight || list.some((c) => c.actions.includes('moveDown'));
  const canJump = list.some((c) => c.label === 'Jump');
  const interact = list.find((c) => c.actions.includes('interact'));
  const alive = list.length > 0;

  // Thumb cluster, offsets from the Strike button's centre in units of `s` (x mirrored for left-handed).
  const at = (dx: number, dy: number): CSSProperties => ({ left: (left ? -dx : dx) * s, top: dy * s });
  const strike = s * 1.35;
  const pad = 14 + strike / 2;

  return (
    <div className="pointer-events-none absolute inset-0 z-20" style={{ opacity: touch.opacity }}>
      <FloatingStick size={s} flight={flying} mirrored={left} disabled={armed !== null} />

      <div
        className="absolute size-0"
        style={{
          bottom: `calc(${pad}px + env(safe-area-inset-bottom))`,
          ...(left ? { left: `calc(${pad}px + env(safe-area-inset-left))` } : { right: `calc(${pad}px + env(safe-area-inset-right))` }),
        }}
      >
        <ActionButton action="lightAttack" ariaLabel="Strike (light attack)" label="Strike" size={strike} tone="bronze" style={at(0, 0)} className={cn(!alive && 'opacity-40')} />
        <ActionButton action="heavyAttack" ariaLabel="Heavy attack" label="Heavy" size={s * 1.05} tone="oxblood" style={at(-1.38, 0.12)} className={cn(!alive && 'opacity-40')} />
        {(has('block') || !alive) && <ActionButton action="block" ariaLabel="Block (hold)" label="Block" size={s} tone="iron" style={at(0.08, -1.38)} />}
        {(has('dodge') || !alive) && <ActionButton action="dodge" ariaLabel={flying ? 'Evade' : 'Dodge'} label={flying ? 'Evade' : 'Dodge'} size={s * 0.95} tone="forest" style={at(-1.18, -1.08)} />}
        {canJump && <ActionButton action="moveUp" ariaLabel="Jump" label="Jump" size={s * 0.9} tone="iron" style={at(-2.5, 0.3)} />}
        {has('shield') && <ActionButton action="shield" ariaLabel="Energy shield (hold)" label="Shield" sub="hold" size={s * 0.85} tone="azure" style={at(-2.3, -0.75)} />}
        {interact && (
          <ActionButton
            action="interact"
            ariaLabel={interact.label}
            label={shortLabel(interact.label)}
            size={s * 0.85}
            tone="bronze"
            style={at(0.12, -2.45)}
            className="ring-2 ring-bronze-200/70 motion-safe:animate-pulse-soft"
          />
        )}
      </div>

      {engineKind === 'open-field' && squads && squads.length > 0 && <CommandBar squads={squads} size={s} />}
    </div>
  );
}
