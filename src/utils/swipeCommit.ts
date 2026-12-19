/** A swipe commits when it covers this share of the width. */
export const SWIPE_COMMIT_SHARE = 0.3;
/** Or when it is a quick flick (pixels per second), however short. */
export const SWIPE_COMMIT_VELOCITY = 600;

/**
 * Decides what a finished horizontal swipe does: 1 goes to the next page (swipe to the left), -1 to the one before
 * (swipe to the right), 0 snaps back. A worklet, so the gesture can call it on the UI thread.
 */
export function swipeDirection(translationX: number, velocityX: number, width: number): -1 | 0 | 1 {
  "worklet";
  const farEnough = Math.abs(translationX) > width * SWIPE_COMMIT_SHARE;
  const quickEnough = Math.abs(velocityX) > SWIPE_COMMIT_VELOCITY && Math.sign(velocityX) === Math.sign(translationX);
  if (!farEnough && !quickEnough) return 0;
  return translationX < 0 ? 1 : -1;
}
