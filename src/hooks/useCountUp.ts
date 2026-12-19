import { useEffect, useRef, useState } from "react";
import { duration, easeOutJs } from "../theme/motion";
import { useReducedMotion } from "./useReducedMotion";

/**
 * A number that counts to its new value instead of jumping (`duration.slow`). The first value shows at once, only later
 * changes count. With "Bewegung reduzieren" it jumps. Runs on the JS thread, so keep the component that uses it small
 * (see `CountUpText`): only that one renders per frame.
 */
export function useCountUp(target: number) {
  const reducedMotion = useReducedMotion();
  const [shown, setShown] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    const start = current.current;
    if (start === target) return undefined;
    if (reducedMotion) {
      current.current = target;
      setShown(target);
      return undefined;
    }
    const startedAt = Date.now();
    let frame = 0;
    const step = () => {
      const progress = Math.min(1, (Date.now() - startedAt) / duration.slow);
      current.current = start + (target - start) * easeOutJs(progress);
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [reducedMotion, target]);

  return shown;
}
