export interface TouchPoint {
  pageX: number;
  pageY: number;
}

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

/** Distance in px between the first two touches of a pinch. */
export function touchDistance(touches: ArrayLike<TouchPoint>): number {
  const a = touches[0];
  const b = touches[1];
  return Math.hypot(b.pageX - a.pageX, b.pageY - a.pageY);
}

/** Scale for a pinch that started at `startDistance` with the image at `baseScale`. */
export function pinchScale(
  baseScale: number,
  startDistance: number,
  currentDistance: number,
): number {
  const next = (baseScale * currentDistance) / startDistance;
  return Math.min(Math.max(next, MIN_ZOOM), MAX_ZOOM);
}
