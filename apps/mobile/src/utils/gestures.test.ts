import { MAX_ZOOM, MIN_ZOOM, pinchScale, touchDistance } from './gestures';

describe('gestures', () => {
  it('measures the distance between two touches', () => {
    expect(
      touchDistance([
        { pageX: 0, pageY: 0 },
        { pageX: 3, pageY: 4 },
      ]),
    ).toBe(5);
  });

  it('scales relative to the pinch start', () => {
    expect(pinchScale(1, 100, 200)).toBe(2);
    expect(pinchScale(2, 100, 150)).toBe(3);
  });

  it('clamps between min and max zoom', () => {
    expect(pinchScale(1, 100, 10)).toBe(MIN_ZOOM);
    expect(pinchScale(3, 100, 400)).toBe(MAX_ZOOM);
  });
});
