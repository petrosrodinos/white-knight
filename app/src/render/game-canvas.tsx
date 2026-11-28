import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { audio } from '@/core/audio/audio-manager';
import type { GameEngine } from '@/core/engine/engine-types';
import { publishFps, publishHud } from '@/core/hud/hud-store';
import { input } from '@/core/input/input-manager';
import { useTapOrderStore } from '@/core/input/tap-order-store';
import { isTouchDevice } from '@/hooks/use-device-support';
import { clamp, damp } from '@/core/math/rng';
import { getSettings } from '@/core/settings/settings-store';
import { OpenFieldEngine } from '@/engines/open-field/open-field-engine';
import { EngineBase } from '@/engines/shared/engine-base';
import { ActorLayer } from './actors/actor-layer';
import { Environment } from './scene/environment';
import { WorldProps } from './scene/world-props';
import { PresentationDirector, type Shake } from './vfx/director';
import { ParticleSystem } from './vfx/particles';

export const FIXED_DT = 1 / 60;
const MAX_STEPS_PER_FRAME = 5;
/** Ground line sits this fraction of the view above the bottom edge (spec §5 layout). */
const GROUND_FRACTION = 0.16;
/** Touch screens lift the ground line so fighters stand above the thumb controls, not behind them. */
const GROUND_FRACTION_TOUCH = 0.27;
const DEAD_ZONE = 1.4;

interface DriverProps {
  engine: GameEngine;
  paused: boolean;
  onPause: () => void;
  onFinished: () => void;
}

/** Fixed-timestep loop + camera + presentation. Runs inside the R3F frame loop; no React state per frame. */
function GameDriver({ engine, paused, onPause, onFinished }: DriverProps) {
  const { camera, size, scene: threeScene } = useThree();
  if (import.meta.env.DEV) Object.assign(window as object, { __wkScene: threeScene });
  const touch = useMemo(() => isTouchDevice(), []);
  const particles = useMemo(() => new ParticleSystem(), []);
  const director = useMemo(() => new PresentationDirector(particles), [particles]);
  const state = useRef({ acc: 0, camX: 0, camY: 0, shake: 0, shakeT: 0, shakeDur: 0, finished: false, music: '', ambience: '' as string | null, init: false });

  useEffect(() => {
    director.onShake = (s: Shake) => {
      const st = getSettings();
      if (!st.screenShake || st.reducedMotion) return;
      state.current.shake = Math.max(state.current.shake, s.strength);
      state.current.shakeT = s.duration;
      state.current.shakeDur = s.duration;
    };
    return () => director.dispose();
  }, [director]);

  useEffect(() => {
    // Phones get fewer particles: fill-rate is the first thing to run out on mobile GPUs.
    particles.density = getSettings().reducedMotion ? 0.45 : isTouchDevice() ? 0.6 : 1;
  }, [particles]);

  useFrame((_, rawDelta) => {
    const s = state.current;
    const delta = Math.min(rawDelta, 0.1);
    if (input.consumePause()) onPause();
    const w = engine.world;

    // Open field: world x under the cursor / last tap, set before stepping so a tapped move order
    // goes exactly where the finger landed this frame.
    const zoomNow = (camera as THREE.OrthographicCamera).zoom;
    if (engine instanceof OpenFieldEngine && zoomNow > 0) engine.cursorX = s.camX + input.mouseNdc.x * (size.width / zoomNow / 2);

    if (!paused) {
      // Hit-stop freezes the simulation briefly on impact (spec §5 Combat Feel).
      if (w.hitStop > 0) {
        w.hitStop = Math.max(0, w.hitStop - delta);
      } else {
        s.acc += delta;
        let steps = 0;
        while (s.acc >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
          engine.step(FIXED_DT);
          input.endStep();
          s.acc -= FIXED_DT;
          steps++;
          if (w.hitStop > 0) {
            s.acc = 0;
            break;
          }
        }
        if (steps === MAX_STEPS_PER_FRAME) s.acc = 0;
      }
    } else {
      input.endStep();
    }

    // Camera: orthographic side view with dead zone and smoothing (spec §6).
    const cam = camera as THREE.OrthographicCamera;
    const hint = engine.camera();
    const viewH = hint.viewHeight;
    const zoom = size.height / viewH;
    cam.zoom = damp(cam.zoom || zoom, zoom, 4, delta);
    const viewW = size.width / cam.zoom;
    // Flight keeps the standard framing: the sky band needs the full height.
    const groundFraction = touch && !engine.scene().flight ? GROUND_FRACTION_TOUCH : GROUND_FRACTION;
    const targetY = hint.y + (0.5 - groundFraction) * viewH;
    let tx = s.camX;
    if (!s.init) {
      s.camX = hint.x;
      s.camY = targetY;
      s.init = true;
    }
    if (hint.frame) tx = hint.x;
    else if (hint.x > s.camX + DEAD_ZONE) tx = hint.x - DEAD_ZONE;
    else if (hint.x < s.camX - DEAD_ZONE) tx = hint.x + DEAD_ZONE;
    const half = viewW / 2;
    tx = hint.maxX - hint.minX <= viewW ? (hint.minX + hint.maxX) / 2 : clamp(tx, hint.minX + half, hint.maxX - half);
    s.camX = damp(s.camX, tx, hint.frame ? 4 : 5, delta);
    s.camY = damp(s.camY, targetY, 3, delta);
    let sx = 0;
    let sy = 0;
    if (s.shakeT > 0) {
      s.shakeT -= delta;
      const k = s.shake * Math.max(0, s.shakeT / Math.max(0.01, s.shakeDur));
      sx = (Math.random() * 2 - 1) * k;
      sy = (Math.random() * 2 - 1) * k;
    }
    const distortion = engine.scene().distortion;
    if (distortion > 0 && !getSettings().reducedMotion) sy += Math.sin(performance.now() / 90) * 0.04 * distortion;
    cam.position.set(s.camX + sx, s.camY + sy, 50);
    cam.rotation.set(0, 0, 0);
    cam.updateProjectionMatrix();
    audio.setListenerX(s.camX);

    // Presentation.
    const scene = engine.scene();
    if (engine instanceof EngineBase) director.process(engine.drainPresentationEvents(), w, scene);
    director.update(paused ? 0 : delta, w, scene, { x: s.camX, y: s.camY, w: viewW, h: viewH });

    const track = engine.soundtrack();
    if (engine.status === 'playing' && track.music !== s.music) {
      s.music = track.music;
      void audio.playMusic(track.music);
    }
    if (track.ambience !== s.ambience) {
      s.ambience = track.ambience;
      void audio.playAmbience(track.ambience);
    }

    publishHud(engine.hud());
    publishFps(rawDelta);
    if (!s.finished && (engine.status === 'victory' || engine.status === 'defeat')) {
      s.finished = true;
      onFinished();
    }
  });

  return <primitive object={particles.group} />;
}

