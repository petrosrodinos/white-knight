import { describe, expect, it } from 'vitest';
import { evaluateDeviceSupport } from './use-device-support';

describe('evaluateDeviceSupport', () => {
  it('desktop is ok', () => {
    expect(evaluateDeviceSupport(1280, 720, true, false)).toMatchObject({ status: 'ok', supported: true, rotate: false, isTouch: false });
  });

  it('tablets and touch devices are supported', () => {
    expect(evaluateDeviceSupport(1024, 768, true, true)).toMatchObject({ status: 'ok', supported: true, isTouch: true });
  });

  it('phone in landscape is ok, in portrait asks to rotate', () => {
    expect(evaluateDeviceSupport(844, 390, true, true).status).toBe('ok');
    expect(evaluateDeviceSupport(390, 844, true, true)).toMatchObject({ status: 'rotate', supported: true, rotate: true });
  });

  it('portrait tablets wider than 900 do not need to rotate', () => {
    expect(evaluateDeviceSupport(1024, 1366, true, true).status).toBe('ok');
  });

  it('phones in landscape with browser toolbars still play (innerHeight below 320)', () => {
    // iPhone SE / 14 / Pixel landscape with the address bar showing.
    expect(evaluateDeviceSupport(568, 270, true, true)).toMatchObject({ status: 'ok', supported: true });
    expect(evaluateDeviceSupport(750, 300, true, true)).toMatchObject({ status: 'ok', supported: true });
    expect(evaluateDeviceSupport(780, 310, true, true)).toMatchObject({ status: 'ok', supported: true });
    expect(evaluateDeviceSupport(400, 250, true, true).supported).toBe(true);
  });

  it('blocks tiny desktop windows and missing WebGL2', () => {
    expect(evaluateDeviceSupport(470, 250, true, false)).toMatchObject({ status: 'unsupported', reasons: ['viewport'] });
    expect(evaluateDeviceSupport(568, 300, true, false).status).toBe('ok');
    expect(evaluateDeviceSupport(844, 390, false, true)).toMatchObject({ status: 'unsupported', reasons: ['webgl2'] });
    expect(evaluateDeviceSupport(1920, 1080, false, false)).toMatchObject({ status: 'unsupported', supported: false, reasons: ['webgl2'] });
  });
});
