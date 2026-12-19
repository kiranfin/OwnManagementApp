import { useEffect, useState } from "react";
import { secondsLeft } from "../utils/financeLock";

/** Seconds until `target` (a millisecond timestamp), counted down once a second. 0 when it is over or there is no target. */
export function useSecondsLeft(target: number | null) {
  const [seconds, setSeconds] = useState(() => (target === null ? 0 : secondsLeft(target, Date.now())));

  useEffect(() => {
    if (target === null) return setSeconds(0);

    setSeconds(secondsLeft(target, Date.now()));
    const interval = setInterval(() => {
      const left = secondsLeft(target, Date.now());
      setSeconds(left);
      if (left === 0) clearInterval(interval);
    }, 1000);

    return () => clearInterval(interval);
  }, [target]);

  return seconds;
}

/** "4:32" for a countdown. */
export const clockText = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