/**
 * Adaptive resolution: drops the render scale when frames run long (phones, weak laptops) and
 * raises it again when there is headroom. Measured over 1.5 s windows; changes in 0.25 steps.
 */
function AdaptiveResolution({ max }: { max: number }) {
  const setDpr = useThree((s) => s.setDpr);
  const st = useRef({ dpr: max, frames: 0, time: 0, good: 0 });
  useFrame((_, delta) => {
    const s = st.current;
    s.frames++;
    s.time += Math.min(delta, 0.25);
    if (s.time < 1.5) return;
    const fps = s.frames / s.time;
    s.frames = 0;
    s.time = 0;
    if (fps < 48 && s.dpr > 0.75) {
      s.dpr = Math.max(0.75, s.dpr - 0.25);
      s.good = 0;
      setDpr(s.dpr);
    } else if (fps > 57 && s.dpr < max) {
      // Only climb back after a sustained run of smooth frames, to avoid oscillating.
      if (++s.good >= 3) {
        s.dpr = Math.min(max, s.dpr + 0.25);
        s.good = 0;
        setDpr(s.dpr);
      }
    } else s.good = 0;
  });
  return null;
}

export interface GameCanvasProps {
  engine: GameEngine;
  paused: boolean;
  onPause: () => void;
  onFinished: () => void;
  onContextLost?: (lost: boolean) => void;
}

/** The game viewport: orthographic side camera, soft directional light, all world layers. */
export function GameCanvas({ engine, paused, onPause, onFinished, onContextLost }: GameCanvasProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const [lost, setLost] = useState(false);
  const worldRef = useRef(engine.world);
  worldRef.current = engine.world;
  // Phones: start at ≤1.5× (a 3× retina screen would render 9× the pixels) and skip MSAA.
  const [touch] = useState(isTouchDevice);
  const maxDpr = Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, touch ? 1.5 : 1.75);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    input.attach(el);
    // Touch: taps on the playfield only aim (orders); actions come from the on-screen controls.
    const onTouch = (e: TouchEvent) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      if (!t) return;
      const r = el.getBoundingClientRect();
      input.mouseNdc.x = ((t.clientX - r.left) / r.width) * 2 - 1;
      input.mouseNdc.y = -(((t.clientY - r.top) / r.height) * 2 - 1);
      // An armed order (Move → "tap the battlefield") fires at the tapped spot.
      const { armed, arm } = useTapOrderStore.getState();
      if (armed) {
        input.tapVirtual(armed);
        arm(null);
      }
    };
    // iOS Safari: block pinch-zoom gestures during play.
    const onGesture = (e: Event) => e.preventDefault();
    document.addEventListener('gesturestart', onGesture);
    el.addEventListener('touchstart', onTouch, { passive: false });
    return () => {
      el.removeEventListener('touchstart', onTouch);
      document.removeEventListener('gesturestart', onGesture);
      input.detach();
    };
  }, []);

  return (
    <div ref={wrap} className="absolute inset-0 touch-none" aria-label="Game view" role="application">
      <Canvas
        orthographic
        dpr={maxDpr}
        gl={{ antialias: !touch, powerPreference: 'high-performance', alpha: false }}
        camera={{ position: [0, 4, 50], zoom: 60, near: 0.1, far: 500 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setLost(true);
            onContextLost?.(true);
          });
          canvas.addEventListener('webglcontextrestored', () => {
            setLost(false);
            onContextLost?.(false);
          });
        }}
      >
        <color attach="background" args={['#14110e']} />
        <hemisphereLight args={['#fff2dc', '#4a3c30', 1.1]} />
        <directionalLight position={[-8, 14, 12]} intensity={2.1} color="#fff0d8" />
        <directionalLight position={[10, 4, 6]} intensity={0.45} color="#c8d4ff" />
        <AdaptiveResolution max={maxDpr} />
        <GameDriver engine={engine} paused={paused || lost} onPause={onPause} onFinished={onFinished} />
        <Environment scene={() => engine.scene()} />
        <WorldProps world={() => worldRef.current} />
        <ActorLayer world={() => worldRef.current} />
      </Canvas>
    </div>
  );
}
