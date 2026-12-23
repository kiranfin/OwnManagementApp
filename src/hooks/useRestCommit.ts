import { useCallback, useId, useState } from "react";

/**
 * Tells React Native where a view ended up after Reanimated moved it.
 *
 * With `ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS` Reanimated moves only the native view, React Native still measures it where it was
 * at its last commit. A `Pressable` inside then takes the smallest finger movement for leaving the button and drops the tap.
 * Any commit carries the real position over, but only a changed native prop causes one: put `restId` on the moved view as
 * `nativeID` and call `settle` (through `runOnJS`) when the movement is over.
 */
export function useRestCommit() {
  const id = useId();
  const [count, setCount] = useState(0);
  const settle = useCallback(() => setCount((current) => current + 1), []);

  return { restId: `${id}-${count}`, settle };
}
